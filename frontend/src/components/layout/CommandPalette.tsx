import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProject } from '../../context/ProjectContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import {
  Search,
  LayoutDashboard,
  Box,
  FolderGit2,
  CheckSquare,
  Users,
  Truck,
  Package,
  ShieldAlert,
  GitBranch,
  IndianRupee,
  FileSpreadsheet,
  Bell,
  History,
  Presentation,
  RefreshCw,
  Sun,
  Moon,
  ArrowRight,
  Command,
  Building2,
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  subtitle: string;
  category: 'Navigation' | 'Quick Action' | 'Project Switch';
  icon: React.ElementType;
  action: () => void;
  keywords?: string;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { projects, currentProject, setCurrentProject, triggerRefresh } = useProject();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const navGo = (path: string) => {
    navigate(path);
    onClose();
  };

  const items: CommandItem[] = [
    { id: 'nav-overview', label: 'Project Command Center', subtitle: 'Executive KPIs, S-Curve & Alerts', category: 'Navigation', icon: LayoutDashboard, action: () => navGo('/'), keywords: 'dashboard home overview' },
    { id: 'nav-twin', label: '3D Digital Twin', subtitle: 'Interactive BIM model, floors & crane telemetry', category: 'Navigation', icon: Box, action: () => navGo('/digital-twin'), keywords: 'bim webgl threejs 3d' },
    { id: 'nav-tasks', label: 'Work Packages & CPM Schedule', subtitle: 'List, Gantt timeline & Kanban board', category: 'Navigation', icon: CheckSquare, action: () => navGo('/tasks'), keywords: 'tasks gantt kanban cpm critical path' },
    { id: 'nav-sim', label: 'What-If Schedule Simulator', subtitle: 'Sandbox labor & delay impact analysis', category: 'Navigation', icon: GitBranch, action: () => navGo('/simulator'), keywords: 'what if simulation scenario' },
    { id: 'nav-risk', label: 'Risk & Safety Control', subtitle: 'Deterministic risk score & incident log', category: 'Navigation', icon: ShieldAlert, action: () => navGo('/risk-safety'), keywords: 'safety hazards incidents score' },
    { id: 'nav-projects', label: 'Capital Projects Portfolio', subtitle: 'Manage sites and active BIM models', category: 'Navigation', icon: FolderGit2, action: () => navGo('/projects'), keywords: 'portfolio sites' },
    { id: 'nav-workers', label: 'Workforce Registry', subtitle: 'Crew roster, shifts & safety compliance', category: 'Navigation', icon: Users, action: () => navGo('/workers'), keywords: 'labor staff crew' },
    { id: 'nav-equipment', label: 'Heavy Machinery & Plant', subtitle: 'Cranes, pumps, utilization & maintenance', category: 'Navigation', icon: Truck, action: () => navGo('/equipment'), keywords: 'crane machinery fleet' },
    { id: 'nav-materials', label: 'Materials & Supply Chain', subtitle: 'Rebar, cement, RMC stock & transactions', category: 'Navigation', icon: Package, action: () => navGo('/materials'), keywords: 'inventory stockyard cement steel' },
    { id: 'nav-budget', label: 'Budget & Cost Intelligence', subtitle: 'Cash burn rate, EAC & category ledger', category: 'Navigation', icon: IndianRupee, action: () => navGo('/budget'), keywords: 'finance money cost eac' },
    { id: 'nav-reports', label: 'Reports & CSV Exports', subtitle: 'Printable audits & sanitized CSV download', category: 'Navigation', icon: FileSpreadsheet, action: () => navGo('/reports'), keywords: 'export pdf print csv' },
    { id: 'nav-notifs', label: 'Operational Notifications', subtitle: 'Schedule, stock & safety alerts', category: 'Navigation', icon: Bell, action: () => navGo('/notifications'), keywords: 'alerts inbox' },
    { id: 'nav-audit', label: 'Immutable Audit Trail', subtitle: 'Tamper-evident operation ledger', category: 'Navigation', icon: History, action: () => navGo('/audit-trail'), keywords: 'logs history compliance' },
    { id: 'nav-demo', label: 'Judges Walkthrough Mode', subtitle: 'Guided 8-stage interactive demonstration', category: 'Navigation', icon: Presentation, action: () => navGo('/presentation'), keywords: 'demo presentation script' },
    {
      id: 'act-risk',
      label: 'Recalculate Project Risk Score',
      subtitle: 'Run deterministic risk evaluation across all factors',
      category: 'Quick Action',
      icon: RefreshCw,
      action: async () => {
        if (currentProject) {
          try {
            await api.recalculateRisk(currentProject.id);
            triggerRefresh();
          } catch {
            // fallback mode
          }
        }
        onClose();
      },
      keywords: 'rescore recalculate risk',
    },
    {
      id: 'act-theme',
      label: theme === 'dark' ? 'Switch to Blueprint Daylight Theme' : 'Switch to Night Telemetry Theme',
      subtitle: 'Toggle light and dark interface appearance',
      category: 'Quick Action',
      icon: theme === 'dark' ? Sun : Moon,
      action: () => {
        toggleTheme();
        onClose();
      },
      keywords: 'light dark mode theme',
    },
    ...projects.map((p) => ({
      id: `proj-${p.id}`,
      label: `${p.code} — ${p.name}`,
      subtitle: `${p.progressPercentage}% complete • PM: ${p.projectManager || 'Rajesh Sharma'}`,
      category: 'Project Switch' as const,
      icon: Building2,
      action: () => {
        setCurrentProject(p);
        onClose();
      },
      keywords: `project ${p.code} ${p.name}`,
    })),
  ];

  const filtered = items.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.keywords && item.keywords.toLowerCase().includes(q))
    );
  });

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 px-4 py-3.5 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="w-4 h-4 text-emerald-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, switch project, or run quick action..."
            className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-slate-500"
            style={{ color: 'var(--text-primary)' }}
          />
          <kbd
            className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded border text-slate-400"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No matching modules or commands for "{query}"
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.action}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-emerald-500/12 border border-emerald-500/30'
                      : 'border border-transparent hover:bg-slate-500/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-500/10 text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className="text-xs font-semibold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1.5 py-0.5 rounded bg-slate-500/10">
                      {item.category}
                    </span>
                    {active && <ArrowRight className="w-3.5 h-3.5 text-emerald-500" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[10px] text-slate-400 font-mono"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-muted)',
          }}
        >
          <span className="flex items-center gap-1.5">
            <Command className="w-3 h-3" /> Use ↑↓ arrows and Enter to execute
          </span>
          <span>{filtered.length} results</span>
        </div>
      </div>
    </div>
  );
};
