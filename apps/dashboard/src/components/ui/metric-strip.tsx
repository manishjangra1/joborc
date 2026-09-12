import * as React from 'react';
import { cn } from '@/lib/utils';

export interface MetricItem {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'danger' | 'success' | 'warning' | 'brand';
  href?: string;
}

export interface MetricStripProps {
  metrics: MetricItem[];
  className?: string;
}

export function MetricStrip({ metrics, className }: MetricStripProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border rounded-lg border border-border bg-surface text-fg',
        metrics.length === 2 && 'sm:grid-cols-2',
        metrics.length === 3 && 'sm:grid-cols-3',
        metrics.length === 4 && 'sm:grid-cols-2 lg:grid-cols-4',
        metrics.length >= 5 && 'sm:grid-cols-3 lg:grid-cols-5',
        className,
      )}
    >
      {metrics.map((item, idx) => {
        const content = (
          <div
            key={item.label || idx}
            className={cn(
              'flex flex-col justify-between px-4 py-3 transition-colors',
              item.href && 'hover:bg-surface-elevated/50 cursor-pointer',
              // handle borders for 2x2 wrapping on small mobile
              idx % 2 === 1 ? 'border-l sm:border-l-0 border-border' : '',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                {item.label}
              </span>
              {item.hint ? (
                <span className="truncate text-[11px] text-fg-secondary">
                  {item.hint}
                </span>
              ) : null}
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={cn(
                  'font-mono text-xl font-semibold tracking-tight sm:text-2xl',
                  item.tone === 'danger' && 'text-danger',
                  item.tone === 'success' && 'text-success',
                  item.tone === 'warning' && 'text-warning',
                  item.tone === 'brand' && 'text-brand',
                  (!item.tone || item.tone === 'default') && 'text-fg',
                )}
              >
                {item.value}
              </span>
            </div>
          </div>
        );

        if (item.href) {
          return (
            <a key={item.label || idx} href={item.href} className="contents">
              {content}
            </a>
          );
        }

        return content;
      })}
    </div>
  );
}
