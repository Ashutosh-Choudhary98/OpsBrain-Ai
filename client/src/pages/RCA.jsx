import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Brain, Search, AlertTriangle, ChevronRight, Target } from 'lucide-react';
import { aiAPI, incidentsAPI } from '../services/api';

export default function RCA() {
  const [input, setInput] = useState('');
  const [incidents, setIncidents] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    incidentsAPI.list().then(res => setIncidents(res.data)).catch(console.error);
  }, []);

  const runRCA = async (query) => {
    const q = query || input;
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await aiAPI.chat(`Root cause analysis: ${q}`);
      setResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="glass-card p-6">
        <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
          <Brain className="w-5 h-5 text-ops-accent" /> Root Cause Analysis Agent
        </h3>
        <div className="flex gap-2">
          <input
            className="input-field flex-1"
            placeholder="Describe the incident, failure, or equipment issue..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && runRCA()}
          />
          <button onClick={() => runRCA()} disabled={loading} className="btn-primary">
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {incidents.slice(0, 4).map(inc => (
          <button
            key={inc._id}
            onClick={() => { setInput(`${inc.title}: ${inc.description}`); runRCA(`${inc.title}: ${inc.description}`); }}
            className="glass-card-hover p-3 text-left text-xs"
          >
            <p className="font-medium">{inc.incidentId}</p>
            <p className="text-ops-muted mt-0.5 truncate">{inc.title}</p>
          </button>
        ))}
      </div>

      {loading && (
        <div className="glass-card p-8 text-center">
          <Brain className="w-10 h-10 text-ops-accent mx-auto animate-pulse" />
          <p className="text-sm text-ops-muted mt-3">Multi-agent RCA in progress...</p>
          <p className="text-xs text-ops-muted">Analyzing incidents, maintenance logs, SOPs, and manuals</p>
        </div>
      )}

      {result && !loading && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="glass-card p-5 border-ops-accent/20">
            <h4 className="text-sm font-semibold mb-2">Analysis Summary</h4>
            <p className="text-sm leading-relaxed">{result.message || result.answer}</p>
            <p className="text-xs text-ops-muted mt-2">Confidence: {((result.confidence || 0.84) * 100).toFixed(0)}% • {result.agentUsed}</p>
          </div>

          {result.rcaData?.rootCauses && (
            <div className="glass-card p-5">
              <h4 className="text-sm font-semibold flex items-center gap-2 mb-3">
                <Target className="w-4 h-4 text-ops-danger" /> Possible Root Causes
              </h4>
              {result.rcaData.rootCauses.map((rc, i) => (
                <div key={i} className="p-3 rounded-lg bg-ops-surface/50 mb-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{rc.cause}</p>
                    <span className="text-xs text-ops-accent">{(rc.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <p className="text-xs text-ops-muted mt-1">{rc.evidence}</p>
                  <div className="mt-2 h-1 bg-ops-border rounded-full overflow-hidden">
                    <div className="h-full bg-ops-accent rounded-full" style={{ width: `${rc.confidence * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {result.rcaData?.similarIncidents && (
            <div className="glass-card p-5">
              <h4 className="text-sm font-semibold mb-3">Similar Historical Incidents</h4>
              <div className="flex flex-wrap gap-2">
                {result.rcaData.similarIncidents.map((inc, i) => (
                  <span key={i} className="text-xs px-3 py-1 rounded-full bg-ops-danger/10 text-ops-danger border border-ops-danger/20">{inc}</span>
                ))}
              </div>
            </div>
          )}

          {result.suggestedActions && (
            <div className="glass-card p-5">
              <h4 className="text-sm font-semibold mb-3">Recommended Actions</h4>
              {result.suggestedActions.map((a, i) => (
                <p key={i} className="text-sm py-1.5 flex items-center gap-2">
                  <ChevronRight className="w-4 h-4 text-ops-success" /> {a}
                </p>
              ))}
            </div>
          )}

          {result.sources?.length > 0 && (
            <div className="glass-card p-5">
              <h4 className="text-sm font-semibold mb-3">Supporting Evidence</h4>
              {result.sources.map((s, i) => (
                <p key={i} className="text-xs text-ops-muted py-1">{s.title}: {s.excerpt}</p>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
