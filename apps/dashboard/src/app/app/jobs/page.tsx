'use client';

import { Suspense, useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent } from '@/components/ui/card';
import { JobsTable } from '@/features/jobs/jobs-table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { pageCopy } from '@/config/copy';
import { jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import type { JobStatus } from '@/types/models';
import { Button } from '@/components/ui/button';
import { errorMessage, mapJob } from '@/lib/mappers';
import { cn } from '@/lib/utils';

const STATUS_TABS: Array<{ label: string; value: JobStatus | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'Queued', value: 'queued' },
  { label: 'Running', value: 'running' },
  { label: 'Succeeded', value: 'succeeded' },
  { label: 'Failed', value: 'failed' },
  { label: 'Cancelled', value: 'cancelled' },
];

const VALID_STATUSES = new Set<JobStatus>([
  'queued',
  'running',
  'succeeded',
  'failed',
  'retrying',
  'cancelled',
]);

function JobsPageInner() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const statusParam = searchParams.get('status');
  const selectedStatus: JobStatus | undefined =
    statusParam && VALID_STATUSES.has(statusParam as JobStatus)
      ? (statusParam as JobStatus)
      : undefined;

  const setStatus = useCallback(
    (value: JobStatus | 'all') => {
      const next = new URLSearchParams(searchParams.toString());
      if (value === 'all') next.delete('status');
      else next.set('status', value);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname, router, searchParams],
  );

  const jobsQuery = useQuery({
    queryKey: ['jobs', orgId, projectId, { status: selectedStatus, limit: 50 }],
    queryFn: async () => {
      const res = await jobsApi.list({
        orgId: orgId!,
        projectId: projectId!,
        status: selectedStatus,
        limit: 50,
      });
      return res.data.map(mapJob);
    },
    enabled,
  });

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  return (
    <PageFrame
      title={pageCopy.jobs.title}
      description={pageCopy.jobs.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Jobs' },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void jobsQuery.refetch()}
          disabled={jobsQuery.isFetching}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${jobsQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
      filters={
        <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
          {STATUS_TABS.map((tab) => {
            const active =
              tab.value === 'all' ? selectedStatus === undefined : selectedStatus === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={cn(
                  'rounded-[var(--jobinn-radius-sm)] px-3 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'bg-fg text-surface shadow-sm'
                    : 'text-fg-secondary hover:bg-surface-elevated hover:text-fg',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      }
    >
      <Card>
        <CardContent className="p-0 pt-0">
          {jobsQuery.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : jobsQuery.isError ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-danger">{errorMessage(jobsQuery.error)}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void jobsQuery.refetch()}
                className="mt-3"
              >
                Retry
              </Button>
            </div>
          ) : (
            <JobsTable jobs={jobsQuery.data ?? []} />
          )}
        </CardContent>
      </Card>
    </PageFrame>
  );
}

export default function JobsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <JobsPageInner />
    </Suspense>
  );
}
