import React, { useMemo } from 'react';
import { Task } from '../../types';
import { AlertTriangle, CheckCircle2, Flame } from 'lucide-react';

interface CpmGanttViewProps {
  tasks: Task[];
  selectedTaskId?: number | null;
  onSelectTask: (task: Task) => void;
}

const parseDateMs = (dateStr?: string): number => {
  if (!dateStr) return Date.now();
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? Date.now() : parsed;
};

const formatShortDate = (ms: number): string => {
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const CpmGanttView: React.FC<CpmGanttViewProps> = ({
  tasks,
  selectedTaskId,
  onSelectTask,
}) => {
  const { minMs, totalSpanMs, ticks } = useMemo(() => {
    if (tasks.length === 0) {
      const now = Date.now();
      return { minMs: now, totalSpanMs: 30 * 86400000, ticks: [] as number[] };
    }

    let min = Infinity;
    let max = -Infinity;
    tasks.forEach((t) => {
      const s = parseDateMs(t.startDate);
      const d = parseDateMs(t.dueDate);
      const slackMs = Math.max(0, t.slackDays ?? 0) * 86400000;
      if (s < min) min = s;
      if (d + slackMs > max) max = d + slackMs;
    });

    // Pad 3 days on each end for visual breathing room
    const pad = 3 * 86400000;
    min -= pad;
    max += pad;
    const span = Math.max(7 * 86400000, max - min);

    const tickCount = 6;
    const tickList: number[] = [];
    for (let i = 0; i <= tickCount; i++) {
      tickList.push(min + (span * i) / tickCount);
    }

    return { minMs: min, totalSpanMs: span, ticks: tickList };
  }, [tasks]);

  if (tasks.length === 0) {
    return (
      <div className="panel-card p-10 text-center space-y-2">
        <div className="text-sm font-bold">No work packages match the current filters</div>
        <p className="text-xs text-slate-400">Adjust filters to view the CPM Gantt timeline.</p>
      </div>
    );
  }

  const sortedTasks = [...tasks].sort((a, b) => parseDateMs(a.startDate) - parseDateMs(b.startDate));

  return (
    <div className="panel-card overflow-hidden">
      {/* Header & Legend */}
      <div
        className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-muted)',
        }}
      >
        <div>
          <h3 className="font-display font-bold text-sm">CPM Schedule Timeline (Date-Aligned Gantt)</h3>
          <p className="text-[11px] text-slate-400">
            Bars positioned by planned start/due dates with non-critical float whiskers. Click any bar to inspect.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
          <span className="flex items-center gap-1.5 text-red-500">
            <span className="w-3 h-2 rounded-sm bg-red-500" /> Critical Path (0d Float)
          </span>
          <span className="flex items-center gap-1.5 text-emerald-500">
            <span className="w-3 h-2 rounded-sm bg-emerald-500" /> Completed
          </span>
          <span className="flex items-center gap-1.5 text-blue-500">
            <span className="w-3 h-2 rounded-sm bg-blue-500" /> Active / Planned
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="w-4 h-0.5 border-t border-dashed border-slate-400" /> Float Window
          </span>
        </div>
      </div>

      {/* Scrollable Timeline Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[780px]">
          {/* Calendar Axis Header */}
          <div
            className="grid grid-cols-12 border-b text-[10px] font-mono text-slate-400 uppercase"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="col-span-4 px-4 py-2.5 font-semibold border-r" style={{ borderColor: 'var(--border-subtle)' }}>
              Work Package & CPM Float
            </div>
            <div className="col-span-8 relative px-3 py-2.5 flex justify-between">
              {ticks.map((tick, idx) => (
                <span key={idx} className="tabular-nums">
                  {formatShortDate(tick)}
                </span>
              ))}
            </div>
          </div>

          {/* Task Rows */}
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {sortedTasks.map((task) => {
              const sMs = parseDateMs(task.startDate);
              const eMs = Math.max(sMs + 86400000, parseDateMs(task.dueDate));
              const leftPct = Math.max(0, Math.min(96, ((sMs - minMs) / totalSpanMs) * 100));
              const widthPct = Math.max(3.5, Math.min(100 - leftPct, ((eMs - sMs) / totalSpanMs) * 100));
              const slackDays = task.isCriticalPath ? 0 : Math.max(0, task.slackDays ?? 4);
              const slackWidthPct = Math.min(
                100 - (leftPct + widthPct),
                ((slackDays * 86400000) / totalSpanMs) * 100
              );

              const isCompleted = task.status === 'COMPLETED';
              const isOverdueOrBlocked = task.status === 'OVERDUE' || task.status === 'BLOCKED';
              const barColorClass = task.isCriticalPath
                ? 'bg-gradient-to-r from-red-600 to-rose-500 border-red-400/50'
                : isCompleted
                ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 border-emerald-400/40'
                : isOverdueOrBlocked
                ? 'bg-gradient-to-r from-amber-600 to-amber-500 border-amber-400/40'
                : 'bg-gradient-to-r from-blue-600 to-sky-500 border-blue-400/40';

              const isSelected = selectedTaskId === task.id;

              return (
                <div
                  key={task.id}
                  onClick={() => onSelectTask(task)}
                  className={`grid grid-cols-12 items-center cursor-pointer transition-colors ${
                    isSelected ? 'bg-emerald-500/10' : 'hover:bg-slate-500/5'
                  }`}
                >
                  {/* Left Task Label */}
                  <div
                    className="col-span-4 px-4 py-3 border-r flex items-center justify-between gap-2 min-w-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-emerald-500">
                          {task.taskCode}
                        </span>
                        {task.isCriticalPath && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 border border-red-500/30">
                            <Flame className="w-2.5 h-2.5" /> CPM
                          </span>
                        )}
                        {isCompleted && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                        {!isCompleted && isOverdueOrBlocked && (
                          <AlertTriangle className="w-3 h-3 text-amber-500" />
                        )}
                      </div>
                      <div className="text-xs font-semibold truncate mt-0.5">{task.name}</div>
                    </div>

                    <div className="text-right shrink-0 font-mono text-[10px]">
                      <div className="font-bold tabular-nums">{task.estimatedDurationDays}d</div>
                      <div className={task.isCriticalPath ? 'text-red-500' : 'text-slate-400'}>
                        {task.isCriticalPath ? '0d float' : `+${slackDays}d`}
                      </div>
                    </div>
                  </div>

                  {/* Right Gantt Bar Track */}
                  <div className="col-span-8 relative h-12 px-3 flex items-center">
                    {/* Vertical Grid Lines */}
                    <div className="absolute inset-y-0 inset-x-3 flex justify-between pointer-events-none">
                      {ticks.map((_, idx) => (
                        <div
                          key={idx}
                          className="h-full w-px"
                          style={{ backgroundColor: 'var(--border-subtle)' }}
                        />
                      ))}
                    </div>

                    {/* Float / Slack Whisker */}
                    {slackWidthPct > 0.5 && (
                      <div
                        className="absolute h-2 border-t-2 border-b-2 border-r border-dashed border-slate-400/40 rounded-r-sm pointer-events-none"
                        style={{
                          left: `calc(${leftPct + widthPct}% + 0.25rem)`,
                          width: `${slackWidthPct}%`,
                        }}
                        title={`Slack / Float: ${slackDays} days`}
                      />
                    )}

                    {/* Main Task Bar */}
                    <div
                      className={`relative h-7 rounded-lg border shadow-sm overflow-hidden flex items-center px-2 transition-all ${barColorClass} ${
                        isSelected ? 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-slate-950' : ''
                      }`}
                      style={{
                        marginLeft: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                      title={`${task.taskCode}: ${task.startDate} → ${task.dueDate} (${task.progressPercentage}%)`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-white/20 transition-all duration-300"
                        style={{ width: `${task.progressPercentage}%` }}
                      />
                      <span className="relative z-10 text-[10px] font-mono font-bold text-white drop-shadow-sm truncate tabular-nums">
                        {task.progressPercentage}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
