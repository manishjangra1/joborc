'use client';

import * as React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { formatRelativeTime, truncateId } from '@/lib/format';
import { operateCopy } from '@/config/operate';
import type { DeadLetterJob } from '@/types/models';
import { AlertOctagon, RotateCcw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DeadLetterTableProps {
  jobs: DeadLetterJob[];
  selectedJobId?: string | null;
  onSelectJob: (job: DeadLetterJob) => void;
  onReplayJob: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
  busyJobId?: string;
}

export function DeadLetterTable({
  jobs,
  selectedJobId,
  onSelectJob,
  onReplayJob,
  onCancelJob,
  busyJobId,
}: DeadLetterTableProps) {
  return (
    <div className="w-full h-full flex flex-col min-h-0">
      <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
        <Table containerClassName="overflow-visible">
          <TableHeader className="sticky top-0 z-10 bg-surface shadow-xs">
            <TableRow className="border-b border-border bg-surface-elevated/90 backdrop-blur-xs hover:bg-surface-elevated/90">
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.deadLetter.columns.job}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.deadLetter.columns.type}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Queue
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.deadLetter.columns.attempts}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.deadLetter.columns.reason}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.deadLetter.columns.deadLettered}
              </TableHead>
              <TableHead className="text-right text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {operateCopy.deadLetter.columns.actions}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((j) => {
              const isSelected = j.jobId === selectedJobId;
              const isBusy = busyJobId === j.jobId;

              return (
                <TableRow
                  key={j.id || j.jobId}
                  onClick={() => onSelectJob(j)}
                  className={cn(
                    'cursor-pointer transition-colors hover:bg-surface-elevated/60',
                    isSelected && 'bg-surface-elevated font-medium',
                  )}
                >
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <AlertOctagon className="h-3 w-3 text-danger shrink-0" />
                      <span className="font-mono text-xs font-semibold text-fg">
                        {truncateId(j.jobId, 12, 4)}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="font-mono text-xs text-fg-secondary">
                    {j.jobType || 'job'}
                  </TableCell>

                  <TableCell className="font-mono text-xs text-fg">
                    <span className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 text-[11px]">
                      {j.queueId || 'default'}
                    </span>
                  </TableCell>

                  <TableCell className="font-mono text-xs font-semibold text-danger">
                    {j.attemptCount ?? '—'}
                  </TableCell>

                  <TableCell className="font-mono text-xs text-danger truncate max-w-[200px]" title={j.reasonDetail || j.reasonCode}>
                    {j.reasonDetail || j.reasonCode}
                  </TableCell>

                  <TableCell className="font-mono text-[11px] text-fg-muted">
                    {j.deadLetteredAt ? formatRelativeTime(j.deadLetteredAt) : '—'}
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onReplayJob(j.jobId)}
                        disabled={isBusy}
                        className="h-6 gap-1 px-1.5 text-[11px] font-mono"
                      >
                        <RotateCcw className="h-3 w-3 text-brand" />
                        <span>Replay</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onCancelJob(j.jobId)}
                        disabled={isBusy}
                        className="h-6 w-6 p-0 text-fg-muted hover:text-danger"
                        title="Discard / Cancel"
                      >
                        <Trash2 className="h-3 w-3" />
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
