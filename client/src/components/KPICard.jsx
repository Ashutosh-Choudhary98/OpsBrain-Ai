import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function KPICard({ title, value, subtitle, icon: Icon, trend, color = 'accent' }) {
  const colors = {
    accent: 'from-ops-accent/20 to-ops-accent/5 border-ops-accent/20',
    success: 'from-ops-success/20 to-ops-success/5 border-ops-success/20',
    warning: 'from-ops-warning/20 to-ops-warning/5 border-ops-warning/20',
    danger: 'from-ops-danger/20 to-ops-danger/5 border-ops-danger/20',
    purple: 'from-ops-accent2/20 to-ops-accent2/5 border-ops-accent2/20',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`kpi-card bg-gradient-to-br ${colors[color]}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-ops-muted font-medium uppercase tracking-wider">{title}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs text-ops-muted mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="p-2.5 rounded-lg bg-white/5">
            <Icon className="w-5 h-5 text-ops-accent" />
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 mt-3 text-xs ${trend >= 0 ? 'text-ops-success' : 'text-ops-danger'}`}>
          {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          <span>{Math.abs(trend)}% vs last month</span>
        </div>
      )}
    </motion.div>
  );
}
