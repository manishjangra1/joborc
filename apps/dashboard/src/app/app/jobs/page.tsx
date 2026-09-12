'use client';

import * as React from 'react';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { ListTodo, Plus, RefreshCw, Search, X } from 'lucide-react';
import { JobsTable } from '@/features/jobs/jobs-table';
import { EnqueueJobDialog } from '@/features/jobs/enqueue-job-dialog';
import { JobDetailPanel } from '@/features/jobs/job-detail-panel';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Select, type SelectOption } from '@/components/ui/select';
import { operateCopy } from '@/config/operate';
import { jobsApi, queuesApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import type { JobStatus } from '@/types/models';
import { errorMessage, mapJob, mapQueue } from '@/lib/mappers';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: SelectOption[] = [
  { label: 'All statuses', value: 'all' },
  { label: 'Queued', value: 'queued' },
  { label: 'Running', value: 'running' },
  { label: 'Succeeded', value: 'succeeded' },
  { label: 'Failed', value: 'failed' },
  { label: 'Retrying', value: 'retrying' },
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
  const [enqueueOpen, setEnqueueOpen] = useState(false);

  // Local state for selected job ID to enable instantaneous transitions without router re-renders
  const [selectedJobId, setSelectedJobId] = useState<string | null>(
    () => searchParams.get('jobId') || null,
  );

  // Synchronize URL search params when selectedJobId changes (outside render phase)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const currentParam = url.searchParams.get('jobId') || null;
    if (currentParam !== selectedJobId) {
      if (selectedJobId) {
        url.searchParams.set('jobId', selectedJobId);
      } else {
        url.searchParams.delete('jobId');
      }
      window.history.replaceState(null, '', url.toString());
    }
  }, [selectedJobId]);

  // Sync with browser back/forward history navigation
  useEffect(() => {
    const handlePopState = () => {
      const url = new URL(window.location.href);
      setSelectedJobId(url.searchParams.get('jobId') || null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const statusParam = searchParams.get('status');
  const selectedStatus: JobStatus | undefined =
    statusParam && VALID_STATUSES.has(statusParam as JobStatus)
      ? (statusParam as JobStatus)
      : undefined;

  const queueFilter = searchParams.get('queue')?.trim() || undefined;
  const searchQuery = searchParams.get('search')?.trim() || '';

  const updateFilters = useCallback(
    (updates: {
      status?: JobStatus | 'all' | null;
      queue?: string | null;
      search?: string | null;
    }) => {
      const next = new URLSearchParams(searchParams.toString());

      if (updates.status !== undefined) {
        if (!updates.status || updates.status === 'all') next.delete('status');
        else next.set('status', updates.status);
      }

      if (updates.queue !== undefined) {
        const trimmed = updates.queue?.trim();
        if (!trimmed || trimmed === 'all') next.delete('queue');
        else next.set('queue', trimmed);
      }

      if (updates.search !== undefined) {
        const trimmed = updates.search?.trim();
        if (!trimmed) next.delete('search');
        else next.set('search', trimmed);
      }

      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname, router, searchParams],
  );

  const handleToggleJob = useCallback((id: string) => {
    setSelectedJobId((prev) => (prev === id ? null : id));
  }, []);

  const handleCloseJob = useCallback(() => {
    setSelectedJobId(null);
  }, []);

  const clearAllFilters = useCallback(() => {
    setSelectedJobId(null);
    router.replace(pathname);
  }, [pathname, router]);

  // Fetch queues to populate the data-driven queue filter dropdown
  const queuesQuery = useQuery({
    queryKey: ['queues', orgId, projectId],
    queryFn: async () => {
      const list = await queuesApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapQueue);
    },
    enabled,
  });

  const jobsQuery = useQuery({
    queryKey: ['jobs', orgId, projectId, { status: selectedStatus, queue: queueFilter, limit: 50 }],
    queryFn: async () => {
      const res = await jobsApi.list({
        orgId: orgId!,
        projectId: projectId!,
        status: selectedStatus,
        queue: queueFilter,
        limit: 50,
      });
      return res.data.map(mapJob);
    },
    enabled,
  });

  const queueOptions: SelectOption[] = useMemo(() => {
    const defaultOpt: SelectOption = { label: 'All queues', value: 'all' };
    const list = (queuesQuery.data ?? []).map((q) => ({
      label: q.name,
      value: q.name,
    }));
    return [defaultOpt, ...list];
  }, [queuesQuery.data]);

  // Filter jobs by search term (jobType or ID)
  const filteredJobs = useMemo(() => {
    const rawJobs = jobsQuery.data ?? [];
    if (!searchQuery) return rawJobs;
    const q = searchQuery.toLowerCase();
    return rawJobs.filter(
      (job) =>
        job.jobType.toLowerCase().includes(q) ||
        job.id.toLowerCase().includes(q) ||
        job.queue.toLowerCase().includes(q),
    );
  }, [jobsQuery.data, searchQuery]);

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  const hasActiveFilters = Boolean(selectedStatus || queueFilter || searchQuery);

  return (
    <div className="space-y-4">
      {/* Compact Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-1">
            <span>app</span>
            <span>/</span>
            <span className="text-fg-secondary">jobs</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {operateCopy.jobs.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void jobsQuery.refetch()}
            disabled={jobsQuery.isFetching}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={`h-3 w-3 ${jobsQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted'}`}
            />
            <span>{jobsQuery.isFetching ? 'Syncing...' : operateCopy.common.refresh}</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setEnqueueOpen(true)}
            className="h-8 gap-1.5 px-3 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{operateCopy.jobs.enqueue}</span>
          </Button>
        </div>
      </header>

      {/* Unified Compact Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border bg-surface p-2">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[280px]">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => updateFilters({ search: e.target.value })}
              placeholder="Search by job type, ID, or queue…"
              className={cn(
                controlSurfaceClass,
                'h-8 w-full pl-8 pr-3 text-xs text-fg placeholder:text-fg-muted font-mono',
              )}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => updateFilters({ search: '' })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          {/* Standardized Custom Status Dropdown */}
          <Select
            size="sm"
            options={STATUS_OPTIONS}
            value={selectedStatus ?? 'all'}
            onValueChange={(val) =>
              updateFilters({ status: val as JobStatus | 'all' })
            }
            className="w-36"
            aria-label="Filter by job status"
          />

          {/* Standardized Custom Queue Dropdown */}
          <Select
            size="sm"
            options={queueOptions}
            value={queueFilter ?? 'all'}
            onValueChange={(val) => updateFilters({ queue: val })}
            className="w-36"
            aria-label="Filter by queue"
          />
        </div>

        {/* Clear Filters button */}
        {hasActiveFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="h-8 gap-1 px-2 text-xs text-fg-secondary hover:text-fg"
          >
            <X className="h-3 w-3" />
            <span>Reset filters</span>
          </Button>
        ) : null}
      </div>

      {/* Split Master-Detail Layout */}
      <div className="flex flex-col lg:flex-row items-start gap-4 w-full">
        {/* Master Pane: Jobs Table (left edge stays stationary, shrinks from right) */}
        <div className="min-w-0 flex-1 w-full">
          <section className="rounded-lg border border-border bg-surface overflow-hidden">
            {jobsQuery.isLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : jobsQuery.isError ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm font-medium text-danger">
                  {errorMessage(jobsQuery.error)}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void jobsQuery.refetch()}
                  className="h-8 text-xs font-mono"
                >
                  {operateCopy.common.retry}
                </Button>
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="p-8 text-center">
                <EmptyState
                  embedded
                  icon={<ListTodo className="h-7 w-7 text-fg-muted" />}
                  title={
                    hasActiveFilters
                      ? 'No jobs match your filters'
                      : operateCopy.jobs.emptyTitle
                  }
                  description={
                    hasActiveFilters
                      ? 'Try broadening your search or resetting active filters.'
                      : operateCopy.jobs.emptyDescription
                  }
                  action={
                    hasActiveFilters ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearAllFilters}
                        className="h-8 text-xs font-mono"
                      >
                        Reset filters
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setEnqueueOpen(true)}
                        className="h-8 text-xs font-medium"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{operateCopy.jobs.enqueue}</span>
                      </Button>
                    )
                  }
                />
              </div>
            ) : (
              <JobsTable
                jobs={filteredJobs}
                orgId={orgId!}
                projectId={projectId!}
                onSelectJob={handleToggleJob}
                selectedJobId={selectedJobId}
                showActions
              />
            )}
          </section>
        </div>

        {/* Detail Pane: Smooth slide in and width expansion strictly from right side */}
        <AnimatePresence>
          {selectedJobId ? (
            <motion.aside
              key="job-detail-panel"
              initial={{ width: 0, opacity: 0, x: 32 }}
              animate={{ width: 'auto', opacity: 1, x: 0 }}
              exit={{ width: 0, opacity: 0, x: 32 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="shrink-0 overflow-hidden sticky top-[calc(var(--jobinn-topbar-height,3.5rem)+1rem)] w-full lg:w-auto"
            >
              <div className="w-full lg:w-[480px] xl:w-[540px] 2xl:w-[580px]">
                <JobDetailPanel
                  jobId={selectedJobId}
                  onClose={handleCloseJob}
                  orgId={orgId!}
                  projectId={projectId!}
                />
              </div>
            </motion.aside>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Enqueue Job Modal */}
      <EnqueueJobDialog
        open={enqueueOpen}
        onClose={() => setEnqueueOpen(false)}
        orgId={orgId!}
        projectId={projectId!}
        defaultQueue={queueFilter || 'default'}
      />
    </div>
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
