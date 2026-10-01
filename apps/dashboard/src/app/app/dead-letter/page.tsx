'use client';

import * as React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertOctagon, CheckCircle2, RefreshCw, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { DeadLetterTable } from '@/features/dead-letter/dead-letter-table';
import { DeadLetterDetailPanel } from '@/features/dead-letter/dead-letter-detail-panel';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { operateCopy } from '@/config/operate';
import { TABLE_CONFIG } from '@/config/table';
import { deadLetterApi, jobsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { useTenant } from '@/components/providers/tenant-provider';
import { mapDeadLetterJob } from '@/lib/mappers';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DeadLetterJob } from '@/types/models';

export default function DeadLetterPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);
  const tenant = orgId && projectId ? { orgId, projectId } : null;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedQueue, setSelectedQueue] = useState<string>('all');
  const [selectedJob, setSelectedJob] = useState<DeadLetterJob | null>(null);

  const dlqQuery = useQuery({
    queryKey: queryKeys.deadLetter.all(orgId!, projectId!),
    queryFn: async () => {
      const list = await deadLetterApi.list({
        orgId: orgId!,
        projectId: projectId!,
        limit: TABLE_CONFIG.deadLetterPageSize,
      });
      return list.map(mapDeadLetterJob);
    },
    enabled,
    refetchInterval: TABLE_CONFIG.deadLetterRefetchMs,
  });

  const jobs = useMemo(() => dlqQuery.data ?? [], [dlqQuery.data]);

  // Close panel on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedJob) {
        setSelectedJob(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedJob]);

  // Mutations
  const replayMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.replay(jobId, tenant!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.deadLetter.all(orgId!, projectId!) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId!, projectId!) });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.cancel(jobId, tenant!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.deadLetter.all(orgId!, projectId!) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId!, projectId!) });
      if (selectedJob?.jobId === cancelMutation.variables) {
        setSelectedJob(null);
      }
    },
  });

  // Replay All mutation
  const replayAllMutation = useMutation({
    mutationFn: async () => {
      if (!tenant) return;
      await Promise.all(jobs.map((j) => jobsApi.replay(j.jobId, tenant)));
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.deadLetter.all(orgId!, projectId!) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId!, projectId!) });
    },
  });

  // Unique queues list
  const uniqueQueues = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => {
      if (j.queueId) set.add(j.queueId);
    });
    return Array.from(set).sort();
  }, [jobs]);

  // Filtered dead letter jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (selectedQueue !== 'all' && j.queueId !== selectedQueue) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        j.jobId.toLowerCase().includes(q) ||
        (j.jobType || '').toLowerCase().includes(q) ||
        (j.queueId || '').toLowerCase().includes(q) ||
        (j.reasonCode || '').toLowerCase().includes(q) ||
        (j.reasonDetail || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, selectedQueue, searchQuery]);

  // Metric Strip summary items
  const metricItems = useMemo<MetricItem[]>(() => {
    const total = jobs.length;
    const queuesCount = uniqueQueues.length;
    const maxRetryCount = jobs.filter((j) => (j.attemptCount || 0) >= 3).length;

    return [
      {
        label: 'Dead Letter Jobs',
        value: formatNumber(total),
      },
      {
        label: 'Affected Queues',
        value: formatNumber(queuesCount),
      },
      {
        label: 'Max Retries Hit',
        value: formatNumber(maxRetryCount),
        hint: total > 0 ? `${Math.round((maxRetryCount / total) * 100)}% of failures` : undefined,
      },
      {
        label: 'DLQ Status',
        value: total === 0 ? 'Clean' : 'Poison Buffer',
      },
    ];
  }, [jobs, uniqueQueues]);

  const busyJobId =
    replayMutation.isPending
      ? replayMutation.variables
      : cancelMutation.isPending
        ? cancelMutation.variables
        : undefined;

  if (tenantLoading) {
    return (
      <div className="h-[calc(100vh-var(--joborc-topbar-height)-3rem)] flex flex-col space-y-4 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
        <Skeleton className="h-16 w-full shrink-0 rounded-lg" />
        <Skeleton className="h-10 w-full shrink-0 rounded-md" />
        <Skeleton className="flex-1 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  return (
    <div className="flex items-stretch gap-5 w-full h-[calc(100vh-var(--joborc-topbar-height)-3rem)] overflow-hidden">
      {/* Left Column: Page Header, Metric Strip, Filter Bar, and Dead Letter Table */}
      <div className="min-w-0 flex-1 h-full flex flex-col space-y-3">
        <div className="shrink-0">
          <PageHeader
            title={operateCopy.deadLetter.title}
            description={operateCopy.deadLetter.description}
            actions={
              <>
                {jobs.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => replayAllMutation.mutate()}
                    disabled={replayAllMutation.isPending}
                    className="h-8 gap-1.5 px-2.5 text-xs font-mono"
                  >
                    <RotateCcw className={cn('h-3 w-3', replayAllMutation.isPending && 'animate-spin text-brand')} />
                    <span>{replayAllMutation.isPending ? 'Replaying all…' : 'Replay all'}</span>
                  </Button>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void dlqQuery.refetch()}
                  disabled={dlqQuery.isFetching}
                  className="h-8 gap-1.5 px-2.5 text-xs font-mono"
                >
                  <RefreshCw
                    className={cn('h-3 w-3', dlqQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted')}
                  />
                  <span>{dlqQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
                </Button>
              </>
            }
          />
        </div>

        {/* Summary Metric Strip */}
        <div className="shrink-0">
          {dlqQuery.isLoading ? (
            <Skeleton className="h-16 w-full rounded-lg" />
          ) : (
            <MetricStrip metrics={metricItems} />
          )}
        </div>

        <div className="shrink-0">
          <FilterBar>
            <div className="relative flex-1 min-w-[180px] max-w-sm">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dead jobs by ID, queue, reason…"
                className={cn(
                  controlSurfaceClass,
                  'h-8 w-full pl-8 pr-3 text-xs text-fg placeholder:text-fg-muted font-mono',
                )}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Queue Filter */}
            {uniqueQueues.length > 0 && (
              <div className="inline-flex rounded-md border border-border bg-surface-elevated p-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedQueue('all')}
                  className={cn(
                    'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                    selectedQueue === 'all'
                      ? 'bg-surface text-fg font-semibold shadow-xs'
                      : 'text-fg-muted hover:text-fg',
                  )}
                >
                  {operateCopy.jobs.queueFilterAll}
                </button>
                {uniqueQueues.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSelectedQueue(q)}
                    className={cn(
                      'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                      selectedQueue === q
                        ? 'bg-surface text-fg font-semibold shadow-xs'
                        : 'text-fg-muted hover:text-fg',
                    )}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </FilterBar>
        </div>

        {/* Master Pane: Dead Letter Table */}
        <section className="flex-1 min-h-0 rounded-lg border border-border bg-surface overflow-hidden flex flex-col">
          {dlqQuery.isLoading ? (
            <div className="space-y-2 p-4 flex-1 overflow-hidden">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : dlqQuery.isError ? (
            <ErrorState error={dlqQuery.error} onRetry={() => void dlqQuery.refetch()} compact className="m-4" />
          ) : filteredJobs.length === 0 ? (
            <div className="p-8 text-center flex-1 flex items-center justify-center">
              <EmptyState
                embedded
                icon={<CheckCircle2 className="h-8 w-8 text-fg-muted" />}
                title={operateCopy.deadLetter.emptyTitle}
                description={operateCopy.deadLetter.emptyDescription}
              />
            </div>
          ) : (
            <DeadLetterTable
              jobs={filteredJobs}
              selectedJobId={selectedJob?.jobId}
              onSelectJob={(j) => setSelectedJob((prev) => (prev?.jobId === j.jobId ? null : j))}
              onReplayJob={(jobId) => replayMutation.mutate(jobId)}
              onCancelJob={(jobId) => cancelMutation.mutate(jobId)}
              busyJobId={busyJobId}
            />
          )}
        </section>
      </div>

      {/* Right Column: Detail Pane starting from top, fitted to container height */}
      <AnimatePresence>
        {selectedJob ? (
          <motion.aside
            key="dead-letter-detail-panel"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 h-full w-[420px] xl:w-[480px] 2xl:w-[520px] max-w-[520px] overflow-hidden"
          >
            <div className="w-full h-full">
              <DeadLetterDetailPanel
                job={selectedJob}
                orgId={orgId!}
                projectId={projectId!}
                onClose={() => setSelectedJob(null)}
              />
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
