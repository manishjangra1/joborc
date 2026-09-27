import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function SectionEyebrow({
  children,
  className,
  tone = 'brand',
}: {
  children: ReactNode;
  className?: string;
  tone?: 'brand' | 'muted' | 'execution';
}) {
  return (
    <p
      className={cn(
        'font-mono text-[11px] font-semibold uppercase tracking-[0.16em]',
        tone === 'brand' && 'text-brand',
        tone === 'muted' && 'text-fg-muted',
        tone === 'execution' && 'text-execution',
        className,
      )}
    >
      {children}
    </p>
  );
}
