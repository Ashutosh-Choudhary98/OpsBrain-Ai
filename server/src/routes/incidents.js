import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { routeQuery } from '../agents/orchestrator.js';
import Incident from '../models/Incident.js';

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, severity, category } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (category) filter.category = category;

    const incidents = await Incident.find(filter)
      .populate('assetId', 'name assetId type')
      .sort({ occurredAt: -1 });
    res.json(incidents);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id).populate('assetId');
    if (!incident) return res.status(404).json({ error: 'Incident not found' });
    res.json(incident);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const incident = await Incident.create(req.body);
    res.status(201).json(incident);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/analyze', authenticate, async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found' });

    const analysis = await routeQuery(`Analyze incident: ${incident.title}. ${incident.description}`);
    incident.aiAnalysis = {
      summary: analysis.answer,
      predictedSeverity: incident.severity,
      relatedIncidents: analysis.rcaData?.similarIncidents || [],
      suggestedActions: analysis.suggestedActions,
    };
    await incident.save();
    res.json({ incident, analysis });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/rca', authenticate, async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found' });

    const rca = await routeQuery(`Root cause analysis for incident ${incident.incidentId}: ${incident.title}. Description: ${incident.description}`);
    res.json(rca);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
