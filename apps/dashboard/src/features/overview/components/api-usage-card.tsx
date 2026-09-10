'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  ChevronRight,
  Globe,
  Radio,
  Terminal,
  Webhook,
  Zap,
} from 'lucide-react';
import { formatNumber } from '@/lib/format';
import type { ApiUsageMetric } from '@/types/models';
import { cn } from '@/lib/utils';

interface ApiUsageCardProps {
  metrics: ApiUsageMetric[];
  className?: string;
}

const icons: Record<string, React.ReactNode> = {
  'Node/Go SDK': <Zap className="h-3.5 w-3.5 text-brand" />,
  'REST HTTP API': <Globe className="h-3.5 w-3.5 text-info" />,
  'CLI & Workers': <Terminal className="h-3.5 w-3.5 text-fg-secondary" />,
  'Outbound Webhooks': <Webhook className="h-3.5 w-3.5 text-success" />,
};

export function ApiUsageCard({ metrics, className }: ApiUsageCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-card',
        className,
      )}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-fg-secondary" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
              API &amp; Ingest Protocol Usage
            </h3>
          </div>
          <span className="font-mono text-[11px] text-fg-muted">24h telemetry</span>
        </div>

        {/* Protocols Grid / Rows */}
        <div className="divide-y divide-border/60">
          {metrics.map((m) => (
            <div
              key={m.category}
              className="flex items-center justify-between py-2.5 text-xs font-mono first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded bg-surface-elevated border border-border">
                  {icons[m.category] ?? <Zap className="h-3.5 w-3.5" />}
                </span>
                <div>
                  <p className="font-semibold text-fg">{m.category}</p>
                  <p className="text-[10px] text-fg-muted">
                    {formatNumber(m.requests24h)} requests
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 text-right">
                <div>
                  <p className="font-bold text-fg">{m.avgLatencyMs}ms</p>
                  <p className="text-[10px] text-fg-muted">P50 Latency</p>
                </div>

                <div className="w-16">
                  <p
                    className={cn(
                      'text-[11px] font-bold',
                      m.errorRate > 0.05 ? 'text-warning' : 'text-success',
                    )}
                  >
                    {(m.errorRate * 100).toFixed(2)}% err
                  </p>
                  <p className="text-[10px] text-success font-medium">{m.trend}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
        <span className="font-mono text-[11px] text-fg-muted">
          Global edge rate limiting: Healthy
        </span>
        <Link
          href="/app/metrics"
          className="text-[11px] text-fg-secondary hover:text-fg flex items-center gap-1 font-mono"
        >
          Detailed Metrics <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
