'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import type { TelemetryMetricConfig } from '@/config/auth';

export interface TelemetryCardProps {
  metric: TelemetryMetricConfig;
  className?: string;
}

export function TelemetryCard({ metric, className }: TelemetryCardProps) {
  const [displayValue, setDisplayValue] = useState(metric.value);

  // Subtle live telemetry pulse for authentic enterprise feel
  useEffect(() => {
    if (metric.id === 'jobs-sec') {
      const interval = setInterval(() => {
        const delta = Math.floor(Math.random() * 25) - 12;
        const nextVal = (metric.numericBase + delta).toLocaleString();
        setDisplayValue(nextVal);
      }, 2400);
      return () => clearInterval(interval);
    }

    if (metric.id === 'queue-depth') {
      const interval = setInterval(() => {
        const delta = Math.floor(Math.random() * 7) - 3;
        const nextVal = Math.max(80, metric.numericBase + delta).toString();
        setDisplayValue(nextVal);
      }, 3100);
      return () => clearInterval(interval);
    }
  }, [metric]);

  return (
    <div
      className={cn(
        'rounded-[12px] border border-border bg-surface/95 px-3.5 py-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.06)] backdrop-blur-sm transition-all duration-200',
        'hover:border-border-strong select-none',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-fg-muted">
          {metric.label}
        </span>
        <span className="flex h-2 w-2 items-center justify-center">
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              metric.tone === 'success'
                ? 'bg-success animate-pulse'
                : metric.tone === 'info'
                ? 'bg-info'
                : 'bg-fg-muted'
            )}
          />
        </span>
      </div>

      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="font-mono text-base sm:text-lg font-bold tracking-tight text-fg">
          {displayValue}
        </span>
        {metric.unit && (
          <span className="font-mono text-[11px] text-fg-muted">
            {metric.unit}
          </span>
        )}
      </div>
    </div>
  );
}
