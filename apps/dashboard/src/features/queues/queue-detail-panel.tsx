'use client';

import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Layers,
  ListTodo,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge, JobStatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber, formatRelativeTime, truncateId } from '@/lib/format';
import { operateCopy } from '@/config/operate';
import { queuesApi, jobsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { errorMessage, mapJob, mapQueue } from '@/lib/mappers';
import { cn } from '@/lib/utils';
import type { Queue } from '@/types/models';

interface QueueDetailPanelProps {
  queueName: string;
  onClose: () => void;
  orgId: string;
  projectId: string;
}

export function QueueDetailPanel({
  queueName,
  onClose,
  orgId,
  projectId,
}: QueueDetailPanelProps) {
  const queryClient = useQueryClient();
  const tenant = { orgId, projectId };

  const [copiedName, setCopiedName] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ text: string; isError: boolean } | null>(
    null,
  );

  const queueQuery = useQuery({
    queryKey: queryKeys.queues.detail(orgId, projectId, queueName),
    queryFn: async () => {
      try {
        const raw = await queuesApi.get(queueName, tenant);
        return mapQueue(raw);
      } catch (err) {
        const list = await queuesApi.list(tenant);
        const found = list.map(mapQueue).find((q) => q.name === queueName);
        if (!found) throw err;
        return found;
      }
    },
    enabled: Boolean(queueName && orgId && projectId),
  });

  const jobsQuery = useQuery({
    queryKey: queryKeys.jobs.list(orgId, projectId, {
      queue: queueName,
      limit: TABLE_CONFIG.queueJobsPreviewLimit,
    }),
    queryFn: async () => {
      const res = await jobsApi.list({
        orgId,
        projectId,
        queue: queueName,
        limit: TABLE_CONFIG.queueJobsPreviewLimit,
      });
      return res.data.map(mapJob);
    },
    enabled: Boolean(queueName && orgId && projectId),
  });

  const pauseMutation = useMutation({
    mutationFn: () => queuesApi.pause(queueName, tenant),
    onSuccess: () => {
      setActionMessage({ text: 'Queue paused successfully', isError: false });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.all(orgId, projectId) });
      void queueQuery.refetch();
    },
    onError: (err) => {
      setActionMessage({ text: errorMessage(err), isError: true });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => queuesApi.resume(queueName, tenant),
    onSuccess: () => {
      setActionMessage({ text: 'Queue resumed successfully', isError: false });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.all(orgId, projectId) });
      void queueQuery.refetch();
    },
    onError: (err) => {
      setActionMessage({ text: errorMessage(err), isError: true });
    },
  });

  const copyQueueName = async () => {
    try {
      await navigator.clipboard.writeText(queueName);
      setCopiedName(true);
      setTimeout(() => setCopiedName(false), 2000);
    } catch {
      // ignore
    }
  };

  const queue = queueQuery.data;
  const jobs = jobsQuery.data ?? [];
  const runningJobs = jobs.filter((j) => j.status === 'running').length;
  const failedJobs = jobs.filter((j) => j.status === 'failed').length;
  const isActing = pauseMutation.isPending || resumeMutation.isPending;

  return (
    <div className="rounded-lg border border-border bg-surface text-fg flex flex-col overflow-hidden shadow-sm max-h-[calc(100vh-var(--joborc-topbar-height,3.5rem)-2.5rem)]">
      {/* Pinned Header Bar */}
      <div className="shrink-0 flex items-center justify-between border-b border-border px-4 py-2.5 bg-surface-elevated/30">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          {queue ? (
            <>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border bg-surface-elevated text-fg-muted">
                <Layers className="h-3.5 w-3.5" />
              </div>
              <span className="font-mono text-sm font-semibold text-fg truncate">
                {queue.name}
              </span>
              <StatusBadge status={queue.isPaused ? 'paused' : 'active'} />
            </>
          ) : (
            <Skeleton className="h-4 w-32" />
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={copyQueueName}
            className="flex items-center gap-1 rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-fg-muted hover:text-fg transition-colors cursor-pointer"
            title="Copy queue name"
          >
            <span>{queueName}</span>
            {copiedName ? (
              <Check className="h-3 w-3 text-success" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors cursor-pointer"
            aria-label="Close queue details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body Content */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto overscroll-contain">
        {queueQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
        ) : queueQuery.isError || !queue ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-xs text-danger font-mono">
              {errorMessage(queueQuery.error) || 'Failed to load queue details'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void queueQuery.refetch()}
              className="h-7 text-xs font-mono"
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            {/* Quick Actions & Status Control */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void queueQuery.refetch();
                    void jobsQuery.refetch();
                  }}
                  disabled={queueQuery.isFetching}
                  className="h-7 gap-1 px-2 text-xs font-mono"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${queueQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted'}`}
                  />
                  <span>Sync</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={isActing}
                  onClick={() => {
                    if (queue.isPaused) {
                      resumeMutation.mutate();
                    } else {
                      pauseMutation.mutate();
                    }
                  }}
                  className={`h-7 gap-1 px-2.5 text-xs font-mono ${queue.isPaused
                      ? 'text-brand hover:bg-brand/10'
                      : 'text-fg hover:bg-surface-elevated'
                    }`}
                >
                  {isActing ? (
                    <Loader2 className="h-3 w-3 animate-spin text-brand" />
                  ) : queue.isPaused ? (
                    <Play className="h-3 w-3" />
                  ) : (
                    <Pause className="h-3 w-3" />
                  )}
                  <span>{queue.isPaused ? operateCopy.queues.resume : operateCopy.queues.pause}</span>
                </Button>
              </div>

              <Link
                href={`/app/jobs?queue=${encodeURIComponent(queue.name)}`}
                className="inline-flex h-7 items-center gap-1 rounded border border-border bg-surface-elevated px-2 text-xs font-medium text-fg-secondary hover:text-fg transition-colors"
              >
                <span>View all jobs</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Action notification */}
            {actionMessage ? (
              <div
                className={cn(
                  'rounded border px-3 py-1.5 text-xs font-mono',
                  actionMessage.isError
                    ? 'border-danger/30 bg-danger/5 text-danger'
                    : 'border-success/30 bg-success/5 text-success',
                )}
              >
                {actionMessage.text}
              </div>
            ) : null}

            {/* Description (if any) */}
            {queue.description ? (
              <div className="rounded-lg border border-border/80 bg-surface-elevated/20 p-3 text-xs text-fg-secondary">
                <span className="font-semibold text-fg">Description: </span>
                {queue.description}
              </div>
            ) : null}

            {/* Metadata stat strip */}
            <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border rounded-lg border border-border bg-surface-elevated/20 text-fg sm:grid-cols-4">
              <div className="flex flex-col justify-between p-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Concurrency
                </span>
                <span className="mt-0.5 font-mono text-xs font-semibold text-fg">
                  {formatNumber(queue.concurrencyLimit)}
                </span>
              </div>

              <div className="flex flex-col justify-between p-2.5 border-l sm:border-l-0 border-border">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Priority
                </span>
                <span className="mt-0.5 font-mono text-xs font-semibold text-fg">
                  {queue.defaultPriority}
                </span>
              </div>

              <div className="flex flex-col justify-between p-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Running Jobs
                </span>
                <span className="mt-0.5 font-mono text-xs font-semibold text-fg">
                  {runningJobs}
                </span>
              </div>

              <div className="flex flex-col justify-between p-2.5 border-l sm:border-l-0 border-border">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Failed Jobs
                </span>
                <span
                  className={cn(
                    'mt-0.5 font-mono text-xs font-semibold',
                    failedJobs > 0 ? 'text-danger' : 'text-fg',
                  )}
                >
                  {failedJobs}
                </span>
              </div>
            </div>

            {/* Jobs in this Queue Section */}
            <section className="rounded-lg border border-border bg-surface flex flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-3.5 py-2 bg-surface-elevated/20">
                <div className="flex items-center gap-1.5">
                  <ListTodo className="h-3.5 w-3.5 text-fg-muted" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                    Recent Jobs
                  </span>
                  <span className="rounded bg-surface-elevated px-1.5 py-0.2 text-[10px] font-mono text-fg-muted">
                    {jobs.length}
                  </span>
                </div>
                {jobsQuery.isFetching ? (
                  <Loader2 className="h-3 w-3 animate-spin text-fg-muted" />
                ) : null}
              </div>

              <div className="p-3">
                {jobsQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : jobsQuery.isError ? (
                  <p className="text-xs text-danger font-mono">{errorMessage(jobsQuery.error)}</p>
                ) : jobs.length === 0 ? (
                  <EmptyState
                    embedded
                    title="No jobs in this queue"
                    description="Jobs enqueued to this queue will appear here."
                  />
                ) : (
                  <ul className="divide-y divide-border/60">
                    {jobs.map((job) => (
                      <li key={job.id} className="py-2 first:pt-0 last:pb-0">
                        <Link
                          href={`/app/jobs?jobId=${encodeURIComponent(job.id)}`}
                          className="group flex items-center justify-between gap-2 hover:bg-surface-elevated/40 -mx-1.5 px-1.5 py-1 rounded transition-colors"
                        >
                          <div className="min-w-0 pr-2 flex flex-col gap-0.5">
                            <span className="font-medium text-xs text-fg group-hover:text-brand transition-colors truncate">
                              {job.jobType}
                            </span>
                            <span className="font-mono text-[10px] text-fg-muted">
                              {truncateId(job.id, 8, 4)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <JobStatusBadge status={job.status} />
                            <span className="font-mono text-[10px] text-fg-muted">
                              {job.updatedAt ? formatRelativeTime(job.updatedAt) : '—'}
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
