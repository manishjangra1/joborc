'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface SectionBackgroundProps {
  glow?: boolean;
  grid?: boolean;
  borderBottom?: boolean;
  borderTop?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * SectionBackground
 * 
 * GitHub.com-grade dark-first technical infrastructure canvas.
 * Seamless dark gradient (#070B14 to #0A0F1D) with ambient radial lighting
 * and fine precision grid lines.
 */
export function SectionBackground({
  glow = true,
  grid = true,
  borderBottom = false,
  borderTop = false,
  className,
  children,
}: SectionBackgroundProps) {
  return (
    <section
      className={cn(
        'relative isolate bg-[#080C15] text-neutral-100 overflow-hidden',
        borderTop && 'border-t border-neutral-800/60',
        borderBottom && 'border-b border-neutral-800/60',
        className
      )}
    >
      {/* Background Ambient Glows & Grid */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden"
        aria-hidden="true"
      >
        {/* Ambient Top Glow */}
        {glow && (
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-brand/10 blur-[120px] rounded-full" />
        )}

        {/* Precision Technical Grid */}
        {grid && (
          <div className="absolute inset-0 bg-infra-grid opacity-[0.4] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_40%,#000_60%,transparent_100%)]" />
        )}

        {/* Micro-Noise Overlay */}
        <div className="absolute inset-0 bg-infra-noise opacity-20 mix-blend-overlay" />
      </div>

      {/* Section Content */}
      {children}
    </section>
  );
}
