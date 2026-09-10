'use client';

import { useQuery } from '@tanstack/react-query';
import { OverviewDashboard } from '@/features/overview/overview-dashboard';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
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
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (firstError) {
    const message =
      firstError instanceof ApiError
        ? firstError.userMessage
        : errorMessage(firstError);
    return (
      <Card>
        <CardContent className="space-y-3 py-10 text-center">
          <p className="text-sm font-medium text-danger">{message}</p>
          <Button variant="outline" size="sm" onClick={refetchAll}>
            Retry
          </Button>
        </CardContent>
      </Card>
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
