const express = require('express');
require('dotenv').config({ path: __dirname + '/.env' });
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { verifyToken } = require('../shared/middleware/auth');
const { connectRabbitMQ } = require('../shared/utils/rabbitmq');
const { getProfile, setupProfile, followUser, getMyProfile, createProfileIfNotExists, getUsersList, getFollowingProfiles } = require('./controllers/userController');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

app.use((req, res, next) => {
  console.log(`[User Service] ${req.method} ${req.url}`);
  next();
});

const setup = async () => {
  try {
    await connectDB('userDB');
    await connectRabbitMQ();
  } catch (error) {
    console.error('Fatal: Failed to initialize User Service:', error);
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

app.get('/me', verifyToken, getMyProfile);
app.post('/create-profile', verifyToken, createProfileIfNotExists);
app.get('/following', verifyToken, getFollowingProfiles);
app.get('/list/all', getUsersList);
app.get('/:userId', getProfile);
app.post('/setup', verifyToken, setupProfile);
app.post('/:userId/follow', verifyToken, followUser);

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`User Service running on port ${PORT}`);
});
