'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@joborc/ui';
import { Bell, Plus, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { useTenant } from '@/components/providers/tenant-provider';
import { alertsCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { alertsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useFeatureGate } from '@/lib/feature-gate';
import { cn } from '@/lib/utils';

function asRecord(row: unknown): Record<string, unknown> {
  return row && typeof row === 'object' ? (row as Record<string, unknown>) : {};
}

function conditionLabel(value: string): string {
  return alertsCopy.conditions.find((c) => c.value === value)?.label ?? value;
}

export default function AlertsPage() {
  const enabledFlag = useFeatureGate('alerts');
  const queryClient = useQueryClient();
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;
  const [createOpen, setCreateOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [conditionType, setConditionType] = React.useState<string>(alertsCopy.conditions[0].value);
  const [threshold, setThreshold] = React.useState('5');
  const [createError, setCreateError] = React.useState<string | null>(null);

  const alertsQuery = useQuery({
    queryKey: queryKeys.alerts.all(orgId ?? '', projectId ?? ''),
    enabled: enabledFlag && Boolean(tenant),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: () => alertsApi.list(tenant!),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      alertsApi.create(tenant!, {
        name: name.trim(),
        conditionType,
        threshold: Number(threshold),
        windowSeconds: 300,
        cooldownSeconds: 300,
        severity: 'warning',
      }),
    onSuccess: async () => {
      setCreateOpen(false);
      setName('');
      setConditionType(alertsCopy.conditions[0].value);
      setThreshold('5');
      setCreateError(null);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.alerts.all(orgId!, projectId!),
      });
    },
    onError: (err) => {
      setCreateError(err instanceof Error ? err.message : 'Failed to create alert rule');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      alertsApi.setEnabled(tenant!, id, enabled),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.alerts.all(orgId!, projectId!),
      });
    },
  });

  if (!enabledFlag) return null;
  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }
  if (!orgId) return <NoOrganizationState />;
  if (!projectId) return <SelectProjectState />;

  const items = alertsQuery.data ?? [];
  const conditionOptions = alertsCopy.conditions.map((c) => ({
    value: c.value,
    label: c.label,
  }));

  return (
    <div className="space-y-4">
      <PageHeader
        title={alertsCopy.page.title}
        description={alertsCopy.page.description}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void alertsQuery.refetch()}
              disabled={alertsQuery.isFetching}
              className="h-8 gap-1.5 px-2.5 text-xs font-mono"
            >
              <RefreshCw
                className={cn(
                  'h-3 w-3',
                  alertsQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted',
                )}
              />
              <span>{alertsQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="h-8 gap-1.5 px-3 text-xs font-medium"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{alertsCopy.actions.create}</span>
            </Button>
          </>
        }
      />

      {alertsQuery.isError ? (
        <ErrorState error={alertsQuery.error} onRetry={() => void alertsQuery.refetch()} />
      ) : alertsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={alertsCopy.empty.title}
          description={alertsCopy.empty.description}
          action={
            <Button
              variant="primary"
              size="sm"
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              {alertsCopy.actions.create}
            </Button>
          }
        />
      ) : (
        <div className="rounded-lg border border-border bg-surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 hover:bg-transparent">
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {alertsCopy.columns.name}
                </TableHead>
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {alertsCopy.columns.condition}
                </TableHead>
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {alertsCopy.columns.threshold}
                </TableHead>
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {alertsCopy.columns.severity}
                </TableHead>
                <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                  {alertsCopy.columns.state}
                </TableHead>
                <TableHead className="h-8 text-right text-[11px] font-mono uppercase text-fg-muted">
                  {alertsCopy.columns.actions}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row, i) => {
                const r = asRecord(row);
                const id = String(r.id ?? i);
                const enabled = Boolean(r.enabled);
                const state =
                  r.state && typeof r.state === 'object'
                    ? String(asRecord(r.state).state ?? 'normal')
                    : 'normal';
                return (
                  <TableRow key={id} className="border-b border-border/50">
                    <TableCell className="py-2 text-xs font-medium text-fg">
                      {String(r.name ?? id)}
                    </TableCell>
                    <TableCell className="py-2 text-xs text-fg-secondary">
                      {conditionLabel(String(r.conditionType ?? ''))}
                    </TableCell>
                    <TableCell className="py-2 font-mono text-xs text-fg-muted">
                      ≥ {String(r.threshold ?? '—')}
                    </TableCell>
                    <TableCell className="py-2">
                      <StatusBadge status={String(r.severity ?? 'warning')} />
                    </TableCell>
                    <TableCell className="py-2">
                      <StatusBadge status={enabled ? state : 'disabled'} />
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px]"
                        disabled={toggleMutation.isPending}
                        onClick={() => toggleMutation.mutate({ id, enabled: !enabled })}
                      >
                        {enabled ? alertsCopy.actions.disable : alertsCopy.actions.enable}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog
        open={createOpen}
        onClose={() => {
          if (!createMutation.isPending) setCreateOpen(false);
        }}
        title={alertsCopy.dialog.title}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={createMutation.isPending}
              onClick={() => setCreateOpen(false)}
            >
              {alertsCopy.dialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={
                createMutation.isPending ||
                !name.trim() ||
                !Number.isFinite(Number(threshold)) ||
                Number(threshold) < 0
              }
              onClick={() => createMutation.mutate()}
            >
              {alertsCopy.dialog.submit}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="alert-name" className="block text-xs font-medium text-fg">
              {alertsCopy.dialog.nameLabel}
            </label>
            <Input
              id="alert-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={alertsCopy.dialog.namePlaceholder}
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="alert-condition" className="block text-xs font-medium text-fg">
              {alertsCopy.dialog.conditionLabel}
            </label>
            <Select
              id="alert-condition"
              value={conditionType}
              onValueChange={setConditionType}
              options={conditionOptions}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="alert-threshold" className="block text-xs font-medium text-fg">
              {alertsCopy.dialog.thresholdLabel}
            </label>
            <Input
              id="alert-threshold"
              type="number"
              min={0}
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
          </div>
          {createError ? <p className="text-xs text-danger">{createError}</p> : null}
        </div>
      </Dialog>
    </div>
  );
}
