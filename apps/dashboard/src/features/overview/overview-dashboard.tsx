'use client';

import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MetricCard } from '@/components/ui/metric-card';
import { EmptyState } from '@/components/ui/empty-state';
import { JobsTable } from '@/features/jobs/jobs-table';
import { formatNumber, formatRelativeTime } from '@/lib/format';
import { pageCopy } from '@/config/copy';
import type { Job, MetricsUsage, Queue, Schedule, Worker } from '@/types/models';
import { Layers, ListTodo } from 'lucide-react';

interface OverviewDashboardProps {
  jobs: Job[];
  queues: Queue[];
  workers: Worker[];
  schedules: Schedule[];
  metrics: MetricsUsage | null;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

export function OverviewDashboard({
  jobs,
  queues,
  workers,
  schedules,
  metrics,
  isRefreshing,
  onRefresh,
}: OverviewDashboardProps) {
  const failedCount = jobs.filter((j) => j.status === 'failed').length;
  const executions = metrics?.dimensions?.executions;
  const seriesEntries = metrics?.series
    ? Object.entries(metrics.series).filter(([, points]) => Array.isArray(points) && points.length > 0)
    : [];

  return (
    <PageFrame
      title={pageCopy.overview.title}
      description={pageCopy.overview.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Overview' },
      ]}
      actions={
        onRefresh ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        ) : null
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Jobs" value={formatNumber(jobs.length)} hint="From recent list" />
          <MetricCard label="Queues" value={formatNumber(queues.length)} />
          <MetricCard label="Workers" value={formatNumber(workers.length)} />
          <MetricCard
            label="Failed"
            value={formatNumber(failedCount)}
            tone={failedCount > 0 ? 'danger' : 'default'}
            hint={
              executions != null
                ? `${formatNumber(Number(executions))} executions in period`
                : undefined
            }
          />
        </div>

        {seriesEntries.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Usage series</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {seriesEntries.map(([name, points]) => (
                <div key={name}>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-fg-muted">
                    {name}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-fg-muted">
                          <th className="py-2 pr-4 font-medium">Bucket</th>
                          <th className="py-2 font-medium">Quantity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {points.slice(-12).map((p) => (
                          <tr key={`${name}-${p.bucketStart}`} className="border-b border-border">
                            <td className="py-2 pr-4 font-mono text-xs text-fg-secondary">
                              {p.bucketStart}
                            </td>
                            <td className="py-2 tabular-nums text-fg">
                              {formatNumber(p.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Recent jobs</CardTitle>
              <Link href="/app/jobs" className="text-xs font-medium text-fg-secondary hover:text-fg">
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0 pt-0">
              {jobs.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={<ListTodo className="h-8 w-8" />}
                    title="No jobs yet"
                    description="Enqueue from the SDK to see jobs appear here."
                  />
                </div>
              ) : (
                <JobsTable jobs={jobs.slice(0, 10)} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Queues</CardTitle>
              <Link href="/app/queues" className="text-xs font-medium text-fg-secondary hover:text-fg">
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {queues.length === 0 ? (
                <EmptyState
                  icon={<Layers className="h-8 w-8" />}
                  title="No queues"
                  description="Queues appear when workers register or jobs are enqueued."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {queues.map((q) => (
                    <li key={q.id || q.name} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link
                          href={`/app/queues/${encodeURIComponent(q.name)}`}
                          className="font-mono text-sm font-medium text-fg hover:underline"
                        >
                          {q.name}
                        </Link>
                        <p className="text-xs text-fg-muted">
                          concurrency {q.concurrencyLimit}
                          {q.isPaused ? ' · paused' : ''}
                        </p>
                      </div>
                      <span className="text-xs text-fg-muted">
                        {q.updatedAt ? formatRelativeTime(q.updatedAt) : '—'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {schedules.length > 0 ? (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Schedules</CardTitle>
              <Link
                href="/app/schedules"
                className="text-xs font-medium text-fg-secondary hover:text-fg"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {schedules.slice(0, 5).map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium text-fg">{s.name}</p>
                      <p className="font-mono text-xs text-fg-muted">{s.cron || '—'}</p>
                    </div>
                    <span className="text-xs text-fg-secondary">
                      {s.enabled ? 'enabled' : 'paused'}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        {workers.length > 0 ? (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Workers</CardTitle>
              <Link
                href="/app/workers"
                className="text-xs font-medium text-fg-secondary hover:text-fg"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {workers.slice(0, 5).map((w) => (
                  <li key={w.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link
                        href={`/app/workers/${encodeURIComponent(w.id)}`}
                        className="font-mono text-sm font-medium text-fg hover:underline"
                      >
                        {w.id}
                      </Link>
                      <p className="truncate text-xs text-fg-muted">
                        {w.queues.length > 0 ? w.queues.join(', ') : 'no queues'}
                        {' · '}
                        {w.activeJobCount} active
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-fg-muted">
                      {w.lastHeartbeatAt ? formatRelativeTime(w.lastHeartbeatAt) : '—'}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </PageFrame>
  );
}
