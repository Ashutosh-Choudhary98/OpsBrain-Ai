import neo4j from 'neo4j-driver';
import config from '../config/index.js';

let driver = null;
let neo4jAvailable = null;
const memoryGraph = { nodes: [], relationships: [] };

async function checkNeo4j() {
  if (neo4jAvailable !== null) return neo4jAvailable;
  const d = neo4j.driver(
    config.neo4j.uri,
    neo4j.auth.basic(config.neo4j.user, config.neo4j.password)
  );
  try {
    const session = d.session();
    await session.run('RETURN 1');
    await session.close();
    driver = d;
    neo4jAvailable = true;
    console.log('✅ Neo4j connected');
    return true;
  } catch (error) {
    console.warn('⚠️ Neo4j unavailable, using in-memory graph');
    try { await d.close(); } catch { /* ignore */ }
    neo4jAvailable = false;
    return false;
  }
}

function getDriver() {
  return neo4jAvailable ? driver : null;
}

export async function initNeo4j() {
  return checkNeo4j();
}

export async function createNode(label, properties) {
  const available = await checkNeo4j();
  if (!available) {
    const node = { id: properties.id || `${label}_${Date.now()}`, label, ...properties };
    memoryGraph.nodes.push(node);
    return node;
  }

  const d = getDriver();
  const session = d.session();
  try {
    const result = await session.run(
      `MERGE (n:${label} {id: $id}) SET n += $props RETURN n`,
      { id: properties.id, props: properties }
    );
    return result.records[0]?.get('n')?.properties;
  } catch {
    const node = { id: properties.id || `${label}_${Date.now()}`, label, ...properties };
    memoryGraph.nodes.push(node);
    return node;
  } finally {
    await session.close();
  }
}

export async function createRelationship(fromId, toId, type, properties = {}) {
  const available = await checkNeo4j();
  if (!available) {
    memoryGraph.relationships.push({ fromId, toId, type, ...properties });
    return { fromId, toId, type };
  }

  const d = getDriver();
  const session = d.session();
  try {
    await session.run(
      `MATCH (a {id: $fromId}), (b {id: $toId})
       MERGE (a)-[r:${type}]->(b)
       SET r += $props`,
      { fromId, toId, props: properties }
    );
    return { fromId, toId, type };
  } catch {
    memoryGraph.relationships.push({ fromId, toId, type, ...properties });
    return { fromId, toId, type };
  } finally {
    await session.close();
  }
}

export async function getGraphData(filters = {}) {
  const d = getDriver();
  if (!d) return getMemoryGraphData(filters);

  const session = d.session();
  try {
    let query = 'MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 200';
    const result = await session.run(query);
    return formatGraphResult(result);
  } catch {
    return getMemoryGraphData(filters);
  } finally {
    await session.close();
  }
}

function getMemoryGraphData(filters) {
  let nodes = [...memoryGraph.nodes];
  let rels = [...memoryGraph.relationships];

  if (filters.type) {
    nodes = nodes.filter(n => n.label === filters.type);
    const nodeIds = new Set(nodes.map(n => n.id));
    rels = rels.filter(r => nodeIds.has(r.fromId) || nodeIds.has(r.toId));
  }

  if (nodes.length === 0) return getDefaultDemoGraph();

  const nodeMap = new Map();
  nodes.forEach(n => nodeMap.set(n.id, n));
  rels.forEach(r => {
    if (!nodeMap.has(r.fromId)) nodeMap.set(r.fromId, { id: r.fromId, label: 'Unknown', name: r.fromId });
    if (!nodeMap.has(r.toId)) nodeMap.set(r.toId, { id: r.toId, label: 'Unknown', name: r.toId });
  });

  return {
    nodes: Array.from(nodeMap.values()).map(n => ({
      id: n.id,
      type: n.label?.toLowerCase() || 'asset',
      label: n.name || n.title || n.id,
      data: n,
    })),
    edges: rels.map((r, i) => ({
      id: `e${i}`,
      source: r.fromId,
      target: r.toId,
      label: r.type,
    })),
    stats: {
      nodeCount: nodeMap.size,
      edgeCount: rels.length,
      nodeTypes: [...new Set(Array.from(nodeMap.values()).map(n => n.label))],
    },
  };
}

function formatGraphResult(result) {
  const nodeMap = new Map();
  const edges = [];

  result.records.forEach((record, i) => {
    const n = record.get('n')?.properties;
    const m = record.get('m')?.properties;
    const r = record.get('r');

    if (n) nodeMap.set(n.id, n);
    if (m) nodeMap.set(m.id, m);
    if (n && m) {
      edges.push({
        id: `e${i}`,
        source: n.id,
        target: m.id,
        label: r?.type || 'RELATED_TO',
      });
    }
  });

  if (nodeMap.size === 0) return getDefaultDemoGraph();

  return {
    nodes: Array.from(nodeMap.values()).map(n => ({
      id: n.id,
      type: n.label?.toLowerCase() || Object.keys(n)[0],
      label: n.name || n.title || n.id,
      data: n,
    })),
    edges,
    stats: {
      nodeCount: nodeMap.size,
      edgeCount: edges.length,
      nodeTypes: [...new Set(Array.from(nodeMap.values()).map(n => n.type || 'unknown'))],
    },
  };
}

export function getDefaultDemoGraph() {
  const nodes = [
    { id: 'pump-p301', type: 'asset', label: 'Pump P-301', data: { healthScore: 62, status: 'maintenance' } },
    { id: 'inc-2024-089', type: 'incident', label: 'INC-2024-089 Bearing Failure', data: { severity: 'high' } },
    { id: 'wo-4521', type: 'maintenance', label: 'WO-4521 Bearing Replacement', data: { status: 'completed' } },
    { id: 'sop-mech-014', type: 'sop', label: 'SOP-MECH-014 Pump Maintenance', data: {} },
    { id: 'insp-8834', type: 'inspection', label: 'INS-8834 Quarterly Inspection', data: { score: 78 } },
    { id: 'comp-c101', type: 'asset', label: 'Compressor C-101', data: { healthScore: 45, status: 'operational' } },
    { id: 'inc-2024-112', type: 'incident', label: 'INC-2024-112 Gas Leak Near Miss', data: { severity: 'critical' } },
    { id: 'sop-safety-007', type: 'sop', label: 'SOP-SAFETY-007 Gas Leak Response', data: {} },
    { id: 'valve-v205', type: 'asset', label: 'Valve V-205', data: { healthScore: 91, status: 'operational' } },
    { id: 'comp-audit-2024', type: 'compliance', label: 'AUD-2024-Q3 Environmental', data: { score: 87 } },
    { id: 'motor-m112', type: 'asset', label: 'Motor M-112', data: { healthScore: 78, status: 'operational' } },
    { id: 'wo-4892', type: 'maintenance', label: 'WO-4892 Motor Alignment', data: { status: 'scheduled' } },
  ];

  const edges = [
    { id: 'e1', source: 'pump-p301', target: 'inc-2024-089', label: 'HAD_INCIDENT' },
    { id: 'e2', source: 'inc-2024-089', target: 'wo-4521', label: 'TRIGGERED' },
    { id: 'e3', source: 'wo-4521', target: 'sop-mech-014', label: 'FOLLOWS' },
    { id: 'e4', source: 'pump-p301', target: 'insp-8834', label: 'INSPECTED_BY' },
    { id: 'e5', source: 'comp-c101', target: 'inc-2024-112', label: 'HAD_INCIDENT' },
    { id: 'e6', source: 'inc-2024-112', target: 'sop-safety-007', label: 'GOVERNED_BY' },
    { id: 'e7', source: 'comp-c101', target: 'comp-audit-2024', label: 'AUDITED_IN' },
    { id: 'e8', source: 'motor-m112', target: 'wo-4892', label: 'MAINTAINED_BY' },
    { id: 'e9', source: 'wo-4892', target: 'sop-mech-014', label: 'FOLLOWS' },
    { id: 'e10', source: 'pump-p301', target: 'motor-m112', label: 'CONNECTED_TO' },
    { id: 'e11', source: 'valve-v205', target: 'comp-c101', label: 'CONNECTED_TO' },
  ];

  return {
    nodes,
    edges,
    stats: { nodeCount: nodes.length, edgeCount: edges.length, nodeTypes: ['asset', 'incident', 'maintenance', 'sop', 'inspection', 'compliance'] },
  };
}

export async function buildGraphFromEntities(entities) {
  for (const entity of entities) {
    await createNode(entity.type, entity);
    if (entity.relationships) {
      for (const rel of entity.relationships) {
        await createRelationship(entity.id, rel.targetId, rel.type, rel.properties);
      }
    }
  }
}

export async function searchGraph(query) {
  const graph = await getGraphData();
  const lower = query.toLowerCase();
  const matchedNodes = graph.nodes.filter(n =>
    n.label.toLowerCase().includes(lower) || n.type.includes(lower)
  );
  const nodeIds = new Set(matchedNodes.map(n => n.id));
  const matchedEdges = graph.edges.filter(e => nodeIds.has(e.source) || nodeIds.has(e.target));

  return { nodes: matchedNodes, edges: matchedEdges };
}

export async function closeNeo4j() {
  if (driver) await driver.close();
}
