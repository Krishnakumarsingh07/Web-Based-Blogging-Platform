require('dotenv').config({ path: __dirname + '/.env' });

const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { verifyToken } = require('../shared/middleware/auth');
const { addBookmark, removeBookmark, getBookmarks, isPostBookmarked } = require('./controllers/bookmarkController');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

const setup = async () => {
  try {
    await connectDB('bookmarkDB');
  } catch (error) {
    console.error('Fatal: Failed to initialize Bookmark Service:', error);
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

app.post('/', verifyToken, addBookmark);
app.delete('/:postId', verifyToken, removeBookmark);
app.get('/', verifyToken, getBookmarks);
app.get('/:postId/check', verifyToken, isPostBookmarked);

const PORT = process.env.PORT || 3007;
app.listen(PORT, () => {
  console.log(`Bookmark Service running on port ${PORT}`);
});
