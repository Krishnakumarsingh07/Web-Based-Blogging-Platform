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
app.use(express.json());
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
                const data = JSON.parse(msg.content.toString());
                const { action, postId } = data;

                console.log(`[Post Service] Received like event: ${action} for post ${postId}`);

                try {
                    const inc = action === 'LIKE' ? 1 : -1;
                    await Post.findByIdAndUpdate(postId, { $inc: { likesCount: inc } });
                } catch (err) {
                    console.error('Error updating likesCount:', err);
                }

                channel.ack(msg);
            }
        });
    } catch (error) {
        console.error('Error setting up like consumer:', error);
    }
};

// Initialize infrastructure
const setup = async () => {
    await connectDB('postDB');
    await initRedis();
    await connectRabbitMQ();
    consumeLikeEvents();
};
setup();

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
