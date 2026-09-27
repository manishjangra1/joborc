import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Public site content width + gutters.
 * Matches the marketing frame (max-w 1240px).
 */
export function PublicContainer({
  children,
  className,
  as: Tag = 'div',
  width = 'frame',
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  /** frame = full marketing column; content = readable prose; wide = product demos */
  width?: 'frame' | 'wide' | 'content' | 'narrow';
}) {
  return (
    <Tag
      className={cn(
        'mx-auto w-full px-4 sm:px-6 lg:px-8',
        width === 'frame' && 'max-w-[1240px]',
        width === 'wide' && 'max-w-5xl',
        width === 'content' && 'max-w-3xl',
        width === 'narrow' && 'max-w-xl',
        className,
      )}
    >
      {children}
    </Tag>
  );
}
