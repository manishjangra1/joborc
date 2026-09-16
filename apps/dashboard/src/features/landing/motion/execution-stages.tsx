'use client';

import { cn } from '@/lib/utils';
import type { JobStatus } from '@/types/models';
import { JobStatusBadge } from '@/components/ui/status-badge';

export interface ExecutionStage {
  status: JobStatus;
  label?: string;
}

export interface ExecutionStagesProps {
  stages: ExecutionStage[];
  activeIndex: number;
  orientation?: 'horizontal' | 'vertical';
  /** Large product-readable scale (default). Use compact only for dense chrome. */
  size?: 'lg' | 'md';
  className?: string;
}

/**
 * Job-state lifecycle strip — the homepage signature motion language.
 * Large by default so states remain readable at a glance.
 */
export function ExecutionStages({
  stages,
  activeIndex,
  orientation = 'horizontal',
  size = 'lg',
  className,
}: ExecutionStagesProps) {
  const large = size === 'lg';

  if (orientation === 'vertical') {
    return (
      <ol className={cn('flex flex-col', className)} aria-live="polite">
        {stages.map((stage, index) => {
          const reached = index <= activeIndex;
          const current = index === activeIndex;

          return (
            <li key={`${stage.status}-${index}`} className="flex flex-col">
              <div
                className={cn(
                  'flex items-center gap-4 rounded-md border transition-[border-color,background-color,opacity] duration-[var(--joborc-motion-duration-normal)]',
                  large ? 'px-5 py-4' : 'px-3 py-2',
                  current
                    ? 'border-border-strong bg-surface-elevated opacity-100'
                    : reached
                      ? 'border-border bg-surface opacity-90'
                      : 'border-border/70 bg-bg opacity-45',
                )}
              >
                <JobStatusBadge
                  status={stage.status}
                  inactive={!reached}
                  className={large ? 'px-3 py-1.5 text-sm sm:text-base' : undefined}
                />
                {stage.label ? (
                  <div className="min-w-0 text-left">
                    <p className={cn('mt-0.5 text-fg-muted', large ? 'text-sm' : 'text-xs')}>
                      {stage.label}
                    </p>
                  </div>
                ) : null}
              </div>

              {index < stages.length - 1 ? (
                <div className="flex justify-start pl-8" aria-hidden="true">
                  <span
                    className={cn(
                      'w-px transition-colors duration-[var(--joborc-motion-duration-normal)]',
                      large ? 'h-5' : 'h-3',
                      index < activeIndex ? 'bg-execution' : 'bg-border',
                    )}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol
      className={cn(
        'grid w-full',
        large
          ? 'grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4'
          : 'flex flex-wrap items-center justify-center gap-2 sm:gap-3',
        className,
      )}
      aria-live="polite"
    >
      {stages.map((stage, index) => {
        const reached = index <= activeIndex;
        const current = index === activeIndex;

        return (
          <li key={`${stage.status}-${index}`} className="relative min-w-0">
            <div
              className={cn(
                'h-full rounded-md border transition-[border-color,background-color,opacity] duration-[var(--joborc-motion-duration-normal)]',
                large ? 'px-5 py-5' : 'px-3 py-2',
                current
                  ? 'border-border-strong bg-surface-elevated opacity-100'
                  : reached
                    ? 'border-border bg-surface opacity-90'
                    : 'border-border/70 bg-bg opacity-45',
              )}
            >
              <div className="flex items-center gap-3">
                <JobStatusBadge
                  status={stage.status}
                  inactive={!reached}
                  className={large ? 'px-3 py-1.5 text-sm sm:text-base' : undefined}
                />
                {index < stages.length - 1 && large ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'ml-auto hidden text-sm font-mono lg:inline',
                      index < activeIndex ? 'text-execution' : 'text-fg-muted',
                    )}
                  >
                    →
                  </span>
                ) : null}
              </div>
              {stage.label ? (
                <p className={cn('mt-3 text-fg-muted', large ? 'text-sm' : 'text-xs')}>
                  {stage.label}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
