'use client';

import * as React from 'react';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { QueuesTable } from '@/features/queues/queues-table';
import { QueueDetailPanel } from '@/features/queues/queue-detail-panel';
import { CreateQueueDialog } from '@/features/queues/create-queue-dialog';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Select, type SelectOption } from '@/components/ui/select';
import { operateCopy } from '@/config/operate';
import { queuesApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { useTenant } from '@/components/providers/tenant-provider';
import { mapQueue } from '@/lib/mappers';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { cn } from '@/lib/utils';
import type { Queue } from '@/types/models';

const STATUS_OPTIONS: SelectOption[] = [
  { label: 'All statuses', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Paused', value: 'paused' },
];

function QueuesPageInner() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);

  // Local state for selected queue name for instantaneous split-view transitions
  const [selectedQueueName, setSelectedQueueName] = useState<string | null>(
    () => searchParams.get('queue') || null,
  );

  // Synchronize URL search params when selectedQueueName changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const currentParam = url.searchParams.get('queue') || null;
    if (currentParam !== selectedQueueName) {
      if (selectedQueueName) {
        url.searchParams.set('queue', selectedQueueName);
      } else {
        url.searchParams.delete('queue');
      }
      window.history.replaceState(null, '', url.toString());
    }
  }, [selectedQueueName]);

  // Sync with browser back/forward history navigation
  useEffect(() => {
    const handlePopState = () => {
      const url = new URL(window.location.href);
      setSelectedQueueName(url.searchParams.get('queue') || null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Close panel on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedQueueName) {
        setSelectedQueueName(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedQueueName]);

  const statusFilter = searchParams.get('status')?.trim() || 'all';
  const searchQuery = searchParams.get('search')?.trim() || '';

  const updateFilters = useCallback(
    (updates: { status?: string | null; search?: string | null }) => {
      const next = new URLSearchParams(searchParams.toString());

      if (updates.status !== undefined) {
        if (!updates.status || updates.status === 'all') next.delete('status');
        else next.set('status', updates.status);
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

  const handleToggleQueue = useCallback((name: string) => {
    setSelectedQueueName((prev) => (prev === name ? null : name));
  }, []);

  const handleCloseQueue = useCallback(() => {
    setSelectedQueueName(null);
  }, []);

  const clearAllFilters = useCallback(() => {
    setSelectedQueueName(null);
    router.replace(pathname);
  }, [pathname, router]);

  const queuesQuery = useQuery({
    queryKey: queryKeys.queues.all(orgId!, projectId!),
    queryFn: async () => {
      const list = await queuesApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapQueue);
    },
    enabled,
  });

  const queues = useMemo(() => queuesQuery.data ?? [], [queuesQuery.data]);

  // Filter queues by search query and active/paused status
  const filteredQueues = useMemo(() => {
    return queues.filter((q) => {
      if (statusFilter === 'active' && q.isPaused) return false;
      if (statusFilter === 'paused' && !q.isPaused) return false;

      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = q.name.toLowerCase().includes(query);
        const matchesDesc = q.description?.toLowerCase().includes(query) ?? false;
        if (!matchesName && !matchesDesc) return false;
      }

      return true;
    });
  }, [queues, statusFilter, searchQuery]);

  // High-density summary stats for MetricStrip
  const metricItems: MetricItem[] = useMemo(() => {
    const total = queues.length;
    const active = queues.filter((q) => !q.isPaused).length;
    const paused = queues.filter((q) => q.isPaused).length;
    const maxConcurrency = queues.reduce(
      (max, q) => Math.max(max, q.concurrencyLimit),
      0,
    );

    return [
      {
        label: 'Total Queues',
        value: total,
      },
      {
        label: 'Active Queues',
        value: active,
      },
      {
        label: 'Paused Queues',
        value: paused,
        tone: paused > 0 ? 'warning' : 'default',
      },
      {
        label: 'Max Concurrency',
        value: maxConcurrency,
      },
    ];
  }, [queues]);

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
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  const hasActiveFilters = Boolean(
    (statusFilter && statusFilter !== 'all') || searchQuery,
  );

  return (
    <div className="flex flex-col lg:flex-row items-stretch gap-5 w-full h-[calc(100vh-var(--joborc-topbar-height)-3rem)] overflow-hidden">
      {/* Left Column: Page Header, Metric Strip, Filter Bar, and Queues Table */}
      <div className="min-w-0 flex-1 w-full h-full flex flex-col space-y-3 min-h-0">
        <div className="shrink-0">
          <PageHeader
            title={operateCopy.queues.title}
            actions={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void queuesQuery.refetch()}
                  disabled={queuesQuery.isFetching}
                  className="h-8 gap-1.5 px-2.5 text-xs font-mono"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${queuesQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted'}`}
                  />
                  <span>{queuesQuery.isFetching ? 'Syncing...' : operateCopy.common.refresh}</span>
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                  className="h-8 gap-1.5 px-3 text-xs font-medium"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{operateCopy.queues.create}</span>
                </Button>
              </>
            }
          />
        </div>

        {/* Summary Metric Strip */}
        <div className="shrink-0">
          {queuesQuery.isLoading ? (
            <Skeleton className="h-16 w-full rounded-lg" />
          ) : (
            <MetricStrip metrics={metricItems} />
          )}
        </div>

        <div className="shrink-0">
          <FilterBar
            trailing={
              hasActiveFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAllFilters}
                  className="h-8 gap-1 px-2 text-xs text-fg-secondary hover:text-fg"
                >
                  <X className="h-3 w-3" />
                  <span>Reset filters</span>
                </Button>
              ) : null
            }
          >
            <div className="relative flex-1 min-w-[180px] max-w-sm">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => updateFilters({ search: e.target.value })}
                placeholder="Search queues by name, description…"
                className={cn(
                  controlSurfaceClass,
                  'h-8 w-full pl-8 pr-3 text-xs text-fg placeholder:text-fg-muted font-mono',
                )}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => updateFilters({ search: '' })}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>

            {/* Standardized Custom Status Dropdown */}
            <Select
              size="sm"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onValueChange={(val) => updateFilters({ status: val })}
              className="w-36"
              aria-label="Filter by queue status"
            />
          </FilterBar>
        </div>

        {/* Master Pane: Queues Table */}
        <section className="flex-1 min-h-0 rounded-lg border border-border bg-surface overflow-hidden flex flex-col">
          {queuesQuery.isLoading ? (
            <div className="space-y-2 p-4 flex-1 overflow-hidden">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : queuesQuery.isError ? (
            <ErrorState
              error={queuesQuery.error}
              onRetry={() => void queuesQuery.refetch()}
              compact
              className="m-4"
            />
          ) : filteredQueues.length === 0 ? (
            <div className="p-8 text-center flex-1 flex items-center justify-center">
              <EmptyState
                embedded
                icon={<Layers className="h-7 w-7 text-fg-muted" />}
                title={
                  hasActiveFilters
                    ? 'No queues match your filters'
                    : operateCopy.queues.emptyTitle
                }
                description={
                  hasActiveFilters
                    ? 'Try broadening your search or resetting active filters.'
                    : operateCopy.queues.emptyDescription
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
                      onClick={() => setCreateOpen(true)}
                      className="h-8 text-xs font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{operateCopy.queues.create}</span>
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <QueuesTable
              queues={filteredQueues}
              orgId={orgId!}
              projectId={projectId!}
              onSelectQueue={handleToggleQueue}
              selectedQueueName={selectedQueueName}
            />
          )}
        </section>
      </div>

      {/* Right Column: Detail Pane starting from top, fitted to container height */}
      <AnimatePresence>
        {selectedQueueName ? (
          <motion.aside
            key="queue-detail-panel"
            initial={{ width: 0, opacity: 0, x: 20 }}
            animate={{ width: 'auto', opacity: 1, x: 0 }}
            exit={{ width: 0, opacity: 0, x: 20 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 w-full lg:w-[480px] xl:w-[540px] 2xl:w-[580px] h-full overflow-hidden"
          >
            <div className="h-full w-full">
              <QueueDetailPanel
                queueName={selectedQueueName}
                onClose={handleCloseQueue}
                orgId={orgId!}
                projectId={projectId!}
              />
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {/* Create Queue Dialog */}
      <CreateQueueDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        orgId={orgId!}
        projectId={projectId!}
      />
    </div>
  );
}

export default function QueuesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[calc(100vh-var(--joborc-topbar-height)-3rem)] flex flex-col space-y-4 overflow-hidden">
          <Skeleton className="h-8 w-32 shrink-0" />
          <Skeleton className="h-16 w-full shrink-0" />
          <Skeleton className="h-8 w-full shrink-0" />
          <Skeleton className="flex-1 w-full rounded-lg" />
        </div>
      }
    >
      <QueuesPageInner />
    </Suspense>
  );
}
