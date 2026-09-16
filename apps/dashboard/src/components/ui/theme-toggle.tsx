'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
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
          'inline-flex h-8 w-8 items-center justify-center rounded border border-border bg-surface text-fg-muted select-none',
          className,
        )}
        aria-label="Toggle theme"
      >
        <Moon className="h-3.5 w-3.5 opacity-40" />
      </button>
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={cn(
        'inline-flex h-8 items-center justify-center rounded border border-border bg-surface text-fg-secondary hover:text-fg hover:bg-surface-elevated hover:border-border-strong transition-colors cursor-pointer select-none',
        size === 'icon' && !showLabel ? 'w-8' : 'px-2.5 text-xs',
        className,
      )}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-fg-secondary hover:text-fg transition-colors" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-fg-secondary hover:text-fg transition-colors" />
      )}
      {showLabel && <span className="ml-1.5 font-mono text-xs">{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
