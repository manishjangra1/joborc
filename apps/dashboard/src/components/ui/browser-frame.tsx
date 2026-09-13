import React from 'react';
import { cn } from '@/lib/utils';
import { ShieldCheck } from 'lucide-react';

interface BrowserFrameProps {
  url?: string;
  badgeText?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export function BrowserFrame({
  url = 'app.joborc.dev/overview',
  badgeText = 'LIVE CLUSTER',
  children,
  className,
  contentClassName,
}: BrowserFrameProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[var(--joborc-radius-sm)] border border-border bg-surface shadow-card transition-all duration-200',
        className
      )}
    >
      {/* Chrome / Title bar */}
      <div className="flex h-10 items-center justify-between border-b border-border bg-surface-elevated px-4">
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
          <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
          <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
        </div>

        {/* URL Bar */}
        <div className="flex h-6 max-w-xs flex-1 items-center justify-center gap-1.5 rounded border border-border bg-surface px-2.5 text-[11px] text-fg-muted font-mono">
          <span className="text-fg-muted opacity-60">https://</span>
          <span className="truncate font-medium text-fg">{url}</span>
        </div>

        {/* Live Cluster Status */}
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-fg-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          <span className="hidden sm:inline uppercase tracking-wider">{badgeText}</span>
        </div>
      </div>

      {/* Frame content */}
      <div className={cn('p-4 sm:p-6 bg-bg', contentClassName)}>
        {children}
      </div>
    </div>
  );
}
