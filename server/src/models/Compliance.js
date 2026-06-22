import mongoose from 'mongoose';

const complianceSchema = new mongoose.Schema({
  recordId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ['audit', 'inspection', 'certification', 'regulatory', 'internal_review'],
    default: 'inspection',
  },
  status: {
    type: String,
    enum: ['compliant', 'non_compliant', 'partial', 'pending', 'expired'],
    default: 'pending',
  },
  standard: String,
  regulation: String,
  score: { type: Number, min: 0, max: 100 },
  findings: [{
    description: String,
    severity: String,
    status: String,
    remediation: String,
  }],
  assetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset' },
  inspector: String,
  inspectionDate: Date,
  expiryDate: Date,
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
}, { timestamps: true });

export default mongoose.models.Compliance || mongoose.model('Compliance', complianceSchema);
