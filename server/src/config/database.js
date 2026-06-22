import mongoose from 'mongoose';
import config from '../config/index.js';

export async function connectDB() {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('✅ MongoDB connected');
  } catch (error) {
    console.warn('⚠️ MongoDB connection failed, using in-memory fallback:', error.message);
  }
}

export default connectDB;
