'use client';

import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent } from '@/components/ui/card';
import { WorkersTable } from '@/features/workers/workers-table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { pageCopy } from '@/config/copy';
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

  return (
    <PageFrame
      title={pageCopy.workers.title}
      description={pageCopy.workers.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Workers' },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void workersQuery.refetch()}
          disabled={workersQuery.isFetching}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${workersQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <Card>
        <CardContent className="p-0 pt-0">
          {workersQuery.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : workersQuery.isError ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-danger">{errorMessage(workersQuery.error)}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void workersQuery.refetch()}
                className="mt-3"
              >
                Retry
              </Button>
            </div>
          ) : (
            <WorkersTable workers={workersQuery.data ?? []} />
          )}
        </CardContent>
      </Card>
    </PageFrame>
  );
}
