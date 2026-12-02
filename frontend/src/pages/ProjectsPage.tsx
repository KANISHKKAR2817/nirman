import React, { useState, useEffect } from 'react';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';
import { Project } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import {
  FolderGit2,
  Plus,
  Search,
  Calendar,
  Building,
  User,
  IndianRupee,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const ProjectsPage: React.FC = () => {
  const { currentProject, setCurrentProject, projects, triggerRefresh } = useProject();
  const [projectList, setProjectList] = useState<Project[]>(projects);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    code: '',
    description: '',
    siteAddress: '',
    client: '',
    projectManager: '',
    startDate: '2026-03-01',
    plannedCompletionDate: '2027-04-30',
    totalBudget: 95000000,
  });

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const res = await api.getProjects();
        if (res && res.length > 0) setProjectList(res);
      } catch (err) {
        console.warn('Projects fallback:', err);
      }
    };
    fetchAll();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createProject({
        ...newProject,
        status: 'ACTIVE',
        progressPercentage: 0,
      });
      setProjectList((prev) => [...prev, created]);
      setCurrentProject(created);
      setIsCreateModalOpen(false);
      triggerRefresh();
    } catch (err) {
      console.error('Failed to create project:', err);
      const fallback: Project = {
        id: Date.now(),
        ...newProject,
        status: 'ACTIVE',
        progressPercentage: 0,
      };
      setProjectList((prev) => [...prev, fallback]);
      setCurrentProject(fallback);
      setIsCreateModalOpen(false);
    }
  };

  const filtered = projectList.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase()) ||
      (p.client && p.client.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = filterStatus === 'ALL' || p.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalPortfolioBudget = projectList.reduce((acc, p) => acc + (p.totalBudget || 0), 0);
  const activeCount = projectList.filter((p) => p.status === 'ACTIVE').length;
  const avgProgress = projectList.length
    ? (projectList.reduce((acc, p) => acc + (p.progressPercentage || 0), 0) / projectList.length).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Page Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight font-display flex items-center gap-2.5">
            <FolderGit2 className="w-6 h-6 text-emerald-500" />
            Capital Projects Portfolio
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Enterprise construction undertakings, BIM metadata, contract scope, and milestone governance.
          </p>
        </div>
        <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Initialize Project
        </button>
      </div>

      {/* Portfolio Telemetry Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Tracked Sites</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">{projectList.length}</div>
          <div className="text-[11px] text-emerald-500 mt-0.5">{activeCount} active construction</div>
        </div>
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Portfolio Capital</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-emerald-500">
            ₹{(totalPortfolioBudget / 10000000).toFixed(2)} Cr
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Approved contract value</div>
        </div>
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Mean Completion</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-blue-500">
            {avgProgress}%
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Weighted across sites</div>
        </div>
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Active Twin Focus</div>
          <div className="text-sm font-bold font-mono text-emerald-500 truncate mt-2">
            {currentProject?.code || 'NIRMAN-SRT-01'}
          </div>
          <div className="text-[11px] text-slate-400 truncate mt-0.5">{currentProject?.name}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects by name, code, or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="select-field sm:w-52"
        >
          <option value="ALL">All Project Statuses</option>
          <option value="ACTIVE">Active Construction</option>
          <option value="PLANNING">Planning & Pre-Con</option>
          <option value="COMPLETED">Commissioned / Completed</option>
        </select>
      </div>

      {/* Projects Grid */}
      {filtered.length === 0 ? (
        <div className="panel-card p-10 text-center space-y-2">
          <div className="text-sm font-bold">No projects match your filter</div>
          <p className="text-xs text-slate-400">
            Try clearing your search query or switching the status filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((proj) => {
            const isSelected = currentProject?.id === proj.id;
            return (
              <div
                key={proj.id}
                className={`panel-card p-5 relative flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-emerald-500/70 ring-1 ring-emerald-500/30 shadow-glow-emerald'
                    : 'hover:border-emerald-500/35'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-500 border border-emerald-500/25">
                      {proj.code}
                    </span>
                    <Badge variant={proj.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm">
                      {proj.status}
                    </Badge>
                  </div>

                  <h3 className="font-display font-bold text-base mt-3 line-clamp-1">{proj.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 min-h-[2rem]">
                    {proj.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-400">Construction Progress</span>
                      <span className="text-emerald-500 font-mono tabular-nums">
                        {proj.progressPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-500/15 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500"
                        style={{ width: `${proj.progressPercentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Key Attributes */}
                  <div
                    className="mt-4 pt-4 border-t space-y-2 text-xs text-slate-400"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-2">
                      <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{proj.client || 'Apex Urban Developers'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Lead PM: {proj.projectManager || 'Rajesh Sharma'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <IndianRupee className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono tabular-nums">
                        Budget: ₹{(proj.totalBudget / 10000000).toFixed(2)} Cr
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono text-[11px] tabular-nums">
                        {proj.startDate} → {proj.plannedCompletionDate}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div
                  className="mt-5 pt-3.5 border-t flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <button
                    onClick={() => setCurrentProject(proj)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                      isSelected
                        ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
                        : 'btn-secondary py-1.5'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {isSelected ? 'Active In Twin' : 'Activate Twin'}
                  </button>
                  <Link
                    to="/digital-twin"
                    onClick={() => setCurrentProject(proj)}
                    className="text-xs text-emerald-500 hover:underline flex items-center gap-1 font-semibold"
                  >
                    Open 3D <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create New Project */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Initialize New Construction Project"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Project Name *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. NIRMAN Tech Park Phase 2"
                value={newProject.name}
                onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Project Code *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. NTP-BLR-02"
                value={newProject.code}
                onChange={(e) => setNewProject({ ...newProject, code: e.target.value })}
                className="input-field uppercase font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Project Description / BIM Scope
            </label>
            <textarea
              rows={2}
              placeholder="Commercial Grade A office tower with 18 floors and 3 basements..."
              value={newProject.description}
              onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Client / Developer
              </label>
              <input
                type="text"
                value={newProject.client}
                onChange={(e) => setNewProject({ ...newProject, client: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Assigned Project Manager
              </label>
              <input
                type="text"
                value={newProject.projectManager}
                onChange={(e) => setNewProject({ ...newProject, projectManager: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={newProject.startDate}
                onChange={(e) => setNewProject({ ...newProject, startDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Target Completion
              </label>
              <input
                type="date"
                value={newProject.plannedCompletionDate}
                onChange={(e) =>
                  setNewProject({ ...newProject, plannedCompletionDate: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Total Budget (₹)
              </label>
              <input
                type="number"
                value={newProject.totalBudget}
                onChange={(e) =>
                  setNewProject({ ...newProject, totalBudget: Number(e.target.value) })
                }
                className="input-field font-mono"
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
              Initialize Project Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
