import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Brain, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('admin@opsbrain.ai');
  const [password, setPassword] = useState('demo123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Start the server and run npm run seed.');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { email: 'admin@opsbrain.ai', role: 'Admin' },
    { email: 'manager@opsbrain.ai', role: 'Manager' },
    { email: 'engineer@opsbrain.ai', role: 'Engineer' },
    { email: 'auditor@opsbrain.ai', role: 'Auditor' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-ops-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-ops-accent2/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-ops-accent to-ops-accent2 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-ops-accent/20">
            <Brain className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold gradient-text">OpsBrain AI</h1>
          <p className="text-ops-muted mt-2">Industrial Knowledge Intelligence Platform</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-8 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-ops-danger/10 border border-ops-danger/30 text-ops-danger text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="text-xs text-ops-muted uppercase tracking-wider">Email</label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ops-muted" />
              <input className="input-field pl-10" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>

          <div>
            <label className="text-xs text-ops-muted uppercase tracking-wider">Password</label>
            <div className="relative mt-1.5">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ops-muted" />
              <input className="input-field pl-10" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-3">
            {loading ? 'Signing in...' : <>Sign In <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        <div className="mt-6 glass-card p-4">
          <p className="text-xs text-ops-muted uppercase tracking-wider mb-3">Demo Accounts (password: demo123)</p>
          <div className="grid grid-cols-2 gap-2">
            {demoAccounts.map(a => (
              <button
                key={a.email}
                onClick={() => { setEmail(a.email); setPassword('demo123'); }}
                className="text-left p-2 rounded-lg hover:bg-ops-accent/5 transition-colors text-xs"
              >
                <span className="text-ops-accent font-medium">{a.role}</span>
                <br />
                <span className="text-ops-muted">{a.email}</span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
