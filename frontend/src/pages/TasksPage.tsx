import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';
import { Task, ConstructionZone } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { CpmGanttView } from '../components/tasks/CpmGanttView';
import { CpmNetworkView } from '../components/tasks/CpmNetworkView';
import {
  CheckSquare,
  Plus,
  Search,
  AlertTriangle,
  AlertCircle,
  Flame,
  GitBranch,
  List,
  GanttChart,
  Network,
  Columns3,
  X,
  ArrowRight,
  ArrowLeft,
  Clock,
  IndianRupee,
  Layers,
  Users,
  CheckCircle2,
} from 'lucide-react';

type ViewMode = 'LIST' | 'GANTT' | 'CPM_DAG' | 'KANBAN';

export const TasksPage: React.FC = () => {
  const { currentProject, triggerRefresh } = useProject();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [zones, setZones] = useState<ConstructionZone[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('LIST');

  // Inspector Drawer & Modal States
  const [inspectedTaskId, setInspectedTaskId] = useState<number | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');

  const [newTask, setNewTask] = useState({
    taskCode: '',
    name: '',
    description: '',
    zoneId: 1,
    assignedTeam: 'Civil Concrete Crew A',
    startDate: '2026-10-15',
    dueDate: '2026-10-25',
    estimatedDurationDays: 10,
    progressPercentage: 0,
    priority: 'HIGH' as const,
    estimatedCost: 1200000,
    weight: 1.0,
    prerequisiteTaskIds: [] as number[],
  });

  useEffect(() => {
    const fetchTasksAndZones = async () => {
      try {
        const [taskData, zoneData] = await Promise.all([
          api.getTasks({ projectId: currentProject?.id || 1 }),
          api.getZones(currentProject?.id || 1),
        ]);
        if (taskData) setTasks(taskData);
        if (zoneData) setZones(zoneData);
      } catch (err) {
        console.warn('Fallback loading tasks:', err);
      }
    };
    fetchTasksAndZones();
  }, [currentProject?.id]);

  const handleUpdateProgress = async (task: Task, newProgress: number) => {
    const clamped = Math.max(0, Math.min(100, newProgress));
    if (clamped === 100 && task.prerequisiteTaskIds && task.prerequisiteTaskIds.length > 0) {
      const incompletePrereqs = tasks.filter(
        (t) => task.prerequisiteTaskIds?.includes(t.id) && t.progressPercentage < 100
      );
      if (incompletePrereqs.length > 0) {
        setEditingTask(task);
        setIsOverrideModalOpen(true);
        return;
      }
    }

    const updatedStatus: Task['status'] =
      clamped === 100 ? 'COMPLETED' : clamped > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';

    try {
      await api.updateTaskProgress(task.id, clamped, updatedStatus);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, progressPercentage: clamped, status: updatedStatus } : t
        )
      );
      triggerRefresh();
    } catch (err) {
      console.error('Failed to update progress on backend:', err);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, progressPercentage: clamped, status: updatedStatus } : t
        )
      );
    }
  };

  const handleApplyOverrideCompletion = async () => {
    if (!editingTask || !overrideReason.trim()) return;
    try {
      await api.updateTaskProgress(editingTask.id, 100, 'COMPLETED', overrideReason);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id
            ? { ...t, progressPercentage: 100, status: 'COMPLETED', overrideReason }
            : t
        )
      );
      setIsOverrideModalOpen(false);
      setOverrideReason('');
      triggerRefresh();
    } catch (err) {
      console.error(err);
      setIsOverrideModalOpen(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createTask(
        {
          ...newTask,
          projectId: currentProject?.id || 1,
          status: 'NOT_STARTED',
          actualCost: 0,
        },
        currentProject?.id || 1
      );
      setTasks((prev) => [...prev, created]);
      setIsCreateModalOpen(false);
      triggerRefresh();
    } catch (err) {
      console.error(err);
      const fallbackTask: Task = {
        id: Date.now(),
        ...newTask,
        projectId: currentProject?.id || 1,
        status: 'NOT_STARTED',
        actualCost: 0,
      };
      setTasks((prev) => [...prev, fallbackTask]);
      setIsCreateModalOpen(false);
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch =
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.taskCode.toLowerCase().includes(search.toLowerCase()) ||
        (t.assignedTeam && t.assignedTeam.toLowerCase().includes(search.toLowerCase()));
      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
      const matchesZone = zoneFilter === 'ALL' || String(t.zoneId) === zoneFilter;
      const matchesCritical = !criticalOnly || !!t.isCriticalPath;
      return matchesSearch && matchesStatus && matchesZone && matchesCritical;
    });
  }, [tasks, search, statusFilter, zoneFilter, criticalOnly]);

  // CPM Summary Metrics
  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;
  const criticalCount = tasks.filter((t) => t.isCriticalPath).length;
  const bottleneckCount = tasks.filter(
    (t) => t.status === 'OVERDUE' || t.status === 'BLOCKED'
  ).length;
  const nonCriticalTasks = tasks.filter((t) => !t.isCriticalPath);
  const avgSlack = nonCriticalTasks.length
    ? (
        nonCriticalTasks.reduce((acc, t) => acc + (t.slackDays ?? 4), 0) /
        nonCriticalTasks.length
      ).toFixed(1)
    : '0.0';

  const inspectedTask = tasks.find((t) => t.id === inspectedTaskId) || null;
  const upstreamTasks = inspectedTask
    ? tasks.filter((t) => inspectedTask.prerequisiteTaskIds?.includes(t.id))
    : [];
  const downstreamTasks = inspectedTask
    ? tasks.filter((t) => t.prerequisiteTaskIds?.includes(inspectedTask.id))
    : [];

  const kanbanColumns: Array<{
    status: Task['status'];
    label: string;
    dot: string;
  }> = [
    { status: 'NOT_STARTED', label: 'Not Started', dot: 'bg-slate-400' },
    { status: 'IN_PROGRESS', label: 'In Progress', dot: 'bg-blue-500' },
    { status: 'OVERDUE', label: 'Overdue', dot: 'bg-amber-500' },
    { status: 'BLOCKED', label: 'Blocked', dot: 'bg-red-500' },
    { status: 'COMPLETED', label: 'Completed', dot: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight font-display flex items-center gap-2.5">
            <CheckSquare className="w-6 h-6 text-emerald-500" />
            Work Packages & CPM Schedule
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Critical Path Method (CPM) dependency network, float analysis, date-aligned Gantt, and progress governance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 4-Mode View Switcher */}
          <div
            className="border p-1 rounded-xl flex items-center gap-1 text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {(
              [
                { id: 'LIST', label: 'List', icon: List },
                { id: 'GANTT', label: 'Gantt CPM', icon: GanttChart },
                { id: 'CPM_DAG', label: 'CPM Network', icon: Network },
                { id: 'KANBAN', label: 'Kanban', icon: Columns3 },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-emerald-500'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{v.label}</span>
                </button>
              );
            })}
          </div>

          <Link to="/simulator" className="btn-secondary">
            <GitBranch className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">What-If</span>
          </Link>

          <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Work Package
          </button>
        </div>
      </div>

      {/* CPM Telemetry Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Work Packages</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">{tasks.length}</div>
          <div className="text-[11px] text-emerald-500 mt-0.5">
            {completedCount} completed ({tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0}%)
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400 flex items-center gap-1.5">
            Critical Path Chain
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-red-500">
            {criticalCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">0d total float (zero slack)</div>
        </div>

        <div className={`panel-card p-4 ${bottleneckCount > 0 ? 'border-amber-500/40 bg-amber-500/[0.04]' : ''}`}>
          <div className="text-[11px] uppercase font-semibold text-slate-400">Schedule Bottlenecks</div>
          <div
            className={`text-2xl font-extrabold font-mono tabular-nums mt-1 ${
              bottleneckCount > 0 ? 'text-amber-500' : 'text-emerald-500'
            }`}
          >
            {bottleneckCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Overdue or blocked tasks</div>
        </div>

        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Non-Critical Float</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-blue-500">
            +{avgSlack}d
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Mean available slack</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by task code, activity name, or contractor crew..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>

        <button
          type="button"
          onClick={() => setCriticalOnly(!criticalOnly)}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap ${
            criticalOnly
              ? 'bg-red-500/15 text-red-500 border-red-500/40'
              : 'btn-secondary'
          }`}
        >
          <Flame className={`w-3.5 h-3.5 ${criticalOnly ? 'text-red-500' : 'text-slate-400'}`} />
          Critical Path Only ({criticalCount})
        </button>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="select-field md:w-44"
        >
          <option value="ALL">All Statuses</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="OVERDUE">Overdue</option>
          <option value="BLOCKED">Blocked</option>
          <option value="NOT_STARTED">Not Started</option>
        </select>

        <select
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="select-field md:w-48"
        >
          <option value="ALL">All Construction Zones</option>
          {zones.map((z) => (
            <option key={z.id} value={String(z.id)}>
              Lvl {z.floorLevel}: {z.name}
            </option>
          ))}
        </select>
      </div>

      {/* View Mode: LIST */}
      {viewMode === 'LIST' && (
        <div className="panel-card overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <div className="text-sm font-bold">No work packages match your filters</div>
              <p className="text-xs text-slate-400">
                Try clearing search keywords or disabling the Critical Path filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead
                  className="border-b text-slate-400 font-semibold uppercase tracking-wider text-[10px]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-muted)',
                  }}
                >
                  <tr>
                    <th className="p-3.5">Code & Work Package</th>
                    <th className="p-3.5">Zone & Crew</th>
                    <th className="p-3.5">Schedule Window</th>
                    <th className="p-3.5">CPM Float</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 w-44">Progress</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {filteredTasks.map((t) => {
                    const isSelected = inspectedTaskId === t.id;
                    return (
                      <tr
                        key={t.id}
                        onClick={() => setInspectedTaskId(t.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-500/8' : 'hover:bg-slate-500/5'
                        }`}
                      >
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-emerald-500">{t.taskCode}</span>
                            {t.prerequisiteTaskCodes && t.prerequisiteTaskCodes.length > 0 && (
                              <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-slate-500/10">
                                ← {t.prerequisiteTaskCodes.join(', ')}
                              </span>
                            )}
                          </div>
                          <div className="font-semibold mt-0.5">{t.name}</div>
                          {t.overrideReason && (
                            <div className="text-[10px] text-amber-500 mt-0.5 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Override: {t.overrideReason}
                            </div>
                          )}
                        </td>
                        <td className="p-3.5">
                          <div className="font-medium">{t.zoneName || `Zone ${t.zoneId}`}</div>
                          <div className="text-[11px] text-slate-400">
                            {t.assignedTeam || 'Structural Subcontractor'}
                          </div>
                        </td>
                        <td className="p-3.5 font-mono text-[11px] text-slate-400 tabular-nums">
                          <div>{t.startDate}</div>
                          <div className={t.status === 'OVERDUE' ? 'text-red-500 font-bold' : ''}>
                            → {t.dueDate} ({t.estimatedDurationDays}d)
                          </div>
                        </td>
                        <td className="p-3.5">
                          {t.isCriticalPath ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-red-500/12 text-red-500 border border-red-500/30">
                              <Flame className="w-3 h-3" /> CRITICAL (0d)
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-[11px] tabular-nums">
                              +{t.slackDays ?? 4}d float
                            </span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <Badge
                            variant={
                              t.status === 'COMPLETED'
                                ? 'success'
                                : t.status === 'OVERDUE' || t.status === 'BLOCKED'
                                ? 'danger'
                                : t.status === 'IN_PROGRESS'
                                ? 'info'
                                : 'neutral'
                            }
                          >
                            {t.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={t.progressPercentage}
                              onChange={(e) => handleUpdateProgress(t, Number(e.target.value))}
                              className="w-24 accent-emerald-500 cursor-pointer"
                            />
                            <span className="font-mono font-bold w-10 text-right tabular-nums">
                              {t.progressPercentage}%
                            </span>
                          </div>
                        </td>
                        <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleUpdateProgress(t, 100)}
                            disabled={t.progressPercentage === 100}
                            className="btn-secondary py-1 px-2.5 text-[11px]"
                          >
                            Complete ✓
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* View Mode: GANTT CPM */}
      {viewMode === 'GANTT' && (
        <CpmGanttView
          tasks={filteredTasks}
          selectedTaskId={inspectedTaskId}
          onSelectTask={(task) => setInspectedTaskId(task.id)}
        />
      )}

      {/* View Mode: CPM NETWORK DAG */}
      {viewMode === 'CPM_DAG' && (
        <CpmNetworkView
          tasks={filteredTasks}
          selectedTaskId={inspectedTaskId}
          onSelectTask={(task) => setInspectedTaskId(task.id)}
        />
      )}

      {/* View Mode: KANBAN (5 columns including OVERDUE) */}
      {viewMode === 'KANBAN' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {kanbanColumns.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <div key={col.status} className="panel-card p-3.5 flex flex-col min-h-[320px]">
                <div
                  className="flex items-center justify-between pb-3 border-b mb-3"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span className="flex items-center gap-2 font-bold text-[11px] uppercase tracking-wider text-slate-400">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                    {col.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-500/10 text-slate-400 tabular-nums">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1 overflow-y-auto">
                  {colTasks.length === 0 ? (
                    <div className="text-[11px] text-slate-500 text-center py-8 border border-dashed rounded-xl" style={{ borderColor: 'var(--border-subtle)' }}>
                      No {col.label.toLowerCase()} tasks
                    </div>
                  ) : (
                    colTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => setInspectedTaskId(t.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all space-y-2 text-xs hover:border-emerald-500/50 ${
                          inspectedTaskId === t.id ? 'border-emerald-500 ring-1 ring-emerald-500/30' : ''
                        }`}
                        style={{
                          backgroundColor: 'var(--bg-muted)',
                          ...(inspectedTaskId === t.id ? {} : { borderColor: 'var(--border-subtle)' }),
                        }}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <span className="font-mono font-bold text-emerald-500 text-[11px]">
                            {t.taskCode}
                          </span>
                          {t.isCriticalPath && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold bg-red-500/12 text-red-500 px-1.5 py-0.5 rounded border border-red-500/30">
                              <Flame className="w-2.5 h-2.5" /> CPM
                            </span>
                          )}
                        </div>
                        <div className="font-semibold leading-snug">{t.name}</div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                          <span>Due {t.dueDate}</span>
                          <span className="font-bold text-emerald-500 tabular-nums">
                            {t.progressPercentage}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-500/15 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              t.isCriticalPath ? 'bg-red-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${t.progressPercentage}%` }}
                          />
                        </div>
                        {t.progressPercentage < 100 && (
                          <div
                            className="pt-1 flex items-center justify-end gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => handleUpdateProgress(t, t.progressPercentage + 25)}
                              className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-500/10 hover:bg-emerald-500/15 hover:text-emerald-500 transition-colors"
                            >
                              +25%
                            </button>
                            <button
                              onClick={() => handleUpdateProgress(t, 100)}
                              className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-colors"
                            >
                              Done ✓
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Slide-Over Task & CPM Dependency Inspector Drawer */}
      {inspectedTask && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-black/55 backdrop-blur-sm animate-fade-in"
          onClick={() => setInspectedTaskId(null)}
        >
          <div
            className="absolute inset-y-0 right-0 max-w-full flex pl-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-screen max-w-md border-l shadow-2xl flex flex-col"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
              }}
            >
              {/* Drawer Header */}
              <div
                className="p-5 border-b flex items-start justify-between gap-3"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-muted)',
                }}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-500 border border-emerald-500/25">
                      {inspectedTask.taskCode}
                    </span>
                    {inspectedTask.isCriticalPath ? (
                      <Badge variant="danger" size="sm">
                        <Flame className="w-3 h-3" /> CRITICAL PATH (0d Float)
                      </Badge>
                    ) : (
                      <Badge variant="info" size="sm">
                        Float: +{inspectedTask.slackDays ?? 4}d
                      </Badge>
                    )}
                    <Badge
                      variant={
                        inspectedTask.status === 'COMPLETED'
                          ? 'success'
                          : inspectedTask.status === 'OVERDUE' || inspectedTask.status === 'BLOCKED'
                          ? 'danger'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {inspectedTask.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <h3 className="font-display font-bold text-base leading-snug">
                    {inspectedTask.name}
                  </h3>
                </div>
                <button
                  onClick={() => setInspectedTaskId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-500/10"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="p-5 flex-1 overflow-y-auto space-y-5 text-xs">
                {inspectedTask.description && (
                  <p className="text-slate-400 leading-relaxed">{inspectedTask.description}</p>
                )}

                {/* Progress Controls */}
                <div
                  className="p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-400">Completion Progress</span>
                    <span className="font-mono text-base font-extrabold text-emerald-500 tabular-nums">
                      {inspectedTask.progressPercentage}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={inspectedTask.progressPercentage}
                    onChange={(e) => handleUpdateProgress(inspectedTask, Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <div className="grid grid-cols-5 gap-1.5">
                    {[0, 25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleUpdateProgress(inspectedTask, pct)}
                        className={`py-1 rounded-md font-mono text-[11px] font-semibold border transition-colors ${
                          inspectedTask.progressPercentage === pct
                            ? 'bg-emerald-500 text-white border-emerald-400'
                            : 'border-slate-500/20 text-slate-400 hover:border-emerald-500/40 hover:text-emerald-500'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Metadata Grid */}
                <div
                  className="rounded-xl border divide-y"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-muted)',
                  }}
                >
                  <div className="p-3 flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" /> Zone / Floor
                    </span>
                    <span className="font-semibold">
                      {inspectedTask.zoneName || `Zone ${inspectedTask.zoneId}`}
                    </span>
                  </div>
                  <div className="p-3 flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> Trade Crew
                    </span>
                    <span className="font-semibold">
                      {inspectedTask.assignedTeam || 'Structural Subcontractor'}
                    </span>
                  </div>
                  <div className="p-3 flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Schedule Window
                    </span>
                    <span className="font-mono tabular-nums">
                      {inspectedTask.startDate} → {inspectedTask.dueDate} ({inspectedTask.estimatedDurationDays}d)
                    </span>
                  </div>
                  <div className="p-3 flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <IndianRupee className="w-3.5 h-3.5" /> Estimated Cost
                    </span>
                    <span className="font-mono font-bold text-emerald-500 tabular-nums">
                      ₹{((inspectedTask.estimatedCost || 0) / 100000).toFixed(2)} L
                    </span>
                  </div>
                </div>

                {/* Upstream Prerequisites */}
                <div className="space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <ArrowLeft className="w-3 h-3" /> Upstream Prerequisites ({upstreamTasks.length})
                  </div>
                  {upstreamTasks.length === 0 ? (
                    <div className="text-[11px] text-slate-500 italic">
                      No prerequisite blockers — root work package.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {upstreamTasks.map((up) => (
                        <button
                          key={up.id}
                          onClick={() => setInspectedTaskId(up.id)}
                          className="w-full p-2.5 rounded-xl border text-left hover:border-emerald-500/40 flex items-center justify-between gap-2 transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-muted)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-emerald-500 text-[11px]">
                              {up.taskCode}
                            </span>
                            <div className="font-medium truncate">{up.name}</div>
                          </div>
                          <span className="font-mono text-[11px] shrink-0 flex items-center gap-1">
                            {up.progressPercentage === 100 && (
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                            )}
                            {up.progressPercentage}%
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Downstream Dependents */}
                <div className="space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <ArrowRight className="w-3 h-3" /> Downstream Dependents ({downstreamTasks.length})
                  </div>
                  {downstreamTasks.length === 0 ? (
                    <div className="text-[11px] text-slate-500 italic">
                      Terminal milestone — no downstream successors.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {downstreamTasks.map((down) => (
                        <button
                          key={down.id}
                          onClick={() => setInspectedTaskId(down.id)}
                          className="w-full p-2.5 rounded-xl border text-left hover:border-emerald-500/40 flex items-center justify-between gap-2 transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-muted)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-emerald-500 text-[11px]">
                              {down.taskCode}
                            </span>
                            <div className="font-medium truncate">{down.name}</div>
                          </div>
                          <Badge variant={down.isCriticalPath ? 'danger' : 'neutral'} size="sm">
                            {down.isCriticalPath ? 'CPM' : `+${down.slackDays ?? 4}d`}
                          </Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div
                className="p-4 border-t flex items-center justify-between gap-2"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-muted)',
                }}
              >
                <Link to="/simulator" className="btn-secondary text-xs">
                  <GitBranch className="w-3.5 h-3.5 text-amber-500" />
                  Simulate Impact
                </Link>
                <button
                  onClick={() => setInspectedTaskId(null)}
                  className="btn-primary text-xs"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Work Package */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Schedule New Work Package"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Task Code *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. TSK-19"
                value={newTask.taskCode}
                onChange={(e) => setNewTask({ ...newTask, taskCode: e.target.value })}
                className="input-field uppercase font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Task Name *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. 10th Floor Column Concreting"
                value={newTask.name}
                onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Construction Zone / Floor *
            </label>
            <select
              value={newTask.zoneId}
              onChange={(e) => setNewTask({ ...newTask, zoneId: Number(e.target.value) })}
              className="select-field"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  Level {z.floorLevel}: {z.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Assigned Trade Crew
              </label>
              <input
                type="text"
                value={newTask.assignedTeam}
                onChange={(e) => setNewTask({ ...newTask, assignedTeam: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Estimated Cost (₹)
              </label>
              <input
                type="number"
                value={newTask.estimatedCost}
                onChange={(e) => setNewTask({ ...newTask, estimatedCost: Number(e.target.value) })}
                className="input-field font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Planned Start Date
              </label>
              <input
                type="date"
                value={newTask.startDate}
                onChange={(e) => setNewTask({ ...newTask, startDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Planned Due Date
              </label>
              <input
                type="date"
                value={newTask.dueDate}
                onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div
            className="pt-4 border-t flex justify-end gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Schedule Work Package
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Dependency Override Confirmation */}
      <Modal
        isOpen={isOverrideModalOpen}
        onClose={() => setIsOverrideModalOpen(false)}
        title="Dependency Constraint Violation Override"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Unfinished Prerequisite Tasks Detected
            </div>
            <p className="text-[11px]">
              Under engineering standards, task <strong>{editingTask?.taskCode}</strong> cannot be
              marked 100% complete while prerequisite tasks remain incomplete without an explicit
              management override.
            </p>
          </div>

          <div>
            <label className="font-semibold text-slate-400 block mb-1">
              Recorded Engineering Justification *
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g., Authorized fast-track curing agent used and approved by structural consultant."
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              className="input-field"
            />
          </div>

          <div
            className="flex justify-end gap-2 pt-2 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setIsOverrideModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyOverrideCompletion}
              disabled={!overrideReason.trim()}
              className="btn-outline-danger"
            >
              Confirm Authorized Override
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
