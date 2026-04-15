const Post = require('../models/Post');
const { getChannel, publishToExchange } = require('../../shared/utils/rabbitmq');
const { redisClient } = require('../../shared/utils/redis');
const {
  isValidStringLength,
  isValidTags,
  isValidStatus,
  isValidObjectId,
  isValidUrl,
  sanitizeString
} = require('../../shared/utils/validation');

const createPost = async (req, res) => {
  try {
    const { title, content, status, coverImage, tags } = req.body;
    const authorId = req.user.id;
    const authorName = req.user.username || `user_${authorId.substring(0, 6)}`;

    // Validation
    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const sanitizedTitle = sanitizeString(title);
    const sanitizedContent = sanitizeString(content);

    if (!isValidStringLength(sanitizedTitle, 5, 255)) {
      return res.status(400).json({ message: 'Title must be 5-255 characters' });
    }

    if (!isValidStringLength(sanitizedContent, 10, 50000)) {
      return res.status(400).json({ message: 'Content must be 10-50000 characters' });
    }

    const postStatus = status || 'draft';
    if (!isValidStatus(postStatus)) {
      return res.status(400).json({ message: 'Status must be draft or published' });
    }

    // Validate cover image if provided
    if (coverImage && !isValidUrl(coverImage)) {
      return res.status(400).json({ message: 'Invalid cover image URL' });
    }

    // Validate tags if provided
    if (tags && !isValidTags(tags)) {
      return res.status(400).json({ message: 'Tags must be array of 1-50 char strings (max 10 tags)' });
    }

    const post = await Post.create({ 
      title: sanitizedTitle, 
      content: sanitizedContent, 
      authorId, 
      authorName, 
      status: postStatus, 
      coverImage: coverImage || null, 
      tags: tags || [] 
    });

    if (post.status === 'published') {
      await redisClient.del('posts:recent');
      await publishToExchange('domain_events', 'post.created', {
        type: 'POST_CREATED',
        postId: post._id,
        authorId,
        authorName,
        title: post.title,
        timestamp: new Date()
      });
    }

    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getRecentPosts = async (req, res) => {
  try {
    const { q, tag, type, following, authorId } = req.query; // type=trending, following=userId1,userId2

    let query = { status: 'published' };
    
    if (authorId) {
      if (!isValidObjectId(authorId)) {
        return res.status(400).json({ message: 'Invalid author ID format' });
      }
      query.authorId = authorId;
    }
    
    if (following) {
      // Filter posts from followed users
      const followingIds = following.split(',').map(id => id.trim()).filter(id => id);
      
      // Validate all IDs
      for (const id of followingIds) {
        if (!isValidObjectId(id)) {
          return res.status(400).json({ message: `Invalid user ID in following list: ${id}` });
        }
      }
      
      if (followingIds.length === 0) {
        return res.status(400).json({ message: 'Following list is empty' });
      }
      
      query.authorId = { $in: followingIds };
    }
    
    if (tag) {
      if (typeof tag !== 'string' || tag.length === 0 || tag.length > 50) {
        return res.status(400).json({ message: 'Tag must be 1-50 characters' });
      }
      query.tags = tag;
    }
    if (q) {
      if (typeof q !== 'string' || q.length === 0 || q.length > 1000) {
        return res.status(400).json({ message: 'Search query must be 1-1000 characters' });
      }
      query.$text = { $search: q };
    }

    // Only cache the raw default feed (no filters)
    const isDefaultQuery = !q && !tag && !type && !following && !authorId;
    
    if (isDefaultQuery) {
      const startTime = performance.now();
      const cachedPosts = await redisClient.get('posts:recent');
      if (cachedPosts) {
        const timeTaken = (performance.now() - startTime).toFixed(2);
        console.log(`redis got hit time taken-${timeTaken}ms`);
        return res.json(JSON.parse(cachedPosts));
      }
    }

    // Sort: Trending by likesCount, text search by score, otherwise latest
    let sortObj = { createdAt: -1 };
    if (q) {
      sortObj = { score: { $meta: 'textScore' } };
    } else if (type === 'trending') {
      sortObj = { likesCount: -1, createdAt: -1 };
    }

    const startTimeDb = performance.now();
    const posts = await Post.find(query)
      .sort(sortObj)
      .limit(type === 'trending' ? 5 : 20);
    const dbTimeTaken = (performance.now() - startTimeDb).toFixed(2);
    
    if (isDefaultQuery) {
      console.log(`db got hit and time taken is ${dbTimeTaken}ms`);
      await redisClient.setEx('posts:recent', 60, JSON.stringify(posts));
    }
    
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getPostById = async (req, res) => {
  try {
    const postId = req.params.id;
    
    // Validate MongoDB ID
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }
    
    const cacheKey = `post:${postId}`;

    const cachedPost = await redisClient.get(cacheKey);
    if (cachedPost) {
      return res.json(JSON.parse(cachedPost));
    }

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    await redisClient.setEx(cacheKey, 120, JSON.stringify(post)); // cache specific post
    
    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updatePost = async (req, res) => {
  try {
    const postId = req.params.id;
    
    // Validate MongoDB ID
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }
    
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    // Check authorization - compare as strings
    if (post.authorId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Validate and update title
    if (req.body.title !== undefined) {
      const sanitizedTitle = sanitizeString(req.body.title);
      if (!isValidStringLength(sanitizedTitle, 5, 255)) {
        return res.status(400).json({ message: 'Title must be 5-255 characters' });
      }
      post.title = sanitizedTitle;
    }

    // Validate and update content
    if (req.body.content !== undefined) {
      const sanitizedContent = sanitizeString(req.body.content);
      if (!isValidStringLength(sanitizedContent, 10, 50000)) {
        return res.status(400).json({ message: 'Content must be 10-50000 characters' });
      }
      post.content = sanitizedContent;
    }

    // Validate and update status
    if (req.body.status !== undefined) {
      if (!isValidStatus(req.body.status)) {
        return res.status(400).json({ message: 'Status must be draft or published' });
      }
      post.status = req.body.status;
    }

    // Validate and update cover image
    if (req.body.coverImage !== undefined) {
      if (req.body.coverImage && !isValidUrl(req.body.coverImage)) {
        return res.status(400).json({ message: 'Invalid cover image URL' });
      }
      post.coverImage = req.body.coverImage || null;
    }

    // Validate and update tags
    if (req.body.tags !== undefined) {
      if (!isValidTags(req.body.tags)) {
        return res.status(400).json({ message: 'Tags must be array of 1-50 char strings (max 10 tags)' });
      }
      post.tags = req.body.tags;
    }

    const wasDraft = post.status === 'draft';
    await post.save();

    // Invalidate caches
    await redisClient.del('posts:recent');
    await redisClient.del(`post:${post._id}`);

    if (wasDraft && post.status === 'published') {
      await publishToExchange('domain_events', 'post.created', {
        type: 'POST_CREATED',
        postId: post._id,
        authorId: post.authorId,
        authorName: post.authorName,
        title: post.title,
        timestamp: new Date()
      });
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

const deletePost = async (req, res) => {
  try {
    const postId = req.params.id;
    
    // Validate MongoDB ID
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }
    
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (post.authorId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Unauthorized: You can only delete your own posts' });
    }

    await Post.findByIdAndDelete(postId);

    // Invalidate caches
    await redisClient.del('posts:recent');
    await redisClient.del(`post:${postId}`);

    await publishToExchange('domain_events', 'post.deleted', {
        type: 'POST_DELETED',
        postId: postId,
        authorId: post.authorId,
        timestamp: new Date()
    });

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createPost, getRecentPosts, getPostById, updatePost, deletePost };
