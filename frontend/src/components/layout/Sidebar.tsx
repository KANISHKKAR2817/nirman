import React from 'react';
import { NavLink } from 'react-router-dom';
import { useProject } from '../../context/ProjectContext';
import {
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
  ChevronLeft,
  ChevronRight,
  HardHat,
  X,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadCount?: number;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  dotColor?: string;
  countBadge?: string;
  accent?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggle,
  mobileOpen,
  onCloseMobile,
  unreadCount = 3,
}) => {
  const { currentProject } = useProject();

  const navGroups: NavGroup[] = [
    {
      title: 'Command',
      items: [
        { to: '/', label: 'Overview', icon: LayoutDashboard },
        { to: '/digital-twin', label: '3D Digital Twin', icon: Box, accent: true },
      ],
    },
    {
      title: 'Site Operations',
      items: [
        { to: '/projects', label: 'Projects', icon: FolderGit2 },
        { to: '/tasks', label: 'Tasks & CPM', icon: CheckSquare, dotColor: 'bg-amber-400' },
        { to: '/workers', label: 'Workforce', icon: Users },
        { to: '/equipment', label: 'Equipment', icon: Truck },
        { to: '/materials', label: 'Materials', icon: Package, dotColor: 'bg-amber-400' },
      ],
    },
    {
      title: 'Intelligence',
      items: [
        { to: '/risk-safety', label: 'Risk & Safety', icon: ShieldAlert, dotColor: 'bg-red-500' },
        { to: '/simulator', label: 'What-If Simulator', icon: GitBranch, accent: true },
        { to: '/budget', label: 'Budget & Costs', icon: IndianRupee },
      ],
    },
    {
      title: 'Governance',
      items: [
        { to: '/reports', label: 'Reports & Export', icon: FileSpreadsheet },
        {
          to: '/notifications',
          label: 'Notifications',
          icon: Bell,
          countBadge: unreadCount > 0 ? String(unreadCount) : undefined,
        },
        { to: '/audit-trail', label: 'Audit Trail', icon: History },
      ],
    },
  ];

  const renderSidebarBody = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full">
        {/* Site Context Strip */}
        {!isCollapsed && (
          <div
            className="px-4 py-3 border-b"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-muted)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-500 font-mono uppercase tracking-wider">
                <HardHat className="w-3.5 h-3.5 shrink-0" />
                <span>Active Twin</span>
              </div>
              {isMobile && (
                <button
                  onClick={onCloseMobile}
                  className="p-1 rounded-md text-slate-400 hover:text-white"
                  aria-label="Close navigation menu"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div
              className="text-xs font-semibold truncate mt-1"
              style={{ color: 'var(--text-primary)' }}
            >
              {currentProject?.name || 'NIRMAN Smart Tower'}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-slate-500/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${currentProject?.progressPercentage ?? 48.5}%` }}
                />
              </div>
              <span className="text-[10px] font-mono font-semibold text-emerald-500 tabular-nums">
                {currentProject?.progressPercentage ?? 48.5}%
              </span>
            </div>
          </div>
        )}

        {/* Categorized Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-0.5">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => isMobile && onCloseMobile()}
                    title={isCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all group ${
                        isActive
                          ? 'bg-emerald-500/12 text-emerald-500 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                          : 'border border-transparent hover:bg-slate-500/10'
                      } ${isCollapsed ? 'justify-center px-2' : ''}`
                    }
                    style={({ isActive }) =>
                      !isActive ? { color: 'var(--text-secondary)' } : undefined
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && !isCollapsed && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-emerald-500" />
                        )}
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive
                              ? 'text-emerald-500'
                              : item.accent
                              ? 'text-emerald-500/80 group-hover:text-emerald-500'
                              : 'text-slate-400 group-hover:text-emerald-500'
                          }`}
                        />
                        {!isCollapsed && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                        {!isCollapsed && item.dotColor && (
                          <span className={`w-1.5 h-1.5 rounded-full ${item.dotColor} shrink-0`} />
                        )}
                        {!isCollapsed && item.countBadge && (
                          <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full bg-red-500/15 text-red-500 border border-red-500/30">
                            {item.countBadge}
                          </span>
                        )}
                        {isCollapsed && (
                          <div
                            className="absolute left-full ml-2.5 hidden group-hover:block px-2.5 py-1 text-[11px] font-semibold rounded-md border whitespace-nowrap z-50 shadow-lg"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {item.label}
                          </div>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Pinned Judge Walkthrough Card + Collapse Toggle */}
        <div
          className="p-2.5 border-t space-y-2"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-muted)',
          }}
        >
          <NavLink
            to="/presentation"
            onClick={() => isMobile && onCloseMobile()}
            title={isCollapsed ? 'Judges Walkthrough' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all border ${
                isActive
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-500 dark:text-emerald-300 border-emerald-500/25'
              } ${isCollapsed ? 'justify-center px-2' : ''}`
            }
          >
            <Presentation className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span className="truncate">Judges Walkthrough</span>}
          </NavLink>

          {!isMobile && (
            <div className="flex items-center justify-between px-1 pt-0.5">
              {!isCollapsed && (
                <span className="text-[10px] font-mono text-slate-400">
                  NIRMAN v2.0 • BIM
                </span>
              )}
              <button
                onClick={onToggle}
                className="p-1.5 rounded-md hover:bg-slate-500/10 text-slate-400 hover:text-emerald-500 transition-colors ml-auto"
                title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:flex fixed top-16 left-0 bottom-0 z-30 border-r transition-all duration-300 ease-in-out flex-col ${
          collapsed ? 'w-16' : 'w-64'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Slide-over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={onCloseMobile}
        >
          <aside
            className="w-72 max-w-[85vw] h-full border-r shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
