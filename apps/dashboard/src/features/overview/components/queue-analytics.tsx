'use client';

import * as React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart2, Clock, Layers } from 'lucide-react';
import { Tabs } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { MetricPoint } from '@/types/models';
import { cn } from '@/lib/utils';

interface QueueAnalyticsProps {
  data: MetricPoint[];
  title?: string;
  className?: string;
}

const timeRanges = [
  { id: '1h', label: '1h' },
  { id: '24h', label: '24h' },
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
];

const chartViews = [
  { id: 'throughput', label: 'Throughput & Errors' },
  { id: 'latency', label: 'Latency (P50/P95/P99)' },
  { id: 'depth', label: 'Depth & Concurrency' },
];

export function QueueAnalytics({ data, title = 'Queue & Execution Telemetry', className }: QueueAnalyticsProps) {
  const [selectedRange, setSelectedRange] = React.useState('24h');
  const [selectedView, setSelectedView] = React.useState('throughput');

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-fg-secondary" />
            <CardTitle className="text-sm font-mono font-semibold uppercase tracking-wider text-fg">
              {title}
            </CardTitle>
          </div>
          <p className="text-xs text-fg-muted mt-0.5">
            Distributed execution metrics across all worker pools
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            tabs={chartViews}
            value={selectedView}
            onChange={setSelectedView}
            className="text-xs"
          />

          <div className="flex items-center rounded-lg border border-border bg-surface-elevated p-0.5">
            {timeRanges.map((range) => (
              <button
                key={range.id}
                type="button"
                onClick={() => setSelectedRange(range.id)}
                className={cn(
                  'rounded px-2.5 py-1 text-xs font-mono font-medium transition-colors',
                  selectedRange === range.id
                    ? 'bg-surface text-fg shadow-card font-semibold'
                    : 'text-fg-secondary hover:text-fg',
                )}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {selectedView === 'throughput' ? (
              <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradThroughput" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--jobinn-color-brand)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--jobinn-color-brand)" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="gradFailures" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--jobinn-color-danger)" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="var(--jobinn-color-danger)" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--jobinn-color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="t"
                  tickLine={false}
                  axisLine={{ stroke: 'var(--jobinn-color-border)' }}
                  tick={{ fontSize: 11, fill: 'var(--jobinn-color-fg-muted)', fontFamily: 'var(--jobinn-font-mono)' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={{ stroke: 'var(--jobinn-color-border)' }}
                  tick={{ fontSize: 11, fill: 'var(--jobinn-color-fg-muted)', fontFamily: 'var(--jobinn-font-mono)' }}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="rounded-lg border border-border bg-surface p-2.5 font-mono text-xs shadow-lg space-y-1">
                        <p className="font-semibold text-fg border-b border-border pb-1">{label}</p>
                        <p className="text-fg flex items-center justify-between gap-4">
                          <span className="text-fg-secondary">Throughput:</span>
                          <span className="font-bold">{payload[0]?.value} jobs/min</span>
                        </p>
                        <p className="text-danger flex items-center justify-between gap-4">
                          <span>Failures:</span>
                          <span className="font-bold">{payload[1]?.value}</span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="throughput"
                  stroke="var(--jobinn-color-fg)"
                  strokeWidth={2}
                  fill="url(#gradThroughput)"
                  name="Jobs / min"
                />
                <Area
                  type="monotone"
                  dataKey="failures"
                  stroke="var(--jobinn-color-danger)"
                  strokeWidth={2}
                  fill="url(#gradFailures)"
                  name="Failures"
                />
              </AreaChart>
            ) : selectedView === 'latency' ? (
              <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--jobinn-color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="t"
                  tickLine={false}
                  axisLine={{ stroke: 'var(--jobinn-color-border)' }}
                  tick={{ fontSize: 11, fill: 'var(--jobinn-color-fg-muted)', fontFamily: 'var(--jobinn-font-mono)' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={{ stroke: 'var(--jobinn-color-border)' }}
                  tick={{ fontSize: 11, fill: 'var(--jobinn-color-fg-muted)', fontFamily: 'var(--jobinn-font-mono)' }}
                  unit="ms"
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="rounded-lg border border-border bg-surface p-2.5 font-mono text-xs shadow-lg space-y-1">
                        <p className="font-semibold text-fg border-b border-border pb-1">{label}</p>
                        <p className="text-fg-secondary flex items-center justify-between gap-4">
                          <span>P50 Latency:</span>
                          <span className="font-bold text-fg">{payload[0]?.value}ms</span>
                        </p>
                        <p className="text-warning flex items-center justify-between gap-4">
                          <span>P95 Latency:</span>
                          <span className="font-bold">{payload[1]?.value}ms</span>
                        </p>
                        <p className="text-danger flex items-center justify-between gap-4">
                          <span>P99 Latency:</span>
                          <span className="font-bold">{payload[2]?.value}ms</span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="latencyP50"
                  stroke="var(--jobinn-color-fg-secondary)"
                  strokeWidth={1.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="latencyP95"
                  stroke="var(--jobinn-color-warning)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="latencyP99"
                  stroke="var(--jobinn-color-danger)"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            ) : (
              <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--jobinn-color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="t"
                  tickLine={false}
                  axisLine={{ stroke: 'var(--jobinn-color-border)' }}
                  tick={{ fontSize: 11, fill: 'var(--jobinn-color-fg-muted)', fontFamily: 'var(--jobinn-font-mono)' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={{ stroke: 'var(--jobinn-color-border)' }}
                  tick={{ fontSize: 11, fill: 'var(--jobinn-color-fg-muted)', fontFamily: 'var(--jobinn-font-mono)' }}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="rounded-lg border border-border bg-surface p-2.5 font-mono text-xs shadow-lg space-y-1">
                        <p className="font-semibold text-fg border-b border-border pb-1">{label}</p>
                        <p className="text-fg flex items-center justify-between gap-4">
                          <span className="text-fg-secondary">Queue Backlog Depth:</span>
                          <span className="font-bold">{payload[0]?.value}</span>
                        </p>
                        <p className="text-info flex items-center justify-between gap-4">
                          <span>Active Concurrency:</span>
                          <span className="font-bold">{payload[1]?.value} workers</span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="queueDepth"
                  fill="var(--jobinn-color-fg)"
                  radius={[3, 3, 0, 0]}
                  name="Queue Depth"
                />
                <Bar
                  dataKey="concurrency"
                  fill="var(--jobinn-color-brand)"
                  radius={[3, 3, 0, 0]}
                  name="Concurrency"
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between border-t border-border pt-3 text-xs font-mono text-fg-muted">
          <div className="flex flex-wrap items-center gap-4">
            {selectedView === 'throughput' ? (
              <>
                <span className="flex items-center gap-1.5 text-fg">
                  <span className="h-2 w-2 rounded-full bg-fg" /> Ingest Throughput (jobs/min)
                </span>
                <span className="flex items-center gap-1.5 text-danger">
                  <span className="h-2 w-2 rounded-full bg-danger" /> Failures / Retries
                </span>
              </>
            ) : selectedView === 'latency' ? (
              <>
                <span className="flex items-center gap-1.5 text-fg-secondary">
                  <span className="h-2 w-2 rounded-full bg-fg-secondary" /> P50 Median
                </span>
                <span className="flex items-center gap-1.5 text-warning">
                  <span className="h-2 w-2 rounded-full bg-warning" /> P95 SLA
                </span>
                <span className="flex items-center gap-1.5 text-danger">
                  <span className="h-2 w-2 rounded-full bg-danger" /> P99 Tail Latency
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1.5 text-fg">
                  <span className="h-2.5 w-2.5 rounded-sm bg-fg" /> Backlog Queue Depth
                </span>
                <span className="flex items-center gap-1.5 text-fg-secondary">
                  <span className="h-2.5 w-2.5 rounded-sm bg-brand" /> Active Concurrency
                </span>
              </>
            )}
          </div>
          <span>Rolling 24h sample resolution: 1h</span>
        </div>
      </CardContent>
    </Card>
  );
}
