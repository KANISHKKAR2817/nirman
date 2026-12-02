import React, { useMemo, useRef, useEffect, useState } from 'react';
import { Task } from '../../types';
import { Flame, CheckCircle2, Clock, AlertTriangle, ArrowRight } from 'lucide-react';

interface CpmNetworkViewProps {
  tasks: Task[];
  selectedTaskId?: number | null;
  onSelectTask: (task: Task) => void;
}

interface EdgeLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isCritical: boolean;
  isHighlighted: boolean;
}

export const CpmNetworkView: React.FC<CpmNetworkViewProps> = ({
  tasks,
  selectedTaskId,
  onSelectTask,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [hoveredTaskId, setHoveredTaskId] = useState<number | null>(null);
  const [edges, setEdges] = useState<EdgeLine[]>([]);

  // Compute topological stages (columns) from prerequisiteTaskIds
  const stages = useMemo(() => {
    const taskMap = new Map<number, Task>();
    tasks.forEach((t) => taskMap.set(t.id, t));

    const memo = new Map<number, number>();
    const visiting = new Set<number>();

    const getDepth = (id: number): number => {
      if (memo.has(id)) return memo.get(id)!;
      if (visiting.has(id)) return 0; // cycle safety
      visiting.add(id);

      const task = taskMap.get(id);
      const prereqs = (task?.prerequisiteTaskIds || []).filter((pid) => taskMap.has(pid));
      const depth =
        prereqs.length === 0
          ? 0
          : 1 + Math.max(...prereqs.map((pid) => getDepth(pid)));

      visiting.delete(id);
      memo.set(id, depth);
      return depth;
    };

    const grouped = new Map<number, Task[]>();
    tasks.forEach((t) => {
      const d = getDepth(t.id);
      const arr = grouped.get(d) || [];
      arr.push(t);
      grouped.set(d, arr);
    });

    return Array.from(grouped.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([stageIndex, stageTasks]) => ({
        stageIndex,
        tasks: stageTasks.sort((a, b) => Number(!!b.isCriticalPath) - Number(!!a.isCriticalPath)),
      }));
  }, [tasks]);

  const activeFocusId = hoveredTaskId ?? selectedTaskId ?? null;

  // Measure node positions to draw smooth SVG Bezier dependency connectors
  useEffect(() => {
    const computeEdges = () => {
      const container = containerRef.current;
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      const taskMap = new Map(tasks.map((t) => [t.id, t]));
      const nextEdges: EdgeLine[] = [];

      tasks.forEach((task) => {
        const toEl = nodeRefs.current[task.id];
        if (!toEl) return;
        const toRect = toEl.getBoundingClientRect();

        (task.prerequisiteTaskIds || []).forEach((prereqId) => {
          const fromEl = nodeRefs.current[prereqId];
          const prereqTask = taskMap.get(prereqId);
          if (!fromEl || !prereqTask) return;
          const fromRect = fromEl.getBoundingClientRect();

          const isCriticalEdge = !!(task.isCriticalPath && prereqTask.isCriticalPath);
          const isHighlighted =
            activeFocusId === task.id || activeFocusId === prereqId;

          nextEdges.push({
            id: `${prereqId}->${task.id}`,
            x1: fromRect.right - containerRect.left + container.scrollLeft,
            y1: fromRect.top + fromRect.height / 2 - containerRect.top + container.scrollTop,
            x2: toRect.left - containerRect.left + container.scrollLeft,
            y2: toRect.top + toRect.height / 2 - containerRect.top + container.scrollTop,
            isCritical: isCriticalEdge,
            isHighlighted,
          });
        });
      });

      setEdges(nextEdges);
    };

    const raf = requestAnimationFrame(computeEdges);
    window.addEventListener('resize', computeEdges);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', computeEdges);
    };
  }, [tasks, stages, activeFocusId]);

  if (tasks.length === 0) {
    return (
      <div className="panel-card p-10 text-center space-y-2">
        <div className="text-sm font-bold">No work packages to plot in CPM Network</div>
        <p className="text-xs text-slate-400">Clear filters to inspect the full dependency DAG.</p>
      </div>
    );
  }

  return (
    <div className="panel-card overflow-hidden">
      {/* Header */}
      <div
        className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-muted)',
        }}
      >
        <div>
          <h3 className="font-display font-bold text-sm">
            CPM Dependency Network (Topological DAG)
          </h3>
          <p className="text-[11px] text-slate-400">
            Work packages ordered left-to-right by prerequisite depth. Hover or click any node to trace critical dependencies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
          <span className="flex items-center gap-1.5 text-red-500">
            <span className="w-4 h-0.5 bg-red-500" /> Critical Path Edge
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="w-4 h-0.5 bg-slate-500/50" /> Dependency Edge
          </span>
        </div>
      </div>

      {/* Interactive DAG Canvas */}
      <div
        ref={containerRef}
        className="relative overflow-x-auto p-6 min-h-[380px] blueprint-bg"
      >
        {/* SVG Dependency Connectors */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0 overflow-visible">
          <defs>
            <marker
              id="arrow-critical"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
            </marker>
            <marker
              id="arrow-normal"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
            </marker>
            <marker
              id="arrow-highlight"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
          </defs>

          {edges.map((edge) => {
            const dx = Math.max(32, (edge.x2 - edge.x1) * 0.5);
            const pathD = `M ${edge.x1} ${edge.y1} C ${edge.x1 + dx} ${edge.y1}, ${edge.x2 - dx} ${edge.y2}, ${edge.x2} ${edge.y2}`;
            const stroke = edge.isHighlighted
              ? '#10b981'
              : edge.isCritical
              ? '#ef4444'
              : 'rgba(100, 116, 139, 0.45)';
            const marker = edge.isHighlighted
              ? 'url(#arrow-highlight)'
              : edge.isCritical
              ? 'url(#arrow-critical)'
              : 'url(#arrow-normal)';

            return (
              <path
                key={edge.id}
                d={pathD}
                fill="none"
                stroke={stroke}
                strokeWidth={edge.isHighlighted ? 2.4 : edge.isCritical ? 2 : 1.3}
                strokeDasharray={edge.isCritical || edge.isHighlighted ? undefined : '4 3'}
                markerEnd={marker}
                className="transition-all duration-200"
              />
            );
          })}
        </svg>

        {/* Topological Stage Columns */}
        <div className="relative z-10 flex items-start gap-12 min-w-max">
          {stages.map((stage) => (
            <div key={stage.stageIndex} className="w-60 space-y-3">
              <div className="flex items-center justify-between px-1 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                <span>Stage 0{stage.stageIndex + 1}</span>
                <span>{stage.tasks.length} pkg</span>
              </div>

              <div className="space-y-4">
                {stage.tasks.map((task) => {
                  const isSelected = selectedTaskId === task.id;
                  const isCritical = !!task.isCriticalPath;
                  const isCompleted = task.status === 'COMPLETED';
                  const isDelayed = task.status === 'OVERDUE' || task.status === 'BLOCKED';

                  return (
                    <button
                      key={task.id}
                      ref={(el) => {
                        nodeRefs.current[task.id] = el;
                      }}
                      type="button"
                      onClick={() => onSelectTask(task)}
                      onMouseEnter={() => setHoveredTaskId(task.id)}
                      onMouseLeave={() => setHoveredTaskId(null)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all relative group ${
                        isSelected
                          ? 'ring-2 ring-emerald-500 border-emerald-500'
                          : isCritical
                          ? 'border-red-500/45 hover:border-red-500 shadow-sm'
                          : 'hover:border-emerald-500/50'
                      }`}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        ...(isSelected || isCritical ? {} : { borderColor: 'var(--border-strong)' }),
                      }}
                    >
                      {/* Top Row */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-emerald-500">
                          {task.taskCode}
                        </span>
                        {isCritical ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 border border-red-500/30">
                            <Flame className="w-2.5 h-2.5" /> CRITICAL
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400">
                            +{task.slackDays ?? 4}d float
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <div className="font-semibold text-xs mt-1.5 line-clamp-2 leading-snug">
                        {task.name}
                      </div>

                      {/* Metadata */}
                      <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {task.estimatedDurationDays}d
                        </span>
                        <span className="flex items-center gap-1">
                          {isCompleted ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          ) : isDelayed ? (
                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                          ) : null}
                          {task.progressPercentage}%
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-2 w-full h-1.5 rounded-full bg-slate-500/15 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCritical
                              ? 'bg-red-500'
                              : isCompleted
                              ? 'bg-emerald-500'
                              : 'bg-blue-500'
                          }`}
                          style={{ width: `${task.progressPercentage}%` }}
                        />
                      </div>

                      {/* Hover cue */}
                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="truncate">{task.zoneName || `Zone ${task.zoneId}`}</span>
                        <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-emerald-500 transition-opacity shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
