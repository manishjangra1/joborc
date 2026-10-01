'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Layers, Loader2, Pause, Play } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/format';
import { operateCopy } from '@/config/operate';
import { queuesApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { errorMessage } from '@/lib/mappers';
import type { Queue } from '@/types/models';

interface QueuesTableProps {
  queues: Queue[];
  orgId: string;
  projectId: string;
  onSelectQueue?: (queueName: string) => void;
  selectedQueueName?: string | null;
}

export function QueuesTable({
  queues,
  orgId,
  projectId,
  onSelectQueue,
  selectedQueueName,
}: QueuesTableProps) {
  const queryClient = useQueryClient();

  const pauseMutation = useMutation({
    mutationFn: (queueName: string) =>
      queuesApi.pause(queueName, { orgId, projectId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.detailPrefix(orgId, projectId) });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (queueName: string) =>
      queuesApi.resume(queueName, { orgId, projectId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.detailPrefix(orgId, projectId) });
    },
  });

  const busyName =
    pauseMutation.isPending
      ? (pauseMutation.variables as string | undefined)
      : resumeMutation.isPending
        ? (resumeMutation.variables as string | undefined)
        : undefined;

  const actionError = pauseMutation.error || resumeMutation.error;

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
                Queue
              </TableHead>
              <TableHead className="h-9 py-2 text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Status
              </TableHead>
              <TableHead className="h-9 py-2 text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Concurrency
              </TableHead>
              <TableHead className="h-9 py-2 text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Priority
              </TableHead>
              <TableHead className="h-9 py-2 text-right text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queues.map((q) => {
              const busy = busyName === q.name;
              const isSelected = selectedQueueName === q.name;

              return (
                <TableRow
                  key={q.id || q.name}
                  role="button"
                  tabIndex={0}
                  className={`group border-b border-border/50 transition-colors cursor-pointer select-none ${
                    isSelected
                      ? 'bg-surface-elevated/90 border-brand/50'
                      : 'hover:bg-surface-elevated/40'
                  }`}
                  onClick={() => onSelectQueue?.(q.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectQueue?.(q.name);
                    }
                  }}
                >
                  {/* Queue Name & Description Column */}
                  <TableCell className="py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-surface-elevated text-fg-muted group-hover:text-brand transition-colors">
                        <Layers className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-mono text-xs sm:text-sm font-semibold text-fg group-hover:text-brand transition-colors truncate max-w-[220px] sm:max-w-[320px]">
                          {q.name}
                        </span>
                        {q.description ? (
                          <span className="text-[11px] text-fg-muted truncate max-w-[220px] sm:max-w-[320px]">
                            {q.description}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>

                  {/* Status Column */}
                  <TableCell className="py-2.5">
                    <StatusBadge status={q.isPaused ? 'paused' : 'active'} />
                  </TableCell>

                  {/* Concurrency Column */}
                  <TableCell className="py-2.5 font-mono text-xs text-fg-secondary">
                    {formatNumber(q.concurrencyLimit)}
                  </TableCell>

                  {/* Priority Column */}
                  <TableCell className="py-2.5 font-mono text-xs text-fg-secondary">
                    {q.defaultPriority}
                  </TableCell>

                  {/* Actions Column */}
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
                          onSelectQueue?.(q.name);
                        }}
                        className="h-7 px-2 text-xs font-medium text-fg-secondary hover:text-fg"
                      >
                        <span>{operateCopy.common.open}</span>
                        <ArrowRight className="h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (q.isPaused) {
                            resumeMutation.mutate(q.name);
                          } else {
                            pauseMutation.mutate(q.name);
                          }
                        }}
                        className={`h-7 px-2 text-xs font-mono ${
                          q.isPaused
                            ? 'text-brand hover:bg-brand/10'
                            : 'text-fg-secondary hover:text-fg'
                        }`}
                        title={q.isPaused ? 'Resume queue' : 'Pause queue'}
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                        ) : q.isPaused ? (
                          <>
                            <Play className="h-3 w-3" />
                            <span className="hidden sm:inline">
                              {operateCopy.queues.resume}
                            </span>
                          </>
                        ) : (
                          <>
                            <Pause className="h-3 w-3" />
                            <span className="hidden sm:inline">
                              {operateCopy.queues.pause}
                            </span>
                          </>
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
