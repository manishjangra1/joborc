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
}

export function WorkersTable({ workers }: WorkersTableProps) {
  return (
    <div className="w-full">
      <Table className="min-w-[700px]">
        <TableHeader className="bg-surface-elevated/40">
          <TableRow className="border-b border-border">
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
              {operateCopy.workers.columns.worker}
            </TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
              Status
            </TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
              {operateCopy.workers.columns.activeJobs}
            </TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
              {operateCopy.workers.columns.queues}
            </TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
              {operateCopy.workers.columns.version}
            </TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
              {operateCopy.workers.columns.heartbeat}
            </TableHead>
            <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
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

            return (
              <TableRow key={w.id} className="h-10 hover:bg-surface-elevated/50">
                <TableCell className="px-4 py-2">
                  <Link
                    href={`/app/workers/${encodeURIComponent(w.id)}`}
                    className="flex items-center gap-2 font-mono text-xs font-semibold text-fg hover:text-brand hover:underline"
                  >
                    <Server className="h-3.5 w-3.5 text-fg-muted" />
                    <span>{truncateId(w.id, 14, 4)}</span>
                  </Link>
                </TableCell>

                <TableCell className="px-4 py-2">
                  <StatusBadge status={status} />
                </TableCell>

                <TableCell className="px-4 py-2">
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

                <TableCell className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    {w.queues.length > 0 ? (
                      w.queues.map((q) => (
                        <span
                          key={q}
                          className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] text-fg-secondary"
                        >
                          {q}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-fg-muted">All queues</span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="px-4 py-2 font-mono text-[11px] text-fg-muted">
                  {w.version || '—'}
                </TableCell>

                <TableCell className="px-4 py-2 font-mono text-xs text-fg-muted">
                  {w.lastHeartbeatAt ? (
                    <span className="flex items-center gap-1.5">
                      {isLive && (
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                        </span>
                      )}
                      <span>{formatRelativeTime(w.lastHeartbeatAt)}</span>
                    </span>
                  ) : (
                    '—'
                  )}
                </TableCell>

                <TableCell className="px-4 py-2 text-right">
                  <Link
                    href={`/app/workers/${encodeURIComponent(w.id)}`}
                    className="inline-flex items-center gap-1 text-xs font-mono text-fg-muted hover:text-fg"
                  >
                    <span>Details</span>
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
