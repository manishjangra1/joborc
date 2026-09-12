import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const cardVariants = cva(
  'rounded-[var(--jobinn-radius-sm)] transition-colors duration-150',
  {
    variants: {
      variant: {
        default: 'border border-border bg-surface text-fg',
        elevated: 'border border-border bg-surface-elevated text-fg',
        inverted:
          'border border-[#222222] bg-[#0A0A0A] text-[#FAFAF8] dark:border-border dark:bg-surface dark:text-fg shadow-card',
        contrast:
          'border border-fg/80 bg-surface text-fg shadow-card',
        ghost: 'border border-border bg-transparent text-fg',
        subtle: 'border border-border/60 bg-surface/50 text-fg',
      },
      padding: {
        none: 'p-0',
        sm: 'p-3 sm:p-4',
        default: 'p-5 sm:p-6',
        lg: 'p-6 sm:p-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'none',
    },
  },
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export function Card({ className, variant, padding, ...props }: CardProps) {
  const isDarkInverted = variant === 'inverted';
  return (
    <div
      data-theme={isDarkInverted ? 'dark' : undefined}
      className={cn(cardVariants({ variant, padding }), className)}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-col gap-1 p-5 pb-0', className)} {...props} />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'text-base font-semibold tracking-tight text-fg',
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs text-fg-secondary leading-relaxed', className)} {...props} />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />;
}

