'use client';

import { Suspense, useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ListTodo, RefreshCw } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent } from '@/components/ui/card';
import { JobsTable } from '@/features/jobs/jobs-table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { operateCopy } from '@/config/operate';
import { jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import type { JobStatus } from '@/types/models';
import { Button } from '@/components/ui/button';
import { errorMessage, mapJob } from '@/lib/mappers';
import { cn } from '@/lib/utils';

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

  const jobs = jobsQuery.data ?? [];

  return (
    <PageFrame
      title={operateCopy.jobs.title}
      description={operateCopy.jobs.description}
      breadcrumbs={[
        { label: operateCopy.common.home, href: '/app' },
        { label: operateCopy.jobs.title },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void jobsQuery.refetch()}
          disabled={jobsQuery.isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${jobsQuery.isFetching ? 'animate-spin' : ''}`} />
          {operateCopy.common.refresh}
        </Button>
      }
      filters={
        <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
          {operateCopy.jobs.tabs.map((tab) => {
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
                    ? 'bg-fg text-surface'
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
      {jobsQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-2 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      ) : jobsQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium text-danger">{errorMessage(jobsQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void jobsQuery.refetch()}>
              {operateCopy.common.retry}
            </Button>
          </CardContent>
        </Card>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-8 w-8" />}
          title={operateCopy.jobs.emptyTitle}
          description={operateCopy.jobs.emptyDescription}
        />
      ) : (
        <Card>
          <CardContent className="p-0 pt-0">
            <JobsTable jobs={jobs} />
          </CardContent>
        </Card>
      )}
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
