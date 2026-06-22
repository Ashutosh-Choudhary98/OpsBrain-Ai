import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/database.js';
import { initNeo4j } from './services/graphService.js';
import config from './config/index.js';

import authRoutes from './routes/auth.js';
import documentRoutes from './routes/documents.js';
import aiRoutes from './routes/ai.js';
import graphRoutes from './routes/graph.js';
import dashboardRoutes from './routes/dashboard.js';
import assetRoutes from './routes/assets.js';
import incidentRoutes from './routes/incidents.js';
import maintenanceRoutes from './routes/maintenance.js';
import complianceRoutes from './routes/compliance.js';
import reportRoutes from './routes/reports.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/graph', graphRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/compliance', complianceRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'OpsBrain AI',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await connectDB();
  await initNeo4j();

  app.listen(config.port, () => {
    console.log(`\n🧠 OpsBrain AI Server running on port ${config.port}`);
    console.log(`📊 API: http://localhost:${config.port}/api`);
    console.log(`🔑 AI Enabled: ${config.gemini.apiKey && config.gemini.apiKey !== 'your-gemini-api-key-here' ? 'Yes' : 'Demo Mode'}\n`);
  });
}

start();
