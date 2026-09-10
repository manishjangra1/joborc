'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pause, Play } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { JobsTable } from '@/features/jobs/jobs-table';
import { pageCopy } from '@/config/copy';
import { queuesApi, jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatNumber } from '@/lib/format';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { errorMessage, mapJob, mapQueue } from '@/lib/mappers';
import { Layers } from 'lucide-react';

export default function QueueDetailPage({
  params,
}: {
  params: Promise<{ queueName: string }>;
}) {
  const { queueName: rawName } = use(params);
  const queueName = decodeURIComponent(rawName);
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);
  const tenant = orgId && projectId ? { orgId, projectId } : null;
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const queueQuery = useQuery({
    queryKey: ['queue', orgId, projectId, queueName],
    queryFn: async () => {
      try {
        const raw = await queuesApi.get(queueName, tenant!);
        return mapQueue(raw);
      } catch (err) {
        // Fall back to list lookup if get-by-name is unavailable
        const list = await queuesApi.list(tenant!);
        const found = list.map(mapQueue).find((q) => q.name === queueName);
        if (!found) throw err;
        return found;
      }
    },
    enabled,
  });

  const jobsQuery = useQuery({
    queryKey: ['jobs', orgId, projectId, { queue: queueName, limit: 25 }],
    queryFn: async () => {
      const res = await jobsApi.list({
        orgId: orgId!,
        projectId: projectId!,
        queue: queueName,
        limit: 25,
      });
      return res.data.map(mapJob);
    },
    enabled,
  });

  const toggleMutation = useMutation({
    mutationFn: async (paused: boolean) => {
      if (!tenant) throw new Error('Project required');
      if (paused) await queuesApi.resume(queueName, tenant);
      else await queuesApi.pause(queueName, tenant);
    },
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['queue', orgId, projectId, queueName] });
      void queryClient.invalidateQueries({ queryKey: ['queues', orgId, projectId] });
    },
    onError: (err) => setActionError(errorMessage(err)),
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
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  if (queueQuery.isLoading) {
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

  if (queueQuery.isError || !queueQuery.data) {
    return (
      <EmptyState
        icon={<Layers className="h-8 w-8" />}
        title="Queue not found"
        description={errorMessage(queueQuery.error) || `No queue named “${queueName}”.`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void queueQuery.refetch()}>
              Retry
            </Button>
            <Link href="/app/queues" className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}>
              Back to queues
            </Link>
          </div>
        }
      />
    );
  }

  const queue = queueQuery.data;
  const jobs = jobsQuery.data ?? [];
  const failedInList = jobs.filter((j) => j.status === 'failed').length;
  const runningInList = jobs.filter((j) => j.status === 'running').length;

  return (
    <PageFrame
      title={queue.name}
      description={queue.description ?? pageCopy.queueDetail.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Queues', href: '/app/queues' },
        { label: queueName },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <StatusBadge status={queue.isPaused ? 'paused' : 'active'} />
          <Button
            variant={queue.isPaused ? 'accent' : 'secondary'}
            size="sm"
            onClick={() => toggleMutation.mutate(queue.isPaused)}
            disabled={toggleMutation.isPending}
            className="flex items-center gap-1.5"
          >
            {toggleMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : queue.isPaused ? (
              <Play className="h-3.5 w-3.5" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}
            <span>{queue.isPaused ? 'Resume' : 'Pause'}</span>
          </Button>
          <Link
            href="/app/jobs"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            All jobs
          </Link>
        </div>
      }
    >
      {actionError ? (
        <div className="mb-4 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
          {actionError}
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Concurrency" value={formatNumber(queue.concurrencyLimit)} />
        <MetricCard label="Jobs (list)" value={formatNumber(jobs.length)} />
        <MetricCard label="Running (list)" value={formatNumber(runningInList)} />
        <MetricCard
          label="Failed (list)"
          value={formatNumber(failedInList)}
          tone={failedInList > 0 ? 'danger' : 'default'}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Jobs in queue</CardTitle>
        </CardHeader>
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
            <JobsTable jobs={jobs} orgId={orgId!} projectId={projectId!} />
          )}
        </CardContent>
      </Card>
    </PageFrame>
  );
}
