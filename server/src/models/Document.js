import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  filename: String,
  originalName: String,
  mimeType: String,
  filePath: String,
  fileSize: Number,
  category: {
    type: String,
    enum: ['sop', 'manual', 'inspection', 'incident', 'compliance', 'maintenance', 'engineering', 'other'],
    default: 'other',
  },
  extractedText: String,
  metadata: {
    author: String,
    department: String,
    assetTags: [String],
    keywords: [String],
    pageCount: Number,
    language: String,
  },
  classification: {
    type: { type: String },
    confidence: Number,
  },
  version: { type: Number, default: 1 },
  previousVersions: [{ version: Number, filePath: String, uploadedAt: Date }],
  status: {
    type: String,
    enum: ['uploading', 'processing', 'indexed', 'failed'],
    default: 'uploading',
  },
  processingSteps: [{
    step: String,
    status: String,
    completedAt: Date,
  }],
  chunkCount: Number,
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assetIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Asset' }],
}, { timestamps: true });

export default mongoose.models.Document || mongoose.model('Document', documentSchema);
