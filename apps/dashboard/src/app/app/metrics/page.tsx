'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ThroughputChart } from '@/components/charts/throughput-chart';
import { pageCopy } from '@/config/copy';
import { ApiError, metricsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatNumber, formatRelativeTime } from '@/lib/format';
import type { MetricPoint } from '@/types/models';
import { Activity, Loader2, Plus, RefreshCw } from 'lucide-react';

type UsageSummary = {
  periodStart?: string;
  periodEnd?: string;
  granularity?: string;
  dimensions?: Record<string, unknown>;
  series?: Record<string, Array<{ bucketStart: string; quantity: number }>>;
};

type ExportRow = {
  id: string;
  status?: string;
  periodStart?: string;
  periodEnd?: string;
  granularity?: string;
  downloadUrl?: string | null;
  createdAt?: string;
  errorMessage?: string | null;
};

function extractSeries(usage: UsageSummary | null | undefined): MetricPoint[] {
  const series = usage?.series;
  if (!series || typeof series !== 'object') return [];

  const preferred =
    series.executions ||
    series.throughput ||
    series.jobs ||
    Object.values(series).find((v) => Array.isArray(v) && v.length > 0);

  if (!Array.isArray(preferred) || preferred.length === 0) return [];

  const failures = Array.isArray(series.failures) ? series.failures : [];

  return preferred.map((point, index) => {
    const t = point.bucketStart
      ? new Date(point.bucketStart).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : String(index);
    return {
      t,
      throughput: Number(point.quantity) || 0,
      failures: Number(failures[index]?.quantity) || 0,
    };
  });
}

function flattenDimensions(dimensions?: Record<string, unknown>): Array<{ key: string; value: string }> {
  if (!dimensions) return [];
  const rows: Array<{ key: string; value: string }> = [];

  for (const [key, value] of Object.entries(dimensions)) {
    if (value == null) continue;
    if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
      rows.push({ key, value: String(value) });
      continue;
    }
    if (typeof value === 'object' && !Array.isArray(value)) {
      for (const [nestedKey, nestedValue] of Object.entries(value as Record<string, unknown>)) {
        if (typeof nestedValue === 'number' || typeof nestedValue === 'string') {
          rows.push({ key: `${key}.${nestedKey}`, value: String(nestedValue) });
        }
      }
    }
  }

  return rows;
}

export default function MetricsPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;

  const [exportForm, setExportForm] = useState({
    periodStart: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
    periodEnd: new Date().toISOString().slice(0, 10),
    granularity: 'day' as 'hour' | 'day',
  });
  const [exportError, setExportError] = useState<string | null>(null);

  const usageQuery = useQuery({
    queryKey: ['metrics-usage', orgId, projectId],
    enabled: Boolean(orgId && projectId),
    queryFn: async () => {
      const res = await metricsApi.getOverview({ orgId: orgId!, projectId: projectId! });
      return res as UsageSummary;
    },
  });

  const exportsQuery = useQuery({
    queryKey: ['metrics-exports', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => {
      const rows = await metricsApi.listExports(orgId!);
      return rows as ExportRow[];
    },
  });

  const startExportMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return metricsApi.startExport(orgId, {
        periodStart: new Date(exportForm.periodStart).toISOString(),
        periodEnd: new Date(exportForm.periodEnd).toISOString(),
        granularity: exportForm.granularity,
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

  const chartSeries = useMemo(() => extractSeries(usageQuery.data), [usageQuery.data]);
  const dimensionRows = useMemo(
    () => flattenDimensions(usageQuery.data?.dimensions),
    [usageQuery.data],
  );

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!orgId || !projectId) {
    return (
      <EmptyState
        icon={<Activity className="h-8 w-8" />}
        title={!orgId ? 'Select an organization' : 'Select a project'}
        description="Project metrics require both an organization and a project."
      />
    );
  }

  const executions = Number(usageQuery.data?.dimensions?.executions ?? NaN);

  return (
    <>
      <PageHeader
        title={pageCopy.metrics.title}
        description={pageCopy.metrics.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Metrics' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void usageQuery.refetch();
              void exportsQuery.refetch();
            }}
            disabled={usageQuery.isFetching || exportsQuery.isFetching}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                usageQuery.isFetching || exportsQuery.isFetching ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </Button>
        }
      />

      {usageQuery.isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : usageQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium text-danger">
              {usageQuery.error instanceof ApiError
                ? usageQuery.error.userMessage
                : 'Failed to load metrics'}
            </p>
            <Button variant="outline" size="sm" onClick={() => void usageQuery.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Executions"
              value={Number.isFinite(executions) ? formatNumber(executions) : '—'}
              hint={
                usageQuery.data?.periodStart && usageQuery.data?.periodEnd
                  ? `${usageQuery.data.periodStart.slice(0, 10)} → ${usageQuery.data.periodEnd.slice(0, 10)}`
                  : undefined
              }
            />
            {dimensionRows
              .filter((r) => r.key.startsWith('computeBuckets.'))
              .slice(0, 3)
              .map((row) => (
                <MetricCard key={row.key} label={row.key.replace('computeBuckets.', '')} value={row.value} />
              ))}
          </div>

          {chartSeries.length > 0 ? (
            <ThroughputChart data={chartSeries} title="Usage series" />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Usage fields</CardTitle>
                <p className="text-xs text-fg-muted">
                  No time series returned by the API. Showing scalar usage fields only.
                </p>
              </CardHeader>
              <CardContent className="p-0 pt-0">
                {dimensionRows.length === 0 ? (
                  <div className="p-5 text-sm text-fg-muted">No usage dimensions returned.</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Field</TableHead>
                        <TableHead>Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dimensionRows.map((row) => (
                        <TableRow key={row.key}>
                          <TableCell className="font-mono text-xs">{row.key}</TableCell>
                          <TableCell>{row.value}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <Card className="mt-6">
        <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
          <div>
            <CardTitle>Exports</CardTitle>
            <p className="text-xs text-fg-muted">Organization-scoped metrics export jobs.</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-fg">Period start</label>
              <Input
                type="date"
                value={exportForm.periodStart}
                onChange={(e) => setExportForm((f) => ({ ...f, periodStart: e.target.value }))}
                className="rounded-[var(--jobinn-radius-sm)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-fg">Period end</label>
              <Input
                type="date"
                value={exportForm.periodEnd}
                onChange={(e) => setExportForm((f) => ({ ...f, periodEnd: e.target.value }))}
                className="rounded-[var(--jobinn-radius-sm)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-fg">Granularity</label>
              <Select
                aria-label="Export granularity"
                value={exportForm.granularity}
                onValueChange={(v) =>
                  setExportForm((f) => ({
                    ...f,
                    granularity: v as 'hour' | 'day',
                  }))
                }
                options={[
                  { value: 'day', label: 'Day' },
                  { value: 'hour', label: 'Hour' },
                ]}
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="accent"
                size="sm"
                className="w-full"
                disabled={startExportMutation.isPending}
                onClick={() => startExportMutation.mutate()}
              >
                {startExportMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Start export
              </Button>
            </div>
          </div>
          {exportError ? <p className="text-xs text-danger">{exportError}</p> : null}

          {exportsQuery.isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
            </div>
          ) : exportsQuery.isError ? (
            <p className="text-sm text-danger">
              {exportsQuery.error instanceof ApiError
                ? exportsQuery.error.userMessage
                : 'Failed to load exports'}
            </p>
          ) : (exportsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-fg-muted">No exports yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Download</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(exportsQuery.data ?? []).map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell>
                      <Badge variant="default">{exp.status || '—'}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-fg-secondary">
                      {(exp.periodStart || '').slice(0, 10)} → {(exp.periodEnd || '').slice(0, 10)}
                    </TableCell>
                    <TableCell className="text-xs text-fg-muted">
                      {exp.createdAt ? formatRelativeTime(exp.createdAt) : '—'}
                    </TableCell>
                    <TableCell>
                      {exp.downloadUrl ? (
                        <a
                          href={exp.downloadUrl}
                          className="text-xs text-fg underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open
                        </a>
                      ) : (
                        <span className="text-xs text-fg-muted">
                          {exp.errorMessage || '—'}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
