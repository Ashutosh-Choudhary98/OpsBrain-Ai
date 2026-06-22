import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FileText, Box, Shield, AlertTriangle, Wrench, Activity, GitBranch, Brain,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import KPICard from '../components/KPICard';
import InsightCard from '../components/InsightCard';
import { dashboardAPI } from '../services/api';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    dashboardAPI.get()
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { kpis, charts, alerts, assetHealth, recentIncidents } = data || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <KPICard title="Documents" value={kpis?.totalDocuments || 0} icon={FileText} color="accent" trend={12} />
        <KPICard title="Assets" value={kpis?.assetsTracked || 0} icon={Box} color="purple" />
        <KPICard title="Compliance" value={`${kpis?.complianceScore || 0}%`} icon={Shield} color="success" trend={3} />
        <KPICard title="Risk Score" value={kpis?.riskScore || 0} icon={AlertTriangle} color="warning" trend={-5} />
        <KPICard title="Maint. Alerts" value={kpis?.maintenanceAlerts || 0} icon={Wrench} color="danger" />
        <KPICard title="Incidents" value={kpis?.activeIncidents || 0} icon={Activity} color="danger" />
        <KPICard title="Graph Nodes" value={kpis?.knowledgeGraphNodes || 0} icon={GitBranch} color="accent" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="lg:col-span-2 glass-card p-5">
          <h3 className="text-sm font-semibold mb-4">Incident Trends</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={charts?.incidentTrends || []}>
              <defs>
                <linearGradient id="incidentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3548" />
              <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip contentStyle={{ background: '#1a2234', border: '1px solid #2a3548', borderRadius: 8 }} />
              <Area type="monotone" dataKey="incidents" stroke="#00d4ff" fill="url(#incidentGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="nearMisses" stroke="#7c3aed" fill="transparent" strokeWidth={2} strokeDasharray="5 5" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <h3 className="text-sm font-semibold mb-4">Asset Health Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Healthy', value: assetHealth?.healthy || 3 },
                  { name: 'Warning', value: assetHealth?.warning || 2 },
                  { name: 'Critical', value: assetHealth?.critical || 3 },
                ]}
                cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value"
              >
                {COLORS.map((c, i) => <Cell key={i} fill={c} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#1a2234', border: '1px solid #2a3548', borderRadius: 8 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <h3 className="text-sm font-semibold mb-4">Asset Health Scores</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={charts?.assetHealth || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3548" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: '#1a2234', border: '1px solid #2a3548', borderRadius: 8 }} />
              <Bar dataKey="health" fill="#00d4ff" radius={[4, 4, 0, 0]} />
              <Bar dataKey="risk" fill="#ef4444" radius={[4, 4, 0, 0]} opacity={0.6} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <h3 className="text-sm font-semibold mb-4">Failure Patterns</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={charts?.failurePatterns || []} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3548" />
              <XAxis type="number" stroke="#64748b" fontSize={11} />
              <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} width={100} />
              <Tooltip contentStyle={{ background: '#1a2234', border: '1px solid #2a3548', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#7c3aed" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <h3 className="text-sm font-semibold mb-4">Maintenance Performance</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={charts?.maintenancePerformance || []} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {(charts?.maintenancePerformance || []).map((entry, i) => (
                  <Cell key={i} fill={entry.color || COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1a2234', border: '1px solid #2a3548', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Brain className="w-4 h-4 text-ops-accent" /> AI Insights
          </h3>
          <InsightCard title="Critical Asset Alert" description="Compressor C-101 has 78% failure probability. Immediate preventive maintenance recommended." severity="critical" delay={0} action={{ label: 'View Asset', onClick: () => navigate('/assets') }} />
          <InsightCard title="Recurring Failure Pattern" description="Bearing failures detected across 3 centrifugal pumps in Zone A. Review lubrication SOP compliance." severity="warning" delay={0.1} action={{ label: 'Run RCA', onClick: () => navigate('/rca') }} />
          <InsightCard title="Compliance Gap" description="Zone B environmental audit found 2 high-severity violations requiring remediation within 14 days." severity="warning" delay={0.2} action={{ label: 'View Compliance', onClick: () => navigate('/compliance') }} />
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Recent Incidents</h3>
          {(recentIncidents || []).map((inc, i) => (
            <motion.div key={inc._id || i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="glass-card p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{inc.title}</p>
                <p className="text-xs text-ops-muted mt-0.5">{inc.incidentId} • {inc.category?.replace(/_/g, ' ')}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full border ${
                inc.severity === 'critical' ? 'status-red' : inc.severity === 'high' ? 'status-yellow' : 'status-green'
              } border`}>
                {inc.severity}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
