import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, FileText, MessageSquare, GitBranch, Search,
  AlertTriangle, Wrench, Shield, Lightbulb, Box, BarChart3,
  Presentation, LogOut, Bell, ChevronLeft, ChevronRight, Brain,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Command Center' },
  { to: '/copilot', icon: MessageSquare, label: 'AI Copilot' },
  { to: '/documents', icon: FileText, label: 'Documents' },
  { to: '/graph', icon: GitBranch, label: 'Knowledge Graph' },
  { to: '/search', icon: Search, label: 'Smart Search' },
  { to: '/assets', icon: Box, label: 'Assets' },
  { to: '/incidents', icon: AlertTriangle, label: 'Incidents' },
  { to: '/maintenance', icon: Wrench, label: 'Maintenance' },
  { to: '/compliance', icon: Shield, label: 'Compliance' },
  { to: '/rca', icon: Brain, label: 'Root Cause Analysis' },
  { to: '/insights', icon: BarChart3, label: 'AI Insights' },
  { to: '/lessons', icon: Lightbulb, label: 'Lessons Learned' },
  { to: '/presentation', icon: Presentation, label: 'Executive Brief' },
];

export default function Layout({ children, title, subtitle }) {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <motion.aside
        animate={{ width: collapsed ? 72 : 260 }}
        className="flex flex-col bg-ops-surface/80 backdrop-blur-xl border-r border-ops-border/50 z-20"
      >
        <div className="flex items-center gap-3 p-4 border-b border-ops-border/50">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-ops-accent to-ops-accent2 flex items-center justify-center flex-shrink-0">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h1 className="font-bold text-sm gradient-text">OpsBrain AI</h1>
                <p className="text-[10px] text-ops-muted">Industrial Intelligence</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => isActive ? 'sidebar-link-active' : 'sidebar-link'}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-ops-border/50">
          {!collapsed && user && (
            <div className="px-3 py-2 mb-2">
              <p className="text-xs font-medium truncate">{user.name}</p>
              <p className="text-[10px] text-ops-muted capitalize">{user.role}</p>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} className="sidebar-link w-full">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <><ChevronLeft className="w-4 h-4" /><span>Collapse</span></>}
          </button>
          <button onClick={handleLogout} className="sidebar-link w-full text-ops-danger/80 hover:text-ops-danger">
            <LogOut className="w-4 h-4" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </motion.aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between px-6 py-4 border-b border-ops-border/30 bg-ops-surface/40 backdrop-blur-sm">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            {subtitle && <p className="text-sm text-ops-muted mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2 rounded-lg hover:bg-ops-card transition-colors relative">
              <Bell className="w-5 h-5 text-ops-muted" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-ops-danger rounded-full animate-pulse" />
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-ops-success/10 border border-ops-success/20">
              <span className="w-2 h-2 bg-ops-success rounded-full animate-pulse" />
              <span className="text-xs text-ops-success font-medium">AI Online</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
