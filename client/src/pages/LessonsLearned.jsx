import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Lightbulb, AlertTriangle, Shield, TrendingUp } from 'lucide-react';
import { reportsAPI } from '../services/api';

export default function LessonsLearned() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsAPI.lessonsLearned()
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6 border-ops-accent2/20">
        <div className="flex items-center gap-3 mb-3">
          <Lightbulb className="w-6 h-6 text-ops-warning" />
          <h3 className="text-lg font-semibold">Lessons Learned Intelligence Engine</h3>
        </div>
        <p className="text-sm text-ops-muted">
          Analyzed {data?.incidentCount || 0} historical incidents, near misses, and audit findings to identify recurring patterns and prevention strategies.
        </p>
      </motion.div>

      <div>
        <h3 className="text-sm font-semibold mb-3">Recurring Patterns</h3>
        <div className="space-y-3">
          {data?.patterns?.map((p, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium">{p.pattern}</p>
                  <p className="text-xs text-ops-muted mt-1">Frequency: {p.frequency} occurrences</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                  p.riskFactor === 'critical' ? 'status-red' : p.riskFactor === 'high' ? 'status-yellow' : 'status-green'
                } border`}>{p.riskFactor}</span>
              </div>
              <div className="mt-3 p-2 rounded-lg bg-ops-success/5 border border-ops-success/20">
                <p className="text-xs flex items-center gap-2">
                  <Shield className="w-3 h-3 text-ops-success" />
                  <span className="text-ops-success font-medium">Prevention:</span> {p.prevention}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3">Top Risk Factors</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {data?.topRiskFactors?.map((factor, i) => (
            <div key={i} className="glass-card p-4 text-center">
              <AlertTriangle className="w-5 h-5 text-ops-warning mx-auto mb-2" />
              <p className="text-xs font-medium">{factor}</p>
            </div>
          ))}
        </div>
      </div>

      {data?.aiAnalysis && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-ops-accent" /> AI Analysis
          </h3>
          <p className="text-sm text-ops-muted leading-relaxed">{data.aiAnalysis.answer || data.aiAnalysis.message}</p>
        </div>
      )}
    </div>
  );
}
