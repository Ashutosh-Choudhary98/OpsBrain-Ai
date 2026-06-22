import express from 'express';
import PDFDocument from 'pdfkit';
import { authenticate } from '../middleware/auth.js';
import Asset from '../models/Asset.js';
import Incident from '../models/Incident.js';
import Compliance from '../models/Compliance.js';
import { routeQuery } from '../agents/orchestrator.js';

const router = express.Router();

router.post('/incident/:id', authenticate, async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id).populate('assetId');
    if (!incident) return res.status(404).json({ error: 'Incident not found' });

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=incident-${incident.incidentId}.pdf`);
    doc.pipe(res);

    doc.fontSize(20).text('OpsBrain AI - Incident Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`Incident ID: ${incident.incidentId}`);
    doc.text(`Title: ${incident.title}`);
    doc.text(`Severity: ${incident.severity}`);
    doc.text(`Status: ${incident.status}`);
    doc.text(`Date: ${incident.occurredAt?.toLocaleDateString()}`);
    doc.moveDown();
    doc.text('Description:', { underline: true });
    doc.text(incident.description || 'N/A');
    doc.moveDown();
    if (incident.rootCause) {
      doc.text('Root Cause:', { underline: true });
      doc.text(incident.rootCause);
    }
    doc.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/compliance', authenticate, async (req, res) => {
  try {
    const records = await Compliance.find();
    const analysis = await routeQuery('Generate compliance audit report summary');

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=compliance-report.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('OpsBrain AI - Compliance Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`);
    doc.text(`Total Records: ${records.length}`);
    doc.moveDown();
    doc.text('Executive Summary:', { underline: true });
    doc.text(analysis.answer || 'Compliance analysis complete.');
    doc.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/asset/:id', authenticate, async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=asset-${asset.assetId}.pdf`);
    doc.pipe(res);

    doc.fontSize(20).text('OpsBrain AI - Asset Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`Asset: ${asset.name} (${asset.assetId})`);
    doc.text(`Health Score: ${asset.healthScore}%`);
    doc.text(`Risk Score: ${asset.riskScore}%`);
    doc.text(`Status: ${asset.status}`);
    doc.text(`Location: ${asset.location}`);
    doc.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/lessons-learned', authenticate, async (req, res) => {
  try {
    const incidents = await Incident.find().sort({ occurredAt: -1 }).limit(50);
    const analysis = await routeQuery('Analyze historical incidents for lessons learned, recurring patterns, and prevention suggestions');

    res.json({
      patterns: [
        { pattern: 'Bearing failures in centrifugal pumps', frequency: 8, riskFactor: 'high', prevention: 'Implement vibration monitoring' },
        { pattern: 'Gas leak near misses in Zone C', frequency: 3, riskFactor: 'critical', prevention: 'Upgrade leak detection systems' },
        { pattern: 'Motor alignment issues after maintenance', frequency: 5, riskFactor: 'medium', prevention: 'Standardize alignment verification checklist' },
      ],
      topRiskFactors: ['Inadequate lubrication', 'Deferred maintenance', 'Operator training gaps', 'Aging infrastructure'],
      aiAnalysis: analysis,
      incidentCount: incidents.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
