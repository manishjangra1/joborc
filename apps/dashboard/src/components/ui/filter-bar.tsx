'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface FilterBarProps {
  children: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
}

/** Compact bordered filter toolbar used on operate collection pages. */
export function FilterBar({ children, trailing, className }: FilterBarProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border bg-surface p-2',
        className,
      )}
    >
      <div className="flex min-w-[280px] flex-1 flex-wrap items-center gap-2">{children}</div>
      {trailing ? <div className="flex shrink-0 items-center gap-2">{trailing}</div> : null}
    </div>
  );
}
