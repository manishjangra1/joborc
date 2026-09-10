import React from 'react';
import { cn } from '@/lib/utils';

interface SectionContainerProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  id?: string;
  eyebrow?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: 'left' | 'center';
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export function SectionContainer({
  id,
  eyebrow,
  title,
  subtitle,
  align = 'center',
  children,
  className,
  headerClassName,
  ...props
}: SectionContainerProps) {
  return (
    <section
      id={id}
      className={cn('relative py-16 sm:py-24 border-b border-border/60', className)}
      {...props}
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {(eyebrow || title || subtitle) && (
          <div
            className={cn(
              'mb-12 sm:mb-16 space-y-4',
              align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl text-left',
              headerClassName
            )}
          >
            {eyebrow && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-mono font-medium uppercase tracking-wider text-fg-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                {eyebrow}
              </div>
            )}
            {title && (
              <h2 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl lg:text-5xl">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-base text-fg-secondary sm:text-lg leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
