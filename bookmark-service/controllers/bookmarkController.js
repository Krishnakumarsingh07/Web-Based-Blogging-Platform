const Bookmark = require('../models/Bookmark');
const { isValidObjectId } = require('../../shared/utils/validation');

const addBookmark = async (req, res) => {
  try {
    const userId = req.user.id;
    const { postId, postTitle, postAuthorName, postCoverImage } = req.body;

    if (!postId) {
      return res.status(400).json({ message: 'postId is required' });
    }

    // Validate postId format
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }

    let bookmark = await Bookmark.findOne({ userId, postId });
    if (bookmark) {
      return res.status(400).json({ message: 'Post already bookmarked' });
    }

    bookmark = await Bookmark.create({
      userId,
      postId,
      postTitle: postTitle || '',
      postAuthorName: postAuthorName || '',
      postCoverImage: postCoverImage || null
    });

    res.status(201).json(bookmark);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const removeBookmark = async (req, res) => {
  try {
    const userId = req.user.id;
    const { postId } = req.params;

    // Validate postId format
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }

    const bookmark = await Bookmark.findOneAndDelete({ userId, postId });
    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }

    res.json({ message: 'Bookmark removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBookmarks = async (req, res) => {
  try {
    const userId = req.user.id;
    const bookmarks = await Bookmark.find({ userId }).sort({ savedAt: -1 });
    res.json(bookmarks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const isPostBookmarked = async (req, res) => {
  try {
    const userId = req.user.id;
    const { postId } = req.params;

    // Validate postId format
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID format' });
    }

    const bookmark = await Bookmark.findOne({ userId, postId });
    res.json({ isBookmarked: !!bookmark });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addBookmark, removeBookmark, getBookmarks, isPostBookmarked };
