'use client';

import * as React from 'react';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatRelativeTime, truncateId } from '@/lib/format';
import type { Worker } from '@/types/models';
import { operateCopy } from '@/config/operate';
import { ChevronRight, Cpu, Server } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WorkersTableProps {
  workers: Worker[];
  selectedWorkerId?: string | null;
  onSelectWorker?: (worker: Worker) => void;
}

export function WorkersTable({
  workers,
  selectedWorkerId,
  onSelectWorker,
}: WorkersTableProps) {
  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
        <Table containerClassName="overflow-visible">
          <TableHeader className="sticky top-0 z-10 bg-surface border-b border-border/80 shadow-xs">
            <TableRow className="border-b border-border">
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.workers.columns.worker}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Status
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.workers.columns.activeJobs}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.workers.columns.queues}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.workers.columns.version}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.workers.columns.heartbeat}
              </TableHead>
              <TableHead className="text-right text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Inspect
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {workers.map((w) => {
              const isLive = w.lastHeartbeatAt
                ? Date.now() - new Date(w.lastHeartbeatAt).getTime() < 90000
                : false;

              const status = isLive
                ? w.activeJobCount > 0
                  ? 'active'
                  : 'idle'
                : 'offline';

              const isSelected = selectedWorkerId === w.id;

              return (
                <TableRow
                  key={w.id}
                  onClick={() => onSelectWorker?.(w)}
                  className={cn(
                    'cursor-pointer transition-colors hover:bg-surface-elevated/50',
                    isSelected && 'bg-brand/5 border-l-2 border-l-brand hover:bg-brand/10',
                  )}
                >
                  <TableCell>
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-fg">
                      <Server className="h-3 w-3 text-fg-muted shrink-0" />
                      <span className="truncate max-w-[160px]" title={w.id}>
                        {truncateId(w.id, 12, 4)}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={status} />
                  </TableCell>

                  <TableCell>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-xs font-semibold',
                        w.activeJobCount > 0
                          ? 'bg-brand/10 text-brand'
                          : 'bg-surface-elevated text-fg-muted',
                      )}
                    >
                      <Cpu className="h-3 w-3" />
                      <span>{w.activeJobCount}</span>
                    </span>
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {w.queues.length > 0 ? (
                        w.queues.map((q) => (
                          <span
                            key={q}
                            className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] text-fg-secondary truncate max-w-[120px]"
                            title={q}
                          >
                            {q}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-fg-muted">All queues</span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="font-mono text-[11px] text-fg-muted">
                    {w.version || '—'}
                  </TableCell>

                  <TableCell className="font-mono text-xs text-fg-muted">
                    {w.lastHeartbeatAt ? (
                      <span className="flex items-center gap-1.5">
                        {isLive && (
                          <span className="relative flex h-2 w-2 shrink-0">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                          </span>
                        )}
                        <span className="truncate">{formatRelativeTime(w.lastHeartbeatAt)}</span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectWorker?.(w);
                      }}
                      className={cn(
                        'inline-flex items-center gap-0.5 text-xs font-mono transition-colors',
                        isSelected ? 'text-brand font-semibold' : 'text-fg-muted hover:text-fg',
                      )}
                    >
                      <span>{isSelected ? 'Viewing' : 'Details'}</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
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
