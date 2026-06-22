import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Box, AlertTriangle, FileText, ChevronRight } from 'lucide-react';
import { assetsAPI } from '../services/api';

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([assetsAPI.list(), assetsAPI.heatmap()])
      .then(([listRes, heatRes]) => {
        setAssets(listRes.data);
        setHeatmap(heatRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const loadDetail = async (id) => {
    setSelected(id);
    try {
      const res = await assetsAPI.get(id);
      setDetail(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const statusColor = (score) => score >= 80 ? 'status-green' : score >= 60 ? 'status-yellow' : 'status-red';

  if (loading) {
    return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold mb-3">Asset Risk Heatmap</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          {heatmap.map((a, i) => (
            <motion.button
              key={a.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => loadDetail(a.id)}
              className={`p-3 rounded-xl border text-center transition-all hover:scale-105 ${
                a.status === 'green' ? 'bg-ops-success/10 border-ops-success/30' :
                a.status === 'yellow' ? 'bg-ops-warning/10 border-ops-warning/30' :
                'bg-ops-danger/10 border-ops-danger/30'
              } ${selected === a.id ? 'ring-2 ring-ops-accent' : ''}`}
            >
              <p className="text-xs font-bold">{a.assetId}</p>
              <p className="text-[10px] text-ops-muted mt-0.5 truncate">{a.name?.split(' ').slice(-1)[0]}</p>
              <p className="text-lg font-bold mt-1">{a.healthScore}%</p>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">All Assets</h3>
          {assets.map(a => (
            <button
              key={a._id}
              onClick={() => loadDetail(a._id)}
              className={`glass-card-hover p-4 w-full text-left flex items-center justify-between ${selected === a._id ? 'border-ops-accent/30' : ''}`}
            >
              <div className="flex items-center gap-3">
                <Box className="w-5 h-5 text-ops-accent" />
                <div>
                  <p className="text-sm font-medium">{a.name}</p>
                  <p className="text-xs text-ops-muted">{a.assetId} • {a.zone} • {a.type}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2 py-1 rounded-full border ${statusColor(a.healthScore)}`}>
                  {a.healthScore}%
                </span>
                <ChevronRight className="w-4 h-4 text-ops-muted" />
              </div>
            </button>
          ))}
        </div>

        {detail && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-5 space-y-4">
            <h3 className="text-lg font-semibold">{detail.asset.name}</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 rounded-lg bg-ops-surface">
                <p className="text-2xl font-bold text-ops-success">{detail.asset.healthScore}%</p>
                <p className="text-[10px] text-ops-muted">Health</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-ops-surface">
                <p className="text-2xl font-bold text-ops-danger">{detail.asset.riskScore}%</p>
                <p className="text-[10px] text-ops-muted">Risk</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-ops-surface">
                <p className="text-2xl font-bold text-ops-warning">{(detail.asset.failureProbability * 100).toFixed(0)}%</p>
                <p className="text-[10px] text-ops-muted">Fail Prob.</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs text-ops-muted uppercase mb-2">Recommendations</h4>
              {detail.recommendations?.map((r, i) => (
                <div key={i} className="flex items-start gap-2 text-xs p-2 rounded-lg bg-ops-surface/50 mb-1">
                  <AlertTriangle className={`w-3 h-3 mt-0.5 ${r.priority === 'critical' ? 'text-ops-danger' : 'text-ops-warning'}`} />
                  <div>
                    <p className="font-medium">{r.action}</p>
                    <p className="text-ops-muted">{r.reason}</p>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <h4 className="text-xs text-ops-muted uppercase mb-2">Recent Maintenance</h4>
              {detail.maintenance?.slice(0, 3).map(m => (
                <p key={m._id} className="text-xs text-ops-muted py-1">{m.workOrderId}: {m.title}</p>
              ))}
            </div>

            <div>
              <h4 className="text-xs text-ops-muted uppercase mb-2">Related Incidents</h4>
              {detail.incidents?.slice(0, 3).map(inc => (
                <p key={inc._id} className="text-xs text-ops-muted py-1">{inc.incidentId}: {inc.title}</p>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
