const Comment = require('../models/Comment');
const { getChannel, publishToExchange } = require('../../shared/utils/rabbitmq');
const { redisClient } = require('../../shared/utils/redis');
const {
  isValidStringLength,
  isValidObjectId,
  sanitizeString
} = require('../../shared/utils/validation');

const addComment = async (req, res) => {
  try {
    const { postId, content, parentCommentId } = req.body;
    const authorId = req.user.id;
    const authorName = req.user.username || `user_${authorId.substring(0, 6)}`;
    const targetUserId = req.body.postAuthorId || null;

    // Validation
    if (!postId || !content) {
      return res.status(400).json({ message: 'Post ID and content are required' });
    }

    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }

    const sanitizedContent = sanitizeString(content);
    if (!isValidStringLength(sanitizedContent, 1, 5000)) {
      return res.status(400).json({ message: 'Comment must be 1-5000 characters' });
    }

    // Validate parent comment ID if provided
    if (parentCommentId && !isValidObjectId(parentCommentId)) {
      return res.status(400).json({ message: 'Invalid parent comment ID format' });
    }

    // Create temporary comment object with ID for immediate response
    const tempCommentId = new Date().getTime().toString();
    const commentData = {
      _id: tempCommentId,
      postId,
      content: sanitizedContent,
      authorId,
      authorName,
      parentCommentId: parentCommentId || null,
      createdAt: new Date()
    };

    // 1. Queue the comment to RabbitMQ for processing
    await publishToExchange('worker_events', 'comment.persist', {
      postId,
      content: sanitizedContent,
      authorId,
      authorName,
      parentCommentId: parentCommentId || null,
      targetUserId,
      timestamp: new Date()
    });

    // 2. Store in Redis for quick retrieval (TTL: 5 minutes for immediate visibility)
    const redisKey = `post:${postId}:comments`;
    await redisClient.lPush(redisKey, JSON.stringify(commentData));
    await redisClient.expire(redisKey, 300); // 5 min TTL

    // 3. Return immediate response to frontend
    res.status(201).json(commentData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;
    
    // Validate post ID
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }
    
    const startTime = performance.now();
    
    // 1. Try to get from Redis cache first
    const redisKey = `post:${postId}:comments`;
    const cachedComments = await redisClient.lRange(redisKey, 0, -1);
    
    if (cachedComments && cachedComments.length > 0) {
      const timeTaken = (performance.now() - startTime).toFixed(2);
      console.log(`Redis got hit time taken-${timeTaken}ms`);
      const comments = cachedComments.map(c => JSON.parse(c));
      return res.json(formatComments(comments));
    }

    // 2. If not in Redis, fetch from DB
    const startTimeDb = performance.now();
    const comments = await Comment.find({ postId }).sort({ createdAt: 1 });
    const dbTimeTaken = (performance.now() - startTimeDb).toFixed(2);
    
    console.log(`db got hit and time taken is ${dbTimeTaken}ms`);
    
    // 3. Store in Redis for future requests
    if (comments.length > 0) {
      for (const comment of comments) {
        await redisClient.lPush(redisKey, JSON.stringify(comment.toObject()));
      }
      await redisClient.expire(redisKey, 300);
    }
    
    res.json(formatComments(comments));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Helper function to format nested comments
const formatComments = (comments) => {
  const commentMap = {};
  const rootComments = [];

  comments.forEach(c => {
    const formatted = { ...c.toObject ? c.toObject() : c, replies: [] };
    commentMap[formatted._id] = formatted;
    if (formatted.parentCommentId && commentMap[formatted.parentCommentId]) {
      commentMap[formatted.parentCommentId].replies.push(formatted);
    } else {
      rootComments.push(formatted);
    }
  });

  return rootComments;
};

module.exports = { addComment, getCommentsByPost };
