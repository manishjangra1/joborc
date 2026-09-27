'use client';

import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  RotateCcw,
  XCircle,
  Loader2,
  Copy,
  Check,
  RefreshCw,
  Clock,
  Terminal,
  FileCode,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime, truncateId } from '@/lib/format';
import type { JobStatus } from '@/types/models';
import { jobsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { errorMessage, mapJob, mapLogRefs, mapTimelineEvents } from '@/lib/mappers';
import { cn } from '@/lib/utils';

interface JobDetailPanelProps {
  jobId: string;
  onClose: () => void;
  orgId: string;
  projectId: string;
}

const CANCELABLE: Set<JobStatus> = new Set(['queued', 'running', 'retrying']);
const REPLAYABLE: Set<JobStatus> = new Set(['failed', 'cancelled', 'succeeded']);

export function JobDetailPanel({
  jobId,
  onClose,
  orgId,
  projectId,
}: JobDetailPanelProps) {
  const queryClient = useQueryClient();
  const tenant = { orgId, projectId };

  const [copiedId, setCopiedId] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ text: string; isError: boolean } | null>(
    null,
  );

  const jobQuery = useQuery({
    queryKey: queryKeys.jobs.detail(orgId, projectId, jobId),
    queryFn: async () => {
      const raw = await jobsApi.get(jobId, tenant);
      return mapJob(raw);
    },
    enabled: Boolean(jobId && orgId && projectId),
  });

  const timelineQuery = useQuery({
    queryKey: queryKeys.jobs.timeline(orgId, projectId, jobId),
    queryFn: async () => {
      const raw = await jobsApi.timeline(jobId, tenant);
      return mapTimelineEvents(raw);
    },
    enabled: Boolean(jobId && orgId && projectId),
  });

  const logsQuery = useQuery({
    queryKey: queryKeys.jobs.logs(orgId, projectId, jobId),
    queryFn: async () => {
      const raw = await jobsApi.logs(jobId, tenant);
      return mapLogRefs(raw);
    },
    enabled: Boolean(jobId && orgId && projectId),
  });

  const replayMutation = useMutation({
    mutationFn: () => jobsApi.replay(jobId, tenant),
    onSuccess: () => {
      setActionMessage({ text: 'Replay requested successfully', isError: false });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId, projectId) });
      void jobQuery.refetch();
      void timelineQuery.refetch();
    },
    onError: (err) => {
      setActionMessage({ text: errorMessage(err), isError: true });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => jobsApi.cancel(jobId, tenant),
    onSuccess: () => {
      setActionMessage({ text: 'Job cancelled successfully', isError: false });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId, projectId) });
      void jobQuery.refetch();
      void timelineQuery.refetch();
    },
    onError: (err) => {
      setActionMessage({ text: errorMessage(err), isError: true });
    },
  });

  const copyJobId = async () => {
    try {
      await navigator.clipboard.writeText(jobId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // ignore
    }
  };

  const job = jobQuery.data;

  const copyPayload = async () => {
    if (!job) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(job.payload ?? null, null, 2));
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // ignore
    }
  };

  const canCancel = job ? CANCELABLE.has(job.status) : false;
  const canReplay = job ? REPLAYABLE.has(job.status) : false;
  const isActing = replayMutation.isPending || cancelMutation.isPending;

  return (
    <div className="rounded-lg border border-border bg-surface text-fg flex flex-col overflow-hidden shadow-sm max-h-[calc(100vh-var(--joborc-topbar-height,3.5rem)-2.5rem)]">
      {/* Header bar */}
      <div className="shrink-0 flex items-center justify-between border-b border-border px-4 py-2.5 bg-surface-elevated/30">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          {job ? (
            <>
              <span className="font-mono text-sm font-semibold text-fg truncate">
                {job.jobType}
              </span>
              <JobStatusBadge status={job.status} />
            </>
          ) : (
            <Skeleton className="h-4 w-32" />
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={copyJobId}
            className="flex items-center gap-1 rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-fg-muted hover:text-fg transition-colors cursor-pointer"
            title="Copy full job ID"
          >
            <span>{truncateId(jobId, 6, 4)}</span>
            {copiedId ? (
              <Check className="h-3 w-3 text-success" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors cursor-pointer"
            aria-label="Close job details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Body content */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto overscroll-contain">
        {jobQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
        ) : jobQuery.isError || !job ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-xs text-danger font-mono">
              {errorMessage(jobQuery.error) || 'Failed to load job details'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void jobQuery.refetch()}
              className="h-7 text-xs font-mono"
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            {/* Quick Actions & Sync */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void jobQuery.refetch();
                    void timelineQuery.refetch();
                    void logsQuery.refetch();
                  }}
                  disabled={jobQuery.isFetching}
                  className="h-7 gap-1 px-2 text-xs font-mono"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${jobQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted'}`}
                  />
                  <span>Sync</span>
                </Button>

                {canReplay ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isActing}
                    onClick={() => replayMutation.mutate()}
                    className="h-7 gap-1 px-2.5 text-xs font-mono text-fg hover:text-brand"
                  >
                    {replayMutation.isPending ? (
                      <Loader2 className="h-3 w-3 animate-spin text-brand" />
                    ) : (
                      <RotateCcw className="h-3 w-3" />
                    )}
                    <span>Replay</span>
                  </Button>
                ) : null}

                {canCancel ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isActing}
                    onClick={() => cancelMutation.mutate()}
                    className="h-7 gap-1 px-2.5 text-xs font-mono text-danger hover:bg-danger/10"
                  >
                    {cancelMutation.isPending ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    <span>Cancel</span>
                  </Button>
                ) : null}
              </div>

              <span className="font-mono text-[11px] text-fg-muted" title={job.updatedAt}>
                {job.updatedAt ? formatRelativeTime(job.updatedAt) : '—'}
              </span>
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

            {/* Metadata stat strip */}
            <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border rounded-lg border border-border bg-surface-elevated/20 text-fg sm:grid-cols-4">
              <div className="flex flex-col justify-between p-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Queue
                </span>
                <Link
                  href={`/app/queues?queue=${encodeURIComponent(job.queue)}`}
                  className="mt-0.5 truncate font-mono text-xs font-semibold text-fg hover:text-brand hover:underline"
                >
                  {job.queue}
                </Link>
              </div>

              <div className="flex flex-col justify-between p-2.5 border-l sm:border-l-0 border-border">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Attempt
                </span>
                <span className="mt-0.5 font-mono text-xs font-semibold text-fg">
                  {job.attempts} / {job.maxAttempts}
                </span>
              </div>

              <div className="flex flex-col justify-between p-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Created
                </span>
                <span
                  className="mt-0.5 truncate font-mono text-xs text-fg-secondary"
                  title={job.createdAt}
                >
                  {job.createdAt ? formatRelativeTime(job.createdAt) : '—'}
                </span>
              </div>

              <div className="flex flex-col justify-between p-2.5 border-l sm:border-l-0 border-border">
                <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                  Worker
                </span>
                <span className="mt-0.5 truncate font-mono text-xs text-fg-secondary">
                  {job.workerId ? truncateId(job.workerId, 8, 4) : 'unassigned'}
                </span>
              </div>
            </div>

            {/* Error banner */}
            {job.errorMessage ? (
              <div className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-xs text-danger font-mono">
                <p className="font-semibold">
                  {job.errorCode ? `[${job.errorCode}] ` : ''}Error:
                </p>
                <p className="mt-0.5 leading-relaxed">{job.errorMessage}</p>
              </div>
            ) : null}

            {/* Lifecycle Timeline */}
            <section className="rounded-lg border border-border bg-surface flex flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-3.5 py-2 bg-surface-elevated/20">
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-fg-muted" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                    Timeline
                  </span>
                  <span className="rounded bg-surface-elevated px-1.5 py-0.2 text-[10px] font-mono text-fg-muted">
                    {timelineQuery.data?.length ?? 0}
                  </span>
                </div>
                {timelineQuery.isFetching ? (
                  <Loader2 className="h-3 w-3 animate-spin text-fg-muted" />
                ) : null}
              </div>

              <div className="p-3">
                {timelineQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : timelineQuery.isError ? (
                  <p className="text-xs text-danger font-mono">
                    {errorMessage(timelineQuery.error)}
                  </p>
                ) : (timelineQuery.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    embedded
                    title="No timeline events"
                    description="Lifecycle events appear as execution progresses."
                  />
                ) : (
                  <div className="relative space-y-3 border-l border-border ml-2 pl-3 py-1">
                    {timelineQuery.data!.map((ev) => (
                      <div key={ev.id || `${ev.eventType}-${ev.occurredAt}`} className="relative">
                        <div className="absolute -left-[17px] top-1 h-2 w-2 rounded-full border border-border bg-surface-elevated ring-2 ring-surface" />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-fg">
                            {ev.eventType}
                          </span>
                          <span className="font-mono text-[10px] text-fg-muted">
                            {ev.occurredAt ? formatRelativeTime(ev.occurredAt) : '—'}
                            {ev.attemptId ? ` · attempt ${ev.attemptId}` : ''}
                          </span>
                        </div>

                        {Object.keys(ev.attrs || {}).length > 0 ? (
                          <pre className="mt-1 overflow-x-auto rounded border border-border/60 bg-surface-elevated/40 p-2 font-mono text-[10px] text-fg-secondary">
                            {JSON.stringify(ev.attrs, null, 2)}
                          </pre>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Payload Section */}
            <section className="rounded-lg border border-border bg-surface flex flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-3.5 py-2 bg-surface-elevated/20">
                <div className="flex items-center gap-1.5">
                  <FileCode className="h-3.5 w-3.5 text-fg-muted" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                    Payload
                  </span>
                </div>
                <button
                  type="button"
                  onClick={copyPayload}
                  className="flex items-center gap-1 text-[11px] font-mono text-fg-muted hover:text-fg transition-colors cursor-pointer"
                >
                  {copiedPayload ? (
                    <>
                      <Check className="h-3 w-3 text-success" />
                      <span className="text-success">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-2.5">
                <pre className="max-h-48 overflow-x-auto rounded border border-border/60 bg-surface-elevated/40 p-2.5 font-mono text-xs text-fg leading-relaxed">
                  {JSON.stringify(job.payload ?? null, null, 2)}
                </pre>
              </div>
            </section>

            {/* Logs Section */}
            <section className="rounded-lg border border-border bg-surface flex flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-3.5 py-2 bg-surface-elevated/20">
                <div className="flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-fg-muted" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                    Execution Logs
                  </span>
                  <span className="rounded bg-surface-elevated px-1.5 py-0.2 text-[10px] font-mono text-fg-muted">
                    {logsQuery.data?.length ?? 0}
                  </span>
                </div>
                {logsQuery.isFetching ? (
                  <Loader2 className="h-3 w-3 animate-spin text-fg-muted" />
                ) : null}
              </div>

              <div className="p-3">
                {logsQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : logsQuery.isError ? (
                  <p className="text-xs text-danger font-mono">{errorMessage(logsQuery.error)}</p>
                ) : (logsQuery.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    embedded
                    title="No log references"
                    description="Log object references appear when workers upload attempt logs."
                  />
                ) : (
                  <ul className="divide-y divide-border/60">
                    {logsQuery.data!.map((ref) => (
                      <li
                        key={ref.id}
                        className="flex items-center justify-between py-1.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-mono text-xs font-medium text-fg truncate">
                            {ref.blobKey}
                          </p>
                          <p className="text-[10px] text-fg-muted font-mono">
                            {ref.contentType} · {ref.byteSize} bytes
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-fg-muted">
                          {ref.createdAt ? formatRelativeTime(ref.createdAt) : '—'}
                        </span>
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
