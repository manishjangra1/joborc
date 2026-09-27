import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Subtle technical grid background.
 * Token-driven via --joborc-infra-grid-line; felt more than noticed.
 */
export function TechnicalGrid({
  children,
  className,
  enabled = true,
  as: Tag = 'div',
}: {
  children?: ReactNode;
  className?: string;
  enabled?: boolean;
  as?: 'div' | 'section' | 'main';
}) {
  return (
    <Tag
      className={cn(enabled && 'public-technical-grid', className)}
      data-grid={enabled ? 'on' : 'off'}
    >
      {children}
    </Tag>
  );
}
