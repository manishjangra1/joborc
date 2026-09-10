'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { DashboardPreview } from './dashboard-preview';
import { AuthPanel } from './auth-panel';

export interface AuthLayoutProps {
  mode: 'login' | 'signup';
  className?: string;
}

export function AuthLayout({ mode, className }: AuthLayoutProps) {
  return (
    <main
      className={cn(
        'relative min-h-screen w-full bg-[#F7F7F4] dark:bg-[#0E0F11] text-fg selection:bg-fg selection:text-surface flex flex-col justify-center',
        className
      )}
    >
      {/* Faint Technical Matrix Pattern (2% opacity) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.025] dark:opacity-[0.04]"
        style={{
          backgroundImage: `
            radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)
          `,
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />

      {/* Main Split Layout Container */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 md:py-12 lg:px-12 xl:px-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8 xl:gap-16">
          {/* Left Column: Product Showcase (55-60%) - Hidden on mobile/tablet */}
          <section
            aria-label="Product Showcase and Live Telemetry"
            className="hidden lg:flex lg:col-span-7 xl:col-span-7 flex-col justify-center pr-4 xl:pr-8"
          >
            <DashboardPreview />
          </section>

          {/* Right Column: Authentication Panel (40-45%) */}
          <section
            aria-label="Authentication Panel"
            className="lg:col-span-5 xl:col-span-5 flex justify-center lg:justify-end"
          >
            <AuthPanel mode={mode} />
          </section>
        </div>
      </div>
    </main>
  );
}
