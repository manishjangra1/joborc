import type { ReactNode } from 'react';
import { LandingNavbar } from '@/features/landing/components/landing-navbar';
import { LandingFooter } from '@/features/landing/components/landing-footer';

/**
 * Shared public chrome: sticky nav + framed column + footer.
 * Uses app Ash & Lime tokens (bg/fg/brand).
 */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-bg text-fg overflow-x-hidden">
      <div
        className="pointer-events-none absolute inset-0 z-[60] mx-auto w-full max-w-[1240px]"
        aria-hidden="true"
      >
        <div className="absolute inset-y-0 left-0 w-px bg-neutral-300 dark:bg-[#2A2A2A]" />
        <div className="absolute inset-y-0 right-0 w-px bg-neutral-300 dark:bg-[#2A2A2A]" />
      </div>
      <LandingNavbar />
      <div className="flex-1">{children}</div>
      <LandingFooter />
    </div>
  );
}
