import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[11px] font-mono font-medium tracking-tight border select-none transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-surface-elevated text-fg-secondary border-border',
        brand: 'bg-accent-muted text-execution border-execution/40',
        success: 'bg-success-muted text-success-fg border-success/30',
        warning: 'bg-warning-muted text-warning-fg border-warning/30',
        danger: 'bg-error-muted text-error-fg border-error/30',
        info: 'bg-info/10 text-info-fg border-info/30',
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
