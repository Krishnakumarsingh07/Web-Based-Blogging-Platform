const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const connectDB = require('../shared/config/db');
const { verifyToken, requireAuthor } = require('../shared/middleware/auth');
const { connectRabbitMQ } = require('../shared/utils/rabbitmq');
const { initRedis } = require('../shared/utils/redis');
const { createPost, getRecentPosts, getPostById, updatePost, deletePost } = require('./controllers/postController');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());
// app.use('/uploads', express.static('uploads'));

// Ensure upload directory exists (use absolute path relative to project root)
const uploadDir = path.resolve(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log(`Created upload directory: ${uploadDir}`);
}

// Serve static uploads
console.log(`Serving static files from: ${uploadDir} at /uploads and /`);
app.use('/uploads', express.static(uploadDir));
app.use('/', express.static(uploadDir)); // Handle stripped paths from Gateway

const Post = require('./models/Post');

// Consumer for like events
const consumeLikeEvents = async () => {
    try {
        const channel = await connectRabbitMQ();
        const exchange = 'worker_events';
        const queue = 'post_service_like_queue';

        await channel.assertExchange(exchange, 'topic', { durable: true });
        await channel.assertQueue(queue, { durable: true });
        await channel.bindQueue(queue, exchange, 'like.persist');

        console.log(`[*] Post Service waiting for like events in ${queue}`);

        channel.consume(queue, async (msg) => {
            if (msg !== null) {
                try {
                    const data = JSON.parse(msg.content.toString());
                    const { action, postId } = data;

                    console.log(`[Post Service] Received like event: ${action} for post ${postId}`);

                    if (!action || !postId) {
                        console.warn('[Like Consumer] Missing action or postId in message');
                        channel.ack(msg);
                        return;
                    }

                    const inc = action === 'LIKE' ? 1 : action === 'UNLIKE' ? -1 : 0;
                    if (inc !== 0) {
                        await Post.findByIdAndUpdate(postId, { $inc: { likesCount: inc } });
                    }
                } catch (err) {
                    console.error('Error processing like event:', err);
                }

                channel.ack(msg);
            }
        });
    } catch (error) {
        console.error('Error setting up like consumer:', error);
        throw error;
    }
};

// Initialize infrastructure
const setup = async () => {
    try {
        await connectDB('postDB');
        await initRedis();
        await connectRabbitMQ();
        await consumeLikeEvents();
    } catch (error) {
        console.error('Fatal: Failed to initialize Post Service:', error);
        process.exit(1);
    }
};

// Start setup and handle errors
setup().catch(error => {
    console.error('Fatal: Setup failed:', error);
    process.exit(1)
});

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

app.use('/upload', require('./routes/uploadRoutes'));
app.post('/', verifyToken, requireAuthor, createPost);
app.get('/', getRecentPosts);
app.get('/search', getRecentPosts); // use the same controller logic
app.get('/:id', getPostById);
app.put('/:id', verifyToken, requireAuthor, updatePost);
app.delete('/:id', verifyToken, deletePost);

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`Post Service running on port ${PORT}`);
});
