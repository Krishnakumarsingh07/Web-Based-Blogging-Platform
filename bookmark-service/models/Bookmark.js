const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  postId: { type: String, required: true },
  postTitle: { type: String },
  postAuthorName: { type: String },
  postCoverImage: { type: String },
  savedAt: { type: Date, default: Date.now }
}, { timestamps: true });

bookmarkSchema.index({ userId: 1, postId: 1 }, { unique: true });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
