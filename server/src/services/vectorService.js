import { ChromaClient } from 'chromadb';
import { v4 as uuidv4 } from 'uuid';
import config from '../config/index.js';
import { generateEmbedding } from './aiService.js';

let chromaClient = null;
let collection = null;
const memoryStore = new Map();

async function getCollection() {
  if (collection) return collection;

  try {
    chromaClient = new ChromaClient({ path: config.chroma.url });
    collection = await chromaClient.getOrCreateCollection({
      name: config.chroma.collection,
      metadata: { description: 'OpsBrain document embeddings' },
    });
    console.log('✅ ChromaDB connected');
    return collection;
  } catch (error) {
    console.warn('⚠️ ChromaDB unavailable, using in-memory vector store');
    return null;
  }
}

export async function indexDocument(documentId, chunks, metadata = {}) {
  const col = await getCollection();
  const ids = [];
  const embeddings = [];
  const documents = [];
  const metadatas = [];

  for (let i = 0; i < chunks.length; i++) {
    const id = `${documentId}_chunk_${i}`;
    const embedding = await generateEmbedding(chunks[i]);
    ids.push(id);
    embeddings.push(embedding);
    documents.push(chunks[i]);
    metadatas.push({ ...metadata, documentId, chunkIndex: i });
  }

  if (col) {
    await col.add({ ids, embeddings, documents, metadatas });
  } else {
    ids.forEach((id, i) => {
      memoryStore.set(id, { embedding: embeddings[i], document: documents[i], metadata: metadatas[i] });
    });
  }

  return chunks.length;
}

export async function semanticSearch(query, limit = 10) {
  const col = await getCollection();
  const queryEmbedding = await generateEmbedding(query);

  if (col) {
    try {
      const results = await col.query({
        queryEmbeddings: [queryEmbedding],
        nResults: limit,
      });
      return formatChromaResults(results);
    } catch (error) {
      console.error('ChromaDB search error:', error.message);
    }
  }

  return memorySearch(queryEmbedding, limit);
}

function formatChromaResults(results) {
  const items = [];
  if (!results.documents?.[0]) return items;

  for (let i = 0; i < results.documents[0].length; i++) {
    items.push({
      content: results.documents[0][i],
      metadata: results.metadatas?.[0]?.[i] || {},
      distance: results.distances?.[0]?.[i] || 0,
      relevance: 1 - (results.distances?.[0]?.[i] || 0),
    });
  }
  return items;
}

function memorySearch(queryEmbedding, limit) {
  const results = [];
  for (const [id, data] of memoryStore) {
    const similarity = cosineSimilarity(queryEmbedding, data.embedding);
    results.push({
      content: data.document,
      metadata: data.metadata,
      relevance: similarity,
      distance: 1 - similarity,
    });
  }
  return results.sort((a, b) => b.relevance - a.relevance).slice(0, limit);
}

function cosineSimilarity(a, b) {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) || 1);
}

export async function hybridSearch(query, documents, limit = 10) {
  const semanticResults = await semanticSearch(query, limit);
  const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);

  const keywordResults = documents
    .filter(doc => {
      const text = `${doc.title} ${doc.extractedText || ''} ${doc.metadata?.keywords?.join(' ') || ''}`.toLowerCase();
      return keywords.some(kw => text.includes(kw));
    })
    .map(doc => ({
      content: doc.extractedText?.slice(0, 500) || doc.title,
      metadata: { documentId: doc._id.toString(), title: doc.title, category: doc.category },
      relevance: keywords.filter(kw => `${doc.title} ${doc.extractedText || ''}`.toLowerCase().includes(kw)).length / keywords.length,
    }));

  const combined = new Map();
  [...semanticResults, ...keywordResults].forEach(r => {
    const key = r.metadata?.documentId || r.content?.slice(0, 50);
    const existing = combined.get(key);
    if (!existing || r.relevance > existing.relevance) {
      combined.set(key, r);
    }
  });

  return Array.from(combined.values())
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, limit);
}

export async function deleteDocumentVectors(documentId) {
  const col = await getCollection();
  if (col) {
    try {
      const all = await col.get({ where: { documentId } });
      if (all.ids?.length) await col.delete({ ids: all.ids });
    } catch (error) {
      console.error('ChromaDB delete error:', error.message);
    }
  }
  for (const key of memoryStore.keys()) {
    if (key.startsWith(documentId)) memoryStore.delete(key);
  }
}
