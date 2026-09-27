'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Cpu, RefreshCw, Search, Server, X } from 'lucide-react';
import { WorkersTable } from '@/features/workers/workers-table';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { operateCopy } from '@/config/operate';
import { TABLE_CONFIG } from '@/config/table';
import { workersApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { useTenant } from '@/components/providers/tenant-provider';
import { mapWorker } from '@/lib/mappers';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Worker } from '@/types/models';

export default function WorkersPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'busy' | 'idle'>('all');

  const workersQuery = useQuery({
    queryKey: queryKeys.workers.all(orgId!, projectId!),
    queryFn: async () => {
      const list = await workersApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapWorker);
    },
    enabled,
    refetchInterval: TABLE_CONFIG.workersRefetchMs,
  });

  const workers = useMemo(() => workersQuery.data ?? [], [workersQuery.data]);

  // Filtered workers
  const filteredWorkers = useMemo(() => {
    return workers.filter((w) => {
      if (statusFilter === 'busy' && w.activeJobCount === 0) return false;
      if (statusFilter === 'idle' && w.activeJobCount > 0) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        w.id.toLowerCase().includes(q) ||
        (w.version || '').toLowerCase().includes(q) ||
        w.queues.some((queueName) => queueName.toLowerCase().includes(q))
      );
    });
  }, [workers, statusFilter, searchQuery]);

  // Metric Strip summary items
  const metricItems = useMemo<MetricItem[]>(() => {
    const totalWorkers = workers.length;
    const totalActiveJobs = workers.reduce((acc, w) => acc + (w.activeJobCount || 0), 0);
    const busyWorkers = workers.filter((w) => w.activeJobCount > 0).length;
    const idleWorkers = totalWorkers - busyWorkers;

    return [
      {
        label: 'Total Workers',
        value: formatNumber(totalWorkers),
        tone: totalWorkers > 0 ? 'brand' : 'default',
      },
      {
        label: 'Active Executions',
        value: formatNumber(totalActiveJobs),
        tone: totalActiveJobs > 0 ? 'brand' : 'default',
        hint: totalWorkers > 0 ? `${(totalActiveJobs / totalWorkers).toFixed(1)} / worker` : undefined,
      },
      {
        label: 'Busy Workers',
        value: formatNumber(busyWorkers),
        tone: busyWorkers > 0 ? 'success' : 'default',
      },
      {
        label: 'Idle Capacity',
        value: formatNumber(idleWorkers),
        tone: 'default',
      },
    ];
  }, [workers]);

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
      <PageHeader
        title={operateCopy.workers.title}
        description={operateCopy.workers.description}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void workersQuery.refetch()}
            disabled={workersQuery.isFetching}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={cn('h-3 w-3', workersQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted')}
            />
            <span>{workersQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
          </Button>
        }
      />

      {/* Summary Metric Strip */}
      {workersQuery.isLoading ? (
        <Skeleton className="h-16 w-full rounded-lg" />
      ) : (
        <MetricStrip metrics={metricItems} />
      )}

      <FilterBar>
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search workers by ID, queue, version…"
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

          {/* Status Filter */}
          <div className="inline-flex rounded-md border border-border bg-surface-elevated p-0.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'all'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              All ({workers.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('busy')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'busy'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              Busy ({workers.filter((w) => w.activeJobCount > 0).length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('idle')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'idle'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              Idle ({workers.filter((w) => w.activeJobCount === 0).length})
            </button>
          </div>
      </FilterBar>

      {/* Workers Content */}
      {workersQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : workersQuery.isError ? (
        <ErrorState error={workersQuery.error} onRetry={() => void workersQuery.refetch()} />
      ) : workers.length === 0 ? (
        <EmptyState
          icon={<Server className="h-8 w-8" />}
          title={operateCopy.workers.emptyTitle}
          description={operateCopy.workers.emptyDescription}
          action={
            <pre className="max-w-lg overflow-x-auto rounded-md border border-border bg-surface-elevated px-3 py-2 text-left font-mono text-[11px] leading-relaxed text-fg-secondary">
              {operateCopy.workers.emptyHint}
            </pre>
          }
        />
      ) : (
        <div className="rounded-lg border border-border bg-surface">
          <WorkersTable workers={filteredWorkers} />
        </div>
      )}
    </div>
  );
}
