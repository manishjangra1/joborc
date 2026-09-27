import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { PublicContainer } from './public-container';

export type PublicSectionTone = 'default' | 'subtle' | 'execution' | 'inverse';

export function PublicSection({
  children,
  className,
  id,
  as: Tag = 'section',
  tone = 'default',
  containerWidth = 'frame',
  bleed = false,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: ElementType;
  tone?: PublicSectionTone;
  containerWidth?: 'frame' | 'wide' | 'content' | 'narrow';
  /** When true, children manage their own container (e.g. full-bleed bands). */
  bleed?: boolean;
}) {
  return (
    <Tag
      id={id}
      className={cn(
        'relative isolate scroll-mt-14',
        tone === 'default' && 'bg-transparent text-fg',
        tone === 'subtle' && 'bg-bg-subtle text-fg',
        tone === 'execution' && 'bg-execution-surface text-execution-surface-fg',
        tone === 'inverse' && 'bg-surface-inverse text-surface-inverse-fg',
        className,
      )}
    >
      {bleed ? children : (
        <PublicContainer width={containerWidth}>{children}</PublicContainer>
      )}
    </Tag>
  );
}
