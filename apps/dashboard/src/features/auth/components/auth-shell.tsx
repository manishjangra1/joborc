'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { TechnicalGrid } from '@/features/landing/components/technical-grid';
import { AUTH_CONFIG } from '@/config/auth';
import { cn } from '@/lib/utils';

/**
 * Shared authentication chrome: brand header + grid canvas + content region.
 */
export function AuthShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { brand, routes } = AUTH_CONFIG;

  return (
    <TechnicalGrid
      as="div"
      className={cn(
        'flex min-h-dvh flex-col text-fg',
        className,
      )}
    >
      <header className="shrink-0 border-b border-border bg-bg/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href={brand.homeUrl}
            className="group flex min-h-11 items-center gap-2.5"
            aria-label={`${brand.name} home`}
          >
            <LogoMark size={28} />
            <span className="font-sans text-[15px] font-bold tracking-tight text-fg">
              {brand.name}
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href={routes.home}
              className="hidden min-h-11 items-center px-2.5 font-mono text-xs text-fg-secondary transition-colors hover:text-fg sm:inline-flex"
            >
              ← Back to homepage
            </Link>
            <ThemeToggle className="h-10 w-10 border-border bg-surface" />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col justify-center">
          {children}
        </div>
      </main>
    </TechnicalGrid>
  );
}
