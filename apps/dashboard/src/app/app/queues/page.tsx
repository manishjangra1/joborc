'use client';

import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { QueueCards } from '@/features/queues/queue-cards';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { pageCopy } from '@/config/copy';
import { queuesApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { errorMessage, mapQueue } from '@/lib/mappers';

export default function QueuesPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);

  const queuesQuery = useQuery({
    queryKey: ['queues', orgId, projectId],
    queryFn: async () => {
      const list = await queuesApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapQueue);
    },
    enabled,
  });

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  return (
    <PageFrame
      title={pageCopy.queues.title}
      description={pageCopy.queues.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Queues' },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void queuesQuery.refetch()}
          disabled={queuesQuery.isFetching}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${queuesQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      {queuesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : queuesQuery.isError ? (
        <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-8 text-center">
          <p className="text-sm font-medium text-danger">{errorMessage(queuesQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void queuesQuery.refetch()}
            className="mt-3"
          >
            Retry
          </Button>
        </div>
      ) : (
        <QueueCards
          queues={queuesQuery.data ?? []}
          orgId={orgId!}
          projectId={projectId!}
        />
      )}
    </PageFrame>
  );
}
