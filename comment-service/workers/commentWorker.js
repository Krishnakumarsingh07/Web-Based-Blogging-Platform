const Comment = require('../models/Comment');
const { getChannel, publishToExchange } = require('../../shared/utils/rabbitmq');
const { redisClient } = require('../../shared/utils/redis');
const { isValidObjectId, isValidStringLength } = require('../../shared/utils/validation');

const startCommentWorker = async () => {
  try {
    const channel = getChannel();
    await channel.assertExchange('worker_events', 'topic', { durable: true });
    
    const q = await channel.assertQueue('persist_comments_queue', { durable: true });
    await channel.bindQueue(q.queue, 'worker_events', 'comment.persist');

    console.log('Comment Worker is listening for persistence jobs...');

    channel.consume(q.queue, async (msg) => {
      if (msg) {
        try {
          const payload = JSON.parse(msg.content.toString());
          
          // Validate payload
          if (!payload.postId || !payload.content || !payload.authorId) {
            console.warn('[Comment Worker] Received payload with missing required fields:', payload);
            channel.ack(msg);
            return;
          }
          
          if (!isValidObjectId(payload.postId)) {
            console.warn('[Comment Worker] Invalid postId format:', payload.postId);
            channel.ack(msg);
            return;
          }
          
          if (!isValidStringLength(payload.content, 1, 5000)) {
            console.warn('[Comment Worker] Invalid content length:', payload.content.length);
            channel.ack(msg);
            return;
          }
          
          if (payload.parentCommentId && !isValidObjectId(payload.parentCommentId)) {
            console.warn('[Comment Worker] Invalid parentCommentId format:', payload.parentCommentId);
            channel.ack(msg);
            return;
          }
          
          // Add an artificial 3-second delay to physically see the message in the queue
          console.log(`[Worker] Received comment from ${payload.authorName}. Simulating 3s processing delay...`);
          await new Promise(resolve => setTimeout(resolve, 3000));

          // 1. Persist to database
          const comment = await Comment.create({
            postId: payload.postId,
            content: payload.content,
            authorId: payload.authorId,
            authorName: payload.authorName || '',
            parentCommentId: payload.parentCommentId || null
          });

          console.log(`Persisted comment: ${comment._id} on post: ${payload.postId}`);

          // 2. Publish notification event to notification service for the post author
          if (payload.targetUserId && payload.targetUserId !== payload.authorId) {
            await publishToExchange('domain_events', 'comment.created', {
              type: 'COMMENT_CREATED',
              commentId: comment._id,
              postId: payload.postId,
              targetUserId: payload.targetUserId,
              actorId: payload.authorId,
              actorName: payload.authorName || '',
              content: payload.content.substring(0, 50),
              timestamp: new Date()
            });
          }

          // 3. Invalidate Redis cache to force refresh on next query
          const redisKey = `post:${payload.postId}:comments`;
          await redisClient.del(redisKey);

          // 4. Publish to realtime notifications for WebSocket delivery
          try {
            const channel = getChannel();
            channel.publish('realtime_notifications', '', Buffer.from(JSON.stringify({
              type: 'COMMENT_ADDED',
              postId: payload.postId,
              comment: comment.toObject(),
              timestamp: new Date()
            })), { persistent: false });
          } catch (wsErr) {
            console.error('Failed to publish WebSocket comment', wsErr);
          }

          channel.ack(msg);
        } catch (dbErr) {
          console.error('Failed to persist comment into DB', dbErr);
          // Acknowledge to prevent poison pill
          channel.ack(msg);
        }
      }
    });

  } catch (error) {
    console.error('Error starting Comment Worker:', error);
  }
};

module.exports = { startCommentWorker };
