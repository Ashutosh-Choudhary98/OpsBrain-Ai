import mongoose from 'mongoose';

const maintenanceSchema = new mongoose.Schema({
  workOrderId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: String,
  type: {
    type: String,
    enum: ['preventive', 'corrective', 'predictive', 'emergency', 'inspection'],
    default: 'preventive',
  },
  status: {
    type: String,
    enum: ['scheduled', 'in_progress', 'completed', 'overdue', 'cancelled'],
    default: 'scheduled',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  assetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset' },
  assetTag: String,
  assignedTo: String,
  scheduledDate: Date,
  completedDate: Date,
  duration: Number,
  cost: Number,
  findings: String,
  partsUsed: [String],
  notes: String,
}, { timestamps: true });

export default mongoose.models.Maintenance || mongoose.model('Maintenance', maintenanceSchema);
