import React, { useState, useEffect, useMemo } from 'react';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';
import { Worker, ConstructionZone, Task } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import {
  Users,
  Plus,
  Search,
  ShieldCheck,
  AlertTriangle,
  HardHat,
  Phone,
  Mail,
  Layers,
  Clock,
  Table2,
  LayoutGrid,
  Columns3,
  X,
  CheckCircle2,
  Briefcase,
} from 'lucide-react';

type ViewMode = 'TABLE' | 'CARDS' | 'ZONES';

const getAvailabilityState = (w: Worker): 'AVAILABLE' | 'ASSIGNED' | 'UNAVAILABLE' => {
  if (typeof w.availability === 'string') {
    if (w.availability === 'ASSIGNED') return 'ASSIGNED';
    if (w.availability === 'UNAVAILABLE') return 'UNAVAILABLE';
    return 'AVAILABLE';
  }
  return w.available ? 'AVAILABLE' : 'UNAVAILABLE';
};

const isSafetyCertified = (w: Worker): boolean => {
  if (typeof w.safetyTrainingCompleted === 'boolean') return w.safetyTrainingCompleted;
  const s = (w.safetyTrainingStatus || '').toUpperCase();
  return s === 'CERTIFIED' || s === 'VALID' || s === 'COMPLETED' || s === 'PASSED';
};

const isTradeCertified = (w: Worker): boolean => {
  const s = (w.certificationStatus || '').toUpperCase();
  return s === 'ACTIVE' || s === 'VALID' || s === 'CERTIFIED';
};

export const WorkersPage: React.FC = () => {
  const { currentProject, triggerRefresh } = useProject();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [zones, setZones] = useState<ConstructionZone[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<ViewMode>('TABLE');

  const [selectedWorkerId, setSelectedWorkerId] = useState<number | null>(null);
  const [assignTaskId, setAssignTaskId] = useState<number>(0);
  const [assignRoleNote, setAssignRoleNote] = useState('');
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  const [newWorker, setNewWorker] = useState({
    workerCode: '',
    name: '',
    role: 'Steel Fixer',
    skillCategory: 'SKILLED',
    shift: 'DAY',
    zoneId: 1,
    phone: '+91 98765 43210',
    email: '',
    certificationStatus: 'ACTIVE',
    safetyTrainingStatus: 'CERTIFIED',
    availability: 'AVAILABLE' as const,
  });

  useEffect(() => {
    const fetchData = async () => {
      const projectId = currentProject?.id || 1;
      try {
        const [wList, zList, tList] = await Promise.all([
          api.getWorkers(projectId),
          api.getZones(projectId),
          api.getTasks({ projectId }),
        ]);
        if (wList) setWorkers(wList);
        if (zList) setZones(zList);
        if (tList) {
          setTasks(tList);
          if (tList.length > 0) setAssignTaskId(tList[0].id);
        }
      } catch (err) {
        console.warn('Fallback loading workers:', err);
      }
    };
    fetchData();
  }, [currentProject?.id]);

  const handleRegisterWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    const projectId = currentProject?.id || 1;
    try {
      const created = await api.createWorker(newWorker, projectId);
      setWorkers((prev) => [...prev, created]);
      setIsRegisterModalOpen(false);
      triggerRefresh();
    } catch (err) {
      console.error(err);
      const fallback: Worker = {
        id: Date.now(),
        ...newWorker,
        projectId,
        available: true,
        safetyTrainingCompleted: newWorker.safetyTrainingStatus === 'CERTIFIED',
      };
      setWorkers((prev) => [...prev, fallback]);
      setIsRegisterModalOpen(false);
    }
  };

  const toggleAvailability = async (worker: Worker) => {
    const current = getAvailabilityState(worker);
    const nextState: 'AVAILABLE' | 'UNAVAILABLE' =
      current === 'UNAVAILABLE' ? 'AVAILABLE' : 'UNAVAILABLE';
    const nextBool = nextState === 'AVAILABLE';

    try {
      await api.updateWorker(worker.id, {
        availability: nextState,
        available: nextBool,
      });
    } catch {
      // Optimistic local state update
    }
    setWorkers((prev) =>
      prev.map((w) =>
        w.id === worker.id
          ? { ...w, availability: nextState, available: nextBool }
          : w
      )
    );
    triggerRefresh();
  };

  const handleAssignWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorker || !assignTaskId) return;
    setAssignSuccess(null);
    try {
      const updated = await api.assignWorker({
        workerId: selectedWorker.id,
        taskId: assignTaskId,
        roleInTask: assignRoleNote || selectedWorker.role,
      });
      setWorkers((prev) =>
        prev.map((w) =>
          w.id === selectedWorker.id
            ? { ...w, ...updated, availability: 'ASSIGNED', available: true }
            : w
        )
      );
      setAssignSuccess('Worker assigned to work package.');
      setAssignRoleNote('');
      triggerRefresh();
    } catch {
      setWorkers((prev) =>
        prev.map((w) =>
          w.id === selectedWorker.id
            ? { ...w, availability: 'ASSIGNED', available: true }
            : w
        )
      );
      setAssignSuccess('Worker assigned locally.');
      setAssignRoleNote('');
    }
  };

  const uniqueRoles = useMemo(() => {
    const set = new Set(workers.map((w) => w.role).filter(Boolean));
    return Array.from(set).sort();
  }, [workers]);

  const uniqueShifts = useMemo(() => {
    const set = new Set(workers.map((w) => w.shift).filter(Boolean));
    return Array.from(set);
  }, [workers]);

  const filtered = useMemo(() => {
    return workers.filter((w) => {
      const q = search.toLowerCase();
      const matchesSearch =
        w.name.toLowerCase().includes(q) ||
        w.workerCode.toLowerCase().includes(q) ||
        w.role.toLowerCase().includes(q) ||
        (w.zoneName && w.zoneName.toLowerCase().includes(q));
      const matchesRole = roleFilter === 'ALL' || w.role === roleFilter;
      const avail = getAvailabilityState(w);
      const matchesAvail = availabilityFilter === 'ALL' || avail === availabilityFilter;
      const matchesShift = shiftFilter === 'ALL' || w.shift === shiftFilter;
      return matchesSearch && matchesRole && matchesAvail && matchesShift;
    });
  }, [workers, search, roleFilter, availabilityFilter, shiftFilter]);

  const availableCount = workers.filter((w) => getAvailabilityState(w) === 'AVAILABLE').length;
  const assignedCount = workers.filter((w) => getAvailabilityState(w) === 'ASSIGNED').length;
  const onDutyCount = availableCount + assignedCount;
  const trainedCount = workers.filter(isSafetyCertified).length;
  const certifiedCount = workers.filter(isTradeCertified).length;
  const compliancePct = workers.length ? Math.round((trainedCount / workers.length) * 100) : 0;

  const selectedWorker = workers.find((w) => w.id === selectedWorkerId) || null;

  // Group workers by zone for ZONES board view
  const zoneGroups = useMemo(() => {
    const map = new Map<string, Worker[]>();
    filtered.forEach((w) => {
      const label = w.zoneName || (w.zoneId ? `Zone ${w.zoneId}` : 'Unassigned Pool');
      const list = map.get(label) || [];
      list.push(w);
      map.set(label, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight font-display flex items-center gap-2.5">
            <Users className="w-6 h-6 text-emerald-500" />
            Workforce & Safety Certification Registry
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Trade crew deployment, shift allocation, safety induction compliance, and task assignment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Mode View Switcher */}
          <div
            className="border p-1 rounded-xl flex items-center gap-1 text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {(
              [
                { id: 'TABLE', label: 'Roster', icon: Table2 },
                { id: 'CARDS', label: 'Crew Cards', icon: LayoutGrid },
                { id: 'ZONES', label: 'By Zone', icon: Columns3 },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                    viewMode === v.id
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

          <button onClick={() => setIsRegisterModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Register Worker
          </button>
        </div>
      </div>

      {/* Workforce Telemetry Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Total Crew Roster</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">{workers.length}</div>
          <div className="text-[11px] text-emerald-500 mt-0.5">
            Across {uniqueRoles.length || 1} trade crafts
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Active / On-Duty</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-emerald-500">
            {onDutyCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {assignedCount} assigned • {availableCount} standby
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-semibold text-slate-400">Safety Induction</span>
            <span className="text-[11px] font-mono font-bold text-blue-500 tabular-nums">
              {compliancePct}%
            </span>
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-blue-500">
            {trainedCount}
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-500/15 mt-2 overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-500"
              style={{ width: `${compliancePct}%` }}
            />
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Trade Certifications</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-violet-500">
            {certifiedCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Active verified credentials</div>
        </div>
      </div>

      {/* Filter & Shift Pill Bar */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by worker name, code, craft role, or zone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="select-field lg:w-44"
        >
          <option value="ALL">All Trade Roles</option>
          {uniqueRoles.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          className="select-field lg:w-44"
        >
          <option value="ALL">All Availability</option>
          <option value="AVAILABLE">Available (Standby)</option>
          <option value="ASSIGNED">Assigned to Task</option>
          <option value="UNAVAILABLE">Unavailable / Leave</option>
        </select>

        {/* Shift Filter Pills */}
        {uniqueShifts.length > 0 && (
          <div
            className="inline-flex items-center p-1 rounded-lg border gap-1 self-start lg:self-auto"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setShiftFilter('ALL')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                shiftFilter === 'ALL'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-emerald-500'
              }`}
            >
              All Shifts
            </button>
            {uniqueShifts.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setShiftFilter(s)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors ${
                  shiftFilter === s
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-emerald-500'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="panel-card p-10 text-center space-y-2">
          <div className="text-sm font-bold">No site personnel match your filters</div>
          <p className="text-xs text-slate-400">
            Clear your search query or adjust the role, availability, or shift filter.
          </p>
        </div>
      ) : null}

      {/* View Mode: TABLE */}
      {filtered.length > 0 && viewMode === 'TABLE' && (
        <div className="panel-card overflow-hidden">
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
                  <th className="p-3.5">Personnel</th>
                  <th className="p-3.5">Trade Craft</th>
                  <th className="p-3.5">Zone & Shift</th>
                  <th className="p-3.5">Skill</th>
                  <th className="p-3.5">Safety</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {filtered.map((w) => {
                  const avail = getAvailabilityState(w);
                  const trained = isSafetyCertified(w);
                  const isSelected = selectedWorkerId === w.id;
                  return (
                    <tr
                      key={w.id}
                      onClick={() => {
                        setSelectedWorkerId(w.id);
                        setAssignSuccess(null);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-emerald-500/8' : 'hover:bg-slate-500/5'
                      }`}
                    >
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-500 font-bold font-mono text-[11px] shrink-0">
                            {w.name
                              .split(' ')
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join('')}
                          </div>
                          <div>
                            <div className="font-bold">{w.name}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {w.workerCode}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 font-medium">
                          <HardHat className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>{w.role}</span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium">{w.zoneName || `Zone ${w.zoneId || 1}`}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {w.shift} SHIFT
                        </div>
                      </td>
                      <td className="p-3.5">
                        <Badge variant={w.skillCategory === 'MASTER' ? 'purple' : 'info'}>
                          {w.skillCategory || 'SKILLED'}
                        </Badge>
                      </td>
                      <td className="p-3.5">
                        {trained ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-500 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" /> Certified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-500 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <Badge
                          variant={
                            avail === 'AVAILABLE'
                              ? 'success'
                              : avail === 'ASSIGNED'
                              ? 'info'
                              : 'neutral'
                          }
                        >
                          {avail}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedWorkerId(w.id);
                              setAssignSuccess(null);
                            }}
                            className="btn-secondary py-1 px-2.5 text-[11px]"
                          >
                            Assign
                          </button>
                          <button
                            onClick={() => toggleAvailability(w)}
                            className="btn-secondary py-1 px-2.5 text-[11px]"
                          >
                            {avail === 'UNAVAILABLE' ? 'Activate' : 'Leave'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Mode: CREW CARDS */}
      {filtered.length > 0 && viewMode === 'CARDS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((w) => {
            const avail = getAvailabilityState(w);
            const trained = isSafetyCertified(w);
            return (
              <div
                key={w.id}
                onClick={() => {
                  setSelectedWorkerId(w.id);
                  setAssignSuccess(null);
                }}
                className="panel-card p-5 cursor-pointer hover:border-emerald-500/45 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-500 font-bold font-mono text-xs">
                        {w.name
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <div>
                        <div className="font-display font-bold text-sm">{w.name}</div>
                        <div className="font-mono text-[10px] text-slate-400">{w.workerCode}</div>
                      </div>
                    </div>
                    <Badge
                      variant={
                        avail === 'AVAILABLE'
                          ? 'success'
                          : avail === 'ASSIGNED'
                          ? 'info'
                          : 'neutral'
                      }
                    >
                      {avail}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/25 font-medium">
                      <HardHat className="w-3 h-3" /> {w.role}
                    </span>
                    <Badge variant={w.skillCategory === 'MASTER' ? 'purple' : 'info'}>
                      {w.skillCategory || 'SKILLED'}
                    </Badge>
                    <span className="text-[11px] font-mono text-slate-400 px-2 py-0.5 rounded bg-slate-500/10">
                      {w.shift}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-400 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" /> Zone
                      </span>
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {w.zoneName || `Zone ${w.zoneId || 1}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" /> Safety Induction
                      </span>
                      <span className={trained ? 'text-emerald-500 font-semibold' : 'text-amber-500 font-semibold'}>
                        {trained ? 'Certified' : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--border-subtle)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => {
                      setSelectedWorkerId(w.id);
                      setAssignSuccess(null);
                    }}
                    className="btn-secondary py-1.5 px-3 text-[11px]"
                  >
                    Assign Task
                  </button>
                  <button
                    onClick={() => toggleAvailability(w)}
                    className="btn-secondary py-1.5 px-3 text-[11px]"
                  >
                    {avail === 'UNAVAILABLE' ? 'Set Active' : 'Set Leave'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View Mode: BY ZONE BOARD */}
      {filtered.length > 0 && viewMode === 'ZONES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {zoneGroups.map(([zoneLabel, list]) => (
            <div key={zoneLabel} className="panel-card p-4 space-y-3">
              <div
                className="flex items-center justify-between pb-2.5 border-b"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-2 font-display font-bold text-sm">
                  <Layers className="w-4 h-4 text-emerald-500" />
                  <span>{zoneLabel}</span>
                </div>
                <Badge variant="info" size="sm">
                  {list.length} crew
                </Badge>
              </div>
              <div className="space-y-2">
                {list.map((w) => {
                  const avail = getAvailabilityState(w);
                  return (
                    <button
                      key={w.id}
                      onClick={() => {
                        setSelectedWorkerId(w.id);
                        setAssignSuccess(null);
                      }}
                      className="w-full p-2.5 rounded-xl border text-left hover:border-emerald-500/45 transition-colors flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--bg-muted)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-xs truncate">{w.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {w.workerCode} • {w.role} • {w.shift}
                        </div>
                      </div>
                      <Badge
                        variant={
                          avail === 'AVAILABLE'
                            ? 'success'
                            : avail === 'ASSIGNED'
                            ? 'info'
                            : 'neutral'
                        }
                      >
                        {avail}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slide-Over Worker Inspector & Task Assignment Drawer */}
      {selectedWorker && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-black/55 backdrop-blur-sm animate-fade-in"
          onClick={() => setSelectedWorkerId(null)}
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
              <div
                className="p-5 border-b flex items-start justify-between gap-3"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-muted)',
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 font-extrabold font-mono text-sm">
                    {selectedWorker.name
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-emerald-500">
                        {selectedWorker.workerCode}
                      </span>
                      <Badge
                        variant={
                          getAvailabilityState(selectedWorker) === 'AVAILABLE'
                            ? 'success'
                            : getAvailabilityState(selectedWorker) === 'ASSIGNED'
                            ? 'info'
                            : 'neutral'
                        }
                      >
                        {getAvailabilityState(selectedWorker)}
                      </Badge>
                    </div>
                    <h3 className="font-display font-bold text-base mt-0.5">
                      {selectedWorker.name}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedWorkerId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-500/10"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 flex-1 overflow-y-auto space-y-5 text-xs">
                <div
                  className="rounded-xl border divide-y"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-muted)',
                  }}
                >
                  <div className="p-3 flex justify-between">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <HardHat className="w-3.5 h-3.5" /> Trade Role
                    </span>
                    <span className="font-semibold">{selectedWorker.role}</span>
                  </div>
                  <div className="p-3 flex justify-between">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" /> Deployment Zone
                    </span>
                    <span className="font-semibold">
                      {selectedWorker.zoneName || `Zone ${selectedWorker.zoneId || 1}`}
                    </span>
                  </div>
                  <div className="p-3 flex justify-between">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Assigned Shift
                    </span>
                    <span className="font-mono font-semibold">{selectedWorker.shift}</span>
                  </div>
                  {selectedWorker.phone && (
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5" /> Phone
                      </span>
                      <span className="font-mono">{selectedWorker.phone}</span>
                    </div>
                  )}
                  {selectedWorker.email && (
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" /> Email
                      </span>
                      <span className="font-mono">{selectedWorker.email}</span>
                    </div>
                  )}
                </div>

                {/* Assign to Work Package Form */}
                <form
                  onSubmit={handleAssignWorker}
                  className="p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-emerald-500" />
                    Dispatch to Work Package
                  </div>

                  {assignSuccess && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-500 text-[11px] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {assignSuccess}
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                      Target Work Package
                    </label>
                    <select
                      value={assignTaskId}
                      onChange={(e) => setAssignTaskId(Number(e.target.value))}
                      className="select-field"
                    >
                      {tasks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.taskCode}: {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                      Role in Activity (optional)
                    </label>
                    <input
                      type="text"
                      placeholder={`e.g. Lead ${selectedWorker.role}`}
                      value={assignRoleNote}
                      onChange={(e) => setAssignRoleNote(e.target.value)}
                      className="input-field"
                    />
                  </div>

                  <button type="submit" className="w-full btn-primary">
                    Assign Worker to Package
                  </button>
                </form>
              </div>

              <div
                className="p-4 border-t flex items-center justify-between gap-2"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-muted)',
                }}
              >
                <button
                  onClick={() => toggleAvailability(selectedWorker)}
                  className="btn-secondary text-xs"
                >
                  {getAvailabilityState(selectedWorker) === 'UNAVAILABLE'
                    ? 'Mark Available'
                    : 'Set On Leave'}
                </button>
                <button
                  onClick={() => setSelectedWorkerId(null)}
                  className="btn-primary text-xs"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Register Worker */}
      <Modal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title="Enroll Construction Site Worker"
        maxWidth="md"
      >
        <form onSubmit={handleRegisterWorker} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Worker Code *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. WRK-45"
                value={newWorker.workerCode}
                onChange={(e) => setNewWorker({ ...newWorker, workerCode: e.target.value })}
                className="input-field uppercase font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Full Name *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. Devendra Kumar"
                value={newWorker.name}
                onChange={(e) => setNewWorker({ ...newWorker, name: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Trade Role *
              </label>
              <select
                value={newWorker.role}
                onChange={(e) => setNewWorker({ ...newWorker, role: e.target.value })}
                className="select-field"
              >
                <option value="Steel Fixer">Steel Fixer</option>
                <option value="Mason">Mason</option>
                <option value="Carpenter">Carpenter</option>
                <option value="Electrician">Electrician</option>
                <option value="Crane Operator">Crane Operator</option>
                <option value="Welder">Welder</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Skill Classification
              </label>
              <select
                value={newWorker.skillCategory}
                onChange={(e) => setNewWorker({ ...newWorker, skillCategory: e.target.value })}
                className="select-field"
              >
                <option value="SEMI_SKILLED">Semi-Skilled</option>
                <option value="SKILLED">Skilled</option>
                <option value="MASTER">Master Craftsman</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Assigned Zone
              </label>
              <select
                value={newWorker.zoneId}
                onChange={(e) => setNewWorker({ ...newWorker, zoneId: Number(e.target.value) })}
                className="select-field"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    Floor {z.floorLevel}: {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Work Shift
              </label>
              <select
                value={newWorker.shift}
                onChange={(e) => setNewWorker({ ...newWorker, shift: e.target.value })}
                className="select-field"
              >
                <option value="DAY">Day Shift (07:00 - 15:30)</option>
                <option value="EVENING">Evening (15:30 - 00:00)</option>
                <option value="NIGHT">Night Shift</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Phone
              </label>
              <input
                type="text"
                value={newWorker.phone}
                onChange={(e) => setNewWorker({ ...newWorker, phone: e.target.value })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Email
              </label>
              <input
                type="email"
                placeholder="worker@nirman.build"
                value={newWorker.email}
                onChange={(e) => setNewWorker({ ...newWorker, email: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="safetyTrained"
              checked={newWorker.safetyTrainingStatus === 'CERTIFIED'}
              onChange={(e) =>
                setNewWorker({
                  ...newWorker,
                  safetyTrainingStatus: e.target.checked ? 'CERTIFIED' : 'PENDING',
                })
              }
              className="accent-emerald-500 rounded"
            />
            <label htmlFor="safetyTrained" className="text-xs text-slate-400">
              Completed mandatory NIRMAN Site Safety Induction & PPE Briefing
            </label>
          </div>

          <div
            className="pt-4 border-t flex justify-end gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Register Worker
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
