'use client';

import React, { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QueueHealthBadge } from '@/components/ui/status-badge';
import { JobsTable } from '@/features/jobs/jobs-table';
import { pageCopy } from '@/config/copy';
import { queuesApi, jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatNumber } from '@/lib/format';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Queue, Job, JobStatus, QueueHealth } from '@/types/models';
import { Loader2, Pause, Play } from 'lucide-react';

export default function QueueDetailPage({ params }: { params: Promise<{ queueName: string }> }) {
  const resolvedParams = use(params);
  const queueName = resolvedParams.queueName;
  const { activeOrg, activeProject } = useTenant();
  const [queue, setQueue] = useState<Queue | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!activeOrg?.id || !activeProject?.id) return;
    try {
      setIsLoading(true);
      setError(null);
      
      const [queuesRes, jobsRes] = await Promise.all([
        queuesApi.list({ orgId: activeOrg.id, projectId: activeProject.id }).catch(() => []),
        jobsApi.list({ orgId: activeOrg.id, projectId: activeProject.id, queue: queueName, limit: 25 }).catch(() => ({ items: [] })),
      ]);

      const items = Array.isArray(queuesRes) ? queuesRes : (queuesRes as any)?.items || [];
      const found = items.find((q: any) => (q.name || q.queueName) === queueName);

      if (found) {
        setQueue({
          name: found.name || found.queueName,
          health: (found.health || (found.isPaused || found.paused ? 'paused' : 'healthy')) as QueueHealth,
          depth: found.depth ?? found.waiting ?? 0,
          processing: found.processing ?? found.active ?? 0,
          delayed: found.delayed ?? 0,
          failed: found.failed ?? 0,
          retrying: found.retrying ?? 0,
          workersCount: found.workersCount ?? 0,
          avgRuntimeMs: found.avgRuntimeMs,
          throughputPerMin: found.throughputPerMin ?? found.ratePerMin ?? 0,
          paused: Boolean(found.isPaused ?? found.paused),
          description: found.description,
        });
      } else {
        // Fallback placeholder representation for newly queried queue
        setQueue({
          name: queueName,
          health: 'healthy',
          depth: 0,
          processing: 0,
          failed: 0,
          throughputPerMin: 0,
          paused: false,
        });
      }

      const jobItems = jobsRes?.items || (Array.isArray(jobsRes) ? jobsRes : []);
      setJobs(
        jobItems.map((j: any) => ({
          id: j.id || j.jobId,
          jobType: j.jobType || j.type || 'unknown',
          queue: j.queue || j.queueName || queueName,
          status: (j.status || 'queued').toLowerCase() as JobStatus,
          attempts: j.attempts ?? 1,
          maxAttempts: j.maxAttempts ?? 3,
          createdAt: j.createdAt || new Date().toISOString(),
          updatedAt: j.updatedAt || new Date().toISOString(),
          durationMs: j.durationMs,
          errorMessage: j.errorMessage,
          payload: j.payload,
          workerId: j.workerId,
        }))
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load queue details');
    } finally {
      setIsLoading(false);
    }
  }, [queueName, activeOrg?.id, activeProject?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleTogglePause = async () => {
    if (!activeOrg?.id || !activeProject?.id || !queue) return;
    try {
      setIsToggling(true);
      const tenant = { orgId: activeOrg.id, projectId: activeProject.id };
      if (queue.paused) {
        await queuesApi.resume(queueName, tenant);
      } else {
        await queuesApi.pause(queueName, tenant);
      }
      await fetchData();
    } catch (err: any) {
      alert(`Action failed: ${err?.message || 'Error'}`);
    } finally {
      setIsToggling(false);
    }
  };

  if (isLoading && !queue) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={queue?.name || queueName}
        description={queue?.description ?? pageCopy.queueDetail.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Queues', href: '/app/queues' },
          { label: queueName },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {queue && <QueueHealthBadge health={queue.health} />}
            <Button
              variant={queue?.paused ? 'accent' : 'secondary'}
              size="sm"
              onClick={handleTogglePause}
              disabled={isToggling}
              className="flex items-center gap-1.5"
            >
              {isToggling ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : queue?.paused ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
              <span>{queue?.paused ? 'Resume Queue' : 'Pause Queue'}</span>
            </Button>
            <Link
              href="/app/jobs"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
            >
              All Jobs
            </Link>
          </div>
        }
      />
      {error && (
        <div className="mb-4 rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      )}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Depth" value={formatNumber(queue?.depth ?? 0)} />
        <MetricCard label="Processing" value={formatNumber(queue?.processing ?? 0)} />
        <MetricCard
          label="Failed"
          value={formatNumber(queue?.failed ?? 0)}
          tone={queue?.failed ? 'danger' : 'default'}
        />
        <MetricCard
          label="Throughput"
          value={`${formatNumber(queue?.throughputPerMin ?? 0)}/min`}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Jobs in queue</CardTitle>
        </CardHeader>
        <CardContent>
          <JobsTable jobs={jobs} />
        </CardContent>
      </Card>
    </>
  );
}
