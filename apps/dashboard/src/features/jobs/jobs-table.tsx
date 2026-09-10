'use client';

import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { formatRelativeTime, truncateId } from '@/lib/format';
import type { Job, JobStatus } from '@/types/models';
import { operateCopy } from '@/config/operate';
import { jobsApi } from '@/lib/api';
import { errorMessage } from '@/lib/mappers';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface JobsTableProps {
  jobs: Job[];
  orgId?: string;
  projectId?: string;
  /** When false, hide cancel/replay column (e.g. overview preview). */
  showActions?: boolean;
}

const CANCELABLE: Set<JobStatus> = new Set(['queued', 'running', 'retrying']);
const REPLAYABLE: Set<JobStatus> = new Set(['failed', 'cancelled', 'succeeded']);

export function JobsTable({
  jobs,
  orgId,
  projectId,
  showActions = Boolean(orgId && projectId),
}: JobsTableProps) {
  const queryClient = useQueryClient();
  const canMutate = Boolean(showActions && orgId && projectId);

  const cancelMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.cancel(jobId, { orgId: orgId!, projectId: projectId! }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['jobs', orgId, projectId] });
    },
  });

  const replayMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.replay(jobId, { orgId: orgId!, projectId: projectId! }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['jobs', orgId, projectId] });
    },
  });

  const busyId =
    cancelMutation.isPending
      ? cancelMutation.variables
      : replayMutation.isPending
        ? replayMutation.variables
        : undefined;

  const actionError = cancelMutation.error || replayMutation.error;

  return (
    <div className="space-y-2">
      {actionError ? (
        <p className="px-5 pt-3 text-sm text-danger">{errorMessage(actionError)}</p>
      ) : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{operateCopy.jobs.columns.id}</TableHead>
            <TableHead>{operateCopy.jobs.columns.type}</TableHead>
            <TableHead>{operateCopy.jobs.columns.queue}</TableHead>
            <TableHead>{operateCopy.jobs.columns.status}</TableHead>
            <TableHead>{operateCopy.jobs.columns.updated}</TableHead>
            {canMutate ? (
              <TableHead className="text-right">{operateCopy.jobs.columns.actions}</TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.map((job) => {
            const busy = busyId === job.id;
            const canCancel = CANCELABLE.has(job.status);
            const canReplay = REPLAYABLE.has(job.status);
            return (
              <TableRow key={job.id}>
                <TableCell>
                  <Link
                    href={`/app/jobs/${encodeURIComponent(job.id)}`}
                    className="font-mono text-xs text-fg hover:underline"
                  >
                    {truncateId(job.id)}
                  </Link>
                </TableCell>
                <TableCell className="font-medium text-fg">{job.jobType}</TableCell>
                <TableCell>
                  <Link
                    href={`/app/queues/${encodeURIComponent(job.queue)}`}
                    className="text-fg-secondary hover:text-fg"
                  >
                    {job.queue}
                  </Link>
                </TableCell>
                <TableCell>
                  <JobStatusBadge status={job.status} />
                </TableCell>
                <TableCell className="text-fg-muted">
                  {job.updatedAt ? formatRelativeTime(job.updatedAt) : '—'}
                </TableCell>
                {canMutate ? (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link
                        href={`/app/jobs/${encodeURIComponent(job.id)}`}
                        className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
                      >
                        {operateCopy.common.open}
                      </Link>
                      {canReplay ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => replayMutation.mutate(job.id)}
                        >
                          {busy && replayMutation.variables === job.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            operateCopy.common.replay
                          )}
                        </Button>
                      ) : null}
                      {canCancel ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger"
                          disabled={busy}
                          onClick={() => cancelMutation.mutate(job.id)}
                        >
                          {busy && cancelMutation.variables === job.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            operateCopy.common.cancel
                          )}
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
