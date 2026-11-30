import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive' | 'info';
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  const variants = {
    default: 'bg-primary/15 text-violet-700 dark:text-violet-300 border-primary/30',
    secondary: 'bg-secondary text-secondary-foreground border-border',
    outline: 'border-border text-muted-foreground bg-transparent',
    success: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-400',
    warning: 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-400',
    destructive: 'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-400',
    info: 'bg-cyan-500/10 text-cyan-700 border-cyan-500/25 dark:text-cyan-300'
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
