'use client';

import { useQuery } from '@tanstack/react-query';
import { OverviewDashboard } from '@/features/overview/overview-dashboard';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { jobsApi, queuesApi, workersApi, schedulesApi, metricsApi, ApiError } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import {
  errorMessage,
  mapJob,
  mapMetricsUsage,
  mapQueue,
  mapSchedule,
  mapWorker,
} from '@/lib/mappers';

export default function OverviewPage() {
  const { activeOrg, activeProject, organizations, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);

  const jobsQuery = useQuery({
    queryKey: ['jobs', orgId, projectId, { limit: 30 }],
    queryFn: async () => {
      const res = await jobsApi.list({ orgId: orgId!, projectId: projectId!, limit: 30 });
      return res.data.map(mapJob);
    },
    enabled,
  });

  const queuesQuery = useQuery({
    queryKey: ['queues', orgId, projectId],
    queryFn: async () => {
      const list = await queuesApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapQueue);
    },
    enabled,
  });

  const workersQuery = useQuery({
    queryKey: ['workers', orgId, projectId],
    queryFn: async () => {
      const list = await workersApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapWorker);
    },
    enabled,
  });

  const schedulesQuery = useQuery({
    queryKey: ['schedules', orgId, projectId],
    queryFn: async () => {
      const list = await schedulesApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapSchedule);
    },
    enabled,
  });

  const metricsQuery = useQuery({
    queryKey: ['metrics-usage', orgId, projectId],
    queryFn: async () => {
      const raw = await metricsApi.getOverview({ orgId: orgId!, projectId: projectId! });
      return mapMetricsUsage(raw);
    },
    enabled,
  });

  if (tenantLoading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-border/80">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-6 w-36" />
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Skeleton className="h-64 rounded-lg lg:col-span-8" />
          <Skeleton className="h-64 rounded-lg lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (!activeOrg || organizations.length === 0) {
    return <NoOrganizationState />;
  }

  if (!activeProject) {
    return <SelectProjectState />;
  }

  const queries = [jobsQuery, queuesQuery, workersQuery, schedulesQuery, metricsQuery];
  const isLoading = queries.some((q) => q.isLoading);
  const firstError = queries.find((q) => q.isError)?.error;
  const refetchAll = () => {
    void jobsQuery.refetch();
    void queuesQuery.refetch();
    void workersQuery.refetch();
    void schedulesQuery.refetch();
    void metricsQuery.refetch();
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-border/80">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-6 w-36" />
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Skeleton className="h-64 rounded-lg lg:col-span-8" />
          <Skeleton className="h-64 rounded-lg lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (firstError) {
    const message =
      firstError instanceof ApiError
        ? firstError.userMessage
        : errorMessage(firstError);
    return (
      <div className="rounded-lg border border-danger/30 bg-danger/5 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-danger">{message}</p>
        <Button variant="outline" size="sm" onClick={refetchAll}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <OverviewDashboard
      jobs={jobsQuery.data ?? []}
      queues={queuesQuery.data ?? []}
      workers={workersQuery.data ?? []}
      schedules={schedulesQuery.data ?? []}
      metrics={metricsQuery.data ?? null}
      isRefreshing={queries.some((q) => q.isFetching)}
      onRefresh={refetchAll}
    />
  );
}
