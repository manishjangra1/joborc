'use client';

import { useQuery } from '@tanstack/react-query';
import { OverviewDashboard } from '@/features/overview/overview-dashboard';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { jobsApi, queuesApi, workersApi, schedulesApi, metricsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { useTenant } from '@/components/providers/tenant-provider';
import { ErrorState } from '@/components/ui/error-state';
import {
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
    queryKey: queryKeys.jobs.list(orgId!, projectId!, { limit: TABLE_CONFIG.overviewJobsLimit }),
    queryFn: async () => {
      const res = await jobsApi.list({
        orgId: orgId!,
        projectId: projectId!,
        limit: TABLE_CONFIG.overviewJobsLimit,
      });
      return res.data.map(mapJob);
    },
    enabled,
  });

  const queuesQuery = useQuery({
    queryKey: queryKeys.queues.all(orgId!, projectId!),
    queryFn: async () => {
      const list = await queuesApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapQueue);
    },
    enabled,
  });

  const workersQuery = useQuery({
    queryKey: queryKeys.workers.all(orgId!, projectId!),
    queryFn: async () => {
      const list = await workersApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapWorker);
    },
    enabled,
  });

  const schedulesQuery = useQuery({
    queryKey: queryKeys.schedules.all(orgId!, projectId!),
    queryFn: async () => {
      const list = await schedulesApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapSchedule);
    },
    enabled,
  });

  const metricsQuery = useQuery({
    queryKey: queryKeys.metrics.usage(orgId!, projectId!),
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
    return (
      <ErrorState error={firstError} onRetry={refetchAll} />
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
