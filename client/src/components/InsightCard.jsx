import { motion } from 'framer-motion';

const severityColors = {
  info: 'border-ops-accent/30 bg-ops-accent/5',
  warning: 'border-ops-warning/30 bg-ops-warning/5',
  critical: 'border-ops-danger/30 bg-ops-danger/5',
};

export default function InsightCard({ title, description, severity = 'info', icon: Icon, action, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
      className={`glass-card p-4 border ${severityColors[severity]}`}
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="p-2 rounded-lg bg-white/5 flex-shrink-0">
            <Icon className="w-4 h-4 text-ops-accent" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold">{title}</h4>
          <p className="text-xs text-ops-muted mt-1 leading-relaxed">{description}</p>
          {action && (
            <button onClick={action.onClick} className="text-xs text-ops-accent mt-2 hover:underline">
              {action.label} →
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
