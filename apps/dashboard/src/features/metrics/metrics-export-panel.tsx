'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileDown, Loader2 } from 'lucide-react';
import { formatRelativeTime } from '@/lib/format';
import { metricsCopy } from '@/config/observe-manage';
import { cn } from '@/lib/utils';

export interface ExportRecord {
  id: string;
  status?: string;
  periodStart?: string;
  periodEnd?: string;
  granularity?: string;
  downloadUrl?: string | null;
  createdAt?: string;
  errorMessage?: string | null;
}

interface MetricsExportPanelProps {
  exports: ExportRecord[];
  isLoading: boolean;
  isExporting: boolean;
  exportError?: string | null;
  onStartExport: (form: {
    periodStart: string;
    periodEnd: string;
    granularity: 'hour' | 'day';
  }) => void;
  defaultStartDate: string;
  defaultEndDate: string;
  className?: string;
}

export function MetricsExportPanel({
  exports,
  isLoading,
  isExporting,
  exportError,
  onStartExport,
  defaultStartDate,
  defaultEndDate,
  className,
}: MetricsExportPanelProps) {
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [granularity, setGranularity] = useState<'hour' | 'day'>('day');

  const handleExport = () => {
    onStartExport({
      periodStart: startDate,
      periodEnd: endDate,
      granularity,
    });
  };

  return (
    <div className={cn('rounded-lg border border-border bg-surface', className)}>
      {/* Panel Header */}
      <div className="border-b border-border/60 p-4 pb-3">
        <div className="flex items-center gap-2">
          <FileDown className="h-4 w-4 text-brand" />
          <h2 className="text-sm font-semibold tracking-tight text-fg">Export Usage Data</h2>
        </div>
        <p className="text-xs text-fg-muted mt-0.5">
          Generate asynchronous CSV/JSON export artifacts for external analysis or compliance.
        </p>
      </div>

      {/* Export Parameter Form */}
      <div className="border-b border-border/60 bg-surface-elevated/20 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div>
            <label className="mb-1 block text-xs font-mono text-fg-muted">
              {metricsCopy.exports.periodStart}
            </label>
            <DateField
              aria-label={metricsCopy.exports.periodStart}
              value={startDate}
              max={endDate}
              onValueChange={setStartDate}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-mono text-fg-muted">
              {metricsCopy.exports.periodEnd}
            </label>
            <DateField
              aria-label={metricsCopy.exports.periodEnd}
              value={endDate}
              min={startDate}
              onValueChange={setEndDate}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-mono text-fg-muted">
              {metricsCopy.exports.granularity}
            </label>
            <Select
              aria-label={metricsCopy.exports.granularity}
              value={granularity}
              onValueChange={(v) => setGranularity(v as 'hour' | 'day')}
              options={metricsCopy.granularity.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
            />
          </div>

          <div>
            <Button
              variant="primary"
              size="sm"
              className="w-full h-9 gap-1.5 text-xs font-medium"
              disabled={isExporting}
              onClick={handleExport}
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>{isExporting ? 'Exporting…' : 'Generate export'}</span>
            </Button>
          </div>
        </div>

        {exportError && (
          <p className="mt-2 text-xs font-mono text-danger">{exportError}</p>
        )}
      </div>

      {/* Recent Exports Table */}
      <div>
        <div className="px-4 py-2 border-b border-border/40 bg-surface-elevated/40">
          <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
            Recent Exports
          </span>
        </div>

        {isLoading ? (
          <div className="flex h-20 items-center justify-center">
            <Loader2 className="h-4 w-4 animate-spin text-fg-muted" />
          </div>
        ) : exports.length === 0 ? (
          <div className="p-4 text-center text-xs font-mono text-fg-muted">
            {metricsCopy.exports.empty}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border">
                  <TableHead className="h-8 px-4 text-xs font-medium text-fg-muted">Status</TableHead>
                  <TableHead className="h-8 px-4 text-xs font-medium text-fg-muted">Period</TableHead>
                  <TableHead className="h-8 px-4 text-xs font-medium text-fg-muted">Granularity</TableHead>
                  <TableHead className="h-8 px-4 text-xs font-medium text-fg-muted">Created</TableHead>
                  <TableHead className="h-8 px-4 text-right text-xs font-medium text-fg-muted">Artifact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exports.map((exp) => {
                  const status = exp.status || 'pending';
                  const isPending =
                    status.toLowerCase() === 'pending' ||
                    status.toLowerCase() === 'running' ||
                    status.toLowerCase() === 'processing';

                  return (
                    <TableRow key={exp.id} className="h-9 hover:bg-surface-elevated/50">
                      <TableCell className="px-4 py-1.5">
                        <StatusBadge status={status} />
                      </TableCell>
                      <TableCell className="px-4 py-1.5 font-mono text-xs text-fg-secondary">
                        {(exp.periodStart || '').slice(0, 10)} → {(exp.periodEnd || '').slice(0, 10)}
                      </TableCell>
                      <TableCell className="px-4 py-1.5 font-mono text-xs text-fg-muted capitalize">
                        {exp.granularity || 'day'}
                      </TableCell>
                      <TableCell className="px-4 py-1.5 font-mono text-xs text-fg-muted">
                        {exp.createdAt ? formatRelativeTime(exp.createdAt) : '—'}
                      </TableCell>
                      <TableCell className="px-4 py-1.5 text-right font-mono text-xs">
                        {exp.downloadUrl ? (
                          <a
                            href={exp.downloadUrl}
                            className="inline-flex items-center gap-1 text-brand hover:underline"
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Download className="h-3 w-3" />
                            <span>Download</span>
                          </a>
                        ) : isPending ? (
                          <span className="inline-flex items-center gap-1 text-fg-muted">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            <span>Processing…</span>
                          </span>
                        ) : (
                          <span className="text-danger truncate max-w-[200px] inline-block">
                            {exp.errorMessage || 'Unavailable'}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
