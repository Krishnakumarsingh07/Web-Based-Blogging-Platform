const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { verifyToken } = require('../shared/middleware/auth');
const { connectRabbitMQ } = require('../shared/utils/rabbitmq');
const { initRedis } = require('../shared/utils/redis');
const { addComment, getCommentsByPost } = require('./controllers/commentController');
const { startCommentWorker } = require('./workers/commentWorker');

const app = express();
app.use(express.json());
app.use(cors());

const setup = async () => {
  await connectDB('commentDB');
  await initRedis();
  await connectRabbitMQ();
  await startCommentWorker();
};

setup();

app.post('/', verifyToken, addComment);
app.get('/post/:postId', getCommentsByPost);

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
  console.log(`Comment Service running on port ${PORT}`);
});
