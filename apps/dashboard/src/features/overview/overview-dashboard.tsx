'use client';

import * as React from 'react';
import Link from 'next/link';
import { Layers, ListTodo, Plus, RefreshCw, Server, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { EmptyState } from '@/components/ui/empty-state';
import { JobStatusBadge, StatusBadge } from '@/components/ui/status-badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  const runningCount = jobs.filter((j) => j.status === 'running').length;
  const queuedCount = jobs.filter((j) => j.status === 'queued').length;
  const totalActiveJobs = workers.reduce((acc, w) => acc + (w.activeJobCount || 0), 0);
  const executions = metrics?.dimensions?.executions;

  const seriesEntries = metrics?.series
    ? Object.entries(metrics.series).filter(
        ([, points]) => Array.isArray(points) && points.length > 0,
      )
    : [];

  const overviewMetrics: MetricItem[] = [
    {
      label: operateCopy.overview.metrics.jobs,
      value: formatNumber(jobs.length),
      hint:
        runningCount > 0
          ? `${runningCount} running`
          : queuedCount > 0
            ? `${queuedCount} queued`
            : `${jobs.length} total`,
      href: '/app/jobs',
    },
    {
      label: operateCopy.overview.metrics.queues,
      value: formatNumber(queues.length),
      hint: `${queues.filter((q) => !q.isPaused).length} active`,
      href: '/app/queues',
    },
    {
      label: operateCopy.overview.metrics.workers,
      value: formatNumber(workers.length),
      hint: `${totalActiveJobs} active jobs`,
      href: '/app/workers',
    },
    {
      label: operateCopy.overview.metrics.failed,
      value: formatNumber(failedCount),
      tone: failedCount > 0 ? 'danger' : 'default',
      hint: failedCount > 0 ? 'needs attention' : '0 errors',
      href: failedCount > 0 ? '/app/dead-letter' : undefined,
    },
  ];

  if (executions != null) {
    overviewMetrics.push({
      label: 'Executions',
      value: formatNumber(Number(executions)),
      hint: 'period throughput',
    });
  }

  return (
    <div className="space-y-5">
      {/* Compact Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-1">
            <span>app</span>
            <span>/</span>
            <span className="text-fg-secondary">overview</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {operateCopy.overview.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="h-8 gap-1.5 px-2.5 text-xs font-mono"
            >
              <RefreshCw
                className={`h-3 w-3 ${isRefreshing ? 'animate-spin text-brand' : 'text-fg-muted'}`}
              />
              <span>{isRefreshing ? 'Syncing...' : operateCopy.common.refresh}</span>
            </Button>
          ) : null}
          <Link
            href="/app/jobs"
            className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-fg px-3 text-xs font-medium text-surface transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{operateCopy.jobs.enqueue}</span>
          </Link>
        </div>
      </header>

      {/* High-density Metric Strip */}
      <MetricStrip metrics={overviewMetrics} />

      {/* Split Operational Console */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left Column: Recent Jobs Execution Stream (7 cols) */}
        <section className="lg:col-span-7 xl:col-span-8 rounded-lg border border-border bg-surface flex flex-col">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                {operateCopy.overview.recentJobs.title}
              </span>
              <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
                {jobs.length}
              </span>
            </div>
            <Link
              href="/app/jobs"
              className="text-xs font-medium text-fg-muted hover:text-fg transition-colors"
            >
              {operateCopy.common.viewAll} →
            </Link>
          </div>

          <div className="p-0">
            {jobs.length === 0 ? (
              <EmptyState
                embedded
                icon={<ListTodo className="h-6 w-6" />}
                title={operateCopy.overview.recentJobs.emptyTitle}
                description={operateCopy.overview.recentJobs.emptyDescription}
                action={
                  <Link
                    href="/app/jobs"
                    className="inline-flex h-7 items-center justify-center rounded bg-fg px-2.5 text-xs font-medium text-surface hover:opacity-90"
                  >
                    {operateCopy.jobs.enqueue}
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border/80 hover:bg-transparent">
                      <TableHead className="h-8 py-1.5 text-[11px] font-mono uppercase text-fg-muted">
                        {operateCopy.jobs.columns.id}
                      </TableHead>
                      <TableHead className="h-8 py-1.5 text-[11px] font-mono uppercase text-fg-muted">
                        {operateCopy.jobs.columns.type}
                      </TableHead>
                      <TableHead className="h-8 py-1.5 text-[11px] font-mono uppercase text-fg-muted">
                        {operateCopy.jobs.columns.queue}
                      </TableHead>
                      <TableHead className="h-8 py-1.5 text-[11px] font-mono uppercase text-fg-muted">
                        {operateCopy.jobs.columns.status}
                      </TableHead>
                      <TableHead className="h-8 py-1.5 text-right text-[11px] font-mono uppercase text-fg-muted">
                        {operateCopy.jobs.columns.updated}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobs.slice(0, 8).map((job) => (
                      <TableRow
                        key={job.id}
                        className="group border-b border-border/50 hover:bg-surface-elevated/40"
                      >
                        <TableCell className="py-2">
                          <Link
                            href={`/app/jobs?jobId=${encodeURIComponent(job.id)}`}
                            className="font-mono text-xs text-fg hover:text-brand hover:underline"
                          >
                            {truncateId(job.id, 8, 4)}
                          </Link>
                        </TableCell>
                        <TableCell className="py-2">
                          <span className="font-mono text-xs font-medium text-fg">
                            {job.jobType}
                          </span>
                        </TableCell>
                        <TableCell className="py-2">
                          <Link
                            href={`/app/queues?queue=${encodeURIComponent(job.queue)}`}
                            className="text-xs text-fg-secondary hover:text-fg font-mono"
                          >
                            {job.queue}
                          </Link>
                        </TableCell>
                        <TableCell className="py-2">
                          <JobStatusBadge status={job.status} />
                        </TableCell>
                        <TableCell className="py-2 text-right text-xs text-fg-muted font-mono">
                          {job.updatedAt ? formatRelativeTime(job.updatedAt) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: High-Density Resources (5 cols) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          {/* Queues Panel */}
          <section className="rounded-lg border border-border bg-surface flex flex-col">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                  {operateCopy.overview.queues.title}
                </span>
                <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
                  {queues.length}
                </span>
              </div>
              <Link
                href="/app/queues"
                className="text-xs font-medium text-fg-muted hover:text-fg transition-colors"
              >
                {operateCopy.common.viewAll} →
              </Link>
            </div>

            <div className="p-3">
              {queues.length === 0 ? (
                <EmptyState
                  embedded
                  icon={<Layers className="h-5 w-5" />}
                  title={operateCopy.overview.queues.emptyTitle}
                  description={operateCopy.overview.queues.emptyDescription}
                  action={
                    <Link
                      href="/app/queues"
                      className="inline-flex h-7 items-center justify-center rounded bg-fg px-2.5 text-xs font-medium text-surface hover:opacity-90"
                    >
                      {operateCopy.queues.create}
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-border/60">
                  {queues.slice(0, 5).map((q) => (
                    <li
                      key={q.id || q.name}
                      className="flex items-center justify-between py-2 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/app/queues?queue=${encodeURIComponent(q.name)}`}
                            className="font-mono text-xs font-medium text-fg hover:text-brand hover:underline truncate"
                          >
                            {q.name}
                          </Link>
                          {q.isPaused ? (
                            <span className="rounded border border-warning/30 bg-warning/10 px-1 py-0.2 text-[9px] font-mono text-warning">
                              paused
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-fg-muted font-mono">
                          concurrency: {q.concurrencyLimit}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-fg-muted">
                        {q.updatedAt ? formatRelativeTime(q.updatedAt) : '—'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Workers Panel */}
          <section className="rounded-lg border border-border bg-surface flex flex-col">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                  {operateCopy.overview.workers.title}
                </span>
                <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
                  {workers.length}
                </span>
              </div>
              <Link
                href="/app/workers"
                className="text-xs font-medium text-fg-muted hover:text-fg transition-colors"
              >
                {operateCopy.common.viewAll} →
              </Link>
            </div>

            <div className="p-3">
              {workers.length === 0 ? (
                <EmptyState
                  embedded
                  icon={<Server className="h-5 w-5" />}
                  title={operateCopy.workers.emptyTitle}
                  description={operateCopy.workers.emptyDescription}
                />
              ) : (
                <ul className="divide-y divide-border/60">
                  {workers.slice(0, 4).map((w) => (
                    <li
                      key={w.id}
                      className="flex items-center justify-between py-2 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/app/workers/${encodeURIComponent(w.id)}`}
                            className="font-mono text-xs font-medium text-fg hover:text-brand hover:underline"
                          >
                            {truncateId(w.id, 10, 4)}
                          </Link>
                          <span className="text-[10px] font-mono text-fg-secondary bg-surface-elevated px-1 py-0.2 rounded border border-border">
                            {w.activeJobCount} active
                          </span>
                        </div>
                        <p className="truncate text-[11px] text-fg-muted font-mono">
                          {w.queues.length > 0
                            ? w.queues.join(', ')
                            : operateCopy.overview.workers.noQueues}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-fg-muted">
                        {w.lastHeartbeatAt ? formatRelativeTime(w.lastHeartbeatAt) : '—'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Schedules Panel (if any exist) */}
          {schedules.length > 0 ? (
            <section className="rounded-lg border border-border bg-surface flex flex-col">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                    {operateCopy.overview.schedules.title}
                  </span>
                  <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
                    {schedules.length}
                  </span>
                </div>
                <Link
                  href="/app/schedules"
                  className="text-xs font-medium text-fg-muted hover:text-fg transition-colors"
                >
                  {operateCopy.common.viewAll} →
                </Link>
              </div>

              <div className="p-3">
                <ul className="divide-y divide-border/60">
                  {schedules.slice(0, 3).map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between py-2 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-medium text-fg truncate">{s.name}</p>
                        <p className="font-mono text-[11px] text-fg-muted">{s.cron || '—'}</p>
                      </div>
                      <StatusBadge status={s.enabled ? 'active' : 'paused'} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}
        </div>
      </div>

      {/* Usage breakdown table if present */}
      {seriesEntries.length > 0 ? (
        <section className="rounded-lg border border-border bg-surface">
          <div className="border-b border-border px-4 py-2.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
              {operateCopy.overview.usageSeries.title}
            </span>
          </div>
          <div className="p-4 space-y-3">
            {seriesEntries.map(([name, points]) => (
              <div key={name} className="space-y-1.5">
                <p className="text-xs font-mono uppercase tracking-wider text-fg-muted">
                  {name}
                </p>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/80 hover:bg-transparent">
                        <TableHead className="h-7 py-1 text-[11px] font-mono uppercase text-fg-muted">
                          {operateCopy.overview.usageSeries.bucket}
                        </TableHead>
                        <TableHead className="h-7 py-1 text-right text-[11px] font-mono uppercase text-fg-muted">
                          {operateCopy.overview.usageSeries.quantity}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {points.slice(-6).map((p) => (
                        <TableRow
                          key={`${name}-${p.bucketStart}`}
                          className="border-b border-border/40 hover:bg-surface-elevated/40"
                        >
                          <TableCell className="py-1.5 font-mono text-xs text-fg-secondary">
                            {p.bucketStart}
                          </TableCell>
                          <TableCell className="py-1.5 text-right font-mono text-xs tabular-nums text-fg">
                            {formatNumber(p.quantity)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
