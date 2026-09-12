'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { deadLetterApi, jobsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { errorMessage, mapDeadLetterJob } from '@/lib/mappers';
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
    queryKey: ['dead-letter', orgId, projectId],
    queryFn: async () => {
      const list = await deadLetterApi.list({
        orgId: orgId!,
        projectId: projectId!,
        limit: 100,
      });
      return list.map(mapDeadLetterJob);
    },
    enabled,
    refetchInterval: 5000,
  });

  const jobs = useMemo(() => dlqQuery.data ?? [], [dlqQuery.data]);

  // Mutations
  const replayMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.replay(jobId, tenant!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['dead-letter', orgId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['jobs', orgId, projectId] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (jobId: string) => jobsApi.cancel(jobId, tenant!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['dead-letter', orgId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['jobs', orgId, projectId] });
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
      void queryClient.invalidateQueries({ queryKey: ['dead-letter', orgId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['jobs', orgId, projectId] });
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
        tone: total > 0 ? 'danger' : 'default',
      },
      {
        label: 'Affected Queues',
        value: formatNumber(queuesCount),
        tone: queuesCount > 0 ? 'warning' : 'default',
      },
      {
        label: 'Max Retries Hit',
        value: formatNumber(maxRetryCount),
        hint: total > 0 ? `${Math.round((maxRetryCount / total) * 100)}% of failures` : undefined,
      },
      {
        label: 'DLQ Status',
        value: total === 0 ? 'Clean' : 'Poison Buffer',
        tone: total === 0 ? 'success' : 'danger',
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
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-0.5">
            <span>app</span>
            <span>/</span>
            <span className="text-fg-secondary">dead-letter</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {operateCopy.deadLetter.title}
          </h1>
          <p className="text-xs text-fg-muted">
            {operateCopy.deadLetter.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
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
        </div>
      </header>

      {/* Summary Metric Strip */}
      {dlqQuery.isLoading ? (
        <Skeleton className="h-16 w-full rounded-lg" />
      ) : (
        <MetricStrip metrics={metricItems} />
      )}

      {/* Unified Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border bg-surface p-2">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[280px]">
          {/* Search */}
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
                All queues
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
        </div>
      </div>

      {/* Dead Letter Content Layout */}
      {dlqQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : dlqQuery.isError ? (
        <div className="rounded-lg border border-danger/40 bg-danger/10 p-6 text-center text-xs">
          <p className="font-mono text-danger">{errorMessage(dlqQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void dlqQuery.refetch()}
            className="mt-3 font-mono"
          >
            Retry
          </Button>
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-8 w-8 text-success" />}
          title={operateCopy.deadLetter.emptyTitle}
          description={operateCopy.deadLetter.emptyDescription}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          <div className={cn('rounded-lg border border-border bg-surface transition-all', selectedJob ? 'lg:col-span-7' : 'lg:col-span-12')}>
            <DeadLetterTable
              jobs={filteredJobs}
              selectedJobId={selectedJob?.jobId}
              onSelectJob={(j) => setSelectedJob((prev) => (prev?.jobId === j.jobId ? null : j))}
              onReplayJob={(jobId) => replayMutation.mutate(jobId)}
              onCancelJob={(jobId) => cancelMutation.mutate(jobId)}
              busyJobId={busyJobId}
            />
          </div>

          {selectedJob && (
            <div className="lg:col-span-5 h-[450px]">
              <DeadLetterDetailPanel
                job={selectedJob}
                orgId={orgId!}
                projectId={projectId!}
                onClose={() => setSelectedJob(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
