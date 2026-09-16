import type { ReactNode } from 'react';
import { LandingNavbar } from '@/features/landing/components/landing-navbar';
import { LandingFooter } from '@/features/landing/components/landing-footer';
import { GlobalExecutionSignal } from '@/features/landing/components/global-execution-signal';

/**
 * Shared public chrome: fixed nav + framed column + footer.
 * Uses app semantic tokens (bg/fg/brand).
 *
 * Do not put overflow-x-hidden on this root — CSS computes overflow-y to auto
 * when overflow-x is clipped, which breaks sticky/fixed marketing chrome.
 */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="landing-canvas relative flex min-h-screen flex-col text-fg">
      <div
        className="pointer-events-none fixed inset-y-0 left-1/2 z-[60] w-[calc(100%-4rem)] max-w-[1240px] -translate-x-1/2 sm:w-[calc(100%-5rem)] lg:w-[calc(100%-6rem)]"
        aria-hidden="true"
      >
        <div className="absolute inset-y-0 left-0 w-px bg-border" />
        <div className="absolute inset-y-0 right-0 w-px bg-border" />
      </div>
      <GlobalExecutionSignal />
      <LandingNavbar />
      {/* Spacer matches LandingNavbar h-16 so content clears the fixed bar */}
      <div className="h-16 shrink-0" aria-hidden="true" />
      <div className="relative z-10 flex-1 overflow-x-clip">{children}</div>
      <div className="relative z-10">
        <LandingFooter />
      </div>
    </div>
  );
}
