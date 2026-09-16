import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface SectionBackgroundProps {
  /** Subtle precision grid — use sparingly (hero only by default). */
  grid?: boolean;
  className?: string;
  children?: ReactNode;
  id?: string;
  executionNode?: string;
  as?: 'section' | 'div';
}

/**
 * Transparent marketing chapter over the shared infrastructure canvas.
 * Grid is optional and never a dominant decoration.
 */
export function SectionBackground({
  grid = false,
  className,
  children,
  id,
  executionNode,
  as: Tag = 'section',
}: SectionBackgroundProps) {
  return (
    <Tag
      id={id}
      data-execution-node={executionNode}
      className={cn('relative isolate text-fg', className)}
    >
      {grid ? (
        <div
          className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute inset-0 bg-infra-grid opacity-70 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,var(--joborc-color-fg)_35%,transparent_100%)]" />
        </div>
      ) : null}
      {children}
    </Tag>
  );
}
