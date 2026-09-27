'use client';

import { cn } from '@/lib/utils';
import {
  useInViewport,
  usePrefersReducedMotion,
  useStagedSequence,
} from '@/features/landing/motion';

export interface ArchitectureStep {
  id: string;
  title: string;
  detail: string;
}

/**
 * Lightweight architecture visualization — not a diagramming library.
 * Stages highlight the path from application → observability.
 */
export function ArchitectureFlow({
  steps,
  className,
}: {
  steps: readonly ArchitectureStep[];
  className?: string;
}) {
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.2 });
  const reduced = usePrefersReducedMotion();
  const stage = useStagedSequence({
    stageCount: steps.length,
    timings: steps.map(() => 1400),
    active: inView && !reduced,
  });
  const active = reduced ? steps.length - 1 : stage;

  return (
    <div ref={ref} className={cn('border border-border bg-surface', className)}>
      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((step, index) => {
          const reached = index <= active;
          const current = index === active;
          return (
            <li
              key={step.id}
              className={cn(
                'relative border-b border-border p-5 sm:p-6',
                index % 2 === 1 && 'sm:border-l',
                index % 3 !== 0 && 'lg:border-l',
                index >= steps.length - (steps.length % 3 || 3) && 'lg:border-b-0',
                index >= steps.length - 2 && steps.length % 2 === 0 && 'sm:border-b-0',
                index === steps.length - 1 && 'border-b-0',
              )}
            >
              <div className="flex items-baseline gap-3">
                <span
                  className={cn(
                    'font-mono text-[11px] tabular-nums',
                    current ? 'text-brand' : reached ? 'text-fg-muted' : 'text-fg-subtle',
                  )}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2 w-2 rounded-full transition-colors duration-[var(--joborc-motion-duration-normal)]',
                    current
                      ? 'bg-brand'
                      : reached
                        ? 'bg-fg-muted'
                        : 'bg-border-strong',
                  )}
                />
              </div>
              <p
                className={cn(
                  'mt-3 font-sans text-lg font-semibold tracking-tight',
                  current ? 'text-fg' : 'text-fg-secondary',
                )}
              >
                {step.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{step.detail}</p>
            </li>
          );
        })}
      </ol>

      <div className="relative h-14 border-t border-border bg-surface-elevated">
        <span
          className="absolute left-[8%] right-[8%] top-1/2 h-px bg-border"
          aria-hidden="true"
        />
        <span
          className="absolute left-[8%] top-1/2 h-px origin-left bg-brand transition-[width] duration-[var(--joborc-motion-duration-slow)] ease-[var(--joborc-motion-ease-presence)]"
          style={{
            width: `${(active / Math.max(steps.length - 1, 1)) * 84}%`,
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 border border-border-strong bg-surface px-2.5 py-1.5 font-mono text-[10px] text-fg transition-[left] duration-[var(--joborc-motion-duration-slow)] ease-[var(--joborc-motion-ease-presence)] sm:text-xs"
          style={{ left: `${8 + (active / Math.max(steps.length - 1, 1)) * 84}%` }}
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-brand align-middle" />
          {steps[active]?.title}
        </div>
      </div>
    </div>
  );
}
