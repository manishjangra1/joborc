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
        'relative h-screen max-h-screen w-full bg-bg text-fg selection:bg-fg selection:text-surface flex flex-col lg:flex-row overflow-hidden',
        className
      )}
    >
      {/* Faint Technical Dot Matrix Background on left showcase */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.03] dark:opacity-[0.04]"
        style={{
          backgroundImage: `
            radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)
          `,
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />

      {/* Left Half: Product Showcase & Telemetry (58-60%) */}
      <section
        aria-label="Jobinn Platform Overview"
        className="hidden lg:flex lg:w-[56%] xl:w-[60%] h-full flex-col justify-between p-6 sm:p-8 lg:p-10 xl:p-12 relative z-10 overflow-hidden"
      >
        <DashboardPreview />
      </section>

      {/* Right Half: Authentication Panel (40-44%) */}
      <section
        aria-label="Authentication"
        className="w-full lg:w-[44%] xl:w-[40%] h-full flex flex-col relative z-10 overflow-hidden"
      >
        <AuthPanel mode={mode} />
      </section>
    </main>
  );
}
