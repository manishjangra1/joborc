import React from 'react';
import { cn } from '@/lib/utils';

export interface SectionBackgroundProps {
  noise?: boolean;
  borderBottom?: boolean;
  borderTop?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * SectionBackground
 * 
 * Clean, unified, understated infrastructure background surface.
 * Provides a quiet, ultra-subtle technical grid and micro-texture
 * with zero visual clutter, no floating symbols, and seamless light/dark rendering.
 */
export function SectionBackground({
  noise = true,
  borderBottom = false,
  borderTop = false,
  className,
  children,
}: SectionBackgroundProps) {
  return (
    <section
      className={cn(
        'relative isolate bg-bg text-fg',
        borderTop && 'border-t border-border/60',
        borderBottom && 'border-b border-border/60',
        className
      )}
    >
      {/* Underlying Technical Texture Layer */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden"
        aria-hidden="true"
      >
        {/* Subtle Micro-Noise */}
        {noise && (
          <div className="absolute inset-0 bg-infra-noise opacity-30 mix-blend-overlay" />
        )}

        {/* Faint Precision Grid with smooth perimeter fade */}
        <div className="absolute inset-0 bg-infra-grid [mask-image:radial-gradient(ellipse_75%_60%_at_50%_50%,#000_60%,transparent_100%)] opacity-60" />
      </div>

      {/* Section Content */}
      {children}
    </section>
  );
}
