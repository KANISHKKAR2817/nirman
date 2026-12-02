import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth, DEMO_USERS } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Role } from '../types';
import { LoginTwinScene } from '../components/three/LoginTwinScene';
import {
  Building2,
  Lock,
  User as UserIcon,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Sun,
  Moon,
  ShieldCheck,
  Sparkles,
  RotateCcw,
} from 'lucide-react';

const ROLE_SHORT_LABELS: Record<Role, string> = {
  PROJECT_MANAGER: 'PM',
  SITE_ENGINEER: 'Engineer',
  SAFETY_OFFICER: 'Safety',
  ADMIN: 'Admin',
};

type LiftPhase = 'CARRYING' | 'LOWERING' | 'UNLATCHING' | 'LOCKED';

export const LoginPage: React.FC = () => {
  const { isAuthenticated, login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [username, setUsername] = useState('pm_sharma');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('SITE_ENGINEER');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<Role | null>(null);

  const [liftKey, setLiftKey] = useState(0);
  const [liftPhase, setLiftPhase] = useState<LiftPhase>('CARRYING');

  useEffect(() => {
    setLiftPhase('CARRYING');
    const t1 = setTimeout(() => setLiftPhase('LOWERING'), 950);
    const t2 = setTimeout(() => setLiftPhase('UNLATCHING'), 1900);
    const t3 = setTimeout(() => setLiftPhase('LOCKED'), 2550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [liftKey]);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'LOGIN'
          ? await login(username, password)
          : await register({ username, email, password, fullName, role });

      if (result.ok) {
        navigate(from, { replace: true });
      } else {
        setError(result.error || 'Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoQuickLogin = async (demoRole: Role) => {
    const demo = DEMO_USERS[demoRole];
    setError(null);
    setDemoLoadingRole(demoRole);
    setUsername(demo.username);
    setPassword('password123');
    setMode('LOGIN');

    try {
      const result = await login(demo.username, 'password123');
      if (result.ok) {
        navigate(from, { replace: true });
      } else {
        setError(result.error || 'Demo sign-in failed.');
      }
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const phaseLabel: Record<LiftPhase, string> = {
    CARRYING: 'TC-01 SLEWING MODULE INBOUND',
    LOWERING: 'LOWERING ONTO SITE PAD',
    UNLATCHING: 'UNLATCHING HOIST CABLES',
    LOCKED: 'AUTH MODULE SEATED • READY',
  };

  return (
    <div
      className="min-h-screen grid grid-cols-1 lg:grid-cols-12 overflow-x-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Left Column: Live Interactive 3D WebGL BIM Showcase */}
      <div className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-[#050912] text-slate-100 flex-col justify-between border-r border-slate-800/70">
        {/* Ambient Depth Glows */}
        <div className="absolute -top-32 right-10 w-[30rem] h-[30rem] rounded-full bg-emerald-500/10 blur-[130px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[26rem] h-[26rem] rounded-full bg-blue-500/10 blur-[120px] pointer-events-none" />

        {/* Full-Bleed Live 3D BIM Canvas */}
        <div className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing">
          <LoginTwinScene />
        </div>

        {/* Top HUD Bar */}
        <div className="relative z-10 flex items-center justify-between p-10 xl:p-12 pointer-events-none">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-700 flex items-center justify-center text-white shadow-lg shadow-emerald-950/50">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-lg tracking-wider text-white">
                  NIRMAN
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm">
                  3D DIGITAL TWIN
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                निर्माण • Intelligent Construction OS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-slate-800 text-[11px] font-mono text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>SRT-01 • DRAG TO ORBIT</span>
          </div>
        </div>

        {/* Bottom Gradient Scrim + Clean Non-Overlapping Telemetry */}
        <div className="relative z-10 p-10 xl:p-12 pt-20 bg-gradient-to-t from-[#050912] via-[#050912]/85 to-transparent pointer-events-none space-y-5">
          {/* Clean Horizontal Status Strip */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/12 border border-emerald-500/30 text-emerald-400">
              48.5% STRUCTURAL SYNC
            </span>
            <span className="px-2.5 py-1 rounded-md bg-amber-500/12 border border-amber-500/30 text-amber-400">
              L7 SLAB • CPM CRITICAL
            </span>
            <span className="px-2.5 py-1 rounded-md bg-blue-500/12 border border-blue-500/30 text-blue-400">
              TC-01 CRANE • 84% UTIL
            </span>
          </div>

          <div className="max-w-lg space-y-2">
            <h1 className="font-display text-3xl xl:text-4xl font-extrabold tracking-tight leading-[1.12] text-white">
              Precision BIM Telemetry for{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                High-Rise Execution.
              </span>
            </h1>
            <p className="text-xs xl:text-sm text-slate-400 leading-relaxed">
              Unify 3D spatial progress, Critical Path Method scheduling, and deterministic multi-factor risk intelligence in one command center.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-4 border-t border-slate-800/80 max-w-lg">
            <div>
              <div className="text-base font-extrabold font-mono text-white">14 Floors</div>
              <div className="text-[11px] text-slate-400">Live WebGL BIM</div>
            </div>
            <div>
              <div className="text-base font-extrabold font-mono text-emerald-400">CPM DAG</div>
              <div className="text-[11px] text-slate-400">What-If Sandbox</div>
            </div>
            <div>
              <div className="text-base font-extrabold font-mono text-amber-400">40/35/25</div>
              <div className="text-[11px] text-slate-400">Explainable Risk</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Crane Rigging Zone & Authentication Module */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 xl:p-12 relative overflow-hidden">
        {/* Top Utility Bar */}
        <div className="relative z-20 flex items-center justify-between">
          <div className="flex lg:hidden items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base tracking-wider text-emerald-500">
                NIRMAN
              </span>
              <span className="block text-[10px] text-slate-400 -mt-0.5">3D Digital Twin</span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono text-slate-400">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                liftPhase === 'LOCKED' ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span>{phaseLabel[liftPhase]}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLiftKey((k) => k + 1)}
              className="px-2.5 py-1.5 rounded-xl border text-[11px] font-mono text-slate-400 hover:text-emerald-500 hover:border-emerald-500/40 transition-colors flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
              title="Replay Crane Placement Animation"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Replay Lift</span>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border hover:border-emerald-500/40 transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>
          </div>
        </div>

        {/* Overhead Crane Gantry & Trolley Track */}
        <div
          key={`gantry-${liftKey}`}
          className="relative z-10 w-full max-w-md mx-auto pt-3 pointer-events-none animate-crane-gantry"
        >
          <svg viewBox="0 0 420 46" className="w-full h-11 overflow-visible" fill="none">
            <line x1="0" y1="10" x2="420" y2="10" stroke="#f59e0b" strokeOpacity="0.6" strokeWidth="2" />
            <line x1="0" y1="20" x2="420" y2="20" stroke="#f59e0b" strokeOpacity="0.4" strokeWidth="1.5" />
            {Array.from({ length: 14 }, (_, i) => (
              <path
                key={i}
                d={`M${i * 30} 10 L${i * 30 + 15} 20 L${(i + 1) * 30} 10`}
                stroke="#f59e0b"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            ))}

            <g className="animate-crane-trolley">
              <rect x="190" y="6" width="40" height="16" rx="3" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
              <circle cx="200" cy="14" r="2.2" fill="#f59e0b" />
              <circle cx="220" cy="14" r="2.2" fill="#f59e0b" />
              <path d="M210 22 L210 34" stroke="#f59e0b" strokeWidth="2" />
              <path
                d="M206 34 C206 39, 214 39, 214 35"
                stroke="#fbbf24"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>

        {/* Center Landing Zone + Crane-Suspended Auth Module */}
        <div className="relative w-full max-w-sm mx-auto my-auto py-3">
          <div
            key={`datum-${liftKey}`}
            className="absolute -inset-2.5 rounded-2xl border-2 border-dashed border-emerald-500/50 pointer-events-none animate-crane-datum"
          >
            <div className="absolute -bottom-5 right-1 text-[9px] font-mono text-emerald-500 tracking-wider">
              PAD DATUM • X:0.0 Y:0.0
            </div>
          </div>

          <div key={`module-${liftKey}`} className="relative animate-crane-module">
            <div
              key={`cables-${liftKey}`}
              className="w-full flex flex-col items-center pointer-events-none -mt-10 mb-1 animate-crane-cables"
            >
              <svg viewBox="0 0 320 44" className="w-full h-11 overflow-visible" fill="none">
                <line x1="160" y1="-10" x2="160" y2="12" stroke="#f59e0b" strokeWidth="2" />
                <circle cx="160" cy="14" r="3.5" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.8" />
                <line x1="158" y1="16" x2="46" y2="42" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 2" />
                <line x1="162" y1="16" x2="274" y2="42" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 2" />
                <rect x="38" y="34" width="244" height="5" rx="2" fill="#f59e0b" fillOpacity="0.85" />
                <circle cx="46" cy="42" r="3" fill="#10b981" />
                <circle cx="274" cy="42" r="3" fill="#10b981" />
              </svg>
            </div>

            <div
              className="relative rounded-2xl border p-7 sm:p-8 space-y-6 backdrop-blur-xl shadow-[0_24px_64px_-16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
              }}
            >
              {/* Subtle Precision Corner Alignment Ticks */}
              <span className="pointer-events-none absolute top-2.5 left-2.5 w-2 h-2 border-t border-l border-emerald-500/40 rounded-tl-sm" />
              <span className="pointer-events-none absolute top-2.5 right-2.5 w-2 h-2 border-t border-r border-emerald-500/40 rounded-tr-sm" />
              <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-2 h-2 border-b border-l border-emerald-500/40 rounded-bl-sm" />
              <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-2 h-2 border-b border-r border-emerald-500/40 rounded-br-sm" />

              {/* Header */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Access Terminal • SRT-01
                  </span>

                  {/* Compact Segmented Mode Pill */}
                  <div
                    className="inline-flex p-0.5 rounded-lg border text-[11px]"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMode('LOGIN');
                        setError(null);
                      }}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                        mode === 'LOGIN'
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'text-slate-400 hover:text-emerald-500'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('REGISTER');
                        setError(null);
                      }}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                        mode === 'REGISTER'
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'text-slate-400 hover:text-emerald-500'
                      }`}
                    >
                      Register
                    </button>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight">
                    {mode === 'LOGIN' ? 'Sign in to NIRMAN' : 'Create site account'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {mode === 'LOGIN'
                      ? 'Enter your site credentials to open the 3D BIM workspace.'
                      : 'Provision a new role-scoped personnel account.'}
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500 flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'REGISTER' && (
                  <>
                    <div>
                      <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                        Full Name
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="Ananya Verma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="input-field py-2.5"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                          Work Email
                        </label>
                        <div className="relative">
                          <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                          <input
                            required
                            type="email"
                            placeholder="ananya@nirman.build"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="input-field py-2.5 pl-8"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                          Role
                        </label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value as Role)}
                          className="select-field py-2.5"
                        >
                          <option value="SITE_ENGINEER">Site Engineer</option>
                          <option value="PROJECT_MANAGER">Project Manager</option>
                          <option value="SAFETY_OFFICER">Safety Officer</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      required
                      type="text"
                      autoComplete="username"
                      placeholder="pm_sharma"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="input-field py-2.5 pl-10 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'LOGIN' ? 'current-password' : 'new-password'}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field py-2.5 pl-10 pr-10 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-emerald-500 transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full btn-primary py-3 text-xs font-semibold tracking-wide shadow-glow-emerald"
                >
                  <span>
                    {submitting
                      ? 'Authenticating...'
                      : mode === 'LOGIN'
                      ? 'Launch Workspace'
                      : 'Create Account & Launch'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Sleek Inline Demo Role Bar */}
              <div className="pt-4 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span className="flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="w-3 h-3 text-emerald-500" />
                    Quick Demo Sign-In
                  </span>
                  <span>pw: password123</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {(Object.keys(DEMO_USERS) as Role[]).map((demoRole) => {
                    const demo = DEMO_USERS[demoRole];
                    const isBusy = demoLoadingRole === demoRole;
                    const isActive = username === demo.username;
                    return (
                      <button
                        key={demoRole}
                        type="button"
                        disabled={demoLoadingRole !== null}
                        onClick={() => handleDemoQuickLogin(demoRole)}
                        title={`${demo.fullName} (${demo.username})`}
                        className={`px-2 py-2 rounded-lg border text-center transition-all disabled:opacity-60 ${
                          isActive
                            ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-500'
                            : 'hover:border-emerald-500/40 text-slate-400 hover:text-emerald-500'
                        }`}
                        style={
                          !isActive
                            ? {
                                backgroundColor: 'var(--bg-muted)',
                                borderColor: 'var(--border-subtle)',
                              }
                            : undefined
                        }
                      >
                        <div className="text-[11px] font-semibold truncate">
                          {ROLE_SHORT_LABELS[demoRole]}
                        </div>
                        {isBusy && <span className="sr-only">Signing in...</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-20 flex items-center justify-between text-[10px] font-mono text-slate-400 pt-4">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            JWT Protected Workspace
          </span>
          <span>RBAC • Spring Security 6</span>
        </div>
      </div>
    </div>
  );
};
