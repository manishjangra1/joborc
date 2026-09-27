'use client';

import { useQuery } from '@tanstack/react-query';
import { GitBranch, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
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
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;

  const workflowsQuery = useQuery({
    queryKey: queryKeys.workflows.all(orgId ?? '', projectId ?? ''),
    enabled: enabledFlag && Boolean(tenant),
    staleTime: TABLE_CONFIG.queryStaleTimeMs,
    queryFn: () => workflowsApi.list(tenant!),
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
        description="Stored workflow definitions. Execution, triggers, and cancellation are not available yet."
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

      {workflowsQuery.isError ? (
        <ErrorState error={workflowsQuery.error} onRetry={() => void workflowsQuery.refetch()} />
      ) : workflowsQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No workflows yet"
          description="No workflow definitions are stored for this project. The executor is not available yet."
          icon={<GitBranch className="h-10 w-10" />}
        />
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {items.map((row, i) => {
            const r = row as Record<string, unknown>;
            return (
              <li key={String(r.id ?? i)} className="px-4 py-3 text-sm">
                {String(r.name ?? r.id ?? 'Workflow')}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
