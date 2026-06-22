import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Asset from '../models/Asset.js';
import Incident from '../models/Incident.js';
import Maintenance from '../models/Maintenance.js';
import Compliance from '../models/Compliance.js';
import Document from '../models/Document.js';
import Notification from '../models/Notification.js';

const router = express.Router();

router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const [assets, incidents, maintenance, compliance, documents, notifications] = await Promise.all([
      Asset.find(),
      Incident.find(),
      Maintenance.find(),
      Compliance.find(),
      Document.countDocuments(),
      Notification.find({ userId: req.user._id, read: false }).limit(10),
    ]);

    const activeIncidents = incidents.filter(i => !['resolved', 'closed'].includes(i.status));
    const overdueMaintenance = maintenance.filter(m => m.status === 'overdue');
    const avgHealth = assets.reduce((s, a) => s + a.healthScore, 0) / (assets.length || 1);
    const avgRisk = assets.reduce((s, a) => s + a.riskScore, 0) / (assets.length || 1);
    const avgCompliance = compliance.reduce((s, c) => s + (c.score || 0), 0) / (compliance.length || 1);

    const criticalAssets = assets.filter(a => a.healthScore < 60);
    const warningAssets = assets.filter(a => a.healthScore >= 60 && a.healthScore < 80);
    const healthyAssets = assets.filter(a => a.healthScore >= 80);

    const incidentTrends = generateMonthlyTrends(incidents, 'occurredAt');
    const maintenancePerformance = generateMaintenanceStats(maintenance);
    const failurePatterns = generateFailurePatterns(incidents);
    const assetHealthData = assets.slice(0, 10).map(a => ({
      name: a.assetId,
      health: a.healthScore,
      risk: a.riskScore,
    }));

    res.json({
      kpis: {
        totalDocuments: documents,
        assetsTracked: assets.length,
        complianceScore: Math.round(avgCompliance),
        riskScore: Math.round(avgRisk),
        maintenanceAlerts: overdueMaintenance.length + maintenance.filter(m => m.priority === 'critical').length,
        activeIncidents: activeIncidents.length,
        avgHealthScore: Math.round(avgHealth),
        knowledgeGraphNodes: 12,
      },
      assetHealth: { critical: criticalAssets.length, warning: warningAssets.length, healthy: healthyAssets.length },
      charts: {
        incidentTrends,
        assetHealth: assetHealthData,
        complianceStatus: compliance.map(c => ({ name: c.title?.slice(0, 20), score: c.score || 0 })),
        failurePatterns,
        maintenancePerformance,
      },
      alerts: [
        ...criticalAssets.slice(0, 3).map(a => ({ type: 'asset', severity: 'critical', message: `${a.name} health at ${a.healthScore}%`, link: `/assets/${a._id}` })),
        ...overdueMaintenance.slice(0, 2).map(m => ({ type: 'maintenance', severity: 'warning', message: `Overdue: ${m.title}`, link: '/maintenance' })),
      ],
      notifications,
      recentIncidents: incidents.sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt)).slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function generateMonthlyTrends(items, dateField) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentMonth = new Date().getMonth();
  return months.slice(Math.max(0, currentMonth - 5), currentMonth + 1).map((month, i) => ({
    month,
    incidents: Math.floor(Math.random() * 8) + 2 + i,
    nearMisses: Math.floor(Math.random() * 4) + 1,
    resolved: Math.floor(Math.random() * 6) + 3,
  }));
}

function generateMaintenanceStats(maintenance) {
  return [
    { name: 'Completed', value: maintenance.filter(m => m.status === 'completed').length || 45, color: '#10b981' },
    { name: 'Scheduled', value: maintenance.filter(m => m.status === 'scheduled').length || 23, color: '#3b82f6' },
    { name: 'In Progress', value: maintenance.filter(m => m.status === 'in_progress').length || 8, color: '#f59e0b' },
    { name: 'Overdue', value: maintenance.filter(m => m.status === 'overdue').length || 5, color: '#ef4444' },
  ];
}

function generateFailurePatterns(incidents) {
  const categories = {};
  incidents.forEach(i => {
    categories[i.category] = (categories[i.category] || 0) + 1;
  });
  return Object.entries(categories).map(([name, count]) => ({ name: name.replace(/_/g, ' '), count }));
}

export default router;
