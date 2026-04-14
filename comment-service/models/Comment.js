const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  postId: { type: String, required: true },
  authorId: { type: String, required: true },
  authorName: { type: String, required: true },
  content: { type: String, required: true },
  parentCommentId: { type: String, default: null } // Optional, for nested replies
}, { timestamps: true });

commentSchema.index({ postId: 1 });

module.exports = mongoose.model('Comment', commentSchema);
