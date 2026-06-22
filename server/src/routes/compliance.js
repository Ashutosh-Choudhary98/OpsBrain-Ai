import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { routeQuery } from '../agents/orchestrator.js';
import Compliance from '../models/Compliance.js';

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const records = await Compliance.find().populate('assetId', 'name assetId').sort({ inspectionDate: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/analysis', authenticate, async (req, res) => {
  try {
    const analysis = await routeQuery('Analyze overall compliance status, violations, and recommendations');
    const records = await Compliance.find();
    const avgScore = records.reduce((s, r) => s + (r.score || 0), 0) / (records.length || 1);
    const violations = records.flatMap(r => (r.findings || []).filter(f => f.severity === 'high'));

    res.json({
      score: Math.round(avgScore),
      totalRecords: records.length,
      violations: violations.length,
      analysis,
      categories: {
        compliant: records.filter(r => r.status === 'compliant').length,
        nonCompliant: records.filter(r => r.status === 'non_compliant').length,
        partial: records.filter(r => r.status === 'partial').length,
        pending: records.filter(r => r.status === 'pending').length,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
