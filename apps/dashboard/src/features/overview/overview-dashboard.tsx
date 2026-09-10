'use client';

import Link from 'next/link';
import { Layers, ListTodo, RefreshCw } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MetricCard } from '@/components/ui/metric-card';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { JobsTable } from '@/features/jobs/jobs-table';
import { formatNumber, formatRelativeTime, truncateId } from '@/lib/format';
import { operateCopy } from '@/config/operate';
import type { Job, MetricsUsage, Queue, Schedule, Worker } from '@/types/models';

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
    ? Object.entries(metrics.series).filter(
        ([, points]) => Array.isArray(points) && points.length > 0,
      )
    : [];

  return (
    <PageFrame
      title={operateCopy.overview.title}
      description={operateCopy.overview.description}
      breadcrumbs={[
        { label: operateCopy.common.home, href: '/app' },
        { label: operateCopy.overview.title },
      ]}
      actions={
        onRefresh ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {operateCopy.common.refresh}
          </Button>
        ) : null
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label={operateCopy.overview.metrics.jobs}
            value={formatNumber(jobs.length)}
            hint={operateCopy.overview.metrics.jobsHint}
          />
          <MetricCard
            label={operateCopy.overview.metrics.queues}
            value={formatNumber(queues.length)}
          />
          <MetricCard
            label={operateCopy.overview.metrics.workers}
            value={formatNumber(workers.length)}
          />
          <MetricCard
            label={operateCopy.overview.metrics.failed}
            value={formatNumber(failedCount)}
            tone={failedCount > 0 ? 'danger' : 'default'}
            hint={
              executions != null
                ? operateCopy.overview.metrics.executionsHint(
                    formatNumber(Number(executions)),
                  )
                : undefined
            }
          />
        </div>

        {seriesEntries.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{operateCopy.overview.usageSeries.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-0 pt-0">
              {seriesEntries.map(([name, points]) => (
                <div key={name}>
                  <p className="px-5 pb-2 text-xs font-medium uppercase tracking-wide text-fg-muted">
                    {name}
                  </p>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{operateCopy.overview.usageSeries.bucket}</TableHead>
                        <TableHead>{operateCopy.overview.usageSeries.quantity}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {points.slice(-12).map((p) => (
                        <TableRow key={`${name}-${p.bucketStart}`}>
                          <TableCell className="font-mono text-xs text-fg-secondary">
                            {p.bucketStart}
                          </TableCell>
                          <TableCell className="tabular-nums text-fg">
                            {formatNumber(p.quantity)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>{operateCopy.overview.recentJobs.title}</CardTitle>
                <CardDescription>
                  {operateCopy.overview.recentJobs.description}
                </CardDescription>
              </div>
              <Link
                href="/app/jobs"
                className="text-xs font-medium text-fg-secondary underline-offset-2 hover:text-fg hover:underline"
              >
                {operateCopy.common.viewAll}
              </Link>
            </CardHeader>
            <CardContent className="p-0 pt-0">
              {jobs.length === 0 ? (
                <EmptyState
                  embedded
                  icon={<ListTodo className="h-8 w-8" />}
                  title={operateCopy.overview.recentJobs.emptyTitle}
                  description={operateCopy.overview.recentJobs.emptyDescription}
                  action={
                    <Link
                      href="/app/jobs"
                      className="inline-flex h-8 items-center justify-center rounded-[var(--jobinn-radius-sm)] bg-fg px-3 text-xs font-medium text-surface hover:opacity-90"
                    >
                      {operateCopy.jobs.enqueue}
                    </Link>
                  }
                />
              ) : (
                <JobsTable jobs={jobs.slice(0, 10)} showActions={false} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>{operateCopy.overview.queues.title}</CardTitle>
                <CardDescription>
                  {operateCopy.overview.queues.description}
                </CardDescription>
              </div>
              <Link
                href="/app/queues"
                className="text-xs font-medium text-fg-secondary underline-offset-2 hover:text-fg hover:underline"
              >
                {operateCopy.common.viewAll}
              </Link>
            </CardHeader>
            <CardContent className="pt-0">
              {queues.length === 0 ? (
                <EmptyState
                  embedded
                  icon={<Layers className="h-8 w-8" />}
                  title={operateCopy.overview.queues.emptyTitle}
                  description={operateCopy.overview.queues.emptyDescription}
                  action={
                    <Link
                      href="/app/queues"
                      className="inline-flex h-8 items-center justify-center rounded-[var(--jobinn-radius-sm)] bg-fg px-3 text-xs font-medium text-surface hover:opacity-90"
                    >
                      {operateCopy.queues.create}
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-border">
                  {queues.map((q) => (
                    <li
                      key={q.id || q.name}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                    >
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
              <CardTitle>{operateCopy.overview.schedules.title}</CardTitle>
              <Link
                href="/app/schedules"
                className="text-xs font-medium text-fg-secondary underline-offset-2 hover:text-fg hover:underline"
              >
                {operateCopy.common.viewAll}
              </Link>
            </CardHeader>
            <CardContent className="pt-0">
              <ul className="divide-y divide-border">
                {schedules.slice(0, 5).map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-fg">{s.name}</p>
                      <p className="font-mono text-xs text-fg-muted">{s.cron || '—'}</p>
                    </div>
                    <span className="text-xs text-fg-secondary">
                      {s.enabled
                        ? operateCopy.overview.schedules.enabled
                        : operateCopy.overview.schedules.paused}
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
              <CardTitle>{operateCopy.overview.workers.title}</CardTitle>
              <Link
                href="/app/workers"
                className="text-xs font-medium text-fg-secondary underline-offset-2 hover:text-fg hover:underline"
              >
                {operateCopy.common.viewAll}
              </Link>
            </CardHeader>
            <CardContent className="pt-0">
              <ul className="divide-y divide-border">
                {workers.slice(0, 5).map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/app/workers/${encodeURIComponent(w.id)}`}
                        className="font-mono text-sm font-medium text-fg hover:underline"
                      >
                        {truncateId(w.id, 12, 4)}
                      </Link>
                      <p className="truncate text-xs text-fg-muted">
                        {w.queues.length > 0
                          ? w.queues.join(', ')
                          : operateCopy.overview.workers.noQueues}
                        {' · '}
                        {w.activeJobCount} {operateCopy.overview.workers.active}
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
