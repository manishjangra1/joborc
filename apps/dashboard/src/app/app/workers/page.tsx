'use client';

import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Server } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent } from '@/components/ui/card';
import { WorkersTable } from '@/features/workers/workers-table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { operateCopy } from '@/config/operate';
import { workersApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { Button } from '@/components/ui/button';
import { errorMessage, mapWorker } from '@/lib/mappers';

export default function WorkersPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);

  const workersQuery = useQuery({
    queryKey: ['workers', orgId, projectId],
    queryFn: async () => {
      const list = await workersApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapWorker);
    },
    enabled,
  });

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  const workers = workersQuery.data ?? [];

  return (
    <PageFrame
      title={operateCopy.workers.title}
      description={operateCopy.workers.description}
      breadcrumbs={[
        { label: operateCopy.common.home, href: '/app' },
        { label: operateCopy.workers.title },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void workersQuery.refetch()}
          disabled={workersQuery.isFetching}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${workersQuery.isFetching ? 'animate-spin' : ''}`}
          />
          {operateCopy.common.refresh}
        </Button>
      }
    >
      {workersQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-2 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      ) : workersQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium text-danger">{errorMessage(workersQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void workersQuery.refetch()}>
              {operateCopy.common.retry}
            </Button>
          </CardContent>
        </Card>
      ) : workers.length === 0 ? (
        <EmptyState
          icon={<Server className="h-8 w-8" />}
          title={operateCopy.workers.emptyTitle}
          description={operateCopy.workers.emptyDescription}
          action={
            <pre className="max-w-lg overflow-x-auto rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated px-3 py-2 text-left font-mono text-[11px] leading-relaxed text-fg-secondary">
              {operateCopy.workers.emptyHint}
            </pre>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0 pt-0">
            <WorkersTable workers={workers} />
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}
