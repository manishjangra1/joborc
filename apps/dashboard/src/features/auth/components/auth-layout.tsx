'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { LogoMark } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { AuthPanel } from './auth-panel';
import { AUTH_CONFIG } from '@/config/auth';

export interface AuthLayoutProps {
  mode: 'login' | 'signup';
  className?: string;
}

export function AuthLayout({ mode, className }: AuthLayoutProps) {
  return (
    <div
      className={cn(
        'h-screen w-full bg-bg text-fg flex flex-col justify-between selection:bg-fg/15 overflow-hidden',
        className
      )}
    >
      {/* Top Navbar Lockup */}
      <header className="w-full shrink-0 border-b border-border/60 bg-bg/80 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href={AUTH_CONFIG.brand.homeUrl}
            className="group flex items-center gap-2.5 transition-opacity hover:opacity-90"
            aria-label={`${AUTH_CONFIG.brand.name} home`}
          >
            <LogoMark size={28} className="transition-transform group-hover:scale-105" />
            <span className="font-sans text-sm sm:text-base font-bold tracking-tight text-fg">
              {AUTH_CONFIG.brand.name}
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="text-xs font-mono text-fg-secondary hover:text-fg hover:bg-surface-elevated px-2.5 py-1 rounded transition-colors hidden sm:inline-block"
            >
              ← Back to homepage
            </Link>
            <ThemeToggle className="h-8 w-8 border-border bg-surface" />
          </div>
        </div>
      </header>

      {/* Main Centered Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-3 sm:p-4 min-h-0 overflow-y-auto">
        <AuthPanel mode={mode} />
      </main>
    </div>
  );
}
