'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Plus, RefreshCw, Search, X } from 'lucide-react';
import { SchedulesTable } from '@/features/schedules/schedules-table';
import { ScheduleDetailPanel } from '@/features/schedules/schedule-detail-panel';
import { ScheduleDialog } from '@/features/schedules/schedule-dialog';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { schedulesCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { ApiError, schedulesApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { errorMessage, mapSchedule } from '@/lib/mappers';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { formatNumber, formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Schedule } from '@/types/models';

export default function SchedulesPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);
  const tenant = orgId && projectId ? { orgId, projectId } : null;

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);

  const schedulesQuery = useQuery({
    queryKey: ['schedules', orgId, projectId],
    enabled,
    queryFn: async () => {
      const rows = await schedulesApi.list(tenant!);
      return rows.map(mapSchedule);
    },
  });

  const schedules = useMemo(() => schedulesQuery.data ?? [], [schedulesQuery.data]);

  // Mutations
  const createOrUpdateMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      cronExpression: string;
      queue: string;
      jobType: string;
    }) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);

      if (editingSchedule) {
        return schedulesApi.update(editingSchedule.id, tenant, {
          cronExpression: data.cronExpression,
          queue: data.queue,
          jobType: data.jobType,
        });
      } else {
        return schedulesApi.create({
          orgId: tenant.orgId,
          projectId: tenant.projectId,
          data: {
            name: data.name,
            kind: 'cron',
            cronExpression: data.cronExpression,
            queue: data.queue,
            jobType: data.jobType,
          },
        });
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schedules', orgId, projectId] });
      setDialogOpen(false);
      setEditingSchedule(null);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (schedule: Schedule) => {
      if (!tenant) throw new ApiError('Organization and project required', 400);
      const nextActive = Boolean(!schedule.enabled || schedule.isPaused);
      return schedulesApi.toggle(schedule.id, nextActive, tenant);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schedules', orgId, projectId] });
    },
  });

  // Filtered schedules
  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (statusFilter === 'active' && (!s.enabled || s.isPaused)) return false;
      if (statusFilter === 'paused' && s.enabled && !s.isPaused) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.cron.toLowerCase().includes(q) ||
        (s.queue || '').toLowerCase().includes(q) ||
        s.jobType.toLowerCase().includes(q)
      );
    });
  }, [schedules, statusFilter, searchQuery]);

  // Metric Strip items
  const metricItems = useMemo<MetricItem[]>(() => {
    const total = schedules.length;
    const active = schedules.filter((s) => s.enabled && !s.isPaused).length;
    const paused = schedules.filter((s) => !s.enabled || s.isPaused).length;

    // Closest next run
    const nextRuns = schedules
      .map((s) => s.nextRunAt)
      .filter(Boolean)
      .map((t) => new Date(t!).getTime())
      .filter((t) => t > Date.now())
      .sort((a, b) => a - b);

    const nextRunLabel = nextRuns.length > 0 ? formatRelativeTime(new Date(nextRuns[0]!).toISOString()) : '—';

    return [
      {
        label: 'Total Schedules',
        value: formatNumber(total),
        tone: total > 0 ? 'brand' : 'default',
      },
      {
        label: 'Active',
        value: formatNumber(active),
        tone: active > 0 ? 'success' : 'default',
      },
      {
        label: 'Paused',
        value: formatNumber(paused),
        tone: paused > 0 ? 'warning' : 'default',
      },
      {
        label: 'Upcoming Trigger',
        value: nextRunLabel,
        hint: nextRuns.length > 0 ? 'Next cron cycle' : undefined,
      },
    ];
  }, [schedules]);

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-0.5">
            <span>app</span>
            <span>/</span>
            <span className="text-fg-secondary">schedules</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {schedulesCopy.page.title}
          </h1>
          <p className="text-xs text-fg-muted">
            {schedulesCopy.page.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void schedulesQuery.refetch()}
            disabled={schedulesQuery.isFetching}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={cn('h-3 w-3', schedulesQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted')}
            />
            <span>{schedulesQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingSchedule(null);
              setDialogOpen(true);
            }}
            className="h-8 gap-1.5 px-3 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{schedulesCopy.actions.create}</span>
          </Button>
        </div>
      </header>

      {/* Summary Metric Strip */}
      {schedulesQuery.isLoading ? (
        <Skeleton className="h-16 w-full rounded-lg" />
      ) : (
        <MetricStrip metrics={metricItems} />
      )}

      {/* Unified Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border bg-surface p-2">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[280px]">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search schedules by name, queue, cron…"
              className={cn(
                controlSurfaceClass,
                'h-8 w-full pl-8 pr-3 text-xs text-fg placeholder:text-fg-muted font-mono',
              )}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="inline-flex rounded-md border border-border bg-surface-elevated p-0.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'all'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              All ({schedules.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'active'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('paused')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'paused'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              Paused
            </button>
          </div>
        </div>
      </div>

      {/* Content Layout */}
      {schedulesQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : schedulesQuery.isError ? (
        <div className="rounded-lg border border-danger/40 bg-danger/10 p-6 text-center text-xs">
          <p className="font-mono text-danger">{errorMessage(schedulesQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void schedulesQuery.refetch()}
            className="mt-3 font-mono"
          >
            Retry
          </Button>
        </div>
      ) : schedules.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-8 w-8" />}
          title={schedulesCopy.empty.title}
          description={schedulesCopy.empty.description}
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingSchedule(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{schedulesCopy.actions.create}</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          <div className={cn('rounded-lg border border-border bg-surface transition-all', selectedSchedule ? 'lg:col-span-7' : 'lg:col-span-12')}>
            <SchedulesTable
              schedules={filteredSchedules}
              selectedScheduleId={selectedSchedule?.id}
              onSelectSchedule={(s) => setSelectedSchedule((prev) => (prev?.id === s.id ? null : s))}
              onEditSchedule={(s) => {
                setEditingSchedule(s);
                setDialogOpen(true);
              }}
              onToggleSchedule={(s) => toggleMutation.mutate(s)}
            />
          </div>

          {selectedSchedule && (
            <div className="lg:col-span-5 h-[450px]">
              <ScheduleDetailPanel
                schedule={selectedSchedule}
                orgId={orgId!}
                projectId={projectId!}
                onClose={() => setSelectedSchedule(null)}
                onEdit={(s) => {
                  setEditingSchedule(s);
                  setDialogOpen(true);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <ScheduleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        schedule={editingSchedule}
        onSubmit={async (data) => {
          await createOrUpdateMutation.mutateAsync(data);
        }}
      />
    </div>
  );
}
