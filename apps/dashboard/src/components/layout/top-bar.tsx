'use client';

import { Menu, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { getMockSession } from '@/lib/session';

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const session = getMockSession();

  return (
    <header className="sticky top-0 z-30 flex h-topbar items-center gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
        <Input
          placeholder="Search jobs, queues, workers…"
          className="pl-9"
          aria-label="Search"
        />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle variant="outline" className="border-border" />

        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-fg">{session.projectName}</p>
          <p className="text-xs text-fg-muted">{session.organizationName}</p>
        </div>
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full bg-fg text-sm font-semibold text-surface"
          aria-label={session.user.displayName}
        >
          {session.user.displayName.slice(0, 1).toUpperCase()}
        </div>
      </div>
    </header>
  );
}
