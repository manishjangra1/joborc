'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { alertsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useFeatureGate } from '@/lib/feature-gate';

const CONDITIONS = [
  { value: 'job_failures', label: 'Job failures in window' },
  { value: 'job_executions', label: 'Job executions in window' },
  { value: 'dlq_depth', label: 'Dead-letter depth' },
] as const;

export default function AlertsPage() {
  const enabledFlag = useFeatureGate('alerts');
  const queryClient = useQueryClient();
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;
  const [name, setName] = React.useState('failure-spike');
  const [conditionType, setConditionType] = React.useState<string>('job_failures');
  const [threshold, setThreshold] = React.useState('5');

  const alertsQuery = useQuery({
    queryKey: queryKeys.alerts.all(orgId ?? '', projectId ?? ''),
    enabled: enabledFlag && Boolean(tenant),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: () => alertsApi.list(tenant!),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      alertsApi.create(tenant!, {
        name,
        conditionType,
        threshold: Number(threshold),
        windowSeconds: 300,
        cooldownSeconds: 300,
        severity: 'warning',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.alerts.all(orgId!, projectId!),
      });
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
  if (tenantLoading) return <Skeleton className="h-48 w-full" />;
  if (!orgId) return <NoOrganizationState />;
  if (!projectId) return <SelectProjectState />;

  const items = alertsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts"
        description="Rules evaluated from JobOrc usage and dead-letter metrics. Supports job_failures, job_executions, and dlq_depth only."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void alertsQuery.refetch()}
            disabled={alertsQuery.isFetching}
          >
            <RefreshCw className={alertsQuery.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Refresh
          </Button>
        }
      />

      <form
        className="grid gap-3 rounded-md border border-border p-4 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="alert-name" className="mb-1 block text-xs font-medium text-fg">
            Name
          </label>
          <Input id="alert-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="alert-condition" className="mb-1 block text-xs font-medium text-fg">
            Condition
          </label>
          <select
            id="alert-condition"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={conditionType}
            onChange={(e) => setConditionType(e.target.value)}
          >
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="alert-threshold" className="mb-1 block text-xs font-medium text-fg">
            Threshold
          </label>
          <Input
            id="alert-threshold"
            type="number"
            min={0}
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={createMutation.isPending || !name.trim()}>
            Create rule
          </Button>
        </div>
        {createMutation.isError ? (
          <p className="md:col-span-4 text-sm text-destructive">
            {(createMutation.error as Error).message}
          </p>
        ) : null}
      </form>

      {alertsQuery.isError ? (
        <ErrorState error={alertsQuery.error} onRetry={() => void alertsQuery.refetch()} />
      ) : alertsQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No alert rules"
          description="Create a rule backed by existing JobOrc metrics. Arbitrary expressions are not supported."
          icon={<Bell className="h-10 w-10" />}
        />
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {items.map((row, i) => {
            const r = row as Record<string, unknown>;
            const id = String(r.id ?? i);
            const enabled = Boolean(r.enabled);
            const state =
              r.state && typeof r.state === 'object'
                ? String((r.state as Record<string, unknown>).state ?? 'normal')
                : 'normal';
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium">{String(r.name ?? id)}</div>
                  <div className="text-muted-foreground">
                    {String(r.conditionType)} ≥ {String(r.threshold)} · {String(r.severity)} ·{' '}
                    state {state}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleMutation.mutate({ id, enabled: !enabled })}
                  disabled={toggleMutation.isPending}
                >
                  {enabled ? 'Disable' : 'Enable'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
