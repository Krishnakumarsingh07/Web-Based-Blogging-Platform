const { redisClient } = require('../../shared/utils/redis');
const { publishToExchange } = require('../../shared/utils/rabbitmq');
const { isValidObjectId } = require('../../shared/utils/validation');

const toggleLike = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;
    const userName = req.user.username || `user_${userId.substring(0, 6)}`;
    
    // Validate postId
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }
    
    // Assuming target user id is passed
    const targetUserId = req.body.postAuthorId || null;

    const redisSetKey = `post:${postId}:likes`;
    
    // Check if previously liked
    const hasLiked = await redisClient.sIsMember(redisSetKey, userId);

    let action = '';

    if (hasLiked) {
      await redisClient.sRem(redisSetKey, userId);
      action = 'UNLIKE';
    } else {
      await redisClient.sAdd(redisSetKey, userId);
      action = 'LIKE';

      if (targetUserId && targetUserId !== userId) {
        await publishToExchange('domain_events', 'post.liked', {
          type: 'POST_LIKED',
          postId,
          targetUserId,
          actorId: userId,
          actorName: userName,
          timestamp: new Date()
        });
      }
    }

    // Push to background worker
    await publishToExchange('worker_events', 'like.persist', {
      action,
      postId,
      userId,
      userName
    });

    const likeCount = await redisClient.sCard(redisSetKey);

    res.json({ action, likeCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLikeCount = async (req, res) => {
  try {
    const { postId } = req.params;
    
    // Validate postId
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }
    
    const count = await redisClient.sCard(`post:${postId}:likes`);
    
    let userHasLiked = false;
    if (req.user) {
       userHasLiked = await redisClient.sIsMember(`post:${postId}:likes`, req.user.id);
    }
    
    res.json({ count, userHasLiked });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { toggleLike, getLikeCount };
