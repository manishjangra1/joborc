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
  size = 'md',
  showLabel = false,
}: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const sizeClasses =
    size === 'sm'
      ? showLabel
        ? 'h-6 px-2 text-[11px]'
        : 'h-6 w-6'
      : size === 'lg'
        ? showLabel
          ? 'h-8 px-3 text-xs'
          : 'h-8 w-8'
        : showLabel
          ? 'h-7 px-2.5 text-xs'
          : 'h-7 w-7';

  const iconClasses = size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  if (!mounted) {
    return (
      <button
        type="button"
        className={cn(
          'inline-flex items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface text-fg-muted select-none',
          sizeClasses,
          className,
        )}
        aria-label="Toggle theme"
      >
        <Moon className={cn(iconClasses, 'opacity-40')} />
      </button>
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={cn(
        'inline-flex items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface text-fg-secondary hover:text-fg hover:bg-surface-elevated hover:border-border-strong transition-colors cursor-pointer select-none',
        sizeClasses,
        className,
      )}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? (
        <Sun className={cn(iconClasses, 'text-fg-secondary hover:text-fg transition-colors')} />
      ) : (
        <Moon className={cn(iconClasses, 'text-fg-secondary hover:text-fg transition-colors')} />
      )}
      {showLabel && <span className="ml-1.5 font-mono text-xs">{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
