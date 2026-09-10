import * as React from 'react';
import { cn } from '@/lib/utils';

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {}

/** Native checkbox — Ash black/white accent (no browser blue / brand lime). */
export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      type="checkbox"
      className={cn(
        'h-3.5 w-3.5 shrink-0 cursor-pointer rounded-[2px] border border-[var(--jobinn-control-border)] bg-[var(--jobinn-control-bg)]',
        'accent-[var(--jobinn-color-fg)]',
        'outline-none focus:outline-none focus-visible:outline-none',
        'focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-fg)_18%,transparent)]',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...props}
    />
  ),
);
Checkbox.displayName = 'Checkbox';
