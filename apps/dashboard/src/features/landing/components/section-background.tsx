import React from 'react';
import { cn } from '@/lib/utils';

export type BackgroundVariant =
  | 'none'
  | 'grid'
  | 'technical'
  | 'nodes'
  | 'pipeline'
  | 'terminal'
  | 'data'
  | 'state'
  | 'radial'
  | 'cta'
  | 'noise';

export interface SectionBackgroundProps {
  variant?: BackgroundVariant;
  glow?: boolean | 'brand' | 'subtle' | 'center' | 'top';
  crosshairs?: boolean;
  noise?: boolean;
  borderBottom?: boolean;
  borderTop?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * SectionBackground
 * 
 * Centralized, reusable background system for Jobinn marketing homepage.
 * Renders understated, 90% content / 10% atmosphere technical infrastructure
 * textures, precision grids, system maps, pipelines, and radial lighting.
 */
export function SectionBackground({
  variant = 'none',
  glow,
  crosshairs = false,
  noise = true,
  borderBottom = false,
  borderTop = false,
  className,
  children,
}: SectionBackgroundProps) {
  return (
    <div
      className={cn(
        'relative isolate overflow-hidden',
        borderTop && 'border-t border-border',
        borderBottom && 'border-b border-border',
        className
      )}
    >
      {/* 1. Underlying Texture / Variant Layer */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden"
        aria-hidden="true"
      >
        {/* Subtle Noise Texture on all textured sections */}
        {noise && (
          <div className="absolute inset-0 bg-infra-noise opacity-70 mix-blend-overlay" />
        )}

        {/* --- Variant: Precision Technical Grid --- */}
        {variant === 'grid' && (
          <>
            <div className="absolute inset-0 bg-infra-grid [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-80" />
            {crosshairs && (
              <div className="absolute inset-0 hidden sm:block">
                {/* Precision intersection crosshairs */}
                <span className="absolute top-12 left-12 font-mono text-[10px] text-fg/20 select-none">┼</span>
                <span className="absolute top-12 right-12 font-mono text-[10px] text-fg/20 select-none">┼</span>
                <span className="absolute bottom-12 left-12 font-mono text-[10px] text-fg/20 select-none">┼</span>
                <span className="absolute bottom-12 right-12 font-mono text-[10px] text-fg/20 select-none">┼</span>
              </div>
            )}
          </>
        )}

        {/* --- Variant: Abstract System Map / Distributed Nodes --- */}
        {variant === 'nodes' && (
          <>
            <div className="absolute inset-0 bg-infra-grid opacity-50" />
            <svg
              className="absolute inset-0 h-full w-full stroke-fg/[0.08] dark:stroke-fg/[0.12] fill-fg/[0.15] dark:fill-fg/[0.25]"
              xmlns="http://www.w3.org/2000/svg"
              width="100%"
              height="100%"
            >
              <defs>
                <pattern
                  id="system-map-nodes"
                  width="280"
                  height="160"
                  patternUnits="userSpaceOnUse"
                >
                  {/* Subtle Node Graph Paths */}
                  <path
                    d="M 20 80 L 80 80 L 140 40 L 200 40 L 260 80"
                    fill="none"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <path
                    d="M 80 80 L 140 120 L 200 120 L 260 80"
                    fill="none"
                    strokeWidth="1"
                  />
                  {/* Micro Node Dots */}
                  <circle cx="20" cy="80" r="2.5" />
                  <circle cx="80" cy="80" r="2" />
                  <circle cx="140" cy="40" r="2" />
                  <circle cx="200" cy="40" r="2" />
                  <circle cx="140" cy="120" r="2" />
                  <circle cx="200" cy="120" r="2" />
                  <circle cx="260" cy="80" r="3" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#system-map-nodes)" />
            </svg>
          </>
        )}

        {/* --- Variant: Execution Pipeline Tracks --- */}
        {variant === 'pipeline' && (
          <>
            <svg
              className="absolute inset-0 h-full w-full stroke-fg/[0.07] dark:stroke-fg/[0.1] fill-fg/[0.18]"
              xmlns="http://www.w3.org/2000/svg"
              width="100%"
              height="100%"
            >
              <defs>
                <pattern
                  id="pipeline-tracks"
                  width="360"
                  height="120"
                  patternUnits="userSpaceOnUse"
                >
                  {/* Horizontal Flow Tracks */}
                  <line x1="0" y1="30" x2="360" y2="30" strokeWidth="1" />
                  <line x1="0" y1="60" x2="360" y2="60" strokeWidth="1" strokeDasharray="4 4" />
                  <line x1="0" y1="90" x2="360" y2="90" strokeWidth="1" />
                  {/* Vertical Partition connectors */}
                  <line x1="180" y1="30" x2="180" y2="90" strokeWidth="1" />
                  {/* Waypoints */}
                  <circle cx="60" cy="30" r="2.5" />
                  <circle cx="180" cy="60" r="2" />
                  <circle cx="300" cy="90" r="2.5" />
                  <circle cx="180" cy="30" r="1.5" />
                  <circle cx="180" cy="90" r="1.5" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#pipeline-tracks)" />
            </svg>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-bg/40" />
          </>
        )}

        {/* --- Variant: Terminal & Scanline Environment --- */}
        {variant === 'terminal' && (
          <>
            <div className="absolute inset-0 bg-infra-scanlines opacity-60" />
            <div className="absolute inset-0 bg-infra-grid opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_60%,transparent_100%)]" />
          </>
        )}

        {/* --- Variant: Observability Data Streams --- */}
        {variant === 'data' && (
          <>
            <div className="absolute inset-0 bg-infra-data-tracks opacity-70" />
            <svg
              className="absolute inset-0 h-full w-full stroke-fg/[0.06] dark:stroke-fg/[0.09]"
              xmlns="http://www.w3.org/2000/svg"
              width="100%"
              height="100%"
            >
              <defs>
                <pattern
                  id="data-ticks"
                  width="180"
                  height="48"
                  patternUnits="userSpaceOnUse"
                >
                  <line x1="30" y1="0" x2="30" y2="6" strokeWidth="1" />
                  <line x1="90" y1="0" x2="90" y2="10" strokeWidth="1" />
                  <line x1="150" y1="0" x2="150" y2="6" strokeWidth="1" />
                  <circle cx="90" cy="24" r="1.5" className="fill-fg/[0.15]" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#data-ticks)" />
            </svg>
          </>
        )}

        {/* --- Variant: State Transition & Recovery Graph --- */}
        {variant === 'state' && (
          <>
            <svg
              className="absolute inset-0 h-full w-full stroke-fg/[0.07] dark:stroke-fg/[0.1] fill-fg/[0.15]"
              xmlns="http://www.w3.org/2000/svg"
              width="100%"
              height="100%"
            >
              <defs>
                <pattern
                  id="state-graph-pattern"
                  width="320"
                  height="140"
                  patternUnits="userSpaceOnUse"
                >
                  {/* Retry Loop & State Fallback Routing */}
                  <path
                    d="M 40 40 L 160 40 L 220 80 L 280 80"
                    fill="none"
                    strokeWidth="1"
                  />
                  <path
                    d="M 160 40 L 160 100 L 100 100 L 100 40"
                    fill="none"
                    strokeWidth="1"
                    strokeDasharray="2 3"
                  />
                  <circle cx="40" cy="40" r="2.5" />
                  <circle cx="160" cy="40" r="2" />
                  <circle cx="160" cy="100" r="2" />
                  <circle cx="100" cy="100" r="2" />
                  <circle cx="280" cy="80" r="3" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#state-graph-pattern)" />
            </svg>
          </>
        )}

        {/* --- Variant: Technical Matrix & Column Guides --- */}
        {variant === 'technical' && (
          <>
            <div className="absolute inset-0 bg-infra-dots opacity-60" />
            <div className="absolute inset-0 bg-infra-grid opacity-40 [mask-image:linear-gradient(to_bottom,transparent_0%,#000_15%,#000_85%,transparent_100%)]" />
          </>
        )}

        {/* --- Variant: Final CTA Panel Focus --- */}
        {variant === 'cta' && (
          <>
            <div className="absolute inset-0 bg-infra-dots opacity-40" />
            <div className="absolute inset-0 [background:radial-gradient(circle_at_center,var(--jobinn-color-brand)/0.06_0%,transparent_70%)]" />
          </>
        )}

        {/* --- Variant: Standalone Radial Focus --- */}
        {variant === 'radial' && (
          <div className="absolute inset-0 [background:radial-gradient(ellipse_60%_40%_at_50%_30%,var(--jobinn-infra-radial-glow,rgba(0,0,0,0.04))_0%,transparent_100%)]" />
        )}

        {/* 2. Optional Ambient Glow Modifiers */}
        {glow === 'center' && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[450px] w-[700px] rounded-full [background:radial-gradient(circle,var(--jobinn-color-brand)/0.04_0%,transparent_70%)] blur-2xl" />
        )}
        {glow === 'top' && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[350px] w-[800px] rounded-full [background:radial-gradient(ellipse_at_top,var(--jobinn-color-brand)/0.05_0%,transparent_70%)] blur-2xl" />
        )}
        {glow === 'brand' && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 h-[300px] w-[600px] rounded-full [background:radial-gradient(circle,var(--jobinn-color-brand)/0.06_0%,transparent_65%)] blur-3xl" />
        )}
        {glow === 'subtle' && (
          <div className="absolute inset-0 [background:radial-gradient(circle_at_50%_30%,var(--jobinn-infra-radial-glow,rgba(0,0,0,0.03))_0%,transparent_70%)]" />
        )}
      </div>

      {/* 3. Section Foreground Content */}
      {children}
    </div>
  );
}
