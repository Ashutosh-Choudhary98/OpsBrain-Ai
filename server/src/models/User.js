import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['admin', 'manager', 'engineer', 'auditor'],
    default: 'engineer',
  },
  department: String,
  avatar: String,
  lastLogin: Date,
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);
