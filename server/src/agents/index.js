import { routeQuery } from './orchestrator.js';
import { processDocument } from '../services/documentService.js';
import { semanticSearch, hybridSearch } from '../services/vectorService.js';
import Document from '../models/Document.js';

export const documentAgent = {
  name: 'Document Intelligence Agent',
  async process(documentId) {
    return processDocument(documentId);
  },
  async search(query) {
    const docs = await Document.find({ status: 'indexed' });
    return hybridSearch(query, docs, 10);
  },
  async classify(text) {
    return routeQuery(`Classify this document: ${text.slice(0, 500)}`);
  },
};

export const knowledgeGraphAgent = {
  name: 'Knowledge Graph Agent',
  async query(question) {
    return routeQuery(question, { agent: 'knowledgeGraph' });
  },
};

export const complianceAgent = {
  name: 'Compliance Agent',
  async analyze(scope = 'all') {
    return routeQuery(`Analyze compliance status for ${scope}`);
  },
};

export const rootCauseAgent = {
  name: 'Root Cause Agent',
  async analyze(incidentDescription) {
    return routeQuery(`Root cause analysis: ${incidentDescription}`);
  },
};

export const maintenanceAgent = {
  name: 'Maintenance Agent',
  async predict(assetId) {
    return routeQuery(`Predictive maintenance analysis for asset ${assetId}`);
  },
};

export const incidentAgent = {
  name: 'Incident Intelligence Agent',
  async summarize(timeframe = 'month') {
    return routeQuery(`Summarize safety incidents for the past ${timeframe}`);
  },
};

export const executiveAgent = {
  name: 'Executive Summary Agent',
  async generateBrief() {
    return routeQuery('Generate executive brief with top risks, insights, and recommendations');
  },
};
