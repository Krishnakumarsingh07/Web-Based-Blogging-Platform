const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
  postId: { type: String, required: true },
  userId: { type: String, required: true },
  userName: { type: String, required: true }
}, { timestamps: true });

likeSchema.index({ postId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Like', likeSchema);
