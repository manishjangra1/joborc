import Link from 'next/link';
import { ArrowRight, KeyRound, Layers, ListTodo, Server } from 'lucide-react';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { ThroughputChart } from '@/components/charts/throughput-chart';
import { JobsTable } from '@/features/jobs/jobs-table';
import { formatDurationMs, formatNumber, formatRelativeTime } from '@/lib/format';
import { greetingForHour, getMockSession } from '@/lib/session';
import type {
  AlertItem,
  Job,
  MetricPoint,
  OverviewMetrics,
  Queue,
} from '@/types/models';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface OverviewDashboardProps {
  metrics: OverviewMetrics;
  jobs: Job[];
  queues: Queue[];
  series: MetricPoint[];
  alerts: AlertItem[];
}

export function OverviewDashboard({
  metrics,
  jobs,
  queues,
  series,
  alerts,
}: OverviewDashboardProps) {
  const session = getMockSession();
  const degraded = queues.filter((q) => q.health !== 'healthy');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-fg-secondary">
          {greetingForHour()}, {session.user.displayName}
        </p>
        <p className="text-sm text-fg-muted">
          Project <span className="font-medium text-fg">{session.projectName}</span>
        </p>
      </div>

      {degraded.length > 0 ? (
        <div
          className="rounded-lg border px-4 py-3 text-sm text-fg"
          style={{
            borderColor:
              'color-mix(in srgb, var(--jobinn-color-warning) 40%, transparent)',
            backgroundColor:
              'color-mix(in srgb, var(--jobinn-color-warning) 10%, transparent)',
          }}
        >
          {degraded.length} queue{degraded.length > 1 ? 's' : ''} need attention:{' '}
          {degraded.map((q) => q.name).join(', ')}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Jobs / min"
          value={formatNumber(metrics.jobsPerMin)}
          hint="Last 15 minutes"
        />
        <MetricCard label="Queues" value={formatNumber(metrics.queueCount)} />
        <MetricCard
          label="Failures"
          value={formatNumber(metrics.failures)}
          tone="danger"
          hint="Rolling window"
        />
        <MetricCard
          label="Workers online"
          value={formatNumber(metrics.workersOnline)}
          tone="success"
        />
        <MetricCard
          label="Avg runtime"
          value={formatDurationMs(metrics.avgRuntimeMs)}
        />
      </div>

      <ThroughputChart data={series} title="Throughput (24h)" />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-0">
            <CardTitle>Recent jobs</CardTitle>
            <Link href="/app/jobs" className="text-sm font-medium text-fg-secondary hover:text-fg">
              View all
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            <JobsTable jobs={jobs.slice(0, 5)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-0">
            <CardTitle>Alerts</CardTitle>
            <Link href="/app/alerts" className="text-sm font-medium text-fg-secondary hover:text-fg">
              Open
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {alerts.map((a) => (
              <div key={a.id} className="space-y-1 border-b border-border pb-3 last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      a.severity === 'danger'
                        ? 'danger'
                        : a.severity === 'warning'
                          ? 'warning'
                          : 'info'
                    }
                  >
                    {a.severity}
                  </Badge>
                  <span className="text-xs text-fg-muted">
                    {formatRelativeTime(a.createdAt)}
                  </span>
                </div>
                <p className="text-sm font-medium text-fg">{a.title}</p>
                <p className="text-xs text-fg-secondary">{a.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link href="/app/jobs" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}>
            <ListTodo className="h-4 w-4" /> Jobs
          </Link>
          <Link href="/app/queues" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}>
            <Layers className="h-4 w-4" /> Queues
          </Link>
          <Link href="/app/workers" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}>
            <Server className="h-4 w-4" /> Workers
          </Link>
          <Link
            href="/app/settings/api-keys"
            className={cn(buttonVariants({ variant: 'accent', size: 'sm' }))}
          >
            <KeyRound className="h-4 w-4" /> Create API key
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
