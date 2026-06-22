import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema({
  incidentId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: String,
  category: {
    type: String,
    enum: ['safety', 'equipment_failure', 'environmental', 'process', 'near_miss', 'security', 'other'],
    default: 'equipment_failure',
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  status: {
    type: String,
    enum: ['open', 'investigating', 'resolved', 'closed'],
    default: 'open',
  },
  assetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset' },
  assetTag: String,
  location: String,
  reportedBy: String,
  assignedTo: String,
  occurredAt: { type: Date, default: Date.now },
  resolvedAt: Date,
  rootCause: String,
  correctiveActions: [String],
  preventiveActions: [String],
  relatedDocuments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Document' }],
  aiAnalysis: {
    summary: String,
    predictedSeverity: String,
    relatedIncidents: [String],
    suggestedActions: [String],
  },
  timeline: [{
    event: String,
    timestamp: Date,
    actor: String,
  }],
}, { timestamps: true });

export default mongoose.models.Incident || mongoose.model('Incident', incidentSchema);
