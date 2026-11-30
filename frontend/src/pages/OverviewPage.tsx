import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { gatewayApi } from '../services/gateway-api';
import { auditApi } from '../services/audit-api';
import { modelApi } from '../services/model-api';
import { API_CONFIG } from '../services/api-client';
import { useAuth } from '../hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { StatusBadge } from '../components/common/StatusBadge';
import { MetricCard } from '../components/common/MetricCard';
import { Skeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';
import { formatRelativeTime } from '../lib/utils';
import type { AiRequestListItem, AuditEvent } from '../types';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
  Server,
  ArrowUpRight,
  Cpu,
  Bell,
  AlertTriangle,
  Wifi,
  WifiOff,
  Loader2,
  BarChart3,
  TrendingUp,
  Eye,
  Sparkles
} from 'lucide-react';

interface ServiceHealthStatus {
  service: string;
  port: number;
  url: string;
  status: 'UP' | 'DOWN' | 'CHECKING';
  latencyMs?: number;
}

type ActivityPeriod = 'daily' | 'weekly' | 'monthly';

interface ActivityDataPoint {
  label: string;
  completed: number;
  blocked: number;
  failed: number;
}

function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const salutation =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return `${salutation}, ${name}`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function groupByDate(
  requests: AiRequestListItem[],
  period: ActivityPeriod
): ActivityDataPoint[] {
  if (!requests.length) return [];

  const buckets: Record<
    string,
    { label: string; sortTs: number; completed: number; blocked: number; failed: number }
  > = {};

  const getBucketInfo = (dateStr: string): { key: string; label: string; sortTs: number } => {
    const d = new Date(dateStr);
    if (period === 'daily') {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return { key, label, sortTs: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() };
    } else if (period === 'weekly') {
      const tempDate = new Date(d);
      tempDate.setHours(0, 0, 0, 0);
      tempDate.setDate(tempDate.getDate() + 3 - ((tempDate.getDay() + 6) % 7));
      const week1 = new Date(tempDate.getFullYear(), 0, 4);
      const weekNum =
        1 +
        Math.round(
          ((tempDate.getTime() - week1.getTime()) / 86400000 -
            3 +
            ((week1.getDay() + 6) % 7)) /
            7
        );
      const key = `${tempDate.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
      const label = `Wk ${weekNum} '${String(tempDate.getFullYear()).slice(2)}`;
      return { key, label, sortTs: tempDate.getTime() };
    } else {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      return { key, label, sortTs: new Date(d.getFullYear(), d.getMonth(), 1).getTime() };
    }
  };

  for (const req of requests) {
    const { key, label, sortTs } = getBucketInfo(req.createdAt);
    if (!buckets[key]) buckets[key] = { label, sortTs, completed: 0, blocked: 0, failed: 0 };
    if (req.status === 'COMPLETED') buckets[key].completed++;
    else if (req.status === 'BLOCKED') buckets[key].blocked++;
    else if (req.status === 'FAILED') buckets[key].failed++;
  }

  return Object.values(buckets)
    .sort((a, b) => a.sortTs - b.sortTs)
    .map(({ label, completed, blocked, failed }) => ({ label, completed, blocked, failed }));
}

function ServiceRow({ service }: { service: ServiceHealthStatus }) {
  const isUp = service.status === 'UP';
  const isChecking = service.status === 'CHECKING';

  return (
    <div className="flex items-center justify-between py-3 px-3.5 rounded-xl border border-border bg-muted/25 hover:bg-accent/40 hover:border-primary/30 transition-all">
      <div className="flex items-center gap-3 min-w-0">
        {isChecking ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400 shrink-0" />
        ) : isUp ? (
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] shrink-0" />
        ) : (
          <div className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.75)] shrink-0" />
        )}
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground truncate">{service.service}</p>
          <p className="text-[10px] font-mono text-muted-foreground">:{service.port}</p>
        </div>
      </div>
      <div className="text-right shrink-0 ml-2">
        <span
          className={`text-[11px] font-mono font-bold ${
            isUp
              ? 'text-emerald-500'
              : isChecking
              ? 'text-amber-400'
              : 'text-rose-500'
          }`}
        >
          {service.status}
        </span>
        {service.latencyMs !== undefined && (
          <p className="text-[10px] font-mono text-muted-foreground">{service.latencyMs}ms</p>
        )}
      </div>
    </div>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function CustomAreaTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-xl p-3 shadow-xl text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 py-0.5">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground capitalize">{p.name}:</span>
          <span className="font-mono font-semibold text-foreground">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function CustomPieTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-xl px-3 py-2 shadow-xl text-xs">
      <span className="font-semibold text-foreground">{payload[0].name}:</span>
      <span className="font-mono text-primary ml-1.5 font-semibold">{payload[0].value}</span>
    </div>
  );
}

const SERVICES: { service: string; port: number; urlKey: keyof typeof API_CONFIG }[] = [
  { service: 'Identity & Access', port: 3000, urlKey: 'identity' },
  { service: 'AI Gateway', port: 3001, urlKey: 'gateway' },
  { service: 'Privacy Scanner', port: 3002, urlKey: 'privacy' },
  { service: 'Policy & Approval', port: 3003, urlKey: 'policy' },
  { service: 'Model Provider', port: 3004, urlKey: 'model' },
  { service: 'Security Audit', port: 3005, urlKey: 'audit' }
];

export function OverviewPage() {
  const { user } = useAuth();

  const [requests, setRequests] = useState<AiRequestListItem[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [totalRequestsCount, setTotalRequestsCount] = useState<number>(0);
  const [totalTokensCount, setTotalTokensCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [activityPeriod, setActivityPeriod] = useState<ActivityPeriod>('daily');
  const [activityRequests, setActivityRequests] = useState<AiRequestListItem[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  const [servicesHealth, setServicesHealth] = useState<ServiceHealthStatus[]>(
    SERVICES.map((s) => ({
      ...s,
      url: `${API_CONFIG[s.urlKey]}/health/live`,
      status: 'CHECKING' as const
    }))
  );

  const checkHealth = useCallback(async () => {
    const updated = await Promise.all(
      SERVICES.map(async (s) => {
        const url = `${API_CONFIG[s.urlKey]}/health/live`;
        const start = Date.now();
        try {
          const res = await fetch(url, { method: 'GET' });
          return {
            ...s,
            url,
            status: res.ok ? ('UP' as const) : ('DOWN' as const),
            latencyMs: Date.now() - start
          };
        } catch {
          return { ...s, url, status: 'DOWN' as const, latencyMs: undefined };
        }
      })
    );
    setServicesHealth(updated);
  }, []);

  const loadActivity = useCallback(async (period: ActivityPeriod) => {
    setActivityLoading(true);
    try {
      const now = new Date();
      let startDate: string;
      if (period === 'daily') {
        const d = new Date(now);
        d.setDate(d.getDate() - 14);
        startDate = d.toISOString();
      } else if (period === 'weekly') {
        const d = new Date(now);
        d.setDate(d.getDate() - 70);
        startDate = d.toISOString();
      } else {
        const d = new Date(now);
        d.setMonth(d.getMonth() - 6);
        startDate = d.toISOString();
      }
      const res = await gatewayApi.listRequests({
        limit: 100,
        startDate,
        endDate: now.toISOString()
      } as Parameters<typeof gatewayApi.listRequests>[0]);
      setActivityRequests(res.data || []);
    } catch {
      setActivityRequests([]);
    } finally {
      setActivityLoading(false);
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const reqRes = await gatewayApi.listRequests({ limit: 50 });
      setRequests(reqRes.data || []);
      setTotalRequestsCount(reqRes.pagination?.total ?? reqRes.data?.length ?? 0);

      try {
        const auditRes = await auditApi.searchEvents({ limit: 10 });
        setAuditEvents(auditRes.events || []);
      } catch {
        setAuditEvents([]);
      }

      try {
        const usageRes = await modelApi.getUsage({ limit: 50 });
        const tokens = (usageRes.items || []).reduce(
          (acc, cur) => acc + (cur.totalTokens || 0),
          0
        );
        setTotalTokensCount(tokens);
      } catch {
        setTotalTokensCount(0);
      }

      await checkHealth();
      setLastUpdated(new Date());
    } finally {
      setIsLoading(false);
    }
  }, [checkHealth]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    loadActivity(activityPeriod);
  }, [activityPeriod, loadActivity]);

  const completedCount = useMemo(
    () => requests.filter((r) => r.status === 'COMPLETED').length,
    [requests]
  );
  const waitingApprovalCount = useMemo(
    () => requests.filter((r) => r.status === 'WAITING_FOR_APPROVAL').length,
    [requests]
  );
  const blockedCount = useMemo(
    () => requests.filter((r) => r.status === 'BLOCKED').length,
    [requests]
  );
  const failedCount = useMemo(
    () => requests.filter((r) => r.status === 'FAILED').length,
    [requests]
  );

  const chartData = useMemo(
    () =>
      [
        { name: 'Completed', value: completedCount, color: '#10b981' },
        { name: 'Pending', value: waitingApprovalCount, color: '#f59e0b' },
        { name: 'Blocked', value: blockedCount, color: '#ef4444' },
        { name: 'Failed', value: failedCount, color: '#8b5cf6' }
      ].filter((d) => d.value > 0),
    [completedCount, waitingApprovalCount, blockedCount, failedCount]
  );

  const activityData = useMemo(
    () => groupByDate(activityRequests, activityPeriod),
    [activityRequests, activityPeriod]
  );

  const notifications = useMemo(() => {
    const items: { icon: React.ReactNode; text: string; time: string; type: 'warn' | 'error' | 'info' | 'success' }[] = [];

    servicesHealth
      .filter((s) => s.status === 'DOWN')
      .forEach((s) => {
        items.push({
          icon: <WifiOff className="h-3.5 w-3.5" />,
          text: `${s.service} is unreachable`,
          time: 'just now',
          type: 'error'
        });
      });

    auditEvents.slice(0, 4).forEach((evt) => {
      const isBlocked = evt.eventType?.includes('BLOCKED') || evt.eventType?.includes('DENY');
      const isApproval = evt.eventType?.includes('APPROVAL') || evt.eventType?.includes('PENDING');
      items.push({
        icon: isBlocked ? (
          <AlertTriangle className="h-3.5 w-3.5" />
        ) : isApproval ? (
          <Clock className="h-3.5 w-3.5" />
        ) : (
          <Bell className="h-3.5 w-3.5" />
        ),
        text: evt.eventType?.replace(/_/g, ' ') ?? 'Audit event recorded',
        time: formatRelativeTime(evt.occurredAt),
        type: isBlocked ? 'error' : isApproval ? 'warn' : 'info'
      });
    });

    return items.slice(0, 5);
  }, [servicesHealth, auditEvents]);

  const upCount = servicesHealth.filter((s) => s.status === 'UP').length;
  const allServicesUp = upCount === SERVICES.length;

  return (
    <div className="space-y-6 pb-8">
      {/* Welcome Banner Card */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #8B5CF6 0%, transparent 70%)' }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/25 text-[11px] font-medium text-primary">
              <Sparkles className="h-3 w-3" />
              <span>Tenant: {user?.organizationId || 'default'}</span>
              <span className="text-muted-foreground">&bull;</span>
              <span className="text-muted-foreground">{formatDate(new Date())}</span>
            </div>
            {isLoading ? (
              <>
                <Skeleton className="h-8 w-72 mt-1" />
                <Skeleton className="h-4 w-64" />
              </>
            ) : (
              <>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {user?.displayName ? getGreeting(user.displayName) : 'Welcome back'}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Here&apos;s your real-time security and governance overview across all 6 AegisAI microservices.
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {lastUpdated && (
              <span className="text-[11px] font-mono text-muted-foreground px-2.5 py-1 rounded-lg bg-muted/50 border border-border">
                Updated {formatRelativeTime(lastUpdated.toISOString())}
              </span>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={loadDashboardData}
              disabled={isLoading}
              className="gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh Telemetry
            </Button>
          </div>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          title="Total Requests"
          value={formatNumber(totalRequestsCount)}
          subtitle="Processed through AI Gateway"
          icon={<Activity className="h-4 w-4" />}
          accent="purple"
          isLoading={isLoading}
        />
        <MetricCard
          title="Completed"
          value={completedCount}
          subtitle="Successfully fulfilled"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="emerald"
          isLoading={isLoading}
        />
        <MetricCard
          title="Pending Approval"
          value={waitingApprovalCount}
          subtitle="Gated by governance policies"
          icon={<Clock className="h-4 w-4" />}
          accent="amber"
          isLoading={isLoading}
        />
        <MetricCard
          title="Blocked by Guardrails"
          value={blockedCount + failedCount}
          subtitle="Privacy or policy denials"
          icon={<XCircle className="h-4 w-4" />}
          accent="rose"
          isLoading={isLoading}
        />
        <MetricCard
          title="Tokens Consumed"
          value={formatNumber(totalTokensCount)}
          subtitle="Operational token telemetry"
          icon={<Cpu className="h-4 w-4" />}
          accent="violet"
          isLoading={isLoading}
        />
      </div>

      {/* Middle Row: Donut Chart + Microservices Cluster Mesh */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Request Status Distribution
            </CardTitle>
            <CardDescription className="text-xs">
              Breakdown of recent request states
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 flex items-center justify-center">
            {isLoading ? (
              <Skeleton className="h-44 w-44 rounded-full" />
            ) : chartData.length === 0 ? (
              <div className="text-center space-y-2">
                <BarChart3 className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                <p className="text-xs text-muted-foreground">No request traffic recorded yet.</p>
                <Link
                  to="/playground"
                  className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                >
                  Submit test prompt in Playground
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <div className="relative w-full h-full">
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center" style={{ marginTop: '-22px' }}>
                    <p className="text-2xl font-bold text-foreground">{requests.length}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest">requests</p>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="45%"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                      strokeWidth={0}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip content={<CustomPieTooltip />} />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      wrapperStyle={{ fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Server className="h-4 w-4 text-primary" />
                Microservices Cluster Connectivity
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Live health probes across all 6 AegisAI microservices
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {allServicesUp && !isLoading ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-500 font-semibold">
                  <Wifi className="h-3 w-3" />
                  {upCount}/6 UP
                </span>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 px-2.5"
                  onClick={checkHealth}
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Recheck
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {servicesHealth.map((item) => (
                <ServiceRow key={item.service} service={item} />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Chart */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              AI Request Activity
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Request telemetry trend — completed vs blocked / failed
            </CardDescription>
          </div>
          <div className="flex items-center bg-muted/50 border border-border rounded-lg p-0.5 gap-0.5">
            {(['daily', 'weekly', 'monthly'] as ActivityPeriod[]).map((p) => (
              <button
                key={p}
                onClick={() => setActivityPeriod(p)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors capitalize ${
                  activityPeriod === p
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="h-56">
          {activityLoading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : activityData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-2">
              <BarChart3 className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-xs text-muted-foreground">No activity data recorded for this period.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorBlocked" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <RechartsTooltip content={<CustomAreaTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  formatter={(value) => value.charAt(0).toUpperCase() + value.slice(1)}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fill="url(#colorCompleted)"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
                <Area
                  type="monotone"
                  dataKey="blocked"
                  stroke="#ef4444"
                  strokeWidth={2}
                  fill="url(#colorBlocked)"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
                <Area
                  type="monotone"
                  dataKey="failed"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  fill="none"
                  strokeDasharray="4 2"
                  dot={false}
                  activeDot={{ r: 3, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Bottom Row: Recent Requests + Audit Activity + System Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-sm font-semibold">Recent AI Requests</CardTitle>
              <CardDescription className="text-xs">Latest submissions via AI Gateway</CardDescription>
            </div>
            <Link
              to="/requests"
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 shrink-0"
            >
              View All <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="px-3">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-xl" />
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Activity className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                <p className="text-xs text-muted-foreground">No requests recorded yet.</p>
              </div>
            ) : (
              <div className="space-y-1">
                {requests.slice(0, 5).map((req) => (
                  <Link
                    key={req.id}
                    to={`/requests/${req.id}`}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-accent/50 transition-colors group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-semibold text-foreground truncate max-w-[130px]">
                          {req.id.slice(0, 8)}…
                        </span>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                        {req.modelSelected || 'Auto'} &bull; {formatRelativeTime(req.createdAt)}
                      </p>
                    </div>
                    <Eye className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-sm font-semibold">Security Audit Activity</CardTitle>
              <CardDescription className="text-xs">Cryptographically signed event traces</CardDescription>
            </div>
            <Link
              to="/audit"
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 shrink-0"
            >
              Audit Explorer <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="px-3">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-xl" />
                ))}
              </div>
            ) : auditEvents.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <ShieldCheck className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                <p className="text-xs text-muted-foreground">No audit activity recorded yet.</p>
              </div>
            ) : (
              <div className="space-y-1">
                {auditEvents.slice(0, 5).map((evt) => (
                  <div
                    key={evt.eventId}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-accent/50 transition-colors"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-semibold text-foreground truncate max-w-[140px]">
                          {evt.eventType?.replace(/_/g, ' ')}
                        </span>
                        <StatusBadge status={evt.severity} />
                      </div>
                      <p className="text-[10px] font-mono text-muted-foreground mt-0.5 truncate">
                        {evt.traceId ? `Trace: ${evt.traceId.slice(0, 12)}…` : '—'} &bull;{' '}
                        {formatRelativeTime(evt.occurredAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              System Alerts
            </CardTitle>
            <CardDescription className="text-xs">
              Operational events derived from live telemetry
            </CardDescription>
          </CardHeader>
          <CardContent className="px-3">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-xl" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-8 flex flex-col items-center gap-2">
                <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                </div>
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  All systems operational
                </p>
                <p className="text-[11px] text-muted-foreground">No alerts at this time.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.map((n, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border ${
                      n.type === 'error'
                        ? 'border-rose-500/25 bg-rose-500/5'
                        : n.type === 'warn'
                        ? 'border-amber-500/25 bg-amber-500/5'
                        : n.type === 'success'
                        ? 'border-emerald-500/25 bg-emerald-500/5'
                        : 'border-primary/25 bg-primary/5'
                    }`}
                  >
                    <span
                      className={`mt-0.5 shrink-0 ${
                        n.type === 'error'
                          ? 'text-rose-500'
                          : n.type === 'warn'
                          ? 'text-amber-500'
                          : n.type === 'success'
                          ? 'text-emerald-500'
                          : 'text-primary'
                      }`}
                    >
                      {n.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground leading-tight truncate">
                        {n.text}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{n.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
