import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Sparkles, GitBranch, Hash } from 'lucide-react';
import { aiAPI } from '../services/api';

const searchTypes = [
  { id: 'hybrid', label: 'Hybrid Search', icon: Sparkles, desc: 'Semantic + keyword combined' },
  { id: 'semantic', label: 'Semantic Search', icon: Search, desc: 'AI-powered meaning search' },
  { id: 'keyword', label: 'Keyword Search', icon: Hash, desc: 'Exact text matching' },
  { id: 'graph', label: 'Graph Search', icon: GitBranch, desc: 'Knowledge graph entities' },
];

export default function SmartSearch() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('hybrid');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await aiAPI.search(query, type);
      setResults(res.data.results || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex gap-2">
        {searchTypes.map(st => (
          <button
            key={st.id}
            onClick={() => setType(st.id)}
            className={`flex-1 p-3 rounded-lg border text-left transition-all ${
              type === st.id ? 'border-ops-accent/30 bg-ops-accent/5' : 'border-ops-border hover:border-ops-border/80'
            }`}
          >
            <st.icon className={`w-4 h-4 mb-1 ${type === st.id ? 'text-ops-accent' : 'text-ops-muted'}`} />
            <p className="text-xs font-medium">{st.label}</p>
            <p className="text-[10px] text-ops-muted">{st.desc}</p>
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          className="input-field flex-1"
          placeholder="Search across documents, assets, incidents, SOPs..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
        <button onClick={handleSearch} disabled={loading} className="btn-primary flex items-center gap-2">
          <Search className="w-4 h-4" />
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>

      <div className="space-y-3">
        {results.map((r, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card p-4"
          >
            <div className="flex items-start justify-between">
              <h4 className="text-sm font-medium">{r.title || r.metadata?.title || r.label || 'Result'}</h4>
              {r.relevance !== undefined && (
                <span className="text-[10px] text-ops-accent">{(r.relevance * 100).toFixed(0)}% match</span>
              )}
            </div>
            <p className="text-xs text-ops-muted mt-2 leading-relaxed">
              {r.content || r.excerpt || r.description || ''}
            </p>
            {r.metadata?.category && (
              <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full bg-ops-accent/10 text-ops-accent">
                {r.metadata.category}
              </span>
            )}
          </motion.div>
        ))}

        {results.length === 0 && !loading && query && (
          <p className="text-center text-ops-muted text-sm py-8">No results found. Try a different search type or query.</p>
        )}
      </div>
    </div>
  );
}
