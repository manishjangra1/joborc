'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { metricsCopy } from '@/config/observe-manage';
import { ApiError, metricsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatNumber, toDateInputValue } from '@/lib/format';
import {
  parseTimeSeriesData,
  parseUsageDimensions,
} from '@/features/metrics/metric-dimension-utils';
import { MetricsTrendChart } from '@/features/metrics/metrics-trend-chart';
import { MetricsBreakdownTable } from '@/features/metrics/metrics-breakdown-table';
import {
  MetricsExportPanel,
  type ExportRecord,
} from '@/features/metrics/metrics-export-panel';
import {
  AlertTriangle,
  Calendar,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type UsageSummary = {
  organizationId?: string;
  projectId?: string | null;
  periodStart?: string;
  periodEnd?: string;
  granularity?: 'hour' | 'day';
  dimensions?: {
    executions?: number;
    computeBuckets?: {
      le1s?: number;
      le10s?: number;
      le60s?: number;
      le15m?: number;
      gt15m?: number;
    };
    [key: string]: unknown;
  };
  series?: Record<string, Array<{ bucketStart: string; quantity: number }>>;
};

type TimeRangePreset = '24h' | '7d' | '30d' | 'custom';

export default function MetricsPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;

  // Global Time Range Selection
  const [preset, setPreset] = useState<TimeRangePreset>('30d');
  const [customStart, setCustomStart] = useState<string>(() =>
    toDateInputValue(new Date(Date.now() - 30 * 86400000)),
  );
  const [customEnd, setCustomEnd] = useState<string>(() =>
    toDateInputValue(new Date()),
  );
  const [customGranularity, setCustomGranularity] = useState<'hour' | 'day'>('day');
  const [exportError, setExportError] = useState<string | null>(null);

  // Compute actual date bounds and granularity from preset
  const { periodStart, periodEnd, granularity, periodLabel } = useMemo(() => {
    const now = new Date();
    if (preset === '24h') {
      const start = new Date(now.getTime() - 24 * 3600000);
      return {
        periodStart: start.toISOString(),
        periodEnd: now.toISOString(),
        granularity: 'hour' as const,
        periodLabel: 'Last 24 hours',
      };
    }
    if (preset === '7d') {
      const start = new Date(now.getTime() - 7 * 86400000);
      return {
        periodStart: start.toISOString(),
        periodEnd: now.toISOString(),
        granularity: 'day' as const,
        periodLabel: 'Last 7 days',
      };
    }
    if (preset === '30d') {
      const start = new Date(now.getTime() - 30 * 86400000);
      return {
        periodStart: start.toISOString(),
        periodEnd: now.toISOString(),
        granularity: 'day' as const,
        periodLabel: 'Last 30 days',
      };
    }

    // Custom
    const start = new Date(`${customStart}T00:00:00`);
    const end = new Date(`${customEnd}T23:59:59`);
    return {
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
      granularity: customGranularity,
      periodLabel: `${customStart} → ${customEnd}`,
    };
  }, [preset, customStart, customEnd, customGranularity]);

  // Query Usage Data
  const usageQuery = useQuery({
    queryKey: ['metrics-usage', orgId, projectId, periodStart, periodEnd, granularity],
    enabled: Boolean(orgId && projectId),
    queryFn: async () => {
      const res = await metricsApi.getOverview({
        orgId: orgId!,
        projectId: projectId!,
        query: {
          period_start: periodStart,
          period_end: periodEnd,
          granularity,
        },
      });
      return res as UsageSummary;
    },
  });

  // Query Exports List
  const exportsQuery = useQuery({
    queryKey: ['metrics-exports', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => {
      const rows = await metricsApi.listExports(orgId!);
      return rows as ExportRecord[];
    },
    refetchInterval: (query) => {
      const rows = query.state.data as ExportRecord[] | undefined;
      if (!rows?.length) return false;
      const hasActive = rows.some((r) => {
        const s = (r.status || '').toLowerCase();
        return s === 'pending' || s === 'running' || s === 'processing';
      });
      return hasActive ? 3000 : false;
    },
  });

  // Poll individual active exports so downloadUrl appears seamlessly
  const pendingExportIds = useMemo(
    () =>
      (exportsQuery.data ?? [])
        .filter((r) => {
          const s = (r.status || '').toLowerCase();
          return s === 'pending' || s === 'running' || s === 'processing';
        })
        .map((r) => r.id),
    [exportsQuery.data],
  );

  useQuery({
    queryKey: ['metrics-exports-poll', orgId, pendingExportIds],
    enabled: Boolean(orgId && pendingExportIds.length > 0),
    queryFn: async () => {
      await Promise.all(
        pendingExportIds.map(async (exportId) => {
          const latest = (await metricsApi.getExport(orgId!, exportId)) as ExportRecord;
          queryClient.setQueryData(['metrics-exports', orgId], (prev: ExportRecord[] | undefined) => {
            if (!prev) return prev;
            return prev.map((row) => (row.id === exportId ? { ...row, ...latest } : row));
          });
        }),
      );
      return pendingExportIds;
    },
    refetchInterval: pendingExportIds.length > 0 ? 3000 : false,
  });

  // Start Export Mutation
  const startExportMutation = useMutation({
    mutationFn: async (form: {
      periodStart: string;
      periodEnd: string;
      granularity: 'hour' | 'day';
    }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return metricsApi.startExport(orgId, {
        periodStart: new Date(`${form.periodStart}T00:00:00`).toISOString(),
        periodEnd: new Date(`${form.periodEnd}T23:59:59`).toISOString(),
        granularity: form.granularity,
        projectId: projectId ?? null,
      });
    },
    onSuccess: () => {
      setExportError(null);
      void queryClient.invalidateQueries({ queryKey: ['metrics-exports', orgId] });
    },
    onError: (err: unknown) => {
      setExportError(err instanceof ApiError ? err.userMessage : 'Failed to start export');
    },
  });

  // Parse structured data for charts & breakdown
  const parsedDimensions = useMemo(
    () => parseUsageDimensions(usageQuery.data?.dimensions),
    [usageQuery.data?.dimensions],
  );

  const timeSeriesData = useMemo(
    () => parseTimeSeriesData(usageQuery.data?.series, granularity),
    [usageQuery.data?.series, granularity],
  );

  // Generate compact summary MetricStrip items
  const summaryMetricItems = useMemo<MetricItem[]>(() => {
    const rawDimensions = usageQuery.data?.dimensions;
    const executions = Number(rawDimensions?.executions ?? 0);
    const buckets = rawDimensions?.computeBuckets;

    const le1s = Number(buckets?.le1s ?? rawDimensions?.['compute_b_le_1s'] ?? 0);
    const le10s = Number(buckets?.le10s ?? rawDimensions?.['compute_b_le_10s'] ?? 0);
    const le60s = Number(buckets?.le60s ?? rawDimensions?.['compute_b_le_60s'] ?? 0);
    const le15m = Number(buckets?.le15m ?? rawDimensions?.['compute_b_le_15m'] ?? 0);
    const gt15m = Number(buckets?.gt15m ?? rawDimensions?.['compute_b_gt_15m'] ?? 0);

    const items: MetricItem[] = [
      {
        label: 'Executions',
        value: Number.isFinite(executions) ? formatNumber(executions) : '0',
        tone: executions > 0 ? 'brand' : 'default',
        hint: periodLabel,
      },
      {
        label: 'Compute ≤ 1s',
        value: formatNumber(le1s),
        hint: executions > 0 ? `${Math.round((le1s / executions) * 100)}%` : undefined,
      },
      {
        label: 'Compute ≤ 10s',
        value: formatNumber(le10s),
        hint: executions > 0 ? `${Math.round((le10s / executions) * 100)}%` : undefined,
      },
      {
        label: 'Compute ≤ 60s',
        value: formatNumber(le60s),
        hint: executions > 0 ? `${Math.round((le60s / executions) * 100)}%` : undefined,
      },
    ];

    if (le15m > 0 || gt15m > 0) {
      items.push({
        label: 'Compute > 60s',
        value: formatNumber(le15m + gt15m),
        hint: executions > 0 ? `${Math.round(((le15m + gt15m) / executions) * 100)}%` : undefined,
      });
    }

    return items;
  }, [usageQuery.data?.dimensions, periodLabel]);

  // Tenant Loading State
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
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) return <NoOrganizationState />;
  if (!activeProject) return <SelectProjectState />;

  const isSyncing = usageQuery.isFetching || exportsQuery.isFetching;

  return (
    <div className="space-y-4">
      {/* 1. Compact Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-0.5">
            <span>app</span>
            <span>/</span>
            <span className="text-fg-secondary">metrics</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {metricsCopy.page.title}
          </h1>
          <p className="text-xs text-fg-muted">
            {metricsCopy.page.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void usageQuery.refetch();
              void exportsQuery.refetch();
            }}
            disabled={isSyncing}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={cn('h-3 w-3', isSyncing ? 'animate-spin text-brand' : 'text-fg-muted')}
            />
            <span>{isSyncing ? 'Syncing…' : metricsCopy.actions.refresh}</span>
          </Button>
        </div>
      </header>

      {/* 2. Global Time Range & Granularity Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Preset Buttons */}
          <div className="inline-flex rounded-md border border-border bg-surface-elevated p-0.5">
            <button
              type="button"
              onClick={() => setPreset('24h')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                preset === '24h'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              Last 24h
            </button>
            <button
              type="button"
              onClick={() => setPreset('7d')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                preset === '7d'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              7 days
            </button>
            <button
              type="button"
              onClick={() => setPreset('30d')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                preset === '30d'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              30 days
            </button>
            <button
              type="button"
              onClick={() => setPreset('custom')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                preset === 'custom'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              Custom
            </button>
          </div>

          {/* Custom Date Pickers & Granularity if Custom is selected */}
          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-36">
                <DateField
                  aria-label="Start date"
                  value={customStart}
                  max={customEnd}
                  onValueChange={setCustomStart}
                />
              </div>
              <span className="text-xs text-fg-muted font-mono">→</span>
              <div className="w-36">
                <DateField
                  aria-label="End date"
                  value={customEnd}
                  min={customStart}
                  onValueChange={setCustomEnd}
                />
              </div>
              <div className="w-28">
                <Select
                  aria-label="Granularity"
                  value={customGranularity}
                  onValueChange={(v) => setCustomGranularity(v as 'hour' | 'day')}
                  options={[
                    { value: 'hour', label: 'Hourly' },
                    { value: 'day', label: 'Daily' },
                  ]}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-fg-muted">
          <Calendar className="h-3.5 w-3.5 text-fg-secondary" />
          <span>{periodLabel}</span>
          <span className="text-border-strong">•</span>
          <span className="capitalize">{granularity} resolution</span>
        </div>
      </div>

      {/* Query Error Banner */}
      {usageQuery.isError && (
        <div className="flex items-center justify-between rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs">
          <div className="flex items-center gap-2 text-danger">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {usageQuery.error instanceof ApiError
                ? usageQuery.error.userMessage
                : 'Unable to load project usage metrics.'}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void usageQuery.refetch()}
            className="h-7 px-2.5 text-xs font-mono"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 3. Summary Metric Strip */}
      {usageQuery.isLoading ? (
        <Skeleton className="h-20 w-full rounded-lg" />
      ) : (
        <MetricStrip metrics={summaryMetricItems} />
      )}

      {/* 4. Real Usage Trend Surface */}
      {usageQuery.isLoading ? (
        <Skeleton className="h-72 w-full rounded-lg" />
      ) : (
        <MetricsTrendChart
          data={timeSeriesData}
          periodLabel={periodLabel}
        />
      )}

      {/* 5. Usage Breakdown */}
      {usageQuery.isLoading ? (
        <Skeleton className="h-48 w-full rounded-lg" />
      ) : (
        <MetricsBreakdownTable dimensions={parsedDimensions} />
      )}

      {/* 6. Exports Section */}
      <MetricsExportPanel
        exports={exportsQuery.data ?? []}
        isLoading={exportsQuery.isLoading}
        isExporting={startExportMutation.isPending}
        exportError={exportError}
        onStartExport={(form) => startExportMutation.mutate(form)}
        defaultStartDate={toDateInputValue(new Date(Date.now() - 7 * 86400000))}
        defaultEndDate={toDateInputValue(new Date())}
      />
    </div>
  );
}
