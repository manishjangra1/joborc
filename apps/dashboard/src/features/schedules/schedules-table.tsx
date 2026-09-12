'use client';

import * as React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/format';
import type { Schedule } from '@/types/models';
import { CalendarClock, Pause, Pencil, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SchedulesTableProps {
  schedules: Schedule[];
  selectedScheduleId?: string | null;
  onSelectSchedule: (schedule: Schedule) => void;
  onEditSchedule: (schedule: Schedule) => void;
  onToggleSchedule: (schedule: Schedule) => void;
}

export function SchedulesTable({
  schedules,
  selectedScheduleId,
  onSelectSchedule,
  onEditSchedule,
  onToggleSchedule,
}: SchedulesTableProps) {
  return (
    <div className="w-full">
      <Table className="min-w-[700px]">
        <TableHeader className="bg-surface-elevated/40">
          <TableRow className="border-b border-border">
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Schedule Name</TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Cron Expression</TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Queue / Type</TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Status</TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Next Run</TableHead>
            <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Last Fired</TableHead>
            <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {schedules.map((s) => {
            const isSelected = s.id === selectedScheduleId;
            const isActive = s.enabled && !s.isPaused;

            return (
              <TableRow
                key={s.id}
                onClick={() => onSelectSchedule(s)}
                className={cn(
                  'h-10 cursor-pointer transition-colors hover:bg-surface-elevated/60',
                  isSelected && 'bg-surface-elevated font-medium',
                )}
              >
                <TableCell className="px-4 py-2 font-medium text-xs text-fg">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-3.5 w-3.5 text-brand shrink-0" />
                    <span className="font-semibold">{s.name}</span>
                  </div>
                </TableCell>

                <TableCell className="px-4 py-2 font-mono text-[11px] text-fg-secondary">
                  <span className="rounded border border-border bg-surface-elevated px-1.5 py-0.5">
                    {s.cron}
                  </span>
                </TableCell>

                <TableCell className="px-4 py-2 font-mono text-[11px]">
                  <span className="text-fg">{s.queue || 'default'}</span>
                  <span className="text-fg-muted"> / </span>
                  <span className="text-fg-secondary truncate max-w-[120px] inline-block align-bottom">{s.jobType}</span>
                </TableCell>

                <TableCell className="px-4 py-2">
                  <StatusBadge status={isActive ? 'active' : 'paused'} />
                </TableCell>

                <TableCell className="px-4 py-2 font-mono text-xs text-fg-muted">
                  {s.nextRunAt ? formatRelativeTime(s.nextRunAt) : '—'}
                </TableCell>

                <TableCell className="px-4 py-2 font-mono text-xs text-fg-muted">
                  {s.lastRunAt ? formatRelativeTime(s.lastRunAt) : '—'}
                </TableCell>

                <TableCell className="px-4 py-2 text-right">
                  <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditSchedule(s)}
                      className="h-7 w-7 p-0 text-fg-muted hover:text-fg"
                      title="Edit schedule"
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onToggleSchedule(s)}
                      className="h-7 w-7 p-0 text-fg-muted hover:text-fg"
                      title={isActive ? 'Pause schedule' : 'Resume schedule'}
                    >
                      {isActive ? (
                        <Pause className="h-3 w-3 text-warning" />
                      ) : (
                        <Play className="h-3 w-3 text-success" />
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
  );
}
