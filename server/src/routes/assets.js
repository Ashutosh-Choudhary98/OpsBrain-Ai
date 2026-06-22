import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Asset from '../models/Asset.js';
import Maintenance from '../models/Maintenance.js';
import Incident from '../models/Incident.js';
import Document from '../models/Document.js';

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, type, zone, sort = 'healthScore' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (zone) filter.zone = zone;

    const assets = await Asset.find(filter).sort({ [sort]: sort === 'healthScore' ? 1 : -1 });
    res.json(assets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/heatmap', authenticate, async (req, res) => {
  try {
    const assets = await Asset.find();
    const heatmap = assets.map(a => ({
      id: a._id,
      assetId: a.assetId,
      name: a.name,
      zone: a.zone,
      healthScore: a.healthScore,
      riskScore: a.riskScore,
      status: a.healthScore >= 80 ? 'green' : a.healthScore >= 60 ? 'yellow' : 'red',
      failureProbability: a.failureProbability,
    }));
    res.json(heatmap);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    const [maintenance, incidents, documents] = await Promise.all([
      Maintenance.find({ assetId: asset._id }).sort({ scheduledDate: -1 }).limit(10),
      Incident.find({ assetId: asset._id }).sort({ occurredAt: -1 }).limit(10),
      Document.find({ 'metadata.assetTags': asset.assetId }),
    ]);

    res.json({
      asset,
      maintenance,
      incidents,
      documents,
      recommendations: generateRecommendations(asset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function generateRecommendations(asset) {
  const recs = [];
  if (asset.healthScore < 60) recs.push({ priority: 'critical', action: 'Schedule immediate inspection', reason: 'Health score below threshold' });
  if (asset.failureProbability > 0.5) recs.push({ priority: 'high', action: 'Deploy predictive monitoring sensors', reason: 'Elevated failure probability' });
  if (asset.maintenancePriority === 'critical') recs.push({ priority: 'critical', action: 'Execute emergency maintenance protocol', reason: 'Critical maintenance priority' });
  if (recs.length === 0) recs.push({ priority: 'low', action: 'Continue standard monitoring', reason: 'Asset within normal parameters' });
  return recs;
}

export default router;
