import type { ReactNode } from 'react';
import { LandingNavbar } from '@/features/landing/components/landing-navbar';
import { LandingFooter } from '@/features/landing/components/landing-footer';

/**
 * Shared public chrome: fixed nav + framed column + footer.
 * Uses app Ash & Lime tokens (bg/fg/brand).
 *
 * Do not put overflow-x-hidden on this root — CSS computes overflow-y to auto
 * when overflow-x is clipped, which breaks sticky/fixed marketing chrome.
 */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-bg text-fg">
      <div
        className="pointer-events-none fixed inset-0 z-[40] mx-auto w-full max-w-[1240px]"
        aria-hidden="true"
      >
        <div className="absolute inset-y-0 left-0 w-px bg-neutral-300 dark:bg-[#2A2A2A]" />
        <div className="absolute inset-y-0 right-0 w-px bg-neutral-300 dark:bg-[#2A2A2A]" />
      </div>
      <LandingNavbar />
      {/* Spacer matches LandingNavbar h-16 so content clears the fixed bar */}
      <div className="h-16 shrink-0" aria-hidden="true" />
      <div className="relative z-0 flex-1 overflow-x-clip">{children}</div>
      <LandingFooter />
    </div>
  );
}
