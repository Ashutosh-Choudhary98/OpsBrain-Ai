import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Brain, Clock, ChevronRight } from 'lucide-react';
import { incidentsAPI } from '../services/api';

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    incidentsAPI.list()
      .then(res => setIncidents(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const runAnalysis = async (id) => {
    setAnalyzing(true);
    setSelected(id);
    try {
      const res = await incidentsAPI.analyze(id);
      setAnalysis(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const severityColor = (s) => ({
    critical: 'status-red', high: 'status-yellow', medium: 'text-blue-400 bg-blue-400/10 border-blue-400/30', low: 'status-green',
  }[s] || 'status-green');

  const categories = {};
  incidents.forEach(i => { categories[i.category] = (categories[i.category] || 0) + 1; });

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(categories).map(([cat, count]) => (
          <div key={cat} className="glass-card p-4 text-center">
            <p className="text-2xl font-bold">{count}</p>
            <p className="text-xs text-ops-muted capitalize mt-1">{cat.replace(/_/g, ' ')}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Incident Timeline</h3>
          {incidents.map((inc, i) => (
            <motion.button
              key={inc._id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => runAnalysis(inc._id)}
              className={`glass-card-hover p-4 w-full text-left ${selected === inc._id ? 'border-ops-accent/30' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium">{inc.title}</p>
                  <p className="text-xs text-ops-muted mt-0.5">{inc.incidentId} • {new Date(inc.occurredAt).toLocaleDateString()}</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${severityColor(inc.severity)}`}>{inc.severity}</span>
              </div>
              <p className="text-xs text-ops-muted mt-2 line-clamp-2">{inc.description}</p>
            </motion.button>
          ))}
        </div>

        <div>
          {analyzing && (
            <div className="glass-card p-8 text-center">
              <Brain className="w-8 h-8 text-ops-accent mx-auto animate-pulse" />
              <p className="text-sm text-ops-muted mt-2">AI analyzing incident...</p>
            </div>
          )}

          {analysis && !analyzing && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Brain className="w-4 h-4 text-ops-accent" /> AI Incident Analysis
              </h3>
              <p className="text-sm leading-relaxed">{analysis.analysis?.answer || analysis.incident?.aiAnalysis?.summary}</p>

              {analysis.analysis?.suggestedActions && (
                <div>
                  <h4 className="text-xs text-ops-muted uppercase mb-2">Suggested Actions</h4>
                  {analysis.analysis.suggestedActions.map((a, i) => (
                    <p key={i} className="text-xs py-1 flex items-center gap-2">
                      <ChevronRight className="w-3 h-3 text-ops-accent" /> {a}
                    </p>
                  ))}
                </div>
              )}

              {analysis.incident?.timeline && (
                <div>
                  <h4 className="text-xs text-ops-muted uppercase mb-2">Timeline</h4>
                  {analysis.incident.timeline.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs py-1">
                      <Clock className="w-3 h-3 text-ops-muted" />
                      <span>{t.event}</span>
                      <span className="text-ops-muted">— {t.actor}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {!analysis && !analyzing && (
            <div className="glass-card p-8 text-center text-ops-muted">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Select an incident for AI analysis</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
