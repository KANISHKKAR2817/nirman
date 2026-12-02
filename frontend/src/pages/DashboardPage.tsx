import React, { useState, useEffect } from 'react';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';
import { DashboardSummary } from '../types';
import { KpiCard } from '../components/common/KpiCard';
import { Badge } from '../components/common/Badge';
import {
  TrendingUp,
  AlertTriangle,
  Clock,
  Users,
  Truck,
  Package,
  IndianRupee,
  ShieldAlert,
  Activity,
  ArrowRight,
  Box,
  GitBranch,
  RefreshCw,
  Calendar,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';

const INITIAL_DASHBOARD: DashboardSummary = {
  projectId: 1,
  projectName: 'NIRMAN Smart Residential Tower',
  projectCode: 'NIRMAN-SRT-01',
  overallCompletionPercentage: 48.5,
  plannedProgressPercentage: 58.0,
  activeTasksCount: 18,
  overdueTasksCount: 2,
  activeWorkersCount: 42,
  equipmentUtilizationPercentage: 76.4,
  lowStockMaterialsCount: 2,
  budgetSpent: 42500000,
  totalBudget: 85000000,
  openSafetyIncidentsCount: 3,
  currentRiskScore: 68.4,
  riskSeverity: 'HIGH',
  progressTimeline: [
    { date: 'Jan 26', plannedProgress: 5.0, actualProgress: 5.0 },
    { date: 'Feb 26', plannedProgress: 15.0, actualProgress: 16.5 },
    { date: 'Mar 26', plannedProgress: 28.0, actualProgress: 27.0 },
    { date: 'Apr 26', plannedProgress: 38.0, actualProgress: 37.5 },
    { date: 'May 26', plannedProgress: 45.0, actualProgress: 44.0 },
    { date: 'Jun 26', plannedProgress: 50.0, actualProgress: 48.5 },
    { date: 'Jul 26', plannedProgress: 58.0, actualProgress: 48.5 },
    { date: 'Aug 26 (P)', plannedProgress: 68.0 },
    { date: 'Sep 26 (P)', plannedProgress: 78.0 },
    { date: 'Oct 26 (P)', plannedProgress: 88.0 },
    { date: 'Dec 26 (P)', plannedProgress: 100.0 },
  ],
  taskStatusDistribution: {
    COMPLETED: 8,
    IN_PROGRESS: 6,
    BLOCKED: 2,
    OVERDUE: 2,
    NOT_STARTED: 4,
  },
  budgetBreakdown: [
    { category: 'Structural Concrete', planned: 25000000, actual: 23500000 },
    { category: 'Rebar & Steel', planned: 20000000, actual: 18900000 },
    { category: 'Heavy Machinery', planned: 15000000, actual: 14200000 },
    { category: 'MEP Services', planned: 12000000, actual: 6400000 },
    { category: 'Interior Finishes', planned: 13000000, actual: 2500000 },
  ],
  riskSeverityDistribution: {
    LOW: 4,
    MODERATE: 3,
    HIGH: 2,
    CRITICAL: 1,
  },
  materialStockBars: [
    { materialName: 'TMT Steel Rebar', available: 142, threshold: 50, unit: 'Tonnes' },
    { materialName: 'OPC Cement', available: 320, threshold: 500, unit: 'Bags' },
    { materialName: 'Ready-Mix Concrete', available: 45, threshold: 60, unit: 'm³' },
    { materialName: 'River Sand', available: 210, threshold: 100, unit: 'Tonnes' },
    { materialName: 'Coarse Aggregate', available: 380, threshold: 150, unit: 'Tonnes' },
  ],
  upcomingMilestones: [
    { id: 3, name: 'L8 Floor Slab Concrete Pouring', targetDate: '2026-10-18', progressPercentage: 65, status: 'IN_PROGRESS' },
    { id: 4, name: 'Elevator Shaft Concrete Curing', targetDate: '2026-10-25', progressPercentage: 40, status: 'IN_PROGRESS' },
    { id: 5, name: 'Structural Framing Signoff L1-L9', targetDate: '2026-11-10', progressPercentage: 0, status: 'PENDING' },
  ],
  criticalAlerts: [
    {
      id: 1,
      title: 'Schedule Slippage on 7th Floor Slab',
      severity: 'CRITICAL',
      message: 'Critical path task delayed by 3.5 days. Slab concreting cannot proceed until rebar tying completes.',
      timestamp: '25 mins ago',
    },
    {
      id: 2,
      title: 'Cement Stock Below Threshold',
      severity: 'HIGH',
      message: 'OPC 53 Grade Cement at 320 bags (minimum requirement 500 bags for batching).',
      timestamp: '1 hour ago',
    },
    {
      id: 3,
      title: 'Safety Hazard Reported: Zone East Scaffolding',
      severity: 'HIGH',
      message: 'Missing safety toe-boards at Level 6 exterior bracket scaffold.',
      timestamp: '3 hours ago',
    },
  ],
};

const TASK_STATUS_COLORS: Record<string, string> = {
  COMPLETED: '#10b981',
  IN_PROGRESS: '#3b82f6',
  BLOCKED: '#ef4444',
  OVERDUE: '#f59e0b',
  NOT_STARTED: '#64748b',
};

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-surface)',
  borderColor: 'var(--border-strong)',
  color: 'var(--text-primary)',
  borderRadius: '10px',
  fontSize: '11px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.35)',
};

export const DashboardPage: React.FC = () => {
  const { currentProject, refreshTrigger } = useProject();
  const [data, setData] = useState<DashboardSummary>(INITIAL_DASHBOARD);
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const fetchDashboard = async () => {
      try {
        const res = await api.getDashboard(currentProject?.id || 1);
        if (isMounted && res) {
          setData(res);
        }
      } catch (err) {
        console.warn('Using baseline dashboard fallback while backend connects:', err);
      }
    };
    fetchDashboard();
    return () => {
      isMounted = false;
    };
  }, [currentProject?.id, refreshTrigger]);

  const handleRecalculateRisk = async () => {
    try {
      setIsRecalculating(true);
      await api.recalculateRisk(currentProject?.id || 1);
      const updated = await api.getDashboard(currentProject?.id || 1);
      if (updated) setData(updated);
    } catch (err) {
      console.error('Failed to recalculate risk:', err);
    } finally {
      setIsRecalculating(false);
    }
  };

  const taskPieData = Object.entries(data.taskStatusDistribution || {}).map(([key, value]) => ({
    name: key.replace('_', ' '),
    value,
    color: TASK_STATUS_COLORS[key] || '#94a3b8',
  }));

  const totalTasksInChart = taskPieData.reduce((acc, item) => acc + item.value, 0);
  const variancePct = Number((data.overallCompletionPercentage - data.plannedProgressPercentage).toFixed(1));

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Executive Command Header */}
      <div className="panel-card p-5 md:p-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-500 border border-emerald-500/25">
                {data.projectCode}
              </span>
              <Badge
                variant={
                  data.riskSeverity === 'CRITICAL'
                    ? 'danger'
                    : data.riskSeverity === 'HIGH'
                    ? 'warning'
                    : 'success'
                }
                size="md"
              >
                Risk Index: {data.currentRiskScore.toFixed(1)} ({data.riskSeverity})
              </Badge>
              <Badge variant="info" size="md">
                14 Floors Mapped
              </Badge>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight font-display">
              {data.projectName}
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl">
              Live BIM telemetry, Critical Path Method (CPM) schedule variance, and deterministic multi-factor risk scoring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleRecalculateRisk}
              disabled={isRecalculating}
              className="btn-secondary"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-500 ${isRecalculating ? 'animate-spin' : ''}`} />
              {isRecalculating ? 'Evaluating...' : 'Recalculate Risk'}
            </button>
            <Link to="/simulator" className="btn-secondary">
              <GitBranch className="w-3.5 h-3.5 text-amber-500" />
              What-If Simulator
            </Link>
            <Link to="/digital-twin" className="btn-primary">
              <Box className="w-3.5 h-3.5" />
              Launch 3D Twin
            </Link>
          </div>
        </div>

        {/* Dual-Track Progress Comparison Bar */}
        <div
          className="mt-5 pt-4 border-t grid grid-cols-1 md:grid-cols-3 gap-4 items-center"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-400">
                Overall Structural Progress vs Planned Baseline
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="text-emerald-500 font-bold">
                  Actual: {data.overallCompletionPercentage}%
                </span>
                <span className="text-blue-400 font-semibold">
                  Planned: {data.plannedProgressPercentage}%
                </span>
                <span className={`font-bold ${variancePct < 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                  ({variancePct > 0 ? `+${variancePct}` : variancePct}%)
                </span>
              </div>
            </div>
            <div className="relative h-2.5 rounded-full bg-slate-500/15 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-blue-500/35 rounded-full transition-all duration-500"
                style={{ width: `${data.plannedProgressPercentage}%` }}
                title={`Planned Baseline: ${data.plannedProgressPercentage}%`}
              />
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${data.overallCompletionPercentage}%` }}
                title={`Actual Progress: ${data.overallCompletionPercentage}%`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-4 text-xs">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-500" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Schedule Health</div>
                <div className="font-mono font-bold text-amber-500">
                  {variancePct < 0 ? 'SLIPPING (3.5d CPM)' : 'ON SCHEDULE'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Focused 8-Card Operational KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <KpiCard
          title="Actual Progress"
          value={`${data.overallCompletionPercentage}%`}
          subtitle={`Target: ${data.plannedProgressPercentage}%`}
          icon={TrendingUp}
          change={`${variancePct}%`}
          isPositiveChange={variancePct >= 0}
          linkTo="/tasks"
        />
        <KpiCard
          title="Active Work Packages"
          value={data.activeTasksCount}
          subtitle={`${data.overdueTasksCount} overdue on CPM`}
          icon={Clock}
          alert={data.overdueTasksCount > 0}
          linkTo="/tasks"
        />
        <KpiCard
          title="Deployed Workforce"
          value={data.activeWorkersCount}
          subtitle="4 active trade shifts"
          icon={Users}
          linkTo="/workers"
        />
        <KpiCard
          title="Fleet Utilization"
          value={`${data.equipmentUtilizationPercentage}%`}
          subtitle="Heavy plant & cranes"
          icon={Truck}
          linkTo="/equipment"
        />
        <KpiCard
          title="Low Stock Alerts"
          value={data.lowStockMaterialsCount}
          subtitle="Cement & RMC buffer"
          icon={Package}
          alert={data.lowStockMaterialsCount > 0}
          linkTo="/materials"
        />
        <KpiCard
          title="Budget Drawn"
          value={`₹${(data.budgetSpent / 10000000).toFixed(2)} Cr`}
          subtitle={`of ₹${(data.totalBudget / 10000000).toFixed(1)} Cr total`}
          icon={IndianRupee}
          linkTo="/budget"
        />
        <KpiCard
          title="Open Safety Hazards"
          value={data.openSafetyIncidentsCount}
          subtitle="Requires inspection"
          icon={ShieldAlert}
          alert={data.openSafetyIncidentsCount > 0}
          linkTo="/risk-safety"
        />
        <KpiCard
          title="Composite Risk Index"
          value={data.currentRiskScore.toFixed(1)}
          subtitle={`${data.riskSeverity} severity`}
          icon={AlertTriangle}
          alert={data.currentRiskScore > 50}
          linkTo="/risk-safety"
        />
      </div>

      {/* Primary Analytics: S-Curve & Task Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 panel-card">
          <div className="panel-header">
            <div>
              <h3 className="font-bold text-sm">Project Progress S-Curve</h3>
              <p className="text-[11px] text-slate-400">Baseline Planned Trajectory vs Actual Site Completion</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-blue-400">
                <span className="w-2.5 h-0.5 bg-blue-500 rounded-full" /> Planned
              </span>
              <span className="flex items-center gap-1.5 text-emerald-500">
                <span className="w-2.5 h-0.5 bg-emerald-500 rounded-full" /> Actual
              </span>
            </div>
          </div>
          <div className="p-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.progressTimeline} margin={{ top: 10, right: 16, bottom: 0, left: -12 }}>
                <defs>
                  <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis unit="%" stroke="#64748b" tick={{ fontSize: 10 }} domain={[0, 100]} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="plannedProgress"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#plannedGrad)"
                  dot={{ r: 2.5 }}
                  name="Planned (%)"
                />
                <Area
                  type="monotone"
                  dataKey="actualProgress"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#actualGrad)"
                  dot={{ r: 3.5 }}
                  connectNulls={false}
                  name="Actual (%)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Status Donut with Center Total */}
        <div className="panel-card flex flex-col justify-between">
          <div className="panel-header">
            <div>
              <h3 className="font-bold text-sm">Task Status Breakdown</h3>
              <p className="text-[11px] text-slate-400">Distribution across site packages</p>
            </div>
            <Link to="/tasks" className="text-xs text-emerald-500 hover:underline flex items-center gap-1 font-semibold">
              All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-4 h-48 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={3}
                  stroke="none"
                >
                  {taskPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-extrabold font-mono tabular-nums">{totalTasksInChart}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400">Packages</span>
            </div>
          </div>
          <div className="px-4 pb-4 grid grid-cols-2 gap-2 text-xs">
            {taskPieData.map((t) => (
              <div key={t.name} className="flex items-center justify-between px-2 py-1 rounded-md bg-slate-500/5">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                  <span className="text-[11px] capitalize text-slate-400 truncate">{t.name}</span>
                </span>
                <span className="font-bold font-mono text-[11px] tabular-nums">{t.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Cost Breakdown */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="font-bold text-sm">Cost Breakdown (₹ Lakhs)</h3>
              <p className="text-[11px] text-slate-400">Planned Allocation vs Actual Spend</p>
            </div>
            <Link to="/budget" className="text-xs text-emerald-500 hover:underline flex items-center gap-1 font-semibold">
              Ledger <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(data.budgetBreakdown || []).map((b) => ({
                  category: b.category.split(' ')[0],
                  Planned: Math.round(b.planned / 100000),
                  Actual: Math.round(b.actual / 100000),
                }))}
                margin={{ top: 5, right: 10, bottom: 5, left: -12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="category" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="Planned" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Material Stock Health */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="font-bold text-sm">Critical Material Inventory</h3>
              <p className="text-[11px] text-slate-400">Stock vs Safety Reorder Buffer</p>
            </div>
            <Link to="/materials" className="text-xs text-emerald-500 hover:underline flex items-center gap-1 font-semibold">
              Stockyard <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-4 space-y-3.5">
            {(data.materialStockBars || []).map((mat) => {
              const ratio = Math.min(100, Math.round((mat.available / (mat.threshold * 2)) * 100));
              const isLow = mat.available < mat.threshold;
              return (
                <div key={mat.materialName} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{mat.materialName}</span>
                    <span className={`font-mono text-[11px] tabular-nums ${isLow ? 'text-red-500 font-bold' : 'text-slate-400'}`}>
                      {mat.available} / {mat.threshold} {mat.unit}
                    </span>
                  </div>
                  <div className="w-full bg-slate-500/15 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        isLow ? 'bg-red-500' : ratio < 70 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Critical Alerts & Milestones */}
        <div className="panel-card flex flex-col justify-between">
          <div className="panel-header">
            <div>
              <h3 className="font-bold text-sm">Hazards & Milestones</h3>
              <p className="text-[11px] text-slate-400">Active risks and sprint targets</p>
            </div>
            <Badge variant="danger" size="sm">
              {data.criticalAlerts?.length || 0} Alerts
            </Badge>
          </div>
          <div className="p-4 space-y-2.5 flex-1 overflow-y-auto max-h-72">
            {data.criticalAlerts?.map((alert) => (
              <Link
                to="/risk-safety"
                key={alert.id}
                className="block p-2.5 rounded-xl bg-red-500/8 border border-red-500/20 text-xs hover:border-red-500/45 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-red-500 truncate">{alert.title}</span>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">{alert.timestamp}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{alert.message}</p>
              </Link>
            ))}

            <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Approaching Milestones
              </span>
              <div className="space-y-2">
                {data.upcomingMilestones?.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between text-xs p-2 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="truncate">{m.name}</span>
                    </div>
                    <span className="font-mono text-emerald-500 font-bold shrink-0 ml-2 tabular-nums">
                      {m.progressPercentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
