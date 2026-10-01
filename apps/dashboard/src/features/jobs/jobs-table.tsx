'use client';

import * as React from 'react';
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
import { Button } from '@/components/ui/button';
import { formatRelativeTime, truncateId } from '@/lib/format';
import type { Job, JobStatus } from '@/types/models';
import { operateCopy } from '@/config/operate';
import { jobsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { errorMessage } from '@/lib/mappers';
import { ArrowRight, Loader2, RotateCcw, XCircle } from 'lucide-react';

interface JobsTableProps {
  jobs: Job[];
  orgId?: string;
  projectId?: string;
  /** When false, hide cancel/replay column (e.g. overview preview). */
  showActions?: boolean;
  /** Callback when a job is clicked to open the side drawer */
  onSelectJob?: (jobId: string) => void;
  selectedJobId?: string | null;
}

const CANCELABLE: Set<JobStatus> = new Set(['queued', 'running', 'retrying']);
const REPLAYABLE: Set<JobStatus> = new Set(['failed', 'cancelled', 'succeeded']);

export function JobsTable({
  jobs,
  orgId,
  projectId,
  showActions = Boolean(orgId && projectId),
  onSelectJob,
  selectedJobId,
}: JobsTableProps) {
  const queryClient = useQueryClient();
  const canMutate = Boolean(showActions && orgId && projectId);

  const cancelMutation = useMutation({
    mutationFn: (jobId: string) =>
      jobsApi.cancel(jobId, { orgId: orgId!, projectId: projectId! }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId!, projectId!) });
    },
  });

  const replayMutation = useMutation({
    mutationFn: (jobId: string) =>
      jobsApi.replay(jobId, { orgId: orgId!, projectId: projectId! }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId!, projectId!) });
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
    <div className="w-full h-full flex flex-col min-h-0">
      {actionError ? (
        <div className="shrink-0 border-b border-danger/20 bg-danger/5 px-4 py-2 text-xs font-medium text-danger">
          {errorMessage(actionError)}
        </div>
      ) : null}

      <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
        <Table containerClassName="overflow-visible">
          <TableHeader className="sticky top-0 z-10 bg-surface shadow-xs">
            <TableRow className="border-b border-border bg-surface-elevated/90 backdrop-blur-xs hover:bg-surface-elevated/90">
              <TableHead className="h-9 py-2 text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Job
              </TableHead>
              <TableHead className="h-9 py-2 text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Queue
              </TableHead>
              <TableHead className="h-9 py-2 text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Status
              </TableHead>
              <TableHead className="h-9 py-2 text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Updated
              </TableHead>
              {canMutate ? (
                <TableHead className="h-9 py-2 text-right text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                  Actions
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((job) => {
              const busy = busyId === job.id;
              const isSelected = selectedJobId === job.id;
              const canCancel = CANCELABLE.has(job.status);
              const canReplay = REPLAYABLE.has(job.status);

              return (
                <TableRow
                  key={job.id}
                  role="button"
                  tabIndex={0}
                  className={`group border-b border-border/50 transition-colors cursor-pointer select-none ${
                    isSelected
                      ? 'bg-surface-elevated/90 border-brand/50'
                      : 'hover:bg-surface-elevated/40'
                  }`}
                  onClick={() => onSelectJob?.(job.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectJob?.(job.id);
                    }
                  }}
                >
                  {/* Primary Job Column: Type + Monospace ID */}
                  <TableCell className="py-2.5">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-xs sm:text-sm text-fg group-hover:text-brand transition-colors truncate max-w-[220px] sm:max-w-[320px]">
                        {job.jobType}
                      </span>
                      <span
                        className="font-mono text-[11px] text-fg-muted group-hover:text-fg-secondary transition-colors"
                        title={job.id}
                      >
                        {truncateId(job.id, 8, 4)}
                      </span>
                    </div>
                  </TableCell>

                  {/* Queue Column */}
                  <TableCell className="py-2.5" onClick={(e) => e.stopPropagation()}>
                    <Link
                      href={`/app/queues?queue=${encodeURIComponent(job.queue)}`}
                      className="inline-flex items-center rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] text-fg-secondary hover:border-border-strong hover:text-fg transition-colors"
                    >
                      {job.queue}
                    </Link>
                  </TableCell>

                  {/* Status Column */}
                  <TableCell className="py-2.5">
                    <JobStatusBadge status={job.status} />
                  </TableCell>

                  {/* Updated Time Column */}
                  <TableCell
                    className="py-2.5 font-mono text-xs text-fg-muted whitespace-nowrap"
                    title={job.updatedAt || job.createdAt}
                  >
                    {job.updatedAt ? formatRelativeTime(job.updatedAt) : '—'}
                  </TableCell>

                  {/* Actions Column */}
                  {canMutate ? (
                    <TableCell
                      className="py-2.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectJob?.(job.id);
                          }}
                          className="h-7 px-2 text-xs font-medium text-fg-secondary hover:text-fg"
                        >
                          <span>{operateCopy.common.open}</span>
                          <ArrowRight className="h-3 w-3" />
                        </Button>

                        {canReplay ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => replayMutation.mutate(job.id)}
                            className="h-7 px-2 text-xs text-fg-secondary hover:text-fg"
                            title="Replay job execution"
                          >
                            {busy && replayMutation.variables === job.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                            ) : (
                              <>
                                <RotateCcw className="h-3 w-3" />
                                <span className="hidden sm:inline">
                                  {operateCopy.common.replay}
                                </span>
                              </>
                            )}
                          </Button>
                        ) : null}

                        {canCancel ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => cancelMutation.mutate(job.id)}
                            className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                            title="Cancel running or queued job"
                          >
                            {busy && cancelMutation.variables === job.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <>
                                <XCircle className="h-3 w-3" />
                                <span className="hidden sm:inline">
                                  {operateCopy.common.cancel}
                                </span>
                              </>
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
    </div>
  );
}
