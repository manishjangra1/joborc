import React from 'react';
import { cn } from '@/lib/utils';
import { ShieldCheck, Circle } from 'lucide-react';

interface BrowserFrameProps {
  url?: string;
  badgeText?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export function BrowserFrame({
  url = 'app.jobinn.dev/overview',
  badgeText = 'LIVE CLUSTER',
  children,
  className,
  contentClassName,
}: BrowserFrameProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-border bg-surface shadow-card transition-all duration-200',
        className
      )}
    >
      {/* Chrome / Title bar */}
      <div className="flex h-11 items-center justify-between border-b border-border bg-surface-elevated px-4">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-[#EF4444]/80 border border-[#EF4444]" />
          <div className="h-3 w-3 rounded-full bg-[#F59E0B]/80 border border-[#F59E0B]" />
          <div className="h-3 w-3 rounded-full bg-[#22C55E]/80 border border-[#22C55E]" />
        </div>

        {/* URL Bar */}
        <div className="flex h-7 max-w-sm flex-1 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-xs text-fg-secondary">
          <ShieldCheck className="h-3.5 w-3.5 text-success" />
          <span className="truncate font-mono font-medium text-fg">{url}</span>
        </div>

        {/* Live Cluster Ping */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-fg-secondary">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
          </span>
          <span className="hidden sm:inline font-mono uppercase tracking-wider">{badgeText}</span>
        </div>
      </div>

      {/* Frame content */}
      <div className={cn('p-4 sm:p-6 bg-bg/50', contentClassName)}>
        {children}
      </div>
    </div>
  );
}
