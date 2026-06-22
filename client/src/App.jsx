import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Copilot from './pages/Copilot';
import Documents from './pages/Documents';
import KnowledgeGraph from './pages/KnowledgeGraph';
import SmartSearch from './pages/SmartSearch';
import Assets from './pages/Assets';
import Incidents from './pages/Incidents';
import Maintenance from './pages/Maintenance';
import Compliance from './pages/Compliance';
import RCA from './pages/RCA';
import Insights from './pages/Insights';
import LessonsLearned from './pages/LessonsLearned';
import Presentation from './pages/Presentation';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-10 h-10 border-2 border-ops-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PageWrapper({ title, subtitle, children }) {
  return <Layout title={title} subtitle={subtitle}>{children}</Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/*" element={
        <ProtectedRoute>
          <Routes>
            <Route path="/" element={<PageWrapper title="Executive Command Center" subtitle="Real-time industrial intelligence overview"><Dashboard /></PageWrapper>} />
            <Route path="/copilot" element={<PageWrapper title="AI Expert Copilot" subtitle="RAG-powered industrial intelligence assistant"><Copilot /></PageWrapper>} />
            <Route path="/documents" element={<PageWrapper title="Document Intelligence" subtitle="Universal document processing & semantic indexing"><Documents /></PageWrapper>} />
            <Route path="/graph" element={<PageWrapper title="Knowledge Graph" subtitle="Interactive industrial entity relationships"><KnowledgeGraph /></PageWrapper>} />
            <Route path="/search" element={<PageWrapper title="Smart Search" subtitle="Semantic, hybrid & knowledge graph search"><SmartSearch /></PageWrapper>} />
            <Route path="/assets" element={<PageWrapper title="Asset Intelligence" subtitle="Health monitoring & predictive analytics"><Assets /></PageWrapper>} />
            <Route path="/incidents" element={<PageWrapper title="Incident Intelligence" subtitle="Timeline, trends & AI analysis"><Incidents /></PageWrapper>} />
            <Route path="/maintenance" element={<PageWrapper title="Predictive Maintenance" subtitle="Asset health scores & failure probability"><Maintenance /></PageWrapper>} />
            <Route path="/compliance" element={<PageWrapper title="Compliance Intelligence" subtitle="Audit-ready compliance analysis"><Compliance /></PageWrapper>} />
            <Route path="/rca" element={<PageWrapper title="Root Cause Analysis" subtitle="AI-powered failure investigation"><RCA /></PageWrapper>} />
            <Route path="/insights" element={<PageWrapper title="Executive AI Insights" subtitle="AI-generated operational intelligence"><Insights /></PageWrapper>} />
            <Route path="/lessons" element={<PageWrapper title="Lessons Learned" subtitle="Pattern detection & prevention intelligence"><LessonsLearned /></PageWrapper>} />
            <Route path="/presentation" element={<PageWrapper title="Executive Brief" subtitle="AI-powered presentation mode"><Presentation /></PageWrapper>} />
          </Routes>
        </ProtectedRoute>
      } />
    </Routes>
  );
}
