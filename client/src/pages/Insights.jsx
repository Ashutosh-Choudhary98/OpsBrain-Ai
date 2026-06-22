import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Brain, AlertTriangle, TrendingUp, Shield, Wrench, Sparkles } from 'lucide-react';
import { aiAPI, dashboardAPI } from '../services/api';
import InsightCard from '../components/InsightCard';

export default function Insights() {
  const [insights, setInsights] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      aiAPI.chat('Generate executive AI insights: top risks, assets likely to fail, compliance concerns, and critical recommendations'),
      dashboardAPI.get(),
    ])
      .then(([insightRes, dashRes]) => {
        setInsights(insightRes.data);
        setDashboard(dashRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6 border-ops-accent/20">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-xl bg-ops-accent/10">
            <Sparkles className="w-6 h-6 text-ops-accent" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">AI-Generated Executive Insights</h3>
            <p className="text-xs text-ops-muted">Powered by multi-agent orchestration • Updated in real-time</p>
          </div>
        </div>
        <p className="text-sm leading-relaxed">{insights?.message || insights?.answer}</p>
        <p className="text-xs text-ops-muted mt-2">Agent: {insights?.agentUsed} • Confidence: {((insights?.confidence || 0.9) * 100).toFixed(0)}%</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InsightCard
          title="Top Risk: Compressor C-101"
          description="78% failure probability detected. Bearing vibration trending upward. 3 similar failures in past 18 months."
          severity="critical"
          icon={AlertTriangle}
          delay={0}
        />
        <InsightCard
          title="Compliance Gap in Zone B"
          description="2 high-severity environmental violations. Missing pressure vessel inspection for Tank T-401."
          severity="warning"
          icon={Shield}
          delay={0.1}
        />
        <InsightCard
          title="Maintenance Backlog Trend"
          description="Work order backlog increased 23% this quarter. 1 overdue critical inspection on C-101."
          severity="warning"
          icon={Wrench}
          delay={0.2}
        />
        <InsightCard
          title="Positive Trend: Incident Reduction"
          description="Safety incident rate decreased 15% after SOP-SAFETY-007 updates. Near-miss reporting up 30%."
          severity="info"
          icon={TrendingUp}
          delay={0.3}
        />
      </div>

      {insights?.executiveBrief && (
        <div className="glass-card p-5 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Brain className="w-4 h-4 text-ops-accent" /> Detailed Analysis
          </h3>
          {insights.executiveBrief.topRisks?.map((risk, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-ops-surface/50">
              <div>
                <p className="text-sm font-medium">{risk.risk}</p>
                <p className="text-xs text-ops-muted">Impact: {risk.impact} • Trend: {risk.trend}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full border ${
                risk.impact === 'critical' ? 'status-red' : 'status-yellow'
              } border`}>{risk.impact}</span>
            </div>
          ))}
        </div>
      )}

      {dashboard?.alerts && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Active Alerts</h3>
          {dashboard.alerts.map((alert, i) => (
            <div key={i} className="glass-card p-3 flex items-center gap-3 text-sm">
              <AlertTriangle className={`w-4 h-4 ${alert.severity === 'critical' ? 'text-ops-danger' : 'text-ops-warning'}`} />
              {alert.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
