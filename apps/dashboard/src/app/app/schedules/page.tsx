'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageFrame, Dialog } from '@jobinn/ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { schedulesCopy } from '@/config/observe-manage';
import { ApiError, schedulesApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import { CalendarClock, Loader2, Pencil, Plus, RefreshCw } from 'lucide-react';

type ScheduleRow = {
  id: string;
  name: string;
  cronExpression?: string | null;
  queue?: string;
  jobType?: string;
  status?: string;
  kind?: string;
  nextRunAt?: string | null;
  lastFireAt?: string | null;
};

type ScheduleRunRow = {
  id: string;
  fireBucket?: string;
  status?: string;
  jobId?: string | null;
  nominalFireAt?: string;
  firedAt?: string;
  errorMessage?: string | null;
};

type ScheduleForm = {
  name: string;
  cronExpression: string;
  queue: string;
  jobType: string;
};

const emptyForm = (): ScheduleForm => ({
  name: '',
  cronExpression: '0 * * * *',
  queue: 'default',
  jobType: 'scheduled.job',
});

function isActive(status?: string) {
  return (status || '').toLowerCase() === 'active';
}

export default function SchedulesPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;

  const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<ScheduleForm>(emptyForm);

  const schedulesQuery = useQuery({
    queryKey: ['schedules', orgId, projectId],
    enabled: Boolean(tenant),
    queryFn: async () => {
      const rows = await schedulesApi.list(tenant!);
      return rows as ScheduleRow[];
    },
  });

  const schedules = schedulesQuery.data ?? [];
  const effectiveSelectedId = useMemo(() => {
    if (selectedId && schedules.some((s) => s.id === selectedId)) return selectedId;
    return schedules[0]?.id ?? null;
  }, [selectedId, schedules]);

  const selectedSchedule = schedules.find((s) => s.id === effectiveSelectedId) ?? null;

  const runsQuery = useQuery({
    queryKey: ['schedule-runs', orgId, projectId, effectiveSelectedId],
    enabled: Boolean(tenant && effectiveSelectedId),
    queryFn: async () => {
      const rows = await schedulesApi.listRuns(effectiveSelectedId!, tenant!);
      return rows as ScheduleRunRow[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return schedulesApi.create({
        orgId: tenant.orgId,
        projectId: tenant.projectId,
        data: {
          name: form.name.trim(),
          kind: 'cron',
          cronExpression: form.cronExpression.trim(),
          queue: form.queue.trim() || 'default',
          jobType: form.jobType.trim(),
        },
      });
    },
    onSuccess: () => {
      setDialogMode(null);
      setFormError(null);
      setForm(emptyForm());
      void queryClient.invalidateQueries({ queryKey: ['schedules', orgId, projectId] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to create schedule');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!tenant || !editingId) throw new ApiError('Schedule is required', 400);
      return schedulesApi.update(editingId, tenant, {
        name: form.name.trim(),
        cronExpression: form.cronExpression.trim(),
        queue: form.queue.trim() || 'default',
        jobType: form.jobType.trim(),
      });
    },
    onSuccess: () => {
      setDialogMode(null);
      setEditingId(null);
      setFormError(null);
      setForm(emptyForm());
      void queryClient.invalidateQueries({ queryKey: ['schedules', orgId, projectId] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to update schedule');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (schedule: ScheduleRow) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      const enabled = !isActive(schedule.status);
      return schedulesApi.toggle(schedule.id, enabled, tenant);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schedules', orgId, projectId] });
    },
  });

  const openCreate = () => {
    setForm(emptyForm());
    setFormError(null);
    setEditingId(null);
    setDialogMode('create');
  };

  const openEdit = (schedule: ScheduleRow) => {
    setForm({
      name: schedule.name || '',
      cronExpression: schedule.cronExpression || '0 * * * *',
      queue: schedule.queue || 'default',
      jobType: schedule.jobType || 'scheduled.job',
    });
    setFormError(null);
    setEditingId(schedule.id);
    setSelectedId(schedule.id);
    setDialogMode('edit');
  };

  const dialogPending = createMutation.isPending || updateMutation.isPending;

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!orgId || !projectId) {
    return (
      <EmptyState
        icon={<CalendarClock className="h-8 w-8" />}
        title={!orgId ? 'Select an organization' : 'Select a project'}
        description="Schedules are scoped to an organization and project. Choose both from the top bar."
      />
    );
  }

  return (
    <PageFrame
      title={schedulesCopy.page.title}
      description={schedulesCopy.page.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Scheduler' },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void schedulesQuery.refetch()}
            disabled={schedulesQuery.isFetching}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${schedulesQuery.isFetching ? 'animate-spin' : ''}`}
            />
            {schedulesCopy.actions.refresh}
          </Button>
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            {schedulesCopy.actions.create}
          </Button>
        </div>
      }
    >
      {schedulesQuery.isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : schedulesQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium text-danger">
              {schedulesQuery.error instanceof ApiError
                ? schedulesQuery.error.userMessage
                : 'Failed to load schedules'}
            </p>
            <Button variant="outline" size="sm" onClick={() => void schedulesQuery.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : schedules.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-8 w-8" />}
          title={schedulesCopy.empty.title}
          description={schedulesCopy.empty.description}
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              {schedulesCopy.actions.create}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardContent className="p-0 pt-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Cron</TableHead>
                    <TableHead>Queue</TableHead>
                    <TableHead>Job type</TableHead>
                    <TableHead>Next run</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedules.map((s) => {
                    const active = isActive(s.status);
                    const selected = s.id === effectiveSelectedId;
                    return (
                      <TableRow
                        key={s.id}
                        className={selected ? 'bg-surface-elevated' : undefined}
                        onClick={() => setSelectedId(s.id)}
                      >
                        <TableCell className="font-medium text-fg">{s.name}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {s.cronExpression || '—'}
                        </TableCell>
                        <TableCell>{s.queue || 'default'}</TableCell>
                        <TableCell className="font-mono text-xs">{s.jobType || '—'}</TableCell>
                        <TableCell className="text-fg-muted">
                          {s.nextRunAt ? formatRelativeTime(s.nextRunAt) : '—'}
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMutation.mutate(s);
                            }}
                            disabled={toggleMutation.isPending}
                            className="cursor-pointer"
                          >
                            <Badge variant={active ? 'success' : 'muted'}>
                              {s.status || (active ? 'active' : 'paused')}
                            </Badge>
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>{schedulesCopy.detail.title}</CardTitle>
                  <CardDescription>
                    {selectedSchedule
                      ? selectedSchedule.name
                      : schedulesCopy.runs.descriptionSelect}
                  </CardDescription>
                </div>
                {selectedSchedule ? (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(selectedSchedule)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {schedulesCopy.actions.edit}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toggleMutation.isPending}
                      onClick={() => toggleMutation.mutate(selectedSchedule)}
                    >
                      {isActive(selectedSchedule.status)
                        ? schedulesCopy.actions.pause
                        : schedulesCopy.actions.resume}
                    </Button>
                  </div>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-0 pt-0">
              {selectedSchedule ? (
                <div className="space-y-1 border-b border-border px-5 pb-4 text-xs text-fg-secondary">
                  <p>
                    Cron:{' '}
                    <span className="font-mono text-fg">
                      {selectedSchedule.cronExpression || '—'}
                    </span>
                  </p>
                  <p>
                    Queue:{' '}
                    <span className="font-mono text-fg">
                      {selectedSchedule.queue || 'default'}
                    </span>
                  </p>
                  <p>
                    Job type:{' '}
                    <span className="font-mono text-fg">
                      {selectedSchedule.jobType || '—'}
                    </span>
                  </p>
                </div>
              ) : null}
              <div className="px-5 pb-2">
                <p className="text-sm font-medium text-fg">{schedulesCopy.runs.title}</p>
              </div>
              {runsQuery.isLoading ? (
                <div className="flex h-40 items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
                </div>
              ) : runsQuery.isError ? (
                <div className="p-5 text-sm text-danger">
                  {runsQuery.error instanceof ApiError
                    ? runsQuery.error.userMessage
                    : 'Failed to load runs'}
                </div>
              ) : (runsQuery.data ?? []).length === 0 ? (
                <div className="p-5 text-sm text-fg-muted">{schedulesCopy.runs.empty}</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Status</TableHead>
                      <TableHead>Fired</TableHead>
                      <TableHead>Job</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(runsQuery.data ?? []).map((run) => (
                      <TableRow key={run.id}>
                        <TableCell>
                          <Badge variant="default">{run.status || '—'}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-fg-muted">
                          {run.firedAt || run.nominalFireAt
                            ? formatRelativeTime(run.firedAt || run.nominalFireAt!)
                            : '—'}
                        </TableCell>
                        <TableCell className="max-w-[120px] truncate font-mono text-xs">
                          {run.jobId || '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog
        open={dialogMode !== null}
        onClose={() => {
          if (!dialogPending) {
            setDialogMode(null);
            setEditingId(null);
            setFormError(null);
          }
        }}
        title={
          dialogMode === 'edit' ? schedulesCopy.dialog.editTitle : schedulesCopy.dialog.title
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialogMode(null)}
              disabled={dialogPending}
            >
              {schedulesCopy.dialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={
                dialogPending ||
                !form.name.trim() ||
                !form.cronExpression.trim() ||
                !form.jobType.trim()
              }
              onClick={() =>
                dialogMode === 'edit' ? updateMutation.mutate() : createMutation.mutate()
              }
            >
              {dialogPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : dialogMode === 'edit' ? (
                schedulesCopy.dialog.save
              ) : (
                schedulesCopy.dialog.submit
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {schedulesCopy.dialog.nameLabel}
            </label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={schedulesCopy.dialog.namePlaceholder}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {schedulesCopy.dialog.cronLabel}
            </label>
            <Input
              value={form.cronExpression}
              onChange={(e) => setForm((f) => ({ ...f, cronExpression: e.target.value }))}
              placeholder={schedulesCopy.dialog.cronPlaceholder}
              className="font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {schedulesCopy.dialog.queueLabel}
            </label>
            <Input
              value={form.queue}
              onChange={(e) => setForm((f) => ({ ...f, queue: e.target.value }))}
              placeholder={schedulesCopy.dialog.queuePlaceholder}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {schedulesCopy.dialog.jobTypeLabel}
            </label>
            <Input
              value={form.jobType}
              onChange={(e) => setForm((f) => ({ ...f, jobType: e.target.value }))}
              placeholder={schedulesCopy.dialog.jobTypePlaceholder}
              className="font-mono"
            />
          </div>
          {formError ? <p className="text-xs text-danger">{formError}</p> : null}
        </div>
      </Dialog>
    </PageFrame>
  );
}
