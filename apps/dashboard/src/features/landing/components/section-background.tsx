import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * @deprecated Prefer PublicSection for new work.
 * Kept for incremental migration of existing sections.
 */
export interface SectionBackgroundProps {
  className?: string;
  children?: ReactNode;
  id?: string;
  as?: 'section' | 'div';
}

export function SectionBackground({
  className,
  children,
  id,
  as: Tag = 'section',
}: SectionBackgroundProps) {
  return (
    <Tag id={id} className={cn('relative isolate scroll-mt-14 text-fg', className)}>
      {children}
    </Tag>
  );
}
