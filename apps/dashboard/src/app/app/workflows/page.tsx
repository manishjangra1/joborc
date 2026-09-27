'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GitBranch, Play, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { workflowsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useFeatureGate } from '@/lib/feature-gate';

export default function WorkflowsPage() {
  const enabledFlag = useFeatureGate('workflows');
  const queryClient = useQueryClient();
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;
  const [name, setName] = React.useState('example-workflow');
  const [jobType, setJobType] = React.useState('example.task');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const workflowsQuery = useQuery({
    queryKey: queryKeys.workflows.all(orgId ?? '', projectId ?? ''),
    enabled: enabledFlag && Boolean(tenant),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: () => workflowsApi.list(tenant!),
  });

  const executionsQuery = useQuery({
    queryKey: ['workflow-executions', orgId, projectId, selectedId],
    enabled: enabledFlag && Boolean(tenant) && Boolean(selectedId),
    queryFn: () => workflowsApi.listExecutions(tenant!, selectedId!),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      workflowsApi.create(tenant!, {
        name,
        definition: {
          steps: [{ id: 'step-1', jobType, queueName: 'default' }],
          concurrencyPolicy: 'forbid',
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.workflows.all(orgId!, projectId!),
      });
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
        queryKey: ['workflow-executions', orgId, projectId, id],
      });
    },
  });

  if (!enabledFlag) return null;
  if (tenantLoading) return <Skeleton className="h-48 w-full" />;
  if (!orgId) return <NoOrganizationState />;
  if (!projectId) return <SelectProjectState />;

  const items = workflowsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflows"
        description="Durable workflow definitions with manual trigger. Steps run as JobOrc jobs. Visual DAG editing is not included."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void workflowsQuery.refetch()}
            disabled={workflowsQuery.isFetching}
          >
            <RefreshCw className={workflowsQuery.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Refresh
          </Button>
        }
      />

      <form
        className="grid gap-3 rounded-md border border-border p-4 md:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="wf-name" className="mb-1 block text-xs font-medium text-fg">
            Name
          </label>
          <Input id="wf-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="wf-job-type" className="mb-1 block text-xs font-medium text-fg">
            First step job type
          </label>
          <Input id="wf-job-type" value={jobType} onChange={(e) => setJobType(e.target.value)} />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={createMutation.isPending || !name.trim() || !jobType.trim()}>
            Create draft
          </Button>
        </div>
        {createMutation.isError ? (
          <p className="md:col-span-3 text-sm text-destructive">
            {(createMutation.error as Error).message}
          </p>
        ) : null}
      </form>

      {workflowsQuery.isError ? (
        <ErrorState error={workflowsQuery.error} onRetry={() => void workflowsQuery.refetch()} />
      ) : workflowsQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No workflows yet"
          description="Create a draft with at least one job step, publish it, then trigger an execution."
          icon={<GitBranch className="h-10 w-10" />}
        />
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {items.map((row, i) => {
            const r = row as Record<string, unknown>;
            const id = String(r.id ?? i);
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <button
                  type="button"
                  className="text-left"
                  onClick={() => setSelectedId(id)}
                >
                  <div className="font-medium">{String(r.name ?? id)}</div>
                  <div className="text-muted-foreground">
                    status {String(r.status ?? 'draft')} · v{String(r.version ?? 1)} ·{' '}
                    {String(r.triggerKind ?? 'manual')}
                  </div>
                </button>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => publishMutation.mutate(id)}
                    disabled={publishMutation.isPending}
                  >
                    Publish
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => triggerMutation.mutate(id)}
                    disabled={triggerMutation.isPending}
                  >
                    <Play className="h-4 w-4" />
                    Trigger
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selectedId ? (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Executions for {selectedId}</h2>
          {executionsQuery.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (executionsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No executions yet.</p>
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border text-sm">
              {(executionsQuery.data ?? []).map((row, i) => {
                const r = row as Record<string, unknown>;
                return (
                  <li key={String(r.id ?? i)} className="px-4 py-2">
                    {String(r.id)} · {String(r.status)} · started{' '}
                    {String(r.startedAt ?? '')}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
