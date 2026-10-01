'use client';

import * as React from 'react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Clock,
  ExternalLink,
  Loader2,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { schedulesApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { formatRelativeTime } from '@/lib/format';
import { schedulesCopy } from '@/config/observe-manage';
import type { Schedule } from '@/types/models';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface ScheduleRunRow {
  id: string;
  fireBucket?: string;
  status?: string;
  jobId?: string | null;
  nominalFireAt?: string;
  firedAt?: string;
  errorMessage?: string | null;
}

interface ScheduleDetailPanelProps {
  schedule: Schedule;
  orgId: string;
  projectId: string;
  onClose: () => void;
  onEdit: (schedule: Schedule) => void;
}

export function ScheduleDetailPanel({
  schedule,
  orgId,
  projectId,
  onClose,
  onEdit,
}: ScheduleDetailPanelProps) {
  const queryClient = useQueryClient();
  const tenant = { orgId, projectId };

  const runsQuery = useQuery({
    queryKey: queryKeys.schedules.runs(orgId, projectId, schedule.id),
    queryFn: async () => {
      const rows = await schedulesApi.listRuns(schedule.id, tenant);
      return rows as ScheduleRunRow[];
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (enable: boolean) => schedulesApi.toggle(schedule.id, enable, tenant),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.schedules.all(orgId, projectId) });
    },
  });

  const runs = runsQuery.data ?? [];
  const isActive = schedule.enabled && !schedule.isPaused;

  return (
    <div className="h-full flex flex-col rounded-lg border border-border bg-surface text-fg overflow-hidden shadow-sm">
      {/* Panel Header */}
      <div className="shrink-0 flex items-center justify-between border-b border-border px-4 py-3 bg-surface-elevated/30">
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <CalendarClock className="h-4 w-4 text-brand shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-fg truncate" title={schedule.name}>
              {schedule.name}
            </h3>
            <span className="font-mono text-[11px] text-fg-muted block truncate">
              {schedule.cron}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(schedule)}
            className="h-7 gap-1 px-2 text-xs font-mono"
          >
            <Pencil className="h-3 w-3" />
            <span>{schedulesCopy.actions.edit}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleMutation.mutate(!isActive)}
            disabled={toggleMutation.isPending}
            className="h-7 gap-1 px-2 text-xs font-mono"
          >
            {toggleMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin text-brand" />
            ) : isActive ? (
              <Pause className="h-3 w-3 text-warning" />
            ) : (
              <Play className="h-3 w-3 text-success" />
            )}
            <span>{isActive ? schedulesCopy.actions.pause : schedulesCopy.actions.resume}</span>
          </Button>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors cursor-pointer"
            aria-label="Close schedule details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Meta Specs Grid (2x2 clean layout for side drawer) */}
      <div className="shrink-0 grid grid-cols-2 divide-x divide-y divide-border border-b border-border/60 bg-surface-elevated/20">
        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Status</span>
          <div className="mt-1">
            <StatusBadge status={isActive ? 'active' : 'paused'} />
          </div>
        </div>

        <div className="p-3 min-w-0 border-t-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Queue</span>
          <div className="mt-1 font-mono text-xs text-fg truncate" title={schedule.queue || 'default'}>
            {schedule.queue || 'default'}
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Job Type</span>
          <div className="mt-1 truncate font-mono text-xs text-fg" title={schedule.jobType}>
            {schedule.jobType}
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Next Trigger</span>
          <div className="mt-1 font-mono text-xs text-fg-secondary truncate">
            {schedule.nextRunAt ? formatRelativeTime(schedule.nextRunAt) : '—'}
          </div>
        </div>
      </div>

      {/* Runs Section */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between border-b border-border/60 bg-surface-elevated/40 px-3.5 py-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
            Execution Runs
          </span>
          <button
            type="button"
            onClick={() => void runsQuery.refetch()}
            disabled={runsQuery.isFetching}
            className="text-fg-muted hover:text-fg cursor-pointer"
            title="Refresh runs"
          >
            <RefreshCw className={cn('h-3 w-3', runsQuery.isFetching && 'animate-spin text-brand')} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {runsQuery.isLoading ? (
            <div className="space-y-2 p-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : runs.length === 0 ? (
            <div className="flex h-36 flex-col items-center justify-center p-4 text-center">
              <Clock className="mb-1.5 h-6 w-6 text-fg-muted opacity-40" />
              <p className="text-xs font-mono text-fg-muted">{schedulesCopy.runs.empty}</p>
            </div>
          ) : (
            <Table containerClassName="overflow-visible">
              <TableHeader className="sticky top-0 z-10 bg-surface border-b border-border/80">
                <TableRow className="border-b border-border">
                  <TableHead className="h-7 px-3 text-[11px]">Status</TableHead>
                  <TableHead className="h-7 px-3 text-[11px]">Fired</TableHead>
                  <TableHead className="h-7 px-3 text-[11px]">Job</TableHead>
                  <TableHead className="h-7 px-3 text-right text-[11px]">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((r) => (
                  <TableRow key={r.id} className="h-8 hover:bg-surface-elevated/50">
                    <TableCell className="px-3 py-1.5">
                      <StatusBadge status={r.status || 'completed'} />
                    </TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-xs text-fg-secondary">
                      {r.firedAt ? formatRelativeTime(r.firedAt) : r.nominalFireAt ? formatRelativeTime(r.nominalFireAt) : '—'}
                    </TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-xs">
                      {r.jobId ? (
                        <Link
                          href={`/app/jobs?jobId=${encodeURIComponent(r.jobId)}`}
                          className="inline-flex items-center gap-0.5 text-brand hover:underline"
                        >
                          <span>{r.jobId.slice(0, 8)}</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </Link>
                      ) : (
                        <span className="text-fg-muted">—</span>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-1.5 text-right font-mono text-xs">
                      {r.errorMessage ? (
                        <span className="text-danger truncate max-w-[120px] inline-block" title={r.errorMessage}>
                          {r.errorMessage}
                        </span>
                      ) : (
                        <span className="text-success font-semibold">OK</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}
