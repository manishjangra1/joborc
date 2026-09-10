'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { PageFrame } from '@jobinn/ui';
import { JobDetailView } from '@/features/jobs/job-detail-view';
import { pageCopy } from '@/config/copy';
import { jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { truncateId } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { errorMessage, mapJob } from '@/lib/mappers';
import { cn } from '@/lib/utils';
import { ListTodo } from 'lucide-react';

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId: rawId } = use(params);
  const jobId = decodeURIComponent(rawId);
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);

  const jobQuery = useQuery({
    queryKey: ['job', orgId, projectId, jobId],
    queryFn: async () => {
      const raw = await jobsApi.get(jobId, { orgId: orgId!, projectId: projectId! });
      return mapJob(raw);
    },
    enabled,
  });

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  if (jobQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (jobQuery.isError || !jobQuery.data) {
    return (
      <EmptyState
        icon={<ListTodo className="h-8 w-8" />}
        title="Job not found"
        description={errorMessage(jobQuery.error) || `No job with ID ${jobId}.`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void jobQuery.refetch()}>
              Retry
            </Button>
            <Link href="/app/jobs" className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}>
              Back to jobs
            </Link>
          </div>
        }
      />
    );
  }

  const job = jobQuery.data;

  return (
    <PageFrame
      title={job.jobType}
      description={pageCopy.jobDetail.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Jobs', href: '/app/jobs' },
        { label: truncateId(job.id) },
      ]}
    >
      <JobDetailView
        job={job}
        orgId={orgId!}
        projectId={projectId!}
        onRefresh={() => void jobQuery.refetch()}
      />
    </PageFrame>
  );
}
