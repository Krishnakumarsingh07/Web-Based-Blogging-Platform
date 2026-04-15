const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { verifyToken } = require('../shared/middleware/auth');
const { connectRabbitMQ } = require('../shared/utils/rabbitmq');
const { initRedis } = require('../shared/utils/redis');
const { toggleLike, getLikeCount } = require('./controllers/likeController');
const { startWorker } = require('./workers/likeWorker');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

const setup = async () => {
    try {
        await connectDB('likeDB');
        await initRedis();
        await connectRabbitMQ();
        await startWorker();
    } catch (error) {
        console.error('Fatal: Failed to initialize Like Service:', error);
        process.exit(1);
    }
};

setup().catch(error => {
    console.error('Fatal: Setup failed:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

// Optional JWT parsing for get like count, if token provided
const parseUser = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (token) {
    try {
        req.user = require('jsonwebtoken').verify(token, process.env.JWT_SECRET || 'supersecretkey');
    } catch(e) {}
  }
  next();
};

app.post('/post/:postId', verifyToken, toggleLike);
app.get('/post/:postId', parseUser, getLikeCount);

const PORT = process.env.PORT || 3005;
app.listen(PORT, () => {
  console.log(`Like Service running on port ${PORT}`);
});
