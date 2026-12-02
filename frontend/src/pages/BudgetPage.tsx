import React, { useState, useEffect, useMemo } from 'react';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';
import { BudgetSummary } from '../types';
import { Badge } from '../components/common/Badge';
import { IndianRupee } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';

const INITIAL_BUDGET: BudgetSummary = {
  projectId: 1,
  totalApprovedBudget: 85000000,
  totalBudget: 85000000,
  actualExpenditure: 51870000,
  committedBudget: 57800000,
  committedCost: 57800000,
  estimatedCostAtCompletion: 106948453.61,
  projectedCostAtCompletion: 106948453.61,
  budgetVariance: 33130000,
  utilizationPercentage: 61.02,
  categoryEntries: [
    {
      id: 1,
      projectId: 1,
      category: 'CIVIL_WORKS',
      plannedAmount: 32000000,
      committedAmount: 22000000,
      actualExpenditure: 19800000,
      variance: 12200000,
      periodMonth: 'AUGUST',
      fiscalYear: 2026,
      notes: 'Substructure and core superstructures casting stages',
    },
    {
      id: 2,
      projectId: 1,
      category: 'STEEL_REBAR',
      plannedAmount: 18500000,
      committedAmount: 14200000,
      actualExpenditure: 12950000,
      variance: 5550000,
      periodMonth: 'AUGUST',
      fiscalYear: 2026,
      notes: 'TMT Fe550D procurement through primary steel distributor',
    },
    {
      id: 3,
      projectId: 1,
      category: 'EQUIPMENT_RENTAL',
      plannedAmount: 12000000,
      committedAmount: 7800000,
      actualExpenditure: 6920000,
      variance: 5080000,
      periodMonth: 'AUGUST',
      fiscalYear: 2026,
      notes: 'Tower crane monthly lease, boom pump hire, and DG power fuel',
    },
    {
      id: 4,
      projectId: 1,
      category: 'WORKFORCE_LABOR',
      plannedAmount: 11500000,
      committedAmount: 7900000,
      actualExpenditure: 7150000,
      variance: 4350000,
      periodMonth: 'AUGUST',
      fiscalYear: 2026,
      notes: 'Direct labor contractor payroll and specialist scaffolding crews',
    },
    {
      id: 5,
      projectId: 1,
      category: 'MEP_AND_SERVICES',
      plannedAmount: 6500000,
      committedAmount: 3100000,
      actualExpenditure: 2450000,
      variance: 4050000,
      periodMonth: 'AUGUST',
      fiscalYear: 2026,
      notes: 'Conduits, plumbing risers, grounding grids, and earthing pits',
    },
    {
      id: 6,
      projectId: 1,
      category: 'PERMITS_AND_QA',
      plannedAmount: 4500000,
      committedAmount: 2800000,
      actualExpenditure: 2600000,
      variance: 1900000,
      periodMonth: 'AUGUST',
      fiscalYear: 2026,
      notes: 'Municipal structural approvals, third-party ultrasonic weld tests',
    },
  ],
};

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-surface)',
  borderColor: 'var(--border-strong)',
  color: 'var(--text-primary)',
  borderRadius: '10px',
  fontSize: '11px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.35)',
};

const formatCategoryLabel = (raw: string): string => {
  return raw
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

export const BudgetPage: React.FC = () => {
  const { currentProject, refreshTrigger } = useProject();
  const [budget, setBudget] = useState<BudgetSummary>(INITIAL_BUDGET);

  useEffect(() => {
    const fetchBudget = async () => {
      try {
        const res = await api.getBudgetSummary(currentProject?.id || 1);
        if (res) setBudget(res);
      } catch (err) {
        console.warn('Fallback loading budget data:', err);
      }
    };
    fetchBudget();
  }, [currentProject?.id, refreshTrigger]);

  const approvedBudget =
    budget.totalApprovedBudget ?? budget.totalBudget ?? budget.plannedBudget ?? 85000000;
  const actualSpent = budget.actualExpenditure ?? 0;
  const committedAmt = budget.committedCost ?? budget.committedBudget ?? 0;
  const projectedCost =
    budget.estimatedCostAtCompletion ?? budget.projectedCostAtCompletion ?? actualSpent;
  const eacOverrun = projectedCost - approvedBudget;
  const unspentBalance = approvedBudget - actualSpent;
  const utilizationPct =
    budget.utilizationPercentage ??
    (approvedBudget > 0 ? (actualSpent / approvedBudget) * 100 : 0);

  // Normalize either backend `categoryEntries` or fallback `costByCategory`
  const normalizedCategories = useMemo(() => {
    if (budget.categoryEntries && budget.categoryEntries.length > 0) {
      return budget.categoryEntries.map((entry) => ({
        key: String(entry.id || entry.category),
        category: formatCategoryLabel(entry.category),
        shortLabel: formatCategoryLabel(entry.category).split(' ')[0],
        allocated: Number(entry.plannedAmount || 0),
        committed: Number(entry.committedAmount || 0),
        actual: Number(entry.actualExpenditure || 0),
        variance: Number(
          entry.variance ?? (entry.plannedAmount || 0) - (entry.actualExpenditure || 0)
        ),
        notes: entry.notes,
      }));
    }
    if (budget.costByCategory && budget.costByCategory.length > 0) {
      return budget.costByCategory.map((c) => ({
        key: c.category,
        category: formatCategoryLabel(c.category),
        shortLabel: formatCategoryLabel(c.category).split(' ')[0],
        allocated: Number(c.allocated || 0),
        committed: Number(c.allocated || 0) * 0.7,
        actual: Number(c.actual || 0),
        variance: Number(c.variance ?? (c.allocated || 0) - (c.actual || 0)),
        notes: undefined,
      }));
    }
    return [];
  }, [budget]);

  // Use backend monthlyBurnRate if provided, otherwise synthesize realistic monthly progression matching live totals
  const monthlyRates = useMemo(() => {
    if (budget.monthlyBurnRate && budget.monthlyBurnRate.length > 0) {
      return budget.monthlyBurnRate;
    }
    const weights = [0.09, 0.11, 0.14, 0.16, 0.17, 0.18, 0.15];
    const months = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
    const plannedTarget = approvedBudget * 0.62;
    return months.map((month, idx) => ({
      month,
      planned: Math.round(plannedTarget * weights[idx]),
      actual: Math.round(actualSpent * weights[idx] * (idx === 5 ? 1.08 : idx === 6 ? 0.96 : 1.0)),
    }));
  }, [budget.monthlyBurnRate, approvedBudget, actualSpent]);

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight font-display flex items-center gap-2.5">
            <IndianRupee className="w-6 h-6 text-emerald-500" />
            Financial Capital & Cost Intelligence
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Cash-flow burn rate, Earned Value Analysis (EAC), procurement commitments, and contract variance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="purple" size="md">
            Approved: ₹{(approvedBudget / 10000000).toFixed(2)} Cr
          </Badge>
          <Badge variant={eacOverrun > 0 ? 'warning' : 'success'} size="md">
            EAC Variance: {eacOverrun >= 0 ? '+' : '-'}₹
            {(Math.abs(eacOverrun) / 10000000).toFixed(2)} Cr
          </Badge>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="panel-card p-4">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Approved Budget</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">
            ₹{(approvedBudget / 10000000).toFixed(2)} Cr
          </div>
          <div className="text-[11px] text-emerald-500 mt-0.5">
            ₹{(unspentBalance / 10000000).toFixed(2)} Cr remaining
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Actual Expenditure</div>
          <div className="text-2xl font-extrabold text-emerald-500 font-mono tabular-nums mt-1">
            ₹{(actualSpent / 10000000).toFixed(2)} Cr
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {utilizationPct.toFixed(1)}% drawn down
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Committed Contracts</div>
          <div className="text-2xl font-extrabold text-blue-500 font-mono tabular-nums mt-1">
            ₹{(committedAmt / 10000000).toFixed(2)} Cr
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {approvedBudget > 0 ? ((committedAmt / approvedBudget) * 100).toFixed(1) : 0}% of total budget
          </div>
        </div>

        <div className={`panel-card p-4 ${eacOverrun > 0 ? 'border-amber-500/40 bg-amber-500/[0.04]' : ''}`}>
          <div className="text-[11px] text-slate-400 uppercase font-semibold">
            Forecast at Completion (EAC)
          </div>
          <div
            className={`text-2xl font-extrabold font-mono tabular-nums mt-1 ${
              eacOverrun > 0 ? 'text-amber-500' : 'text-emerald-500'
            }`}
          >
            ₹{(projectedCost / 10000000).toFixed(2)} Cr
          </div>
          <div className={`text-[11px] mt-0.5 ${eacOverrun > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>
            {eacOverrun >= 0 ? '+' : '-'}₹{(Math.abs(eacOverrun) / 100000).toFixed(1)} L vs baseline
          </div>
        </div>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Monthly Burn Rate Trend */}
        <div className="panel-card p-5 space-y-3">
          <div
            className="flex items-center justify-between border-b pb-3"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <h3 className="font-display font-bold text-sm">Monthly Cash Burn Rate (₹ Lakhs)</h3>
              <p className="text-[11px] text-slate-400">
                Planned Disbursement vs Actual Site Expenditure
              </p>
            </div>
          </div>
          <div className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyRates.map((m) => ({
                  month: m.month,
                  Planned: Math.round(m.planned / 100000),
                  Actual: Math.round(m.actual / 100000),
                }))}
                margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="budgetPlannedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="budgetActualGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area
                  type="monotone"
                  dataKey="Planned"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#budgetPlannedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="Actual"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#budgetActualGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cost by Commodity / Category */}
        <div className="panel-card p-5 space-y-3">
          <div
            className="flex items-center justify-between border-b pb-3"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <h3 className="font-display font-bold text-sm">Category Allocation (₹ Lakhs)</h3>
              <p className="text-[11px] text-slate-400">
                Approved Budget vs Committed vs Actual Spend
              </p>
            </div>
          </div>
          <div className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={normalizedCategories.map((c) => ({
                  category: c.shortLabel,
                  Planned: Math.round(c.allocated / 100000),
                  Committed: Math.round(c.committed / 100000),
                  Actual: Math.round(c.actual / 100000),
                }))}
                margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="category" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Planned" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Committed" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Breakdown Table */}
      <div className="panel-card overflow-hidden">
        <div
          className="p-4 border-b flex justify-between items-center"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-muted)',
          }}
        >
          <h3 className="font-display font-bold text-sm">Trade & Material Cost Allocation Ledger</h3>
          <span className="font-mono text-xs text-slate-400">All figures in INR (₹)</span>
        </div>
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
                <th className="p-3.5">Cost Category</th>
                <th className="p-3.5">Planned Budget</th>
                <th className="p-3.5">Committed</th>
                <th className="p-3.5">Actual Incurred</th>
                <th className="p-3.5">Remaining</th>
                <th className="p-3.5">Burn Rate</th>
                <th className="p-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y font-mono tabular-nums" style={{ borderColor: 'var(--border-subtle)' }}>
              {normalizedCategories.map((c) => {
                const pct = Math.round((c.actual / (c.allocated || 1)) * 100);
                return (
                  <tr key={c.key} className="hover:bg-slate-500/5 transition-colors">
                    <td className="p-3.5 font-sans">
                      <div className="font-semibold">{c.category}</div>
                      {c.notes && (
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {c.notes}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-400">
                      ₹{(c.allocated / 100000).toFixed(2)} L
                    </td>
                    <td className="p-3.5 text-amber-500">
                      ₹{(c.committed / 100000).toFixed(2)} L
                    </td>
                    <td className="p-3.5 text-emerald-500 font-bold">
                      ₹{(c.actual / 100000).toFixed(2)} L
                    </td>
                    <td className="p-3.5 text-slate-400">
                      ₹{(c.variance / 100000).toFixed(2)} L
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-500/15 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-slate-400">{pct}%</span>
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-sans">
                      <Badge variant={pct > 80 ? 'warning' : 'success'}>
                        {pct > 80 ? 'HIGH BURN' : 'CONTROLLED'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
