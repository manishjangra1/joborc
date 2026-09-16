import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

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
    <Tag id={id} className={cn('relative isolate scroll-mt-16 text-fg', className)}>
      {children}
    </Tag>
  );
}
