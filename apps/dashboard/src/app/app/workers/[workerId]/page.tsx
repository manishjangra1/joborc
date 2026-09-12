'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { PageFrame } from '@jobinn/ui';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { pageCopy } from '@/config/copy';
import { workersApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { errorMessage, mapWorker } from '@/lib/mappers';
import { cn } from '@/lib/utils';
import { Server } from 'lucide-react';

export default function WorkerDetailPage({
  params,
}: {
  params: Promise<{ workerId: string }>;
}) {
  const { workerId: rawId } = use(params);
  const workerId = decodeURIComponent(rawId);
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
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  if (workersQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (workersQuery.isError) {
    return (
      <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-8 text-center">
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
    );
  }

  const worker = (workersQuery.data ?? []).find((w) => w.id === workerId);

  if (!worker) {
    return (
      <EmptyState
        icon={<Server className="h-8 w-8" />}
        title="Worker not found"
        description={`No connected worker with ID ${workerId} in this project.`}
        action={
          <Link
            href="/app/workers"
            className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
          >
            Back to workers
          </Link>
        }
      />
    );
  }

  return (
    <PageFrame
      title={worker.id}
      description={pageCopy.workerDetail.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Workers', href: '/app/workers' },
        { label: worker.id },
      ]}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Active jobs" value={String(worker.activeJobCount)} />
        <MetricCard label="Version" value={worker.version ?? '—'} />
        <MetricCard
          label="Started"
          value={worker.startedAt ? formatRelativeTime(worker.startedAt) : '—'}
        />
        <MetricCard
          label="Last heartbeat"
          value={worker.lastHeartbeatAt ? formatRelativeTime(worker.lastHeartbeatAt) : '—'}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Bound queues</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {worker.queues.length > 0 ? (
              worker.queues.map((q) => (
                <Link
                  key={q}
                  href={`/app/queues?queue=${encodeURIComponent(q)}`}
                  className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated px-3 py-1 font-mono text-sm hover:border-border-strong"
                >
                  {q}
                </Link>
              ))
            ) : (
              <span className="text-xs text-fg-muted">No bound queues</span>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Presence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-fg-muted">Last claim</span>
              <span className="text-fg">
                {worker.lastClaimAt ? formatRelativeTime(worker.lastClaimAt) : '—'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-fg-muted">Project</span>
              <span className="font-mono text-xs text-fg">{worker.projectId || '—'}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageFrame>
  );
}
