'use client';

import * as React from 'react';
import { Webhook, Activity, Radio, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { WebhookOperationalStats } from './types';
import { cn } from '@/lib/utils';

interface WebhookSummaryStripProps {
  stats: WebhookOperationalStats;
  className?: string;
}

export function WebhookSummaryStrip({ stats, className }: WebhookSummaryStripProps) {
  const isHealthy = stats.failed24h === 0;

  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 rounded-lg border border-border bg-surface p-3',
        className
      )}
    >
      {/* Endpoints */}
      <div className="flex flex-col justify-between border-r-0 sm:border-r border-border/60 pr-3">
        <div className="flex items-center gap-1.5 text-xs text-fg-muted">
          <Webhook className="h-3.5 w-3.5 text-brand shrink-0" />
          <span className="font-medium">Endpoints</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="text-xl font-bold font-mono tracking-tight text-fg">
            {stats.totalEndpoints}
          </span>
          <span className="text-xs text-fg-muted font-mono">
            ({stats.enabledEndpoints} active)
          </span>
        </div>
      </div>

      {/* Subscribed Events */}
      <div className="flex flex-col justify-between border-r-0 lg:border-r border-border/60 pr-3">
        <div className="flex items-center gap-1.5 text-xs text-fg-muted">
          <Radio className="h-3.5 w-3.5 text-fg-secondary shrink-0" />
          <span className="font-medium">Subscribed Topics</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="text-xl font-bold font-mono tracking-tight text-fg">
            {stats.distinctSubscribedEvents}
          </span>
          <span className="text-xs text-fg-muted">event types</span>
        </div>
      </div>

      {/* Deliveries */}
      <div className="flex flex-col justify-between border-r-0 sm:border-r border-border/60 pr-3">
        <div className="flex items-center gap-1.5 text-xs text-fg-muted">
          <Activity className="h-3.5 w-3.5 text-fg-secondary shrink-0" />
          <span className="font-medium">Deliveries (24h)</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="text-xl font-bold font-mono tracking-tight text-fg">
            {stats.deliveries24h.toLocaleString()}
          </span>
          <span className="text-xs text-fg-muted">total</span>
        </div>
      </div>

      {/* Failed Deliveries */}
      <div className="flex flex-col justify-between border-r-0 lg:border-r border-border/60 pr-3">
        <div className="flex items-center gap-1.5 text-xs text-fg-muted">
          {stats.failed24h > 0 ? (
            <AlertTriangle className="h-3.5 w-3.5 text-danger shrink-0" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
          )}
          <span className="font-medium">Failed (24h)</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span
            className={cn(
              'text-xl font-bold font-mono tracking-tight',
              stats.failed24h > 0 ? 'text-danger' : 'text-fg'
            )}
          >
            {stats.failed24h.toLocaleString()}
          </span>
          <span className="text-xs text-fg-muted">
            {stats.failed24h === 0 ? 'healthy' : 'attention'}
          </span>
        </div>
      </div>

      {/* Success Rate */}
      <div className="flex flex-col justify-between col-span-2 sm:col-span-1">
        <div className="flex items-center gap-1.5 text-xs text-fg-muted">
          <span className="font-medium">Success Rate</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span
            className={cn(
              'text-xl font-bold font-mono tracking-tight',
              stats.successRate == null
                ? 'text-fg-muted'
                : stats.successRate >= 99
                  ? 'text-success'
                  : stats.successRate >= 90
                    ? 'text-warning'
                    : 'text-danger'
            )}
          >
            {stats.successRate != null ? `${stats.successRate.toFixed(1)}%` : '—'}
          </span>
          <span className="text-xs text-fg-muted">
            {stats.deliveries24h > 0 ? 'operational' : 'no traffic'}
          </span>
        </div>
      </div>
    </div>
  );
}
