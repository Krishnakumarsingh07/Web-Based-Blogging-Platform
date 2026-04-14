require('dotenv').config({ path: __dirname + '/.env' });

const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { verifyToken } = require('../shared/middleware/auth');
const { addBookmark, removeBookmark, getBookmarks, isPostBookmarked } = require('./controllers/bookmarkController');

const app = express();
app.use(express.json());
app.use(cors());

connectDB('bookmarkDB');

app.post('/', verifyToken, addBookmark);
app.delete('/:postId', verifyToken, removeBookmark);
app.get('/', verifyToken, getBookmarks);
app.get('/:postId/check', verifyToken, isPostBookmarked);

const PORT = process.env.PORT || 3007;
app.listen(PORT, () => {
  console.log(`Bookmark Service running on port ${PORT}`);
});
