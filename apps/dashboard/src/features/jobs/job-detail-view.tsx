'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { formatDurationMs, formatRelativeTime } from '@/lib/format';
import type { Job, JobAttempt } from '@/types/models';

interface JobDetailViewProps {
  job: Job;
  attempts: JobAttempt[];
}

export function JobDetailView({ job, attempts }: JobDetailViewProps) {
  const [retryNote, setRetryNote] = useState<string | null>(null);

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
            {/* UI label "Retry" maps to POST .../replay (P6 ADR) */}
            <Button
              variant="accent"
              onClick={() =>
                setRetryNote('Retry queued (mock) — maps to replay API')
              }
            >
              <RotateCcw className="h-4 w-4" />
              Retry
            </Button>
            <Button variant="secondary">Cancel</Button>
          </div>
        </CardContent>
        {retryNote ? (
          <p className="border-t border-border px-5 py-3 text-sm text-fg-secondary">
            {retryNote}
          </p>
        ) : null}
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
