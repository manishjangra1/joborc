import * as React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/format';
import { schedulesCopy } from '@/config/observe-manage';
import type { Schedule } from '@/types/models';
import { CalendarClock, ChevronRight, Pause, Pencil, Play } from 'lucide-react';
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
    <div className="h-full flex flex-col min-h-0">
      <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
        <Table containerClassName="overflow-visible">
          <TableHeader className="sticky top-0 z-10 bg-surface border-b border-border/80 shadow-xs">
            <TableRow className="border-b border-border">
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {schedulesCopy.columns.name}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {schedulesCopy.columns.cron}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {schedulesCopy.columns.queueType}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {schedulesCopy.columns.status}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {schedulesCopy.columns.nextRun}
              </TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {schedulesCopy.columns.lastFired}
              </TableHead>
              <TableHead className="text-right text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {schedulesCopy.columns.actions}
              </TableHead>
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
                    'cursor-pointer transition-colors hover:bg-surface-elevated/60',
                    isSelected && 'bg-brand/5 border-l-2 border-l-brand hover:bg-brand/10',
                  )}
                >
                  <TableCell className="font-medium text-xs text-fg">
                    <div className="flex items-center gap-1.5">
                      <CalendarClock className="h-3 w-3 text-brand shrink-0" />
                      <span className="font-semibold truncate max-w-[160px]" title={s.name}>
                        {s.name}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="font-mono text-[11px] text-fg-secondary">
                    <span className="rounded border border-border bg-surface-elevated px-1.5 py-0.5">
                      {s.cron}
                    </span>
                  </TableCell>

                  <TableCell className="font-mono text-[11px]">
                    <span className="text-fg">{s.queue || 'default'}</span>
                    <span className="text-fg-muted"> / </span>
                    <span className="text-fg-secondary truncate max-w-[120px] inline-block align-bottom" title={s.jobType}>
                      {s.jobType}
                    </span>
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={isActive ? 'active' : 'paused'} />
                  </TableCell>

                  <TableCell className="font-mono text-xs text-fg-muted">
                    {s.nextRunAt ? formatRelativeTime(s.nextRunAt) : '—'}
                  </TableCell>

                  <TableCell className="font-mono text-xs text-fg-muted">
                    {s.lastRunAt ? formatRelativeTime(s.lastRunAt) : '—'}
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditSchedule(s)}
                        className="h-6 w-6 p-0 text-fg-muted hover:text-fg"
                        title={schedulesCopy.actions.edit}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onToggleSchedule(s)}
                        className="h-6 w-6 p-0 text-fg-muted hover:text-fg"
                        title={isActive ? schedulesCopy.actions.pause : schedulesCopy.actions.resume}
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
    </div>
  );
}
