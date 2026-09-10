'use client';

import * as React from 'react';
import { MetricTile, MetricGrid } from '@/components/ui/metric-tile';
import { formatDurationMs, formatNumber } from '@/lib/format';
import type { OverviewMetrics, Queue, Worker } from '@/types/models';

interface SystemHealthGridProps {
  metrics: OverviewMetrics;
  queues: Queue[];
  workers: Worker[];
  onSelectMetric?: (metricKey: string) => void;
}

export function SystemHealthGrid({
  metrics,
  queues = [],
  workers = [],
  onSelectMetric,
}: SystemHealthGridProps) {
  const totalQueueDepth = (queues || []).reduce((acc, q) => acc + q.depth, 0);
  const activeWorkers = (workers || []).filter((w) => w.status === 'online').length;
  const workerHealthPct = Math.round((activeWorkers / ((workers || []).length || 1)) * 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-muted">
          Live System Health &amp; Telemetry
        </h2>
        <span className="text-[11px] font-mono text-fg-muted">24h rolling delta</span>
      </div>

      <MetricGrid>
        {/* Tile 1: Queue Depth */}
        <MetricTile
          label="Queue Depth"
          value={formatNumber(totalQueueDepth)}
          unit="jobs"
          subtext="Total pending across 21 queues"
          delta={{ value: '-8.4%', direction: 'down', tone: 'positive' }}
          status={totalQueueDepth > 100 ? 'warning' : 'healthy'}
          sparklineData={[68, 54, 48, 62, 58, 44, 38, 42, 36, totalQueueDepth]}
          onClick={() => onSelectMetric?.('depth')}
        />

        {/* Tile 2: Worker Health */}
        <MetricTile
          label="Worker Health"
          value={`${workerHealthPct}%`}
          unit={`${metrics.workersOnline} active`}
          subtext="3 nodes draining / 1 offline"
          delta={{ value: '+2.1%', direction: 'up', tone: 'positive' }}
          status={workerHealthPct >= 90 ? 'healthy' : 'warning'}
          sparklineData={[92, 94, 94, 96, 96, 98, 96, 98, 99, workerHealthPct]}
          onClick={() => onSelectMetric?.('workers')}
        />

        {/* Tile 3: Throughput */}
        <MetricTile
          label="Throughput"
          value={formatNumber(metrics.jobsPerMin)}
          unit="jobs/min"
          subtext="~68.6 jobs/sec avg ingest"
          delta={{ value: '+14.8%', direction: 'up', tone: 'positive' }}
          status="healthy"
          sparklineData={[3200, 3400, 3600, 3800, 3900, 4100, 3950, 4200, 4050, metrics.jobsPerMin]}
          onClick={() => onSelectMetric?.('throughput')}
        />

        {/* Tile 4: Success Rate */}
        <MetricTile
          label="Success Rate"
          value={`${metrics.successRate ?? 99.2}%`}
          unit="SLA > 99.0%"
          subtext="4.18M successful executions"
          delta={{ value: '+0.1%', direction: 'up', tone: 'positive' }}
          status="healthy"
          sparklineData={[98.9, 99.0, 99.1, 99.0, 99.2, 99.3, 99.2, 99.1, 99.2, metrics.successRate ?? 99.2]}
          onClick={() => onSelectMetric?.('success')}
        />

        {/* Tile 5: Failure Rate */}
        <MetricTile
          label="Failure Rate"
          value={`${(100 - (metrics.successRate ?? 99.2)).toFixed(2)}%`}
          unit="5 failed / 15m"
          subtext="Stripe API gateway timeout"
          delta={{ value: '-0.2%', direction: 'down', tone: 'positive' }}
          status={metrics.failures > 10 ? 'danger' : metrics.failures > 0 ? 'warning' : 'healthy'}
          sparklineData={[1.2, 1.0, 0.9, 1.1, 0.8, 0.7, 0.9, 0.8, 0.7, 0.8]}
          onClick={() => onSelectMetric?.('failures')}
        />

        {/* Tile 6: Retry Rate */}
        <MetricTile
          label="Retry Rate"
          value={`${metrics.retryRate ?? 0.8}%`}
          unit="auto-resolved"
          subtext="Exponential backoff active"
          delta={{ value: '-0.4%', direction: 'down', tone: 'positive' }}
          status="healthy"
          sparklineData={[1.4, 1.2, 1.1, 0.9, 0.9, 0.8, 0.9, 0.8, 0.7, metrics.retryRate ?? 0.8]}
          onClick={() => onSelectMetric?.('retries')}
        />

        {/* Tile 7: Average Runtime */}
        <MetricTile
          label="Avg Runtime"
          value={formatDurationMs(metrics.avgRuntimeMs)}
          unit="P50"
          subtext="Optimized lock contention"
          delta={{ value: '-12ms', direction: 'down', tone: 'positive' }}
          status="healthy"
          sparklineData={[520, 510, 495, 502, 490, 485, 480, 488, 482, metrics.avgRuntimeMs]}
          onClick={() => onSelectMetric?.('runtime')}
        />

        {/* Tile 8: Processing Latency (P95) */}
        <MetricTile
          label="P95 Latency"
          value={formatDurationMs(metrics.p95LatencyMs ?? 1180)}
          unit="P95"
          subtext="Target SLA &lt; 2000ms"
          delta={{ value: '-35ms', direction: 'down', tone: 'positive' }}
          status="healthy"
          sparklineData={[1320, 1280, 1240, 1210, 1190, 1205, 1180, 1195, 1175, metrics.p95LatencyMs ?? 1180]}
          onClick={() => onSelectMetric?.('p95')}
        />
      </MetricGrid>
    </div>
  );
}
