import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Wrench, AlertTriangle, TrendingDown } from 'lucide-react';
import { maintenanceAPI } from '../services/api';

export default function Maintenance() {
  const [predictions, setPredictions] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([maintenanceAPI.predictive(), maintenanceAPI.list()])
      .then(([predRes, listRes]) => {
        setPredictions(predRes.data);
        setWorkOrders(listRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const statusColors = { green: 'bg-ops-success', yellow: 'bg-ops-warning', red: 'bg-ops-danger' };

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-4 text-center border-ops-success/20">
          <p className="text-3xl font-bold text-ops-success">{predictions.filter(p => p.status === 'green').length}</p>
          <p className="text-xs text-ops-muted mt-1">Healthy Assets</p>
        </div>
        <div className="glass-card p-4 text-center border-ops-warning/20">
          <p className="text-3xl font-bold text-ops-warning">{predictions.filter(p => p.status === 'yellow').length}</p>
          <p className="text-xs text-ops-muted mt-1">Warning Zone</p>
        </div>
        <div className="glass-card p-4 text-center border-ops-danger/20">
          <p className="text-3xl font-bold text-ops-danger">{predictions.filter(p => p.status === 'red').length}</p>
          <p className="text-xs text-ops-muted mt-1">Critical Risk</p>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3">Predictive Maintenance Intelligence</h3>
        <div className="space-y-3">
          {predictions.map((p, i) => (
            <motion.div
              key={p.assetId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${statusColors[p.status]}`} />
                  <div>
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-ops-muted">{p.assetId} • Priority: {p.maintenancePriority}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">{p.healthScore}%</p>
                  <p className="text-[10px] text-ops-danger">{(p.failureProbability * 100).toFixed(0)}% fail prob.</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-2 bg-ops-surface rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${statusColors[p.status]}`} style={{ width: `${p.healthScore}%` }} />
                </div>
              </div>
              <p className="text-xs text-ops-muted mt-2 flex items-center gap-1">
                <TrendingDown className="w-3 h-3" /> {p.recommendation}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3">Work Orders</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {workOrders.map(wo => (
            <div key={wo._id} className="glass-card p-4 flex items-center gap-3">
              <Wrench className={`w-5 h-5 ${wo.status === 'overdue' ? 'text-ops-danger' : 'text-ops-accent'}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{wo.title}</p>
                <p className="text-xs text-ops-muted">{wo.workOrderId} • {wo.type} • {wo.status}</p>
              </div>
              {wo.status === 'overdue' && <AlertTriangle className="w-4 h-4 text-ops-danger" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
