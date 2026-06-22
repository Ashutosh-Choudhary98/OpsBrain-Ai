import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    enum: ['alert', 'maintenance', 'incident', 'compliance', 'insight', 'system'],
    default: 'alert',
  },
  title: String,
  message: String,
  severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
  read: { type: Boolean, default: false },
  link: String,
  metadata: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
