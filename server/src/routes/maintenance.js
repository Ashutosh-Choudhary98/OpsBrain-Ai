import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Maintenance from '../models/Maintenance.js';
import Asset from '../models/Asset.js';

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, priority, type } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (type) filter.type = type;

    const records = await Maintenance.find(filter)
      .populate('assetId', 'name assetId healthScore')
      .sort({ scheduledDate: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/predictive', authenticate, async (req, res) => {
  try {
    const assets = await Asset.find().sort({ failureProbability: -1 });
    const predictions = assets.map(a => ({
      assetId: a.assetId,
      name: a.name,
      healthScore: a.healthScore,
      riskScore: a.riskScore,
      failureProbability: a.failureProbability,
      maintenancePriority: a.maintenancePriority,
      status: a.healthScore >= 80 ? 'green' : a.healthScore >= 60 ? 'yellow' : 'red',
      nextMaintenance: a.nextMaintenance,
      recommendation: a.failureProbability > 0.6
        ? 'Schedule immediate preventive maintenance'
        : a.failureProbability > 0.3
        ? 'Increase monitoring frequency'
        : 'Continue standard maintenance schedule',
    }));
    res.json(predictions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
