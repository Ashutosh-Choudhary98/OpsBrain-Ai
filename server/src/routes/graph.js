import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { getGraphData, searchGraph } from '../services/graphService.js';

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { type } = req.query;
    const graph = await getGraphData(type ? { type } : {});
    res.json(graph);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/search', authenticate, async (req, res) => {
  try {
    const results = await searchGraph(req.query.q || '');
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/stats', authenticate, async (req, res) => {
  try {
    const graph = await getGraphData();
    res.json(graph.stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
