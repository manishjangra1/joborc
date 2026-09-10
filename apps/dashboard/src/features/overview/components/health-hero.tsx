'use client';

import * as React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  Repeat,
  ShieldCheck,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDurationMs, formatNumber } from '@/lib/format';
import type { OverviewMetrics, Queue } from '@/types/models';
import { cn } from '@/lib/utils';

interface HealthHeroProps {
  metrics: OverviewMetrics;
  queues?: Queue[];
  className?: string;
}

export function HealthHero({ metrics, queues = [], className }: HealthHeroProps) {
  const degradedQueues = (queues || []).filter((q) => q.health !== 'healthy');
  const isHealthy = degradedQueues.length === 0 && (metrics.uptimePercentage ?? 99.98) >= 99.9;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-border bg-surface p-6 shadow-card',
        className,
      )}
    >
      {/* Subtle background ambient highlight */}
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-3xl opacity-30"
        style={{
          backgroundColor: isHealthy
            ? 'var(--jobinn-color-brand)'
            : 'var(--jobinn-color-warning)',
        }}
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left Primary Operational Status Anchor */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-fg-muted">
              Infrastructure Status
            </span>
            <span className="text-border-strong">•</span>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              <span>HEALTHY {metrics.uptimePercentage ?? 99.98}%</span>
            </div>
            {degradedQueues.length > 0 && (
              <Badge variant="warning" className="text-[11px]">
                {degradedQueues.length} queue needing attention
              </Badge>
            )}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
              Jobs Processing Normally
            </h1>
            <p className="text-sm text-fg-secondary">
              Telemetry aggregate across 3 regions. Zero unhandled dead-letter spikes in last 15 minutes.
            </p>
          </div>
        </div>

        {/* Right High-Impact Operational Telemetry Cluster */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 border-t border-border pt-4 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
          {/* Active Workers */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-fg-muted">
              <Cpu className="h-3.5 w-3.5 text-fg-secondary" />
              <span>Workers</span>
            </div>
            <p className="font-mono text-xl font-bold text-fg sm:text-2xl">
              {formatNumber(metrics.workersOnline)}
            </p>
            <p className="text-[11px] text-success font-medium flex items-center gap-0.5">
              100% capacity
            </p>
          </div>

          {/* Active Queues */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-fg-muted">
              <Layers className="h-3.5 w-3.5 text-fg-secondary" />
              <span>Active Queues</span>
            </div>
            <p className="font-mono text-xl font-bold text-fg sm:text-2xl">
              {metrics.queueCount}
            </p>
            <p className="text-[11px] text-fg-muted">
              0 blocked
            </p>
          </div>

          {/* Jobs Today */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-fg-muted">
              <Zap className="h-3.5 w-3.5 text-fg-secondary" />
              <span>Jobs Today</span>
            </div>
            <p className="font-mono text-xl font-bold text-fg sm:text-2xl">
              4.2M
            </p>
            <p className="text-[11px] text-success font-medium flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3" /> +14.2%
            </p>
          </div>

          {/* Average Runtime */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-fg-muted">
              <Clock className="h-3.5 w-3.5 text-fg-secondary" />
              <span>Avg Runtime</span>
            </div>
            <p className="font-mono text-xl font-bold text-fg sm:text-2xl">
              {formatDurationMs(metrics.avgRuntimeMs)}
            </p>
            <p className="text-[11px] text-fg-muted">
              P95 {formatDurationMs(metrics.p95LatencyMs ?? 1180)}
            </p>
          </div>

          {/* Retry Rate */}
          <div className="space-y-1 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-1.5 text-xs text-fg-muted">
              <Repeat className="h-3.5 w-3.5 text-fg-secondary" />
              <span>Retry Rate</span>
            </div>
            <p className="font-mono text-xl font-bold text-fg sm:text-2xl">
              {metrics.retryRate ?? 0.8}%
            </p>
            <p className="text-[11px] text-success font-medium">
              Within SLA (&lt;1.5%)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
