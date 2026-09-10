'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ThemeToggleProps {
  className?: string;
  variant?: 'ghost' | 'outline' | 'secondary';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  showLabel?: boolean;
}

export function ThemeToggle({
  className,
  variant = 'outline',
  size = 'icon',
  showLabel = false,
}: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <button
        type="button"
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-fg-muted transition-colors select-none',
          className,
        )}
        aria-label="Toggle theme"
      >
        <Moon className="h-4 w-4 opacity-50" />
      </button>
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-2 rounded-[8px] border border-border bg-surface px-2.5 text-xs font-medium text-fg-secondary hover:text-fg hover:bg-surface-elevated hover:border-border-strong transition-all cursor-pointer shadow-sm select-none',
        size === 'icon' && 'w-9 px-0',
        className,
      )}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-warning transition-transform hover:rotate-45 duration-200" />
      ) : (
        <Moon className="h-4 w-4 text-fg-secondary transition-transform hover:-rotate-12 duration-200" />
      )}
      {showLabel && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
