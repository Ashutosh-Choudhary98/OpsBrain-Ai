import { useState, useEffect, useCallback } from 'react';
import {
  ReactFlow, Background, Controls, MiniMap, useNodesState, useEdgesState, MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { Search, Filter } from 'lucide-react';
import { graphAPI } from '../services/api';

const nodeColors = {
  asset: { bg: '#1e3a5f', border: '#00d4ff', text: '#00d4ff' },
  incident: { bg: '#3b1f1f', border: '#ef4444', text: '#ef4444' },
  maintenance: { bg: '#1f3b2f', border: '#10b981', text: '#10b981' },
  sop: { bg: '#2d1f3b', border: '#7c3aed', text: '#7c3aed' },
  inspection: { bg: '#3b3b1f', border: '#f59e0b', text: '#f59e0b' },
  compliance: { bg: '#1f2d3b', border: '#3b82f6', text: '#3b82f6' },
  document: { bg: '#1f3b3b', border: '#06b6d4', text: '#06b6d4' },
};

function CustomNode({ data }) {
  const colors = nodeColors[data.type] || nodeColors.asset;
  return (
    <div
      className="px-3 py-2 rounded-lg border-2 shadow-lg min-w-[140px] cursor-pointer transition-transform hover:scale-105"
      style={{ background: colors.bg, borderColor: colors.border }}
    >
      <p className="text-[10px] uppercase tracking-wider opacity-60" style={{ color: colors.text }}>{data.type}</p>
      <p className="text-xs font-medium mt-0.5 truncate">{data.label}</p>
      {data.healthScore !== undefined && (
        <div className="mt-1.5 flex items-center gap-1">
          <div className="flex-1 h-1 bg-black/30 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${data.healthScore}%`,
                background: data.healthScore >= 80 ? '#10b981' : data.healthScore >= 60 ? '#f59e0b' : '#ef4444',
              }}
            />
          </div>
          <span className="text-[9px] opacity-60">{data.healthScore}%</span>
        </div>
      )}
    </div>
  );
}

const nodeTypes = { custom: CustomNode };

export default function KnowledgeGraphView() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadGraph = useCallback(async () => {
    try {
      const res = await graphAPI.get(filter !== 'all' ? { type: filter } : {});
      const { nodes: graphNodes, edges: graphEdges, stats: graphStats } = res.data;

      setNodes(graphNodes.map((n, i) => ({
        id: n.id,
        type: 'custom',
        position: { x: (i % 4) * 220 + 50, y: Math.floor(i / 4) * 120 + 50 },
        data: { label: n.label, type: n.type, healthScore: n.data?.healthScore },
      })));

      setEdges(graphEdges.map(e => ({
        ...e,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#2a3548', strokeWidth: 2 },
        label: e.label?.replace(/_/g, ' '),
        labelStyle: { fill: '#64748b', fontSize: 9 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
      })));

      setStats(graphStats);
    } catch (err) {
      console.error('Graph load error:', err);
    } finally {
      setLoading(false);
    }
  }, [filter, setNodes, setEdges]);

  useEffect(() => { loadGraph(); }, [loadGraph]);

  const handleSearch = async () => {
    if (!search.trim()) return loadGraph();
    try {
      const res = await graphAPI.search(search);
      if (res.data.nodes?.length) {
        setNodes(res.data.nodes.map((n, i) => ({
          id: n.id,
          type: 'custom',
          position: { x: (i % 3) * 250 + 50, y: Math.floor(i / 3) * 130 + 50 },
          data: { label: n.label, type: n.type },
        })));
        setEdges(res.data.edges.map(e => ({
          ...e, type: 'smoothstep', animated: true,
          style: { stroke: '#00d4ff', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#00d4ff' },
        })));
      }
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const filters = ['all', 'asset', 'incident', 'maintenance', 'sop', 'compliance'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ops-muted" />
          <input
            className="input-field pl-10"
            placeholder="Search knowledge graph..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <div className="flex items-center gap-1">
          <Filter className="w-4 h-4 text-ops-muted" />
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                filter === f ? 'bg-ops-accent/20 text-ops-accent border border-ops-accent/30' : 'text-ops-muted hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {stats && (
        <div className="flex gap-4 text-xs text-ops-muted">
          <span>{stats.nodeCount} nodes</span>
          <span>{stats.edgeCount} relationships</span>
          <span>{stats.nodeTypes?.length || 0} entity types</span>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="glass-card h-[600px] overflow-hidden"
      >
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.3}
            maxZoom={1.5}
          >
            <Background color="#2a3548" gap={20} />
            <Controls className="!bg-ops-card !border-ops-border !rounded-lg" />
            <MiniMap
              nodeColor={n => nodeColors[n.data?.type]?.border || '#00d4ff'}
              className="!bg-ops-surface !border-ops-border !rounded-lg"
            />
          </ReactFlow>
        )}
      </motion.div>
    </div>
  );
}
