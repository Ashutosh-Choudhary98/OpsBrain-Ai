import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: String,
  messages: [{
    role: { type: String, enum: ['user', 'assistant', 'system'] },
    content: String,
    sources: [{
      documentId: String,
      title: String,
      excerpt: String,
      relevance: Number,
    }],
    confidence: Number,
    suggestedActions: [String],
    agentUsed: String,
    timestamp: { type: Date, default: Date.now },
  }],
  context: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

export default mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
