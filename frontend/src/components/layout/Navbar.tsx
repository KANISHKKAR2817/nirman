import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useProject } from '../../context/ProjectContext';
import { useTheme } from '../../context/ThemeContext';
import { Role } from '../../types';
import {
  Building2,
  Sun,
  Moon,
  Bell,
  Search,
  Clock,
  ChevronDown,
  UserCheck,
  RefreshCw,
  Presentation,
  Menu,
  LogOut,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

interface NavbarProps {
  onOpenNotifications: () => void;
  onOpenCommandPalette: () => void;
  onOpenMobileMenu: () => void;
  unreadNotificationsCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenNotifications,
  onOpenCommandPalette,
  onOpenMobileMenu,
  unreadNotificationsCount = 3,
}) => {
  const { user, switchDemoUser, logout } = useAuth();
  const { currentProject, projects, setCurrentProject, triggerRefresh, isBackendConnected } = useProject();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [timeStr, setTimeStr] = useState<string>('');
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleQuickRecalculate = async () => {
    try {
      setIsRecalculating(true);
      if (currentProject) {
        await api.recalculateRisk(currentProject.id);
        triggerRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsRecalculating(false);
    }
  };

  return (
    <header
      className="sticky top-0 z-40 h-16 border-b backdrop-blur-md px-3 md:px-5 flex items-center justify-between gap-3 transition-colors"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Left: Hamburger + Brand + Active Project Selector */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-500/10 text-slate-400"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-sm shadow-emerald-950/30 group-hover:scale-105 transition-transform">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="font-display tracking-wider font-extrabold text-sm text-emerald-500">
                NIRMAN
              </span>
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                BIM
              </span>
            </div>
            <span className="text-[10px] font-medium text-slate-400 block -mt-0.5 tracking-tight">
              3D Digital Twin
            </span>
          </div>
        </Link>

        {/* Project Selector */}
        <div className="hidden md:flex items-center min-w-0">
          <div className="h-5 w-px bg-slate-500/20 mx-2" />
          <select
            value={currentProject?.id || 1}
            onChange={(e) => {
              const p = projects.find((proj) => proj.id === Number(e.target.value));
              if (p) setCurrentProject(p);
            }}
            aria-label="Select active construction project"
            className="select-field max-w-[230px] truncate py-1.5 text-xs"
          >
            {projects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.code} — {proj.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Center: Command Palette Trigger & Telemetry */}
      <div className="flex items-center gap-2.5 flex-1 justify-center max-w-xl">
        <button
          onClick={onOpenCommandPalette}
          className="w-full max-w-xs md:max-w-sm flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-xs text-slate-400 hover:border-emerald-500/50 transition-colors"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">Search modules, tasks, or switch site...</span>
          </span>
          <kbd
            className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono rounded border text-slate-400 shrink-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            ⌘K
          </kbd>
        </button>

        {/* Live Site Clock */}
        <div
          className="hidden xl:flex items-center gap-1.5 text-[11px] text-slate-400 border px-2.5 py-1.5 rounded-lg font-mono tabular-nums shrink-0"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <Clock className="w-3.5 h-3.5 text-emerald-500" />
          <span>{timeStr}</span>
        </div>

        {/* Backend Connectivity Status */}
        <div
          className={`hidden md:flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border font-medium shrink-0 ${
            isBackendConnected
              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
              : 'bg-amber-500/10 text-amber-500 border-amber-500/25'
          }`}
          title={isBackendConnected ? 'Spring Boot API Connected (8080)' : 'Offline Simulation Fallback'}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isBackendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
            }`}
          />
          <span>{isBackendConnected ? 'API Live' : 'Offline Mode'}</span>
        </div>
      </div>

      {/* Right: Actions, Notifications, Theme, User */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          onClick={handleQuickRecalculate}
          disabled={isRecalculating}
          className="hidden xl:inline-flex btn-secondary py-1.5 px-2.5"
          title="Trigger deterministic rule-based risk recalculation"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-500 ${isRecalculating ? 'animate-spin' : ''}`} />
          <span>Re-score</span>
        </button>

        <button
          onClick={() => navigate('/presentation')}
          className="hidden sm:inline-flex btn-primary py-1.5 px-2.5"
        >
          <Presentation className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Demo Mode</span>
        </button>

        {/* Notifications Drawer Trigger */}
        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-lg hover:bg-slate-500/10 text-slate-400 hover:text-emerald-500 transition-colors"
          title="Open Live Notifications Drawer"
          aria-label="Open Live Notifications Drawer"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-slate-500/10 text-slate-400 hover:text-emerald-500 transition-colors"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* Demo User Switcher Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
            className="flex items-center gap-2 p-1 pr-2 rounded-lg border hover:border-emerald-500/40 text-left transition-colors"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="w-7 h-7 rounded-md bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-xs font-bold text-emerald-500">
              {user?.fullName.charAt(0) || 'U'}
            </div>
            <div className="hidden xl:block text-xs">
              <div
                className="font-semibold leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {user?.fullName || 'Demo User'}
              </div>
              <div className="text-[10px] text-emerald-500 uppercase tracking-wider font-mono">
                {user?.role?.replace('_', ' ') || 'PROJECT MANAGER'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {isRoleDropdownOpen && (
            <div
              className="absolute right-0 mt-2 w-60 rounded-xl border shadow-2xl py-1.5 z-50 text-xs animate-fade-in"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <div
                className="px-3 py-2 border-b text-[10px] font-bold uppercase tracking-wider text-slate-400"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Switch Demo Persona (RBAC)
              </div>
              {(['PROJECT_MANAGER', 'SITE_ENGINEER', 'SAFETY_OFFICER', 'ADMIN'] as Role[]).map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    switchDemoUser(r);
                    setIsRoleDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 hover:bg-slate-500/10 flex items-center justify-between transition-colors ${
                    user?.role === r ? 'bg-emerald-500/10 text-emerald-500 font-semibold' : ''
                  }`}
                  style={user?.role !== r ? { color: 'var(--text-primary)' } : undefined}
                >
                  <div>
                    <div className="capitalize">{r.toLowerCase().replace('_', ' ')}</div>
                    <div className="text-[10px] text-slate-400">
                      {r === 'PROJECT_MANAGER' && 'Rajesh Sharma • Full approvals'}
                      {r === 'SITE_ENGINEER' && 'Aakash Patel • Zone progress'}
                      {r === 'SAFETY_OFFICER' && 'Harpreet Singh • Hazard control'}
                      {r === 'ADMIN' && 'Vikramaditya Rao • Governance'}
                    </div>
                  </div>
                  {user?.role === r && <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                </button>
              ))}
              <div className="mt-1.5 pt-1.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  onClick={() => {
                    setIsRoleDropdownOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-red-500/10 text-red-500 flex items-center gap-2 font-semibold transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
