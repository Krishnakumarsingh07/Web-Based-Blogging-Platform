const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { verifyToken } = require('../shared/middleware/auth');
const { connectRabbitMQ } = require('../shared/utils/rabbitmq');
const { initRedis } = require('../shared/utils/redis');
const { addComment, getCommentsByPost } = require('./controllers/commentController');
const { startCommentWorker } = require('./workers/commentWorker');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

const setup = async () => {
  try {
    await connectDB('commentDB');
    await initRedis();
    await connectRabbitMQ();
    await startCommentWorker();
  } catch (error) {
    console.error('Fatal: Failed to initialize Comment Service:', error);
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

app.post('/', verifyToken, addComment);
app.get('/post/:postId', getCommentsByPost);

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
  console.log(`Comment Service running on port ${PORT}`);
});
