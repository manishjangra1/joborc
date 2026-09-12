import React from 'react';
import { cn } from '@/lib/utils';

export interface TechnicalDividerProps {
  label?: string;
  tag?: string;
  withCrosshairs?: boolean;
  className?: string;
}

/**
 * TechnicalDivider
 * 
 * An understated horizontal technical rule with coordinate tick marks
 * and optional section tags that span container boundaries.
 */
export function TechnicalDivider({
  label,
  tag,
  withCrosshairs = true,
  className,
}: TechnicalDividerProps) {
  return (
    <div
      className={cn(
        'relative w-full overflow-hidden select-none pointer-events-none py-1',
        className
      )}
      aria-hidden="true"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="relative flex items-center justify-between border-t border-border/50">
          {withCrosshairs && (
            <>
              {/* Left corner crosshair */}
              <span className="absolute -top-[7px] -left-1 font-mono text-[9px] text-fg-muted/40">
                ┼
              </span>
              {/* Right corner crosshair */}
              <span className="absolute -top-[7px] -right-1 font-mono text-[9px] text-fg-muted/40">
                ┼
              </span>
            </>
          )}

          {/* Optional Center or Side Technical Badges */}
          {label && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg px-2 text-[9px] font-mono tracking-widest text-fg-muted uppercase">
              {label}
            </div>
          )}

          {tag && (
            <div className="absolute top-1/2 right-6 -translate-y-1/2 bg-bg px-2 text-[9px] font-mono text-fg-muted/60">
              {tag}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
