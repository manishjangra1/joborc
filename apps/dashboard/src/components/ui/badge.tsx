import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[11px] font-mono font-medium tracking-tight border select-none transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-surface-elevated text-fg-secondary border-border',
        brand: 'bg-brand/15 text-fg border-brand/40',
        success: 'bg-success/10 text-success border-success/30',
        warning: 'bg-warning/10 text-warning border-warning/30',
        danger: 'bg-danger/10 text-danger border-danger/30',
        info: 'bg-info/10 text-info border-info/30',
        muted: 'bg-surface text-fg-muted border-border',
        neutral: 'bg-surface-elevated text-fg border-border-strong',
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
