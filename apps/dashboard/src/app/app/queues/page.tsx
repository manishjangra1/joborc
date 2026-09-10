'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, RefreshCw } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent } from '@/components/ui/card';
import { QueueCards } from '@/features/queues/queue-cards';
import { CreateQueueDialog } from '@/features/queues/create-queue-dialog';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { operateCopy } from '@/config/operate';
import { queuesApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { errorMessage, mapQueue } from '@/lib/mappers';

export default function QueuesPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);
  const [createOpen, setCreateOpen] = useState(false);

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
      title={operateCopy.queues.title}
      description={operateCopy.queues.description}
      breadcrumbs={[
        { label: operateCopy.common.home, href: '/app' },
        { label: operateCopy.queues.title },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void queuesQuery.refetch()}
            disabled={queuesQuery.isFetching}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${queuesQuery.isFetching ? 'animate-spin' : ''}`}
            />
            {operateCopy.common.refresh}
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {operateCopy.queues.create}
          </Button>
        </div>
      }
    >
      {queuesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : queuesQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium text-danger">{errorMessage(queuesQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void queuesQuery.refetch()}>
              {operateCopy.common.retry}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <QueueCards
          queues={queuesQuery.data ?? []}
          orgId={orgId!}
          projectId={projectId!}
          onCreate={() => setCreateOpen(true)}
        />
      )}

      <CreateQueueDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        orgId={orgId!}
        projectId={projectId!}
      />
    </PageFrame>
  );
}
