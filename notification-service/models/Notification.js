const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // The recipient of the notification
  type: { type: String, required: true }, // e.g., 'POST_LIKED', 'USER_FOLLOWED'
  actorId: { type: String, required: true },
  actorName: { type: String, required: true },
  entityId: { type: String }, // e.g., postId or commentId
  message: { type: String }, 
  read: { type: Boolean, default: false }
}, { timestamps: true });

notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
