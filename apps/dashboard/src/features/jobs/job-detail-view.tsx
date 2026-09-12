'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { RotateCcw, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/lib/format';
import type { Job } from '@/types/models';
import { jobsApi } from '@/lib/api';
import { errorMessage, mapLogRefs, mapTimelineEvents } from '@/lib/mappers';

interface JobDetailViewProps {
  job: Job;
  orgId: string;
  projectId: string;
  onRefresh?: () => void;
}

export function JobDetailView({ job, orgId, projectId, onRefresh }: JobDetailViewProps) {
  const tenant = { orgId, projectId };
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionIsError, setActionIsError] = useState(false);

  const timelineQuery = useQuery({
    queryKey: ['job-timeline', orgId, projectId, job.id],
    queryFn: async () => {
      const raw = await jobsApi.timeline(job.id, tenant);
      return mapTimelineEvents(raw);
    },
  });

  const logsQuery = useQuery({
    queryKey: ['job-logs', orgId, projectId, job.id],
    queryFn: async () => {
      const raw = await jobsApi.logs(job.id, tenant);
      return mapLogRefs(raw);
    },
  });

  const replayMutation = useMutation({
    mutationFn: () => jobsApi.replay(job.id, tenant),
    onSuccess: () => {
      setActionIsError(false);
      setActionMessage('Retry (replay) requested');
      onRefresh?.();
      void timelineQuery.refetch();
    },
    onError: (err) => {
      setActionIsError(true);
      setActionMessage(errorMessage(err));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => jobsApi.cancel(job.id, tenant),
    onSuccess: () => {
      setActionIsError(false);
      setActionMessage('Cancel requested');
      onRefresh?.();
      void timelineQuery.refetch();
    },
    onError: (err) => {
      setActionIsError(true);
      setActionMessage(errorMessage(err));
    },
  });

  const isActing = replayMutation.isPending || cancelMutation.isPending;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <JobStatusBadge status={job.status} />
              <span className="font-mono text-sm text-fg-secondary">{job.id}</span>
            </div>
            <p className="text-lg font-semibold text-fg">{job.jobType}</p>
            <p className="text-sm text-fg-secondary">
              Queue <span className="font-medium text-fg">{job.queue}</span>
              {' · '}
              Attempt {job.attempts}/{job.maxAttempts}
            </p>
            {job.errorMessage ? (
              <p className="text-sm text-danger">{job.errorMessage}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => replayMutation.mutate()}
              disabled={isActing || job.status === 'running'}
            >
              {replayMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              <span>Retry</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => cancelMutation.mutate()}
              disabled={isActing || job.status === 'succeeded' || job.status === 'cancelled'}
            >
              {cancelMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <span>Cancel</span>
            </Button>
          </div>
        </CardContent>
        {actionMessage ? (
          <div
            className={`border-t border-border px-5 py-3 text-xs font-medium ${
              actionIsError ? 'text-danger' : 'text-fg-secondary'
            }`}
          >
            {actionMessage}
          </div>
        ) : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            {timelineQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : timelineQuery.isError ? (
              <div className="text-center">
                <p className="text-sm text-danger">{errorMessage(timelineQuery.error)}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => void timelineQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            ) : (timelineQuery.data?.length ?? 0) === 0 ? (
              <EmptyState
                title="No timeline events"
                description="Timeline events appear as the job progresses."
              />
            ) : (
              <div className="space-y-4">
                {timelineQuery.data!.map((ev) => (
                  <div key={ev.id || `${ev.eventType}-${ev.occurredAt}`} className="relative border-l-2 border-border pl-4">
                    <div className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-brand ring-2 ring-surface" />
                    <p className="text-sm font-medium text-fg">{ev.eventType}</p>
                    <p className="mt-1 text-xs text-fg-muted">
                      {ev.occurredAt ? formatRelativeTime(ev.occurredAt) : '—'}
                      {ev.attemptId ? ` · attempt ${ev.attemptId}` : ''}
                    </p>
                    {Object.keys(ev.attrs).length > 0 ? (
                      <pre className="mt-2 overflow-x-auto rounded-[var(--jobinn-radius-sm)] bg-sidebar p-2 font-mono text-[11px] text-sidebar-fg">
                        {JSON.stringify(ev.attrs, null, 2)}
                      </pre>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payload</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-[var(--jobinn-radius-sm)] bg-sidebar p-4 font-mono text-xs text-sidebar-fg">
                {JSON.stringify(job.payload ?? null, null, 2)}
              </pre>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Logs</CardTitle>
            </CardHeader>
            <CardContent>
              {logsQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : logsQuery.isError ? (
                <div className="text-center">
                  <p className="text-sm text-danger">{errorMessage(logsQuery.error)}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => void logsQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              ) : (logsQuery.data?.length ?? 0) === 0 ? (
                <EmptyState
                  title="No log references"
                  description="Log object refs appear when workers upload attempt logs."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {logsQuery.data!.map((ref) => (
                    <li key={ref.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="font-mono text-xs text-fg">{ref.blobKey}</p>
                      <p className="mt-1 text-xs text-fg-muted">
                        {ref.contentType}
                        {' · '}
                        {ref.byteSize} bytes
                        {ref.createdAt ? ` · ${formatRelativeTime(ref.createdAt)}` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
