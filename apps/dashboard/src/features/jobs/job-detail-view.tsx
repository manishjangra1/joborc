'use client';

import { useState } from 'react';
import { RotateCcw, XCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { formatDurationMs, formatRelativeTime } from '@/lib/format';
import type { Job, JobAttempt } from '@/types/models';
import { jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';

interface JobDetailViewProps {
  job: Job;
  attempts: JobAttempt[];
  onRefresh?: () => void;
}

export function JobDetailView({ job, attempts, onRefresh }: JobDetailViewProps) {
  const { activeOrg, activeProject } = useTenant();
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [isActing, setIsActing] = useState(false);

  const projectId = job.projectId || activeProject?.id;
  const tenant = activeOrg?.id && projectId ? { orgId: activeOrg.id, projectId } : undefined;

  const handleRetry = async () => {
    if (!tenant) {
      setActionStatus('Select a project (or open the job from a project) to replay.');
      return;
    }
    try {
      setIsActing(true);
      setActionStatus(null);
      await jobsApi.replay(job.id, tenant);
      setActionStatus('Replay requested successfully');
      onRefresh?.();
    } catch (err: any) {
      setActionStatus(`Replay failed: ${err?.message || 'Error'}`);
    } finally {
      setIsActing(false);
    }
  };

  const handleCancel = async () => {
    if (!tenant) {
      setActionStatus('Select a project (or open the job from a project) to cancel.');
      return;
    }
    try {
      setIsActing(true);
      setActionStatus(null);
      await jobsApi.cancel(job.id, tenant);
      setActionStatus('Job cancellation requested');
      onRefresh?.();
    } catch (err: any) {
      setActionStatus(`Cancel failed: ${err?.message || 'Error'}`);
    } finally {
      setIsActing(false);
    }
  };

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
              {job.durationMs != null ? ` · ${formatDurationMs(job.durationMs)}` : ''}
            </p>
            {job.errorMessage ? (
              <p className="text-sm text-danger">{job.errorMessage}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="accent"
              onClick={handleRetry}
              disabled={isActing || job.status === 'running'}
            >
              {isActing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              <span>Retry</span>
            </Button>
            <Button
              variant="secondary"
              onClick={handleCancel}
              disabled={isActing || job.status === 'succeeded' || job.status === 'cancelled'}
            >
              <XCircle className="h-4 w-4" />
              <span>Cancel</span>
            </Button>
          </div>
        </CardContent>
        {actionStatus && (
          <div className="flex items-center gap-2 border-t border-border px-5 py-3 text-xs font-medium text-fg-secondary">
            <CheckCircle2 className="h-4 w-4 text-accent" />
            <span>{actionStatus}</span>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(attempts.length > 0
              ? attempts
              : [
                  {
                    id: 'synthetic',
                    attempt: job.attempts || 1,
                    status: job.status,
                    startedAt: job.createdAt,
                    finishedAt: job.updatedAt,
                    durationMs: job.durationMs,
                    errorMessage: job.errorMessage,
                    workerId: job.workerId,
                  } satisfies JobAttempt,
                ]
            ).map((att) => (
              <div
                key={att.id}
                className="relative border-l-2 border-border pl-4"
              >
                <div className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-fg" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-fg">
                    Attempt {att.attempt}
                  </span>
                  <JobStatusBadge status={att.status} />
                </div>
                <p className="mt-1 text-xs text-fg-muted">
                  {formatRelativeTime(att.startedAt)}
                  {att.durationMs != null
                    ? ` · ${formatDurationMs(att.durationMs)}`
                    : ''}
                  {att.workerId ? ` · ${att.workerId}` : ''}
                </p>
                {att.errorMessage ? (
                  <p className="mt-1 text-sm text-danger">{att.errorMessage}</p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payload</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-lg bg-sidebar p-4 font-mono text-xs text-sidebar-fg">
              {JSON.stringify(job.payload ?? {}, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
