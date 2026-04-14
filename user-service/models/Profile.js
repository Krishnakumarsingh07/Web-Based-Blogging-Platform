const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true }, // References AuthDB User._id
  email: { type: String, required: true },
  username: { type: String, required: true },
  bio: { type: String, default: '' },
  avatar: { type: String, default: '' }, // DiceBear avatar URL or custom image
  followers: [{ type: String }], // Array of User IDs
  following: [{ type: String }],
  postsCount: { type: Number, default: 0 },
  bookmarksCount: { type: Number, default: 0 },
  role: { type: String, enum: ['Reader', 'Author'], default: 'Reader' }
}, { timestamps: true });

module.exports = mongoose.model('Profile', profileSchema);
