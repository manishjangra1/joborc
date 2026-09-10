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
      className={cn('relative py-20 sm:py-28 border-b border-border/60', className)}
      {...props}
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {(eyebrow || title || subtitle) && (
          <div
            className={cn(
              'mb-14 sm:mb-20 space-y-3.5',
              align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl text-left',
              headerClassName
            )}
          >
            {eyebrow && (
              <div className="flex items-center gap-2 justify-center">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-fg-muted">
                  {eyebrow}
                </span>
              </div>
            )}
            {title && (
              <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl leading-[1.15]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-sm text-fg-secondary sm:text-base leading-relaxed max-w-2xl mx-auto">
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
