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
    <div className="flex h-full flex-col rounded-lg border border-border bg-surface">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-border/80 p-3.5">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-brand" />
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-fg">{schedule.name}</h3>
            <span className="font-mono text-[11px] text-fg-muted">{schedule.cron}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(schedule)}
            className="h-7 gap-1 px-2 text-xs font-mono"
          >
            <Pencil className="h-3 w-3" />
            <span>Edit</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleMutation.mutate(!isActive)}
            disabled={toggleMutation.isPending}
            className="h-7 gap-1 px-2 text-xs font-mono"
          >
            {toggleMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : isActive ? (
              <Pause className="h-3 w-3 text-warning" />
            ) : (
              <Play className="h-3 w-3 text-success" />
            )}
            <span>{isActive ? 'Pause' : 'Resume'}</span>
          </Button>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Meta Specs Strip */}
      <div className="grid grid-cols-2 divide-x divide-border border-b border-border/60 bg-surface-elevated/20 sm:grid-cols-4">
        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Status</span>
          <div className="mt-1">
            <StatusBadge status={isActive ? 'active' : 'paused'} />
          </div>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Queue</span>
          <div className="mt-1 font-mono text-xs text-fg">{schedule.queue || 'default'}</div>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Job Type</span>
          <div className="mt-1 truncate font-mono text-xs text-fg">{schedule.jobType}</div>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Next Trigger</span>
          <div className="mt-1 font-mono text-xs text-fg-secondary">
            {schedule.nextRunAt ? formatRelativeTime(schedule.nextRunAt) : '—'}
          </div>
        </div>
      </div>

      {/* Runs Section */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border/60 bg-surface-elevated/40 px-3.5 py-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
            Execution Runs
          </span>
          <button
            type="button"
            onClick={() => void runsQuery.refetch()}
            disabled={runsQuery.isFetching}
            className="text-fg-muted hover:text-fg"
          >
            <RefreshCw className={cn('h-3 w-3', runsQuery.isFetching && 'animate-spin text-brand')} />
          </button>
        </div>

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
          <Table>
            <TableHeader className="bg-surface-elevated/20">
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
                      <span className="text-success">OK</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
