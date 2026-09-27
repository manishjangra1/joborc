'use client';

import * as React from 'react';
import { SideNav } from '@/components/layout/side-nav';
import { TopBar } from '@/components/layout/top-bar';
import { FEATURE_FLAGS } from '@/config/feature-flags';
import { CommandPalette } from '@/features/command-palette/command-palette';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-bg">
      <SideNav open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={() => setNavOpen(true)} />
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1500px]">{children}</div>
        </main>
      </div>
      {FEATURE_FLAGS.commandPalette ? <CommandPalette /> : null}
    </div>
  );
}
