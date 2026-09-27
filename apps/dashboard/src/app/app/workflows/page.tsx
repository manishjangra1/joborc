'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@joborc/ui';
import { GitBranch, Play, Plus, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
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
import { workflowsCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { workflowsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useFeatureGate } from '@/lib/feature-gate';
import { formatRelativeTime, truncateId } from '@/lib/format';
import { cn } from '@/lib/utils';

function asRecord(row: unknown): Record<string, unknown> {
  return row && typeof row === 'object' ? (row as Record<string, unknown>) : {};
}

export default function WorkflowsPage() {
  const enabledFlag = useFeatureGate('workflows');
  const queryClient = useQueryClient();
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;
  const [createOpen, setCreateOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [jobType, setJobType] = React.useState('');
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const workflowsQuery = useQuery({
    queryKey: queryKeys.workflows.all(orgId ?? '', projectId ?? ''),
    enabled: enabledFlag && Boolean(tenant),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: () => workflowsApi.list(tenant!),
  });

  const executionsQuery = useQuery({
    queryKey: queryKeys.workflows.executions(orgId ?? '', projectId ?? '', selectedId ?? ''),
    enabled: enabledFlag && Boolean(tenant) && Boolean(selectedId),
    queryFn: () => workflowsApi.listExecutions(tenant!, selectedId!),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      workflowsApi.create(tenant!, {
        name: name.trim(),
        definition: {
          steps: [{ id: 'step-1', jobType: jobType.trim(), queueName: 'default' }],
          concurrencyPolicy: 'forbid',
        },
      }),
    onSuccess: async () => {
      setCreateOpen(false);
      setName('');
      setJobType('');
      setCreateError(null);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.workflows.all(orgId!, projectId!),
      });
    },
    onError: (err) => {
      setCreateError(err instanceof Error ? err.message : 'Failed to create workflow');
    },
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => workflowsApi.publish(tenant!, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.workflows.all(orgId!, projectId!),
      });
    },
  });

  const triggerMutation = useMutation({
    mutationFn: (id: string) =>
      workflowsApi.trigger(tenant!, id, `wf-trigger-${id}-${Date.now()}`),
    onSuccess: async (_data, id) => {
      setSelectedId(id);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.workflows.executions(orgId!, projectId!, id),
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

  const items = workflowsQuery.data ?? [];
  const busy =
    publishMutation.isPending || triggerMutation.isPending || createMutation.isPending;

  return (
    <div className="space-y-4">
      <PageHeader
        title={workflowsCopy.page.title}
        description={workflowsCopy.page.description}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void workflowsQuery.refetch()}
              disabled={workflowsQuery.isFetching}
              className="h-8 gap-1.5 px-2.5 text-xs font-mono"
            >
              <RefreshCw
                className={cn(
                  'h-3 w-3',
                  workflowsQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted',
                )}
              />
              <span>{workflowsQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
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
              <span>{workflowsCopy.actions.create}</span>
            </Button>
          </>
        }
      />

      {workflowsQuery.isError ? (
        <ErrorState error={workflowsQuery.error} onRetry={() => void workflowsQuery.refetch()} />
      ) : workflowsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<GitBranch className="h-6 w-6" />}
          title={workflowsCopy.empty.title}
          description={workflowsCopy.empty.description}
          action={
            <Button
              variant="primary"
              size="sm"
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              {workflowsCopy.actions.create}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          <div
            className={cn(
              'rounded-lg border border-border bg-surface overflow-hidden',
              selectedId ? 'lg:col-span-7' : 'lg:col-span-12',
            )}
          >
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/80 hover:bg-transparent">
                  <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                    {workflowsCopy.columns.name}
                  </TableHead>
                  <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                    {workflowsCopy.columns.status}
                  </TableHead>
                  <TableHead className="h-8 text-[11px] font-mono uppercase text-fg-muted">
                    {workflowsCopy.columns.version}
                  </TableHead>
                  <TableHead className="h-8 text-right text-[11px] font-mono uppercase text-fg-muted">
                    {workflowsCopy.columns.actions}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((row, i) => {
                  const r = asRecord(row);
                  const id = String(r.id ?? i);
                  const selected = selectedId === id;
                  return (
                    <TableRow
                      key={id}
                      className={cn(
                        'border-b border-border/50 cursor-pointer',
                        selected && 'bg-surface-elevated/60',
                      )}
                      onClick={() => setSelectedId(id)}
                    >
                      <TableCell className="py-2 text-xs font-medium text-fg">
                        {String(r.name ?? truncateId(id))}
                      </TableCell>
                      <TableCell className="py-2">
                        <StatusBadge status={String(r.status ?? 'draft')} />
                      </TableCell>
                      <TableCell className="py-2 font-mono text-xs text-fg-muted">
                        v{String(r.version ?? 1)}
                      </TableCell>
                      <TableCell className="py-2 text-right">
                        <div className="inline-flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px]"
                            disabled={busy}
                            onClick={() => publishMutation.mutate(id)}
                          >
                            {workflowsCopy.actions.publish}
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            className="h-7 gap-1 px-2 text-[11px]"
                            disabled={busy}
                            onClick={() => triggerMutation.mutate(id)}
                          >
                            <Play className="h-3 w-3" />
                            {workflowsCopy.actions.trigger}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {selectedId ? (
            <section className="lg:col-span-5 rounded-lg border border-border bg-surface">
              <div className="border-b border-border px-4 py-2.5">
                <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                  {workflowsCopy.executions.title}
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-fg-muted">{truncateId(selectedId)}</p>
              </div>
              <div className="p-3">
                {executionsQuery.isLoading ? (
                  <Skeleton className="h-24 w-full" />
                ) : (executionsQuery.data ?? []).length === 0 ? (
                  <p className="px-1 py-6 text-center text-xs text-fg-muted">
                    {workflowsCopy.executions.empty}
                  </p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {(executionsQuery.data ?? []).map((row, i) => {
                      const r = asRecord(row);
                      return (
                        <li key={String(r.id ?? i)} className="flex items-center justify-between py-2 gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs text-fg">
                              {truncateId(String(r.id ?? i))}
                            </p>
                            <p className="text-[11px] text-fg-muted">
                              {r.startedAt ? formatRelativeTime(String(r.startedAt)) : '—'}
                            </p>
                          </div>
                          <StatusBadge status={String(r.status ?? 'unknown')} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          ) : null}
        </div>
      )}

      <Dialog
        open={createOpen}
        onClose={() => {
          if (!createMutation.isPending) setCreateOpen(false);
        }}
        title={workflowsCopy.dialog.title}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={createMutation.isPending}
              onClick={() => setCreateOpen(false)}
            >
              {workflowsCopy.dialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={createMutation.isPending || !name.trim() || !jobType.trim()}
              onClick={() => createMutation.mutate()}
            >
              {workflowsCopy.dialog.submit}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="wf-name" className="block text-xs font-medium text-fg">
              {workflowsCopy.dialog.nameLabel}
            </label>
            <Input
              id="wf-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={workflowsCopy.dialog.namePlaceholder}
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="wf-job-type" className="block text-xs font-medium text-fg">
              {workflowsCopy.dialog.jobTypeLabel}
            </label>
            <Input
              id="wf-job-type"
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              placeholder={workflowsCopy.dialog.jobTypePlaceholder}
            />
          </div>
          {createError ? <p className="text-xs text-danger">{createError}</p> : null}
        </div>
      </Dialog>
    </div>
  );
}
