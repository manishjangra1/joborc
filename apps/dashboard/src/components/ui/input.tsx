import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

/** Shared text field — Ash & Lime control tokens (matches FormField / Select trigger). */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-[var(--jobinn-radius-sm)] border border-border bg-surface px-3.5 text-sm text-fg transition-colors',
        'placeholder:text-fg-muted',
        'hover:border-border-strong',
        /* Kill browser default (often blue) outline; use token focus only */
        'outline-none focus:outline-none focus-visible:outline-none',
        'focus:border-fg focus:ring-2 focus:ring-fg/20',
        'focus-visible:border-fg focus-visible:ring-2 focus-visible:ring-fg/20',
        'disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:opacity-60',
        'aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/30',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
