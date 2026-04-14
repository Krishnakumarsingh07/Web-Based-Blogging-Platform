const Like = require('../models/Like');
const { getChannel } = require('../../shared/utils/rabbitmq');
const { redisClient } = require('../../shared/utils/redis');

const startWorker = async () => {
  try {
    const channel = getChannel();
    await channel.assertExchange('worker_events', 'topic', { durable: true });
    
    const q = await channel.assertQueue('persist_likes_queue', { durable: true });
    await channel.bindQueue(q.queue, 'worker_events', 'like.persist');

    console.log('Like Worker is listening for persistence jobs...');

    channel.consume(q.queue, async (msg) => {
      if (msg) {
        const payload = JSON.parse(msg.content.toString());
        
        try {
          // Add an artificial 3-second delay to physically see the message in the queue
          console.log(`[Worker] Received like action ${payload.action} from user ${payload.userId}. Simulating 3s processing delay...`);
          await new Promise(resolve => setTimeout(resolve, 3000));

          if (payload.action === 'LIKE') {
            await Like.updateOne(
                { postId: payload.postId, userId: payload.userId },
                { $setOnInsert: { userName: payload.userName } },
                { upsert: true }
            );
            console.log(`Persisted LIKE post: ${payload.postId} by user: ${payload.userId}`);
          } else if (payload.action === 'UNLIKE') {
            await Like.deleteOne({ postId: payload.postId, userId: payload.userId });
            console.log(`Persisted UNLIKE post: ${payload.postId} by user: ${payload.userId}`);
          }

          // Publish realtime like update
          try {
            const channel = getChannel();
            const likeCount = await Like.countDocuments({ postId: payload.postId });
            channel.publish('realtime_notifications', '', Buffer.from(JSON.stringify({
              type: 'LIKE_UPDATED',
              postId: payload.postId,
              action: payload.action,
              likeCount,
              userId: payload.userId,
              timestamp: new Date()
            })), { persistent: false });
          } catch (wsErr) {
            console.error('Failed to publish WebSocket like', wsErr);
          }
          
          channel.ack(msg);
        } catch (dbErr) {
          console.error('Failed to persist like into DB', dbErr);
          channel.ack(msg);
        }
      }
    });

  } catch (error) {
    console.error('Error starting Like Worker:', error);
  }
};

module.exports = { startWorker };
