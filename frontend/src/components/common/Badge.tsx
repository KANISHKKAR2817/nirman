import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'neutral', size = 'sm' }) => {
  const variantStyles = {
    success: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/30',
    danger: 'bg-red-500/12 text-red-600 dark:text-red-300 border-red-500/30',
    info: 'bg-blue-500/12 text-blue-600 dark:text-blue-300 border-blue-500/30',
    neutral: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25',
    purple: 'bg-violet-500/12 text-violet-600 dark:text-violet-300 border-violet-500/30',
  };

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border leading-none ${variantStyles[variant]} ${sizeStyles[size]}`}
    >
      {children}
    </span>
  );
};
