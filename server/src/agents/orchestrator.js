import { generateText, generateJSON } from '../services/aiService.js';
import { semanticSearch, hybridSearch } from '../services/vectorService.js';
import { getGraphData, searchGraph } from '../services/graphService.js';
import Document from '../models/Document.js';
import Asset from '../models/Asset.js';
import Incident from '../models/Incident.js';
import Maintenance from '../models/Maintenance.js';
import Compliance from '../models/Compliance.js';

const AGENTS = {
  document: { name: 'Document Intelligence Agent', icon: '📄' },
  knowledgeGraph: { name: 'Knowledge Graph Agent', icon: '🔗' },
  compliance: { name: 'Compliance Agent', icon: '✅' },
  rootCause: { name: 'Root Cause Agent', icon: '🔍' },
  maintenance: { name: 'Maintenance Agent', icon: '🔧' },
  incident: { name: 'Incident Intelligence Agent', icon: '⚠️' },
  executive: { name: 'Executive Summary Agent', icon: '📊' },
};

export async function routeQuery(query, context = {}) {
  const intent = await classifyIntent(query);
  const agent = AGENTS[intent] || AGENTS.document;

  const handler = {
    document: handleDocumentQuery,
    knowledgeGraph: handleGraphQuery,
    compliance: handleComplianceQuery,
    rootCause: handleRCAQuery,
    maintenance: handleMaintenanceQuery,
    incident: handleIncidentQuery,
    executive: handleExecutiveQuery,
  }[intent] || handleDocumentQuery;

  const result = await handler(query, context);
  return { ...result, agentUsed: agent.name, agentIcon: agent.icon };
}

async function classifyIntent(query) {
  const lower = query.toLowerCase();
  if (/root cause|rca|why did|failure cause|what caused/.test(lower)) return 'rootCause';
  if (/compliance|audit|regulation|violation|inspection score/.test(lower)) return 'compliance';
  if (/maintenance|work order|repair|service history|pm schedule/.test(lower)) return 'maintenance';
  if (/incident|accident|near miss|safety event/.test(lower)) return 'incident';
  if (/graph|relationship|connected|linked to/.test(lower)) return 'knowledgeGraph';
  if (/executive|summary|brief|overview|top risk|dashboard/.test(lower)) return 'executive';
  return 'document';
}

async function handleDocumentQuery(query, context) {
  const searchResults = await semanticSearch(query, 8);
  const docs = await Document.find({ status: 'indexed' }).limit(50);
  const hybrid = await hybridSearch(query, docs, 8);

  const contextText = [...searchResults, ...hybrid]
    .slice(0, 5)
    .map(r => `[${r.metadata?.title || 'Document'}]: ${r.content}`)
    .join('\n\n');

  const answer = await generateText(
    `Answer this industrial operations question using the provided context. Include specific details and cite sources.\n\nQuestion: ${query}\n\nContext:\n${contextText}`,
    'You are OpsBrain AI Document Intelligence Agent. Provide precise, actionable answers with source references.'
  );

  const sources = [...searchResults, ...hybrid]
    .slice(0, 5)
    .map(r => ({
      title: r.metadata?.title || 'Industrial Document',
      excerpt: r.content?.slice(0, 200),
      relevance: r.relevance || 0.8,
      documentId: r.metadata?.documentId,
    }));

  return {
    answer,
    confidence: sources.length > 0 ? Math.min(0.95, 0.7 + sources[0].relevance * 0.25) : 0.6,
    sources,
    suggestedActions: generateSuggestedActions(query),
    relatedDocuments: sources.map(s => s.title),
  };
}

async function handleGraphQuery(query) {
  const graphResults = await searchGraph(query);
  const graph = await getGraphData();

  const answer = await generateText(
    `Explain the knowledge graph relationships for: "${query}"\n\nFound ${graphResults.nodes.length} related nodes and ${graphResults.edges.length} relationships.\n\nNodes: ${graphResults.nodes.map(n => n.label).join(', ')}\n\nTotal graph: ${graph.stats.nodeCount} nodes, ${graph.stats.edgeCount} edges.`,
    'You are the Knowledge Graph Agent. Explain entity relationships clearly.'
  );

  return {
    answer,
    confidence: 0.85,
    sources: graphResults.nodes.slice(0, 3).map(n => ({ title: n.label, excerpt: `Type: ${n.type}`, relevance: 0.9 })),
    graphData: graphResults,
    suggestedActions: ['Explore connected assets', 'View incident chain', 'Check related SOPs'],
  };
}

async function handleComplianceQuery(query) {
  const records = await Compliance.find().sort({ inspectionDate: -1 }).limit(20);
  const avgScore = records.reduce((s, r) => s + (r.score || 0), 0) / (records.length || 1);
  const violations = records.flatMap(r => r.findings?.filter(f => f.severity === 'high') || []);

  const analysis = await generateJSON(
    `Analyze compliance status for query: "${query}"\n\nRecords: ${records.length}, Avg Score: ${avgScore.toFixed(1)}, High violations: ${violations.length}\n\nViolations: ${JSON.stringify(violations.slice(0, 5))}`
  ) || { score: avgScore, violations: violations.slice(0, 3), recommendations: ['Schedule overdue inspections', 'Update expired certifications'] };

  return {
    answer: `Compliance analysis complete. Overall score: ${analysis.score?.toFixed?.(0) || avgScore.toFixed(0)}%. ${violations.length} high-severity findings require attention.`,
    confidence: 0.88,
    sources: records.slice(0, 3).map(r => ({ title: r.title, excerpt: `Score: ${r.score}%`, relevance: 0.85 })),
    complianceData: analysis,
    suggestedActions: analysis.recommendations || [],
  };
}

async function handleRCAQuery(query) {
  const incidents = await Incident.find().sort({ occurredAt: -1 }).limit(10);
  const searchResults = await semanticSearch(query, 5);

  const analysis = await generateJSON(
    `Perform root cause analysis for: "${query}"\n\nRecent incidents: ${JSON.stringify(incidents.slice(0, 3).map(i => ({ id: i.incidentId, title: i.title, category: i.category })))}\n\nDocument context: ${searchResults.map(r => r.content?.slice(0, 200)).join('\n')}`,
    'You are the Root Cause Analysis Agent. Return JSON with rootCauses[], similarIncidents[], recommendedActions[], summary.'
  );

  const parsed = typeof analysis === 'string' ? JSON.parse(analysis) : analysis;

  return {
    answer: parsed?.summary || 'Root cause analysis identified multiple contributing factors based on historical data and maintenance records.',
    confidence: 0.84,
    sources: searchResults.slice(0, 3).map(r => ({ title: r.metadata?.title || 'Maintenance Record', excerpt: r.content?.slice(0, 150), relevance: r.relevance })),
    rcaData: parsed,
    suggestedActions: parsed?.recommendedActions || ['Review maintenance history', 'Inspect related equipment', 'Update preventive maintenance schedule'],
  };
}

async function handleMaintenanceQuery(query) {
  const assets = await Asset.find().sort({ healthScore: 1 }).limit(10);
  const maintenance = await Maintenance.find().sort({ scheduledDate: -1 }).limit(10);
  const searchResults = await semanticSearch(query, 5);

  const answer = await generateText(
    `Answer maintenance question: "${query}"\n\nCritical assets: ${assets.slice(0, 3).map(a => `${a.name} (health: ${a.healthScore}%)`).join(', ')}\n\nRecent work orders: ${maintenance.slice(0, 3).map(m => m.title).join(', ')}\n\nContext: ${searchResults.map(r => r.content?.slice(0, 150)).join('\n')}`,
    'You are the Maintenance Intelligence Agent.'
  );

  return {
    answer,
    confidence: 0.86,
    sources: maintenance.slice(0, 3).map(m => ({ title: m.title, excerpt: m.description?.slice(0, 100), relevance: 0.8 })),
    maintenanceData: { assets: assets.slice(0, 5), workOrders: maintenance.slice(0, 5) },
    suggestedActions: ['Schedule preventive maintenance', 'Review overdue work orders', 'Update asset health monitoring'],
  };
}

async function handleIncidentQuery(query) {
  const incidents = await Incident.find().sort({ occurredAt: -1 }).limit(15);
  const filtered = incidents.filter(i =>
    i.title.toLowerCase().includes(query.toLowerCase().split(' ')[0]) ||
    i.category.includes(query.toLowerCase())
  );

  const answer = await generateText(
    `Summarize incident intelligence for: "${query}"\n\nTotal incidents: ${incidents.length}\nActive: ${incidents.filter(i => i.status !== 'closed').length}\n\nRecent: ${incidents.slice(0, 5).map(i => `${i.incidentId}: ${i.title} (${i.severity})`).join('\n')}`,
    'You are the Incident Intelligence Agent.'
  );

  return {
    answer,
    confidence: 0.87,
    sources: (filtered.length ? filtered : incidents).slice(0, 3).map(i => ({
      title: i.title,
      excerpt: i.description?.slice(0, 150),
      relevance: 0.85,
    })),
    incidentData: incidents.slice(0, 10),
    suggestedActions: ['Review open incidents', 'Conduct trend analysis', 'Update incident response procedures'],
  };
}

async function handleExecutiveQuery(query) {
  const [assets, incidents, compliance, docs] = await Promise.all([
    Asset.find(),
    Incident.find({ status: { $ne: 'closed' } }),
    Compliance.find(),
    Document.countDocuments(),
  ]);

  const criticalAssets = assets.filter(a => a.healthScore < 60);
  const avgCompliance = compliance.reduce((s, c) => s + (c.score || 0), 0) / (compliance.length || 1);

  const brief = await generateJSON(
    `Generate executive brief for: "${query}"\n\nAssets: ${assets.length}, Critical: ${criticalAssets.length}\nOpen Incidents: ${incidents.length}\nCompliance Score: ${avgCompliance.toFixed(0)}%\nDocuments: ${docs}`
  );

  return {
    answer: brief?.problemSummary || `Executive overview: ${assets.length} assets tracked, ${criticalAssets.length} require immediate attention, compliance at ${avgCompliance.toFixed(0)}%.`,
    confidence: 0.91,
    sources: [],
    executiveBrief: brief,
    suggestedActions: brief?.recommendations || ['Review critical assets', 'Address compliance gaps', 'Deploy predictive maintenance'],
  };
}

function generateSuggestedActions(query) {
  const lower = query.toLowerCase();
  if (lower.includes('pump')) return ['Review pump maintenance SOPs', 'Check vibration monitoring data', 'Schedule bearing inspection'];
  if (lower.includes('sop')) return ['View full SOP document', 'Check compliance status', 'Verify training records'];
  if (lower.includes('safety')) return ['Review safety incidents', 'Update emergency procedures', 'Schedule safety audit'];
  return ['Explore knowledge graph', 'View related documents', 'Run root cause analysis'];
}

export async function runMultiAgentAnalysis(task, data) {
  const results = {};
  const agents = Object.keys(AGENTS);

  for (const agentKey of agents) {
    try {
      const result = await routeQuery(`${task} [${agentKey} perspective]`, data);
      results[agentKey] = { agent: AGENTS[agentKey].name, ...result };
    } catch (error) {
      results[agentKey] = { agent: AGENTS[agentKey].name, error: error.message };
    }
  }

  return results;
}

export { AGENTS };
