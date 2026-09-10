import * as React from 'react';
import { cn } from '@/lib/utils';
import { controlSurfaceClass } from '@/components/ui/control-styles';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

/** Shared text field — Ash & Lime control tokens (matches DateField / Select). */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full px-3.5 text-sm text-fg transition-colors',
        'placeholder:text-fg-muted',
        controlSurfaceClass,
        'disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:opacity-60',
        'aria-[invalid=true]:border-danger aria-[invalid=true]:focus:border-danger',
        'aria-[invalid=true]:focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-danger)_28%,transparent)]',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
