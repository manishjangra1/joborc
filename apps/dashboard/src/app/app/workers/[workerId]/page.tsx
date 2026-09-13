'use client';

import { use, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { StatusBadge } from '@/components/ui/status-badge';
import { pageCopy } from '@/config/copy';
import { workersApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatNumber, formatRelativeTime, truncateId } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { errorMessage, mapWorker } from '@/lib/mappers';
import { ArrowLeft, Cpu, Layers, RefreshCw, Server } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function WorkerDetailPage({
  params,
}: {
  params: Promise<{ workerId: string }>;
}) {
  const { workerId: rawId } = use(params);
  const workerId = decodeURIComponent(rawId);
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const enabled = Boolean(orgId && projectId);

  const workersQuery = useQuery({
    queryKey: ['workers', orgId, projectId],
    queryFn: async () => {
      const list = await workersApi.list({ orgId: orgId!, projectId: projectId! });
      return list.map(mapWorker);
    },
    enabled,
    refetchInterval: 5000,
  });

  const worker = (workersQuery.data ?? []).find((w) => w.id === workerId);

  const isLive = worker?.lastHeartbeatAt
    ? Date.now() - new Date(worker.lastHeartbeatAt).getTime() < 90000
    : false;

  const status = isLive
    ? (worker?.activeJobCount || 0) > 0
      ? 'active'
      : 'idle'
    : 'offline';

  const metricItems = useMemo<MetricItem[]>(() => {
    if (!worker) return [];
    return [
      {
        label: 'Active Jobs',
        value: formatNumber(worker.activeJobCount),
        tone: worker.activeJobCount > 0 ? 'brand' : 'default',
      },
      {
        label: 'Assigned Queues',
        value: formatNumber(worker.queues.length),
        hint: worker.queues.length === 0 ? 'Listens to all' : undefined,
      },
      {
        label: 'Engine Version',
        value: worker.version || 'v1.0.0',
      },
      {
        label: 'Heartbeat Status',
        value: isLive ? 'Connected' : 'Offline',
        tone: isLive ? 'success' : 'danger',
        hint: worker.lastHeartbeatAt ? formatRelativeTime(worker.lastHeartbeatAt) : 'Never',
      },
    ];
  }, [worker, isLive]);

  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  if (workersQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (workersQuery.isError) {
    return (
      <div className="rounded-lg border border-danger/40 bg-danger/10 p-6 text-center text-xs">
        <p className="font-mono text-danger">{errorMessage(workersQuery.error)}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void workersQuery.refetch()}
          className="mt-3 font-mono"
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!worker) {
    return (
      <EmptyState
        icon={<Server className="h-8 w-8" />}
        title="Worker not found"
        description={`No registered compute worker matches ID "${truncateId(workerId, 16, 4)}".`}
        action={
          <Link
            href="/app/workers"
            className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'gap-1.5')}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to workers</span>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-0.5">
            <Link href="/app/workers" className="hover:text-fg">
              workers
            </Link>
            <span>/</span>
            <span className="text-fg-secondary">{truncateId(worker.id, 12, 4)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-fg font-mono">
              {worker.id}
            </h1>
            <StatusBadge status={status} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/app/workers"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 gap-1.5 px-2.5 text-xs font-mono')}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Workers</span>
          </Link>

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
            <span>{workersQuery.isFetching ? 'Syncing…' : 'Refresh'}</span>
          </Button>
        </div>
      </header>

      {/* Summary Metric Strip */}
      <MetricStrip metrics={metricItems} />

      {/* Detail Sections */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Assigned Queues */}
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center gap-2 border-b border-border/60 pb-3">
            <Layers className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-semibold tracking-tight text-fg">Assigned Queues</h2>
          </div>
          <div className="pt-3">
            {worker.queues.length === 0 ? (
              <p className="text-xs font-mono text-fg-muted">
                Worker listens globally across all registered queues.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {worker.queues.map((q) => (
                  <Link
                    key={q}
                    href={`/app/queues?queue=${encodeURIComponent(q)}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2.5 py-1 font-mono text-xs text-fg hover:border-brand"
                  >
                    <span>{q}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Runtime Diagnostics */}
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center gap-2 border-b border-border/60 pb-3">
            <Cpu className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-semibold tracking-tight text-fg">Runtime Diagnostics</h2>
          </div>
          <div className="space-y-2 pt-3 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-border/40 pb-1.5">
              <span className="text-fg-muted">Node ID</span>
              <span className="text-fg font-semibold">{worker.id}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border/40 pb-1.5">
              <span className="text-fg-muted">JobOrc Engine</span>
              <span className="text-fg">{worker.version || 'v1.0.0'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border/40 pb-1.5">
              <span className="text-fg-muted">Concurrency Load</span>
              <span className="text-fg">{worker.activeJobCount} active jobs</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-fg-muted">Last Pulse</span>
              <span className="text-fg">
                {worker.lastHeartbeatAt ? formatRelativeTime(worker.lastHeartbeatAt) : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
