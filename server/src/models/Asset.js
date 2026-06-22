import mongoose from 'mongoose';

const assetSchema = new mongoose.Schema({
  assetId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['pump', 'compressor', 'valve', 'motor', 'turbine', 'heat_exchanger', 'tank', 'conveyor', 'other'],
    default: 'other',
  },
  location: String,
  zone: String,
  manufacturer: String,
  model: String,
  installDate: Date,
  status: {
    type: String,
    enum: ['operational', 'maintenance', 'offline', 'decommissioned'],
    default: 'operational',
  },
  healthScore: { type: Number, default: 85, min: 0, max: 100 },
  riskScore: { type: Number, default: 15, min: 0, max: 100 },
  failureProbability: { type: Number, default: 0.1, min: 0, max: 1 },
  maintenancePriority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'low',
  },
  lastMaintenance: Date,
  nextMaintenance: Date,
  specifications: mongoose.Schema.Types.Mixed,
  relatedDocuments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Document' }],
  relatedSOPs: [String],
}, { timestamps: true });

export default mongoose.models.Asset || mongoose.model('Asset', assetSchema);
