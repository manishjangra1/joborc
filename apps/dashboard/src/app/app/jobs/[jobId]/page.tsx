'use client';

import React, { useEffect, useState, useCallback, use } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { JobDetailView } from '@/features/jobs/job-detail-view';
import { pageCopy } from '@/config/copy';
import { jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { truncateId } from '@/lib/format';
import type { Job, JobAttempt, JobStatus } from '@/types/models';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function JobDetailPage({ params }: { params: Promise<{ jobId: string }> }) {
  const resolvedParams = use(params);
  const jobId = resolvedParams.jobId;
  const { activeOrg, activeProject, projects } = useTenant();
  const [job, setJob] = useState<Job | null>(null);
  const [attempts, setAttempts] = useState<JobAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJob = useCallback(async () => {
    if (!activeOrg?.id) {
      setError('Select an organization to view this job.');
      setIsLoading(false);
      return;
    }

    const projectIds = activeProject?.id
      ? [activeProject.id]
      : projects.map((p) => p.id);

    if (projectIds.length === 0) {
      setError('No projects available to look up this job.');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      let data: any = null;
      let resolvedProjectId: string | undefined;

      for (const projectId of projectIds) {
        try {
          data = await jobsApi.get(jobId, { orgId: activeOrg.id, projectId });
          resolvedProjectId = projectId;
          break;
        } catch {
          // Try next project when in All Projects mode
        }
      }

      if (!data) {
        setJob(null);
        setError(`No job with ID ${jobId} was found.`);
        return;
      }

      const mapped: Job = {
        id: data.id || data.jobId,
        jobType: data.jobType || data.type || 'unknown',
        queue: data.queue || data.queueName || 'default',
        status: (data.status || 'queued').toLowerCase() as JobStatus,
        attempts: data.attempts ?? data.attemptCount ?? 1,
        maxAttempts: data.maxAttempts ?? 3,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
        durationMs: data.durationMs,
        errorMessage: data.errorMessage || data.lastError || data.lastErrorMessage,
        payload: data.payload,
        workerId: data.workerId || data.lockedByWorkerId,
        projectId: data.projectId || resolvedProjectId,
      };
      setJob(mapped);
      const rawAttempts: any[] = Array.isArray(data.attemptsList)
        ? data.attemptsList
        : Array.isArray(data.attemptsHistory)
          ? data.attemptsHistory
          : [];
      setAttempts(
        rawAttempts.map((a: any, index: number) => ({
          id: a.id || `att_${index}`,
          attempt: a.attempt || index + 1,
          status: (a.status || 'succeeded').toLowerCase() as JobStatus,
          startedAt: a.startedAt || mapped.createdAt,
          finishedAt: a.finishedAt,
          durationMs: a.durationMs,
          errorMessage: a.errorMessage,
          workerId: a.workerId,
        }))
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load job details');
    } finally {
      setIsLoading(false);
    }
  }, [jobId, activeOrg?.id, activeProject?.id, projects]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="rounded-xl border border-border bg-surface p-12 text-center">
        <h2 className="text-lg font-semibold text-fg">Job Not Found</h2>
        <p className="mt-1 text-sm text-fg-muted">{error || `No job with ID ${jobId} was found.`}</p>
        <div className="mt-4 flex justify-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchJob}>
            Retry
          </Button>
          <Link
            href="/app/jobs"
            className="inline-flex h-9 items-center justify-center rounded-md bg-fg px-3 text-xs font-medium text-surface transition-colors hover:opacity-90"
          >
            Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={job.jobType}
        description={pageCopy.jobDetail.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Jobs', href: '/app/jobs' },
          { label: truncateId(job.id) },
        ]}
      />
      <JobDetailView job={job} attempts={attempts} onRefresh={fetchJob} />
    </>
  );
}
