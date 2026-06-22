import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, Download, CheckCircle, XCircle } from 'lucide-react';
import { complianceAPI, reportsAPI } from '../services/api';

export default function Compliance() {
  const [records, setRecords] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([complianceAPI.list(), complianceAPI.analysis()])
      .then(([listRes, analysisRes]) => {
        setRecords(listRes.data);
        setAnalysis(analysisRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const exportReport = async () => {
    try {
      const res = await reportsAPI.exportCompliance();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'compliance-report.pdf';
      a.click();
    } catch (err) {
      console.error(err);
    }
  };

  const statusIcon = (status) => {
    if (status === 'compliant') return <CheckCircle className="w-4 h-4 text-ops-success" />;
    if (status === 'non_compliant') return <XCircle className="w-4 h-4 text-ops-danger" />;
    return <AlertTriangle className="w-4 h-4 text-ops-warning" />;
  };

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="grid grid-cols-4 gap-4 flex-1 mr-4">
          <div className="glass-card p-4 text-center">
            <p className="text-3xl font-bold gradient-text">{analysis?.score || 0}%</p>
            <p className="text-xs text-ops-muted mt-1">Compliance Score</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-3xl font-bold text-ops-success">{analysis?.categories?.compliant || 0}</p>
            <p className="text-xs text-ops-muted mt-1">Compliant</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-3xl font-bold text-ops-danger">{analysis?.categories?.nonCompliant || 0}</p>
            <p className="text-xs text-ops-muted mt-1">Non-Compliant</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-3xl font-bold text-ops-warning">{analysis?.violations || 0}</p>
            <p className="text-xs text-ops-muted mt-1">Violations</p>
          </div>
        </div>
        <button onClick={exportReport} className="btn-secondary flex items-center gap-2">
          <Download className="w-4 h-4" /> Export Report
        </button>
      </div>

      {analysis?.analysis?.complianceData && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5 border-ops-accent/20">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-ops-accent" /> AI Compliance Analysis
          </h3>
          <p className="text-sm text-ops-muted leading-relaxed">{analysis.analysis.answer}</p>
        </motion.div>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Compliance Records</h3>
        {records.map((rec, i) => (
          <motion.div
            key={rec._id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="glass-card p-4"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                {statusIcon(rec.status)}
                <div>
                  <p className="text-sm font-medium">{rec.title}</p>
                  <p className="text-xs text-ops-muted">{rec.recordId} • {rec.standard} • Score: {rec.score}%</p>
                </div>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full border capitalize status-yellow border">{rec.status.replace(/_/g, ' ')}</span>
            </div>
            {rec.findings?.length > 0 && (
              <div className="mt-3 space-y-1 pl-7">
                {rec.findings.map((f, j) => (
                  <p key={j} className="text-xs text-ops-muted flex items-center gap-2">
                    <AlertTriangle className={`w-3 h-3 ${f.severity === 'high' ? 'text-ops-danger' : 'text-ops-warning'}`} />
                    {f.description}
                  </p>
                ))}
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
