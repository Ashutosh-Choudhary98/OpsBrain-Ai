import express from 'express';
import { upload } from '../middleware/upload.js';
import { authenticate } from '../middleware/auth.js';
import { processDocument } from '../services/documentService.js';
import { deleteDocumentVectors } from '../services/vectorService.js';
import Document from '../models/Document.js';

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { category, status, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search) filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { 'metadata.keywords': { $regex: search, $options: 'i' } },
    ];

    const docs = await Document.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('uploadedBy', 'name email');

    const total = await Document.countDocuments(filter);
    res.json({ documents: docs, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id).populate('uploadedBy', 'name');
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json(doc);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/upload', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const doc = await Document.create({
      title: req.body.title || req.file.originalname,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      filePath: req.file.path,
      fileSize: req.file.size,
      category: req.body.category || 'other',
      uploadedBy: req.user._id,
      status: 'uploading',
    });

    processDocument(doc._id).catch(err => console.error('Processing error:', err.message));

    res.status(201).json(doc);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const doc = await Document.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    await deleteDocumentVectors(doc._id.toString());
    res.json({ message: 'Document deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/reprocess', authenticate, async (req, res) => {
  try {
    const doc = await processDocument(req.params.id);
    res.json(doc);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
