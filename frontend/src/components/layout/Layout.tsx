import React, { useState, useEffect } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { CommandPalette } from './CommandPalette';
import { useProject } from '../../context/ProjectContext';
import { AlertCircle, RefreshCw, X, ArrowRight, Bell } from 'lucide-react';

export const Layout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const { isBackendConnected, triggerRefresh } = useProject();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen blueprint-bg flex flex-col font-sans" style={{ color: 'var(--text-primary)' }}>
      {/* Top Navbar */}
      <Navbar
        onOpenNotifications={() => setShowNotificationDrawer(true)}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        unreadNotificationsCount={3}
      />

      {/* Backend connection warning banner if server is off */}
      {!isBackendConnected && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-500 flex items-center justify-between sticky top-16 z-30 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Offline Prototype Mode:</strong> Backend at localhost:8080 is unreachable. Displaying cached simulation data.
            </span>
          </div>
          <button
            onClick={() => triggerRefresh()}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-1 relative">
        {/* Sidebar (Desktop Fixed + Mobile Drawer) */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          unreadCount={3}
        />

        {/* Main Content Area */}
        <main
          className={`flex-1 min-w-0 transition-all duration-300 p-4 md:p-6 overflow-y-auto ${
            sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'
          }`}
        >
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
      />

      {/* Slideout Notification Drawer */}
      {showNotificationDrawer && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowNotificationDrawer(false)}
        >
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10" onClick={(e) => e.stopPropagation()}>
            <div
              className="w-screen max-w-md border-l shadow-2xl flex flex-col"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <div
                className="p-4 border-b flex items-center justify-between"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-muted)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-500" />
                  <h2 className="text-sm font-bold tracking-wide" style={{ color: 'var(--text-primary)' }}>
                    Live Site Event Stream
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-500/15 text-red-500 border border-red-500/30">
                    3 Unread
                  </span>
                </div>
                <button
                  onClick={() => setShowNotificationDrawer(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-500/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 flex-1 overflow-y-auto space-y-3">
                <Link
                  to="/tasks"
                  onClick={() => setShowNotificationDrawer(false)}
                  className="block p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 hover:border-red-500/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-500">
                      Critical Schedule Hazard
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">10m ago</span>
                  </div>
                  <h4 className="text-xs font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                    Rebar Fixing 7th Floor delayed by 3 days
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Critical path dependency for Slab Concreting blocked. Project completion at risk of 4-day slippage.
                  </p>
                </Link>

                <Link
                  to="/materials"
                  onClick={() => setShowNotificationDrawer(false)}
                  className="block p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 hover:border-amber-500/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                      Inventory Alert
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">35m ago</span>
                  </div>
                  <h4 className="text-xs font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                    Ready-Mix Concrete below reorder point
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Current stock: 45 m³. Minimum safety buffer: 60 m³. Next pour scheduled in 36 hours.
                  </p>
                </Link>

                <Link
                  to="/equipment"
                  onClick={() => setShowNotificationDrawer(false)}
                  className="block p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 hover:border-blue-500/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                      Equipment Status
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">2h ago</span>
                  </div>
                  <h4 className="text-xs font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                    Tower Crane 01 inspection completed
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Operational clearance renewed for 30 days. No hydraulic anomalies detected.
                  </p>
                </Link>
              </div>

              <div
                className="p-3.5 border-t flex items-center justify-between"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-muted)',
                }}
              >
                <Link
                  to="/notifications"
                  onClick={() => setShowNotificationDrawer(false)}
                  className="text-xs font-semibold text-emerald-500 hover:underline flex items-center gap-1"
                >
                  View all notifications <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  onClick={() => setShowNotificationDrawer(false)}
                  className="btn-secondary py-1.5 px-3"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
