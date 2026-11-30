import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { cn } from '../../lib/utils';

export type MetricAccent = 'purple' | 'violet' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'indigo';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: MetricAccent;
  badge?: string;
  isLoading?: boolean;
  className?: string;
}

const ACCENT_MAP: Record<MetricAccent, { bar: string; iconBg: string; val: string }> = {
  purple: {
    bar: 'bg-violet-500',
    iconBg: 'bg-violet-500/15 text-violet-400 border-violet-500/25',
    val: 'text-foreground'
  },
  violet: {
    bar: 'bg-purple-500',
    iconBg: 'bg-purple-500/15 text-purple-400 border-purple-500/25',
    val: 'text-purple-600 dark:text-purple-300'
  },
  emerald: {
    bar: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    val: 'text-emerald-600 dark:text-emerald-400'
  },
  amber: {
    bar: 'bg-amber-500',
    iconBg: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    val: 'text-amber-600 dark:text-amber-400'
  },
  rose: {
    bar: 'bg-rose-500',
    iconBg: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
    val: 'text-rose-600 dark:text-rose-400'
  },
  cyan: {
    bar: 'bg-cyan-500',
    iconBg: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
    val: 'text-cyan-600 dark:text-cyan-400'
  },
  indigo: {
    bar: 'bg-indigo-500',
    iconBg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
    val: 'text-indigo-600 dark:text-indigo-400'
  }
};

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  accent = 'purple',
  badge,
  isLoading = false,
  className
}: MetricCardProps) {
  const styles = ACCENT_MAP[accent];

  return (
    <Card
      className={cn(
        'relative overflow-hidden border-border bg-card hover:border-primary/35 hover:-translate-y-0.5 transition-all duration-200',
        className
      )}
    >
      <div className={cn('absolute left-0 top-0 bottom-0 w-1', styles.bar)} />
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 pl-5 pr-4 pt-4">
        <CardTitle className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          {title}
        </CardTitle>
        <div className={cn('h-7 w-7 rounded-lg border flex items-center justify-center shrink-0', styles.iconBg)}>
          {icon}
        </div>
      </CardHeader>
      <CardContent className="pl-5 pr-4 pb-4">
        {isLoading ? (
          <Skeleton className="h-8 w-24 mb-1.5" />
        ) : (
          <div className="flex items-baseline gap-2">
            <div className={cn('text-2xl sm:text-3xl font-bold tracking-tight', styles.val)}>
              {value}
            </div>
            {badge && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                {badge}
              </span>
            )}
          </div>
        )}
        {subtitle && (
          <p className="text-[11px] text-muted-foreground mt-1 truncate">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

