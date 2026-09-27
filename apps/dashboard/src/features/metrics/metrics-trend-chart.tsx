'use client';

import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { type TimeSeriesPoint } from './metric-dimension-utils';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

interface MetricsTrendChartProps {
  data: TimeSeriesPoint[];
  periodLabel?: string;
  className?: string;
}

type ChartMode = 'executions' | 'compute' | 'all';

export function MetricsTrendChart({
  data,
  periodLabel,
  className,
}: MetricsTrendChartProps) {
  const [mode, setMode] = useState<ChartMode>('executions');

  // Check which compute series actually contain data
  const hasComputeData = data.some(
    (d) =>
      (d.computeLe1s ?? 0) > 0 ||
      (d.computeLe10s ?? 0) > 0 ||
      (d.computeLe60s ?? 0) > 0 ||
      (d.computeLe15m ?? 0) > 0 ||
      (d.computeGt15m ?? 0) > 0,
  );

  const hasFailures = data.some((d) => (d.failures ?? 0) > 0);

  if (!data || data.length === 0) {
    return (
      <div className={cn('rounded-lg border border-border bg-surface p-6', className)}>
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-fg">Usage Trend</h2>
            <p className="text-xs text-fg-muted">
              {periodLabel ? `Activity for ${periodLabel}` : 'Time-series usage'}
            </p>
          </div>
        </div>
        <div className="flex h-48 flex-col items-center justify-center text-center">
          <p className="text-xs font-mono text-fg-muted">No time-series data available for the selected period</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('rounded-lg border border-border bg-surface p-4', className)}>
      {/* Header with Title & Chart Mode Controls */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-fg">Usage Trend</h2>
            {periodLabel && (
              <span className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
                {periodLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-fg-muted">
            {mode === 'executions'
              ? 'Job execution throughput over time'
              : mode === 'compute'
                ? 'Compute duration distribution over time'
                : 'Execution volume and compute bucket distribution'}
          </p>
        </div>

        {/* Mode Selector */}
        <div className="inline-flex rounded-md border border-border bg-surface-elevated p-0.5">
          <button
            type="button"
            onClick={() => setMode('executions')}
            className={cn(
              'rounded px-2.5 py-1 text-xs font-medium transition-colors',
              mode === 'executions'
                ? 'bg-surface text-fg font-semibold shadow-xs'
                : 'text-fg-muted hover:text-fg',
            )}
          >
            Executions
          </button>
          {hasComputeData && (
            <button
              type="button"
              onClick={() => setMode('compute')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                mode === 'compute'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              Compute
            </button>
          )}
          {hasComputeData && (
            <button
              type="button"
              onClick={() => setMode('all')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                mode === 'all'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg',
              )}
            >
              All
            </button>
          )}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-64 pt-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="brandSeriesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--joborc-color-brand)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--joborc-color-brand)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="dangerSeriesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--joborc-color-danger)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--joborc-color-danger)" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="var(--joborc-color-border)"
              strokeDasharray="2 4"
              vertical={false}
            />

            <XAxis
              dataKey="t"
              tick={{ fill: 'var(--joborc-color-fg-muted)', fontSize: 11, fontFamily: 'var(--font-jetbrains-mono)' }}
              axisLine={{ stroke: 'var(--joborc-color-border)' }}
              tickLine={false}
            />

            <YAxis
              tick={{ fill: 'var(--joborc-color-fg-muted)', fontSize: 11, fontFamily: 'var(--font-jetbrains-mono)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(1)}k` : String(val))}
            />

            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || !payload.length) return null;
                return (
                  <div className="rounded-md border border-border bg-surface p-2.5 shadow-md">
                    <div className="mb-1.5 border-b border-border/80 pb-1 font-mono text-[11px] text-fg-muted">
                      {label}
                    </div>
                    <div className="space-y-1">
                      {payload.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-4 font-mono text-xs">
                          <span className="flex items-center gap-1.5 text-fg-secondary">
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name}:
                          </span>
                          <span className="font-semibold text-fg">
                            {formatNumber(Number(item.value) || 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }}
            />

            <Legend
              wrapperStyle={{
                paddingTop: '8px',
                fontSize: '11px',
                fontFamily: 'var(--font-jetbrains-mono)',
              }}
            />

            {/* Executions Series */}
            {(mode === 'executions' || mode === 'all') && (
              <Area
                type="monotone"
                dataKey="executions"
                name="Executions"
                stroke="var(--joborc-color-brand)"
                fill="url(#brandSeriesFill)"
                strokeWidth={1.75}
                activeDot={{ r: 4, stroke: 'var(--joborc-color-brand)', strokeWidth: 2, fill: 'var(--joborc-color-surface)' }}
              />
            )}

            {/* Failures Series if any */}
            {(mode === 'executions' || mode === 'all') && hasFailures && (
              <Area
                type="monotone"
                dataKey="failures"
                name="Failures"
                stroke="var(--joborc-color-danger)"
                fill="url(#dangerSeriesFill)"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
            )}

            {/* Compute Buckets if in compute or all mode */}
            {(mode === 'compute' || mode === 'all') && (
              <>
                <Area
                  type="monotone"
                  dataKey="computeLe1s"
                  name="Compute ≤1s"
                  stroke="var(--joborc-color-info, var(--joborc-color-fg-muted))"
                  fill="none"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="computeLe10s"
                  name="Compute ≤10s"
                  stroke="var(--joborc-color-success)"
                  fill="none"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="computeLe60s"
                  name="Compute ≤60s"
                  stroke="var(--joborc-color-warning, var(--joborc-color-brand))"
                  fill="none"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="computeLe15m"
                  name="Compute ≤15m"
                  stroke="var(--joborc-color-fg-muted)"
                  fill="none"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="computeGt15m"
                  name="Compute >15m"
                  stroke="var(--joborc-color-danger)"
                  fill="none"
                  strokeWidth={1.5}
                />
              </>
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
