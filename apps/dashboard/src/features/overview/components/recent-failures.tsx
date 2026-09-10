'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  RotateCcw,
  Skull,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDurationMs, formatRelativeTime } from '@/lib/format';
import type { Job } from '@/types/models';
import { cn } from '@/lib/utils';

interface RecentFailuresProps {
  failedJobs?: Job[];
}

export function RecentFailures({ failedJobs: initialFailed = [] }: RecentFailuresProps) {
  const [failedJobs, setFailedJobs] = React.useState<Job[]>(initialFailed || []);
  const [replayingJobId, setReplayingJobId] = React.useState<string | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const handleReplayJob = (jobId: string) => {
    setReplayingJobId(jobId);
    setTimeout(() => {
      setFailedJobs((prev) => prev.filter((j) => j.id !== jobId));
      setReplayingJobId(null);
      setToastMessage(`Job ${jobId} re-enqueued to active queue.`);
      setTimeout(() => setToastMessage(null), 3000);
    }, 1000);
  };

  const handleReplayAll = () => {
    setReplayingJobId('all');
    setTimeout(() => {
      setFailedJobs([]);
      setReplayingJobId(null);
      setToastMessage('All failed jobs re-enqueued for retry.');
      setTimeout(() => setToastMessage(null), 3000);
    }, 1500);
  };

  return (
    <div className="rounded-xl border border-border bg-surface shadow-card overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-2">
          <XCircle className="h-4 w-4 text-danger" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
            Recent Failures &amp; Dead-Letter Queue (DLQ)
          </h3>
          <span className="rounded bg-danger/10 px-1.5 py-0.5 text-[10px] font-mono font-bold text-danger border border-danger/20">
            {failedJobs.length} in DLQ
          </span>
        </div>

        <div className="flex items-center gap-2">
          {failedJobs.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReplayAll}
              disabled={replayingJobId !== null}
              className="h-7 text-xs gap-1.5 text-warning border-warning/30 hover:bg-warning/10"
            >
              <RotateCcw className={cn('h-3 w-3', replayingJobId === 'all' && 'animate-spin')} />
              Replay All DLQ
            </Button>
          )}

          <Link
            href="/app/jobs?status=failed"
            className="text-xs font-medium text-fg-secondary hover:text-fg flex items-center gap-1"
          >
            All Failed Jobs <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {toastMessage && (
        <div className="bg-success/10 border-b border-success/20 px-4 py-2 text-xs font-mono text-success flex items-center gap-2">
          <Check className="h-3.5 w-3.5" />
          {toastMessage}
        </div>
      )}

      {/* Table */}
      {failedJobs.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-xs font-mono text-success font-medium">
            ✓ Dead Letter Queue is currently empty. No unhandled job failures.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="bg-surface-elevated/40">
              <TableHead className="w-[180px]">Job ID</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Queue</TableHead>
              <TableHead>Worker</TableHead>
              <TableHead className="w-[300px]">Error Summary</TableHead>
              <TableHead className="text-center">Attempts</TableHead>
              <TableHead className="text-right">Duration</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {failedJobs.map((job) => {
              const isReplaying = replayingJobId === job.id;
              return (
                <TableRow key={job.id} className="font-mono text-xs hover:bg-surface-elevated/60">
                  <TableCell className="font-semibold text-fg">
                    <Link
                      href={`/app/jobs/${job.id}`}
                      className="hover:underline flex items-center gap-1.5"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-danger" />
                      {job.id.slice(0, 16)}…
                    </Link>
                  </TableCell>

                  <TableCell className="text-fg font-medium">
                    {job.jobType}
                  </TableCell>

                  <TableCell>
                    <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] text-fg-secondary border border-border">
                      {job.queue}
                    </span>
                  </TableCell>

                  <TableCell className="text-fg-muted">
                    {job.workerId ?? 'unassigned'}
                  </TableCell>

                  <TableCell className="text-danger max-w-[280px] truncate" title={job.errorMessage}>
                    {job.errorMessage ?? 'Execution aborted prematurely'}
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="rounded bg-danger/10 px-1.5 py-0.5 text-[10px] font-bold text-danger">
                      {job.attempts}/{job.maxAttempts}
                    </span>
                  </TableCell>

                  <TableCell className="text-right text-fg-secondary">
                    {formatDurationMs(job.durationMs ?? 0)}
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleReplayJob(job.id)}
                        disabled={isReplaying}
                        className="h-6 gap-1 px-2 text-[11px] hover:text-fg"
                      >
                        <RotateCcw className={cn('h-3 w-3', isReplaying && 'animate-spin text-warning')} />
                        Replay
                      </Button>
                      <Link
                        href={`/app/jobs/${job.id}`}
                        className="flex h-6 w-6 items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface-elevated transition-colors"
                        title="View Trace"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
