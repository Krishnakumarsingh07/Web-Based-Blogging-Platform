const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { connectRabbitMQ, getChannel } = require('../shared/utils/rabbitmq');
const Notification = require('./models/Notification');
const { verifyToken } = require('../shared/middleware/auth');

const app = express();
app.use(express.json());
app.use(cors());

let channel;

const setup = async () => {
    await connectDB('notificationDB');
    channel = await connectRabbitMQ();
    
    // Listen to domain events
    await channel.assertExchange('domain_events', 'topic', { durable: true });
    const q = await channel.assertQueue('notification_queue', { durable: true });
    
    // Bind all events we care about
    await channel.bindQueue(q.queue, 'domain_events', 'post.liked');
    await channel.bindQueue(q.queue, 'domain_events', 'comment.created');
    await channel.bindQueue(q.queue, 'domain_events', 'user.followed');

    // Also assert the exchange to forward to Gateway
    await channel.assertExchange('realtime_notifications', 'fanout', { durable: true });

    channel.consume(q.queue, async (msg) => {
      if (msg) {
        const event = JSON.parse(msg.content.toString());
        
        try {
            // we need targetUserId (recipient) to proceed
            const targetUserId = event.targetUserId;
            if (!targetUserId) {
                return channel.ack(msg); // skip if no specific targets
            }

            let messageText = '';
            let entityId = null;

            if (event.type === 'POST_LIKED') {
                messageText = `${event.actorName} liked your post.`;
                entityId = event.postId;
            } else if (event.type === 'COMMENT_CREATED') {
                messageText = `${event.actorName} commented on your post: "${event.content}"`;
                entityId = event.postId;
            } else if (event.type === 'USER_FOLLOWED') {
                messageText = `${event.actorName} started following you.`;
                entityId = event.actorId;
            }

            const notif = await Notification.create({
                userId: targetUserId,
                type: event.type,
                actorId: event.actorId,
                actorName: event.actorName,
                entityId,
                message: messageText
            });

            // Forward to gateway for realtime delivery over WebSockets
            const payload = {
                targetUserId,
                notificationId: notif._id,
                type: event.type,
                message: messageText,
                actorName: event.actorName,
                timestamp: notif.createdAt
            };

            channel.publish('realtime_notifications', '', Buffer.from(JSON.stringify(payload)), { persistent: false });
            
            channel.ack(msg);
        } catch (error) {
            console.error('Error processing notification event:', error);
            channel.ack(msg); // discard to prevent queue blockage for simple notifications
        }
      }
    });
};
setup();

// Route to fetch notifications for the user
app.get('/', verifyToken, async (req, res) => {
    try {
        const notifications = await Notification.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(notifications);
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
});

app.put('/:id/read', verifyToken, async (req, res) => {
    try {
        const notif = await Notification.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { read: true },
            { new: true }
        );
        res.json(notif);
    } catch(e) {
        res.status(500).json({ message: e.message });
    }
});

const PORT = process.env.PORT || 3006;
app.listen(PORT, () => {
  console.log(`Notification Service running on port ${PORT}`);
});
