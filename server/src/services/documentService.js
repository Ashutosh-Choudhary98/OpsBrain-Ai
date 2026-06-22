import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import Tesseract from 'tesseract.js';
import { generateText, generateJSON } from './aiService.js';
import { indexDocument } from './vectorService.js';
import { createNode, createRelationship } from './graphService.js';
import Document from '../models/Document.js';

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;

export async function processDocument(documentId) {
  const doc = await Document.findById(documentId);
  if (!doc) throw new Error('Document not found');

  const steps = ['parse', 'ocr', 'chunk', 'embed', 'classify', 'graph'];
  doc.status = 'processing';
  doc.processingSteps = steps.map(s => ({ step: s, status: 'pending' }));
  await doc.save();

  try {
    // Parse
    await updateStep(doc, 'parse', 'in_progress');
    const text = await extractText(doc.filePath, doc.mimeType);
    doc.extractedText = text;
    await updateStep(doc, 'parse', 'completed');

    // OCR for images
    if (doc.mimeType?.startsWith('image/') && !text) {
      await updateStep(doc, 'ocr', 'in_progress');
      const ocrText = await performOCR(doc.filePath);
      doc.extractedText = ocrText;
      await updateStep(doc, 'ocr', 'completed');
    } else {
      await updateStep(doc, 'ocr', 'skipped');
    }

    // Chunk
    await updateStep(doc, 'chunk', 'in_progress');
    const chunks = chunkText(doc.extractedText || doc.title);
    await updateStep(doc, 'chunk', 'completed');

    // Embed & store
    await updateStep(doc, 'embed', 'in_progress');
    const chunkCount = await indexDocument(doc._id.toString(), chunks, {
      title: doc.title,
      category: doc.category,
      documentId: doc._id.toString(),
    });
    doc.chunkCount = chunkCount;
    await updateStep(doc, 'embed', 'completed');

    // Classify
    await updateStep(doc, 'classify', 'in_progress');
    const classification = await classifyDocument(doc.extractedText || doc.title);
    doc.category = classification.category;
    doc.classification = classification;
    doc.metadata = { ...doc.metadata, ...classification.metadata };
    await updateStep(doc, 'classify', 'completed');

    // Knowledge graph
    await updateStep(doc, 'graph', 'in_progress');
    await buildDocumentGraph(doc);
    await updateStep(doc, 'graph', 'completed');

    doc.status = 'indexed';
    await doc.save();
    return doc;
  } catch (error) {
    doc.status = 'failed';
    await doc.save();
    throw error;
  }
}

async function updateStep(doc, step, status) {
  const stepObj = doc.processingSteps.find(s => s.step === step);
  if (stepObj) {
    stepObj.status = status;
    if (status === 'completed') stepObj.completedAt = new Date();
  }
  await doc.save();
}

async function extractText(filePath, mimeType) {
  if (!filePath || !fs.existsSync(filePath)) return '';

  const buffer = fs.readFileSync(filePath);

  switch (mimeType) {
    case 'application/pdf': {
      const data = await pdfParse(buffer);
      return data.text;
    }
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case 'application/msword': {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }
    case 'text/plain':
      return buffer.toString('utf-8');
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.ms-excel': {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      return workbook.SheetNames.map(name => {
        const sheet = workbook.Sheets[name];
        return XLSX.utils.sheet_to_txt(sheet);
      }).join('\n\n');
    }
    default:
      return '';
  }
}

async function performOCR(filePath) {
  try {
    const { data: { text } } = await Tesseract.recognize(filePath, 'eng');
    return text;
  } catch {
    return '';
  }
}

function chunkText(text, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
  if (!text) return [];
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    chunks.push(text.slice(start, start + chunkSize));
    start += chunkSize - overlap;
  }
  return chunks;
}

async function classifyDocument(text) {
  const result = await generateJSON(
    `Classify this industrial document and extract metadata:\n\n${text.slice(0, 3000)}\n\nReturn JSON: { "category": "sop|manual|inspection|incident|compliance|maintenance|engineering|other", "confidence": 0.0-1.0, "metadata": { "keywords": [], "assetTags": [], "department": "" } }`
  );

  return result || {
    category: 'other',
    confidence: 0.5,
    metadata: { keywords: [], assetTags: [], department: 'Operations' },
  };
}

async function buildDocumentGraph(doc) {
  const nodeId = `doc-${doc._id}`;
  await createNode('Document', {
    id: nodeId,
    title: doc.title,
    category: doc.category,
    type: 'document',
  });

  for (const tag of doc.metadata?.assetTags || []) {
    const assetId = `asset-${tag.toLowerCase().replace(/\s+/g, '-')}`;
    await createNode('Asset', { id: assetId, name: tag, type: 'asset' });
    await createRelationship(assetId, nodeId, 'DOCUMENTED_IN');
  }
}

export { chunkText, extractText };
