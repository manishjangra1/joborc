'use client';

import * as React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MetricTileProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
    tone?: 'positive' | 'negative' | 'neutral';
  };
  sparklineData?: number[];
  status?: 'healthy' | 'warning' | 'danger' | 'neutral' | 'brand';
  subtext?: string;
  className?: string;
  onClick?: () => void;
}

export function MetricTile({
  label,
  value,
  unit,
  delta,
  sparklineData = [12, 18, 14, 22, 19, 28, 24, 32, 29, 38],
  status = 'healthy',
  subtext,
  className,
  onClick,
}: MetricTileProps) {
  // Generate SVG path for sparkline
  const min = Math.min(...sparklineData);
  const max = Math.max(...sparklineData);
  const range = max - min || 1;
  const width = 80;
  const height = 24;
  const points = sparklineData.map((val, idx) => {
    const x = (idx / (sparklineData.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  });
  const pathD = `M ${points.join(' L ')}`;
  const areaD = `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`;

  const statusColors = {
    healthy: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
    neutral: 'bg-fg-muted',
    brand: 'bg-brand',
  };

  const deltaColors = {
    positive: 'text-success bg-success/10 border-success/20',
    negative: 'text-danger bg-danger/10 border-danger/20',
    neutral: 'text-fg-secondary bg-surface-elevated border-border',
  };

  const strokeColor =
    status === 'danger'
      ? 'var(--jobinn-color-danger)'
      : status === 'warning'
        ? 'var(--jobinn-color-warning)'
        : status === 'brand'
          ? 'var(--jobinn-color-brand)'
          : 'var(--jobinn-color-fg)';

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative flex flex-col justify-between rounded-lg border border-border bg-surface p-4 transition-all hover:border-border-strong hover:shadow-card',
        onClick && 'cursor-pointer',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn('h-2 w-2 rounded-full ring-2 ring-surface', statusColors[status])}
            aria-hidden
          />
          <span className="text-xs font-medium uppercase tracking-wider text-fg-secondary">
            {label}
          </span>
        </div>

        {delta ? (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-mono font-medium border',
              deltaColors[delta.tone || (delta.direction === 'up' ? 'positive' : 'negative')],
            )}
          >
            {delta.direction === 'up' ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : delta.direction === 'down' ? (
              <ArrowDownRight className="h-3 w-3" />
            ) : (
              <Minus className="h-3 w-3" />
            )}
            {delta.value}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tracking-tight text-fg sm:text-3xl">
              {value}
            </span>
            {unit ? (
              <span className="text-xs font-mono text-fg-muted">{unit}</span>
            ) : null}
          </div>
          {subtext ? (
            <p className="mt-0.5 text-[11px] text-fg-muted">{subtext}</p>
          ) : null}
        </div>

        {/* Sparkline Graphic */}
        <div className="shrink-0 pb-1" aria-hidden>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="overflow-visible opacity-70 transition-opacity group-hover:opacity-100"
          >
            <path
              d={areaD}
              fill={strokeColor}
              fillOpacity={0.08}
            />
            <path
              d={pathD}
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

export function MetricGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4',
        className,
      )}
    >
      {children}
    </div>
  );
}
