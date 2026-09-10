'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { JobsTable } from '@/features/jobs/jobs-table';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { pageCopy } from '@/config/copy';
import { jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import type { Job, JobStatus } from '@/types/models';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const STATUS_TABS: Array<{ label: string; value?: JobStatus }> = [
  { label: 'All' },
  { label: 'Queued', value: 'queued' },
  { label: 'Running', value: 'running' },
  { label: 'Succeeded', value: 'succeeded' },
  { label: 'Failed', value: 'failed' },
  { label: 'Cancelled', value: 'cancelled' },
];

export default function JobsPage() {
  const { activeOrg, activeProject, projects, isLoading: tenantLoading } = useTenant();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<JobStatus | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    if (!activeOrg?.id) {
      setJobs([]);
      return;
    }

    const targetProjectIds = activeProject ? [activeProject.id] : projects.map((p) => p.id);
    if (targetProjectIds.length === 0) {
      setJobs([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const fetchPromises = targetProjectIds.map((projectId) =>
        jobsApi.list({
          orgId: activeOrg.id,
          projectId,
          status: selectedStatus,
          limit: 50,
        }).catch(() => ({ items: [] }))
      );

      const results = await Promise.all(fetchPromises);
      const allItems = results.flatMap((res) => res?.items || (Array.isArray(res) ? res : []));

      const mappedJobs: Job[] = allItems.map((j: any) => ({
        id: j.id || j.jobId,
        jobType: j.jobType || j.type || 'unknown',
        queue: j.queue || j.queueName || 'default',
        status: (j.status || 'queued').toLowerCase() as JobStatus,
        attempts: j.attempts ?? j.attemptCount ?? 1,
        maxAttempts: j.maxAttempts ?? 3,
        createdAt: j.createdAt || new Date().toISOString(),
        updatedAt: j.updatedAt || j.lastUpdatedAt || new Date().toISOString(),
        durationMs: j.durationMs,
        errorMessage: j.errorMessage || j.lastError,
        payload: j.payload,
        workerId: j.workerId,
      }));
      setJobs(mappedJobs);
    } catch (err: any) {
      setError(err?.message || 'Failed to load jobs from API');
    } finally {
      setIsLoading(false);
    }
  }, [activeOrg?.id, activeProject, projects, selectedStatus]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!activeOrg) {
    return <NoOrganizationState />;
  }

  return (
    <>
      <PageHeader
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
            onClick={fetchJobs}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      />

      {/* Filter Tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-border pb-3">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => setSelectedStatus(tab.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedStatus === tab.value
                ? 'bg-fg text-surface shadow-sm'
                : 'text-fg-secondary hover:bg-surface-elevated hover:text-fg'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0 pt-0">
          {isLoading && jobs.length === 0 ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-danger">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchJobs} className="mt-3">
                Try again
              </Button>
            </div>
          ) : (
            <JobsTable jobs={jobs} />
          )}
        </CardContent>
      </Card>
    </>
  );
}
