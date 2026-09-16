import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--joborc-radius-sm)] text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-accent text-accent-fg font-semibold hover:bg-accent-hover active:bg-brand-active shadow-sm active:scale-[0.99]',
        secondary:
          'bg-surface text-fg border border-border hover:bg-surface-elevated hover:border-border-strong active:scale-[0.99]',
        accent:
          'bg-accent text-accent-fg font-semibold hover:bg-accent-hover active:bg-brand-active active:scale-[0.99]',
        mono:
          'bg-fg text-surface hover:opacity-90 active:scale-[0.99] shadow-sm',
        ghost:
          'text-fg-secondary hover:text-fg hover:bg-surface-elevated',
        outline:
          'border border-border text-fg hover:bg-surface-elevated',
        inverse:
          'border border-surface-inverse-muted bg-surface-inverse text-surface-inverse-fg hover:bg-surface-inverse-elevated',
        danger:
          'bg-error text-error-fg hover:brightness-90 active:scale-[0.99]',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-4 text-xs sm:text-sm',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> { }

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

export { buttonVariants };
