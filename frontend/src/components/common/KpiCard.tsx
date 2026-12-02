import React from 'react';
import { LucideIcon, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  change?: string;
  isPositiveChange?: boolean;
  alert?: boolean;
  linkTo?: string;
  statusBadge?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  change,
  isPositiveChange = true,
  alert = false,
  linkTo,
  statusBadge,
}) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => linkTo && navigate(linkTo)}
      className={`panel-card p-4 relative overflow-hidden group ${
        linkTo
          ? 'cursor-pointer hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-panel'
          : ''
      } ${alert ? 'border-amber-500/40 bg-amber-500/[0.04]' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-400 tracking-wide uppercase truncate">
          {title}
        </span>
        <div
          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
            alert
              ? 'bg-amber-500/12 text-amber-500 border-amber-500/30'
              : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 group-hover:border-emerald-500/40'
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>

      <div className="mt-2.5 flex items-baseline gap-2">
        <div
          className="text-xl sm:text-2xl font-extrabold tracking-tight font-mono tabular-nums"
          style={{ color: 'var(--text-primary)' }}
        >
          {value}
        </div>
        {statusBadge && (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400 border border-slate-500/20">
            {statusBadge}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="truncate">{subtitle}</span>
        {change && (
          <span
            className={`inline-flex items-center font-semibold shrink-0 tabular-nums ${
              isPositiveChange ? 'text-emerald-500' : 'text-red-500'
            }`}
          >
            {isPositiveChange ? (
              <ArrowUpRight className="w-3 h-3 mr-0.5" />
            ) : (
              <ArrowDownRight className="w-3 h-3 mr-0.5" />
            )}
            {change}
          </span>
        )}
      </div>
    </div>
  );
};
