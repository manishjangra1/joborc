import React from 'react';
import { cn } from '@/lib/utils';

export interface TechnicalCardFrameProps {
  children: React.ReactNode;
  cornerMarkers?: boolean;
  ambientGlow?: boolean;
  surroundingGrid?: boolean;
  headerTag?: string;
  className?: string;
  containerClassName?: string;
}

/**
 * TechnicalCardFrame
 * 
 * Framing container for high-value product previews, code blocks, and consoles.
 * Adds precision corner tick markers, subtle ambient lighting, and surrounding
 * coordinate guides to give interactive elements depth without flashy effects.
 */
export function TechnicalCardFrame({
  children,
  cornerMarkers = true,
  ambientGlow = true,
  surroundingGrid = false,
  headerTag,
  className,
  containerClassName,
}: TechnicalCardFrameProps) {
  return (
    <div className={cn('relative', containerClassName)}>
      {/* 1. Ambient Lighting Beneath Card */}
      {ambientGlow && (
        <div
          className="pointer-events-none absolute -inset-2 -z-10 rounded-xl bg-gradient-to-b from-brand/[0.04] via-transparent to-transparent blur-xl"
          aria-hidden="true"
        />
      )}

      {/* 2. Surrounding Fine Grid Environment */}
      {surroundingGrid && (
        <div
          className="pointer-events-none absolute -inset-4 -z-20 bg-infra-grid opacity-30 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]"
          aria-hidden="true"
        />
      )}

      {/* 3. Corner Technical Crosshairs */}
      {cornerMarkers && (
        <div
          className="pointer-events-none absolute inset-0 -z-0 select-none overflow-visible"
          aria-hidden="true"
        >
          {/* Top-Left */}
          <span className="absolute -top-2.5 -left-2.5 font-mono text-[10px] text-fg-muted/40 dark:text-fg-muted/50 leading-none">
            ┌
          </span>
          {/* Top-Right */}
          <span className="absolute -top-2.5 -right-2.5 font-mono text-[10px] text-fg-muted/40 dark:text-fg-muted/50 leading-none">
            ┐
          </span>
          {/* Bottom-Left */}
          <span className="absolute -bottom-2.5 -left-2.5 font-mono text-[10px] text-fg-muted/40 dark:text-fg-muted/50 leading-none">
            └
          </span>
          {/* Bottom-Right */}
          <span className="absolute -bottom-2.5 -right-2.5 font-mono text-[10px] text-fg-muted/40 dark:text-fg-muted/50 leading-none">
            ┘
          </span>

          {/* Optional Tag on corner frame */}
          {headerTag && (
            <span className="absolute -top-3.5 right-4 bg-bg px-1.5 font-mono text-[9px] uppercase tracking-widest text-fg-muted/60">
              {headerTag}
            </span>
          )}
        </div>
      )}

      {/* 4. Wrapped Product Component */}
      <div className={cn('relative z-10', className)}>
        {children}
      </div>
    </div>
  );
}
