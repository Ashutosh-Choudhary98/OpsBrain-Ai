import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { routeQuery } from '../agents/orchestrator.js';
import { semanticSearch, hybridSearch } from '../services/vectorService.js';
import { searchGraph } from '../services/graphService.js';
import Conversation from '../models/Conversation.js';
import Document from '../models/Document.js';

const router = express.Router();

router.post('/chat', authenticate, async (req, res) => {
  try {
    const { message, conversationId } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    let conversation;
    if (conversationId) {
      conversation = await Conversation.findById(conversationId);
    }
    if (!conversation) {
      conversation = await Conversation.create({
        userId: req.user._id,
        title: message.slice(0, 50),
        messages: [],
      });
    }

    conversation.messages.push({ role: 'user', content: message });

    const context = conversation.messages.slice(-6).map(m => `${m.role}: ${m.content}`).join('\n');
    const result = await routeQuery(message, { history: context });

    const assistantMsg = {
      role: 'assistant',
      content: result.answer,
      sources: result.sources,
      confidence: result.confidence,
      suggestedActions: result.suggestedActions,
      agentUsed: result.agentUsed,
    };

    conversation.messages.push(assistantMsg);
    await conversation.save();

    res.json({
      conversationId: conversation._id,
      ...result,
      message: result.answer,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/conversations', authenticate, async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .select('title messages updatedAt createdAt');
    res.json(conversations.map(c => ({
      id: c._id,
      title: c.title,
      lastMessage: c.messages[c.messages.length - 1]?.content?.slice(0, 100),
      messageCount: c.messages.length,
      updatedAt: c.updatedAt,
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/conversations/:id', authenticate, async (req, res) => {
  try {
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.user._id });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json(conversation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/search', authenticate, async (req, res) => {
  try {
    const { query, type = 'hybrid' } = req.body;
    let results;

    switch (type) {
      case 'semantic':
        results = await semanticSearch(query, 15);
        break;
      case 'graph':
        results = await searchGraph(query);
        break;
      case 'keyword': {
        const docs = await Document.find({
          $or: [
            { title: { $regex: query, $options: 'i' } },
            { extractedText: { $regex: query, $options: 'i' } },
          ],
        }).limit(15);
        results = docs.map(d => ({ title: d.title, content: d.extractedText?.slice(0, 300), metadata: { documentId: d._id, category: d.category } }));
        break;
      }
      default: {
        const docs = await Document.find({ status: 'indexed' });
        results = await hybridSearch(query, docs, 15);
      }
    }

    res.json({ results, query, type });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/executive-brief', authenticate, async (req, res) => {
  try {
    const result = await routeQuery('Generate comprehensive executive brief with problem summary, risks, insights, and recommendations');
    res.json({
      brief: result.executiveBrief || result,
      generatedAt: new Date(),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
