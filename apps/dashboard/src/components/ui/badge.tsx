import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border',
  {
    variants: {
      variant: {
        default: 'bg-surface-elevated text-fg-secondary border-border',
        brand: 'bg-brand text-fg border-transparent',
        success: 'bg-surface text-success border-success',
        warning: 'bg-surface text-warning border-warning',
        danger: 'bg-surface text-danger border-danger',
        info: 'bg-surface text-info border-info',
        muted: 'bg-surface-elevated text-fg-secondary border-border',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
