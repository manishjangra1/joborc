'use client';

import React, { useState } from 'react';
import { type FormattedDimension } from './metric-dimension-utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Layers, Search } from 'lucide-react';

interface MetricsBreakdownTableProps {
  dimensions: FormattedDimension[];
  className?: string;
}

export function MetricsBreakdownTable({
  dimensions,
  className,
}: MetricsBreakdownTableProps) {
  const [filter, setFilter] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'compute' | 'executions'>('all');

  const filteredDimensions = dimensions.filter((d) => {
    if (activeCategory !== 'all' && d.category !== activeCategory) {
      return false;
    }
    if (!filter) return true;
    const q = filter.toLowerCase();
    return d.label.toLowerCase().includes(q) || d.rawKey.toLowerCase().includes(q);
  });

  const hasMultipleCategories = dimensions.some((d) => d.category === 'compute') &&
    dimensions.some((d) => d.category === 'executions');

  return (
    <div className={cn('rounded-lg border border-border bg-surface', className)}>
      {/* Header with Title and Filter */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 p-4 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-fg">Usage Breakdown</h2>
            <span className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
              {dimensions.length} {dimensions.length === 1 ? 'dimension' : 'dimensions'}
            </span>
          </div>
          <p className="text-xs text-fg-muted">
            Aggregated metric dimensions and runtime compute distribution
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {hasMultipleCategories && (
            <div className="inline-flex rounded-md border border-border bg-surface-elevated p-0.5">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  activeCategory === 'all'
                    ? 'bg-surface text-fg font-semibold shadow-xs'
                    : 'text-fg-muted hover:text-fg',
                )}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('compute')}
                className={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  activeCategory === 'compute'
                    ? 'bg-surface text-fg font-semibold shadow-xs'
                    : 'text-fg-muted hover:text-fg',
                )}
              >
                Compute
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('executions')}
                className={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  activeCategory === 'executions'
                    ? 'bg-surface text-fg font-semibold shadow-xs'
                    : 'text-fg-muted hover:text-fg',
                )}
              >
                Executions
              </button>
            </div>
          )}

          {dimensions.length > 4 && (
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-fg-muted" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter metrics…"
                className="h-7 w-36 sm:w-44 rounded-md border border-border bg-surface pl-7 pr-2 text-xs text-fg placeholder:text-fg-muted font-mono focus:border-brand focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Table Section */}
      {dimensions.length === 0 ? (
        <div className="flex h-32 flex-col items-center justify-center p-4 text-center">
          <Layers className="h-6 w-6 text-fg-muted mb-1.5 opacity-50" />
          <p className="text-xs font-mono text-fg-muted">No usage dimensions recorded for this period</p>
        </div>
      ) : filteredDimensions.length === 0 ? (
        <div className="p-6 text-center text-xs font-mono text-fg-muted">
          No metrics matching &quot;{filter}&quot;
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-surface-elevated/40">
              <TableRow className="border-b border-border">
                <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Metric Dimension</TableHead>
                <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">API Identifier</TableHead>
                <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">Aggregated Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDimensions.map((item) => (
                <TableRow key={item.key} className="h-10 hover:bg-surface-elevated/50">
                  <TableCell className="px-4 py-2 font-medium text-xs text-fg">
                    {item.label}
                  </TableCell>
                  <TableCell className="px-4 py-2 font-mono text-[11px] text-fg-muted">
                    {item.rawKey}
                  </TableCell>
                  <TableCell className="px-4 py-2 text-right font-mono text-xs font-semibold text-fg">
                    {item.value}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
