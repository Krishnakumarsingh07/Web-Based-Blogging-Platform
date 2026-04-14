const Post = require('../models/Post');
const { getChannel, publishToExchange } = require('../../shared/utils/rabbitmq');
const { redisClient } = require('../../shared/utils/redis');

const createPost = async (req, res) => {
  try {
    const { title, content, status, coverImage, tags } = req.body;
    const authorId = req.user.id;
    const authorName = req.user.username || `user_${authorId.substring(0, 6)}`;

    const post = await Post.create({ title, content, authorId, authorName, status, coverImage, tags });

    if (post.status === 'published') {
      await redisClient.del('posts:recent');
      await publishToExchange('domain_events', 'post.created', {
        type: 'POST_CREATED',
        postId: post._id,
        authorId,
        authorName,
        title,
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
      query.authorId = authorId;
    }
    
    if (following) {
      // Filter posts from followed users
      const followingIds = following.split(',').map(id => id.trim());
      query.authorId = { $in: followingIds };
    }
    
    if (tag) {
      query.tags = tag;
    }
    if (q) {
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
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (post.authorId !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    post.title = req.body.title || post.title;
    post.content = req.body.content || post.content;
    const wasDraft = post.status === 'draft';
    post.status = req.body.status || post.status;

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
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (post.authorId !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized: You can only delete your own posts' });
    }

    await Post.findByIdAndDelete(req.params.id);

    // Invalidate caches
    await redisClient.del('posts:recent');
    await redisClient.del(`post:${req.params.id}`);

    await publishToExchange('domain_events', 'post.deleted', {
        type: 'POST_DELETED',
        postId: req.params.id,
        authorId: post.authorId,
        timestamp: new Date()
    });

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createPost, getRecentPosts, getPostById, updatePost, deletePost };
