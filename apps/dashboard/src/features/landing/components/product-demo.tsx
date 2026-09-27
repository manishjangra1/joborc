'use client';

import { JobStatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import {
  useInViewport,
  useJobLifecycle,
  usePrefersReducedMotion,
} from '@/features/landing/motion';

const PHASE_INDEX = { queued: 0, running: 1, succeeded: 2 } as const;
const PHASES = ['queued', 'running', 'succeeded'] as const;

export interface ProductDemoJob {
  jobType: string;
  id: string;
  queue: string;
  duration: string;
}

export function ProductDemo({
  jobs,
  workerId = 'wrk_04a1',
  region = 'iad',
  className,
}: {
  jobs: ProductDemoJob[];
  workerId?: string;
  region?: string;
  className?: string;
}) {
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.15 });
  const reduced = usePrefersReducedMotion();
  const { job, phase, cycle } = useJobLifecycle({
    jobs,
    active: inView && !reduced,
  });

  return (
    <div
      ref={ref}
      className={cn(
        'overflow-hidden border border-execution-border bg-execution-surface text-execution-surface-fg',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-execution-border px-4 py-4 sm:items-center sm:gap-4 sm:px-6 sm:py-5">
        <div className="min-w-0 text-left">
          <p className="truncate font-mono text-sm font-semibold sm:text-base">{job.jobType}</p>
          <p
            className="mt-1 truncate font-mono text-xs text-execution-surface-muted"
            title={`${job.id} · ${job.queue}`}
          >
            {job.id}
            <span className="mx-2 opacity-40">·</span>
            {job.queue}
          </p>
        </div>
        <JobStatusBadge status={phase} tone="execution" />
      </div>

      <div className="px-4 py-7 sm:px-6 sm:py-8">
        <ol
          key={cycle}
          className="relative grid grid-cols-3"
          aria-label="Job execution lifecycle"
        >
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-0 z-20 h-3.5 w-3.5 -translate-x-1/2 rounded-full transition-[left,background-color] duration-[var(--joborc-motion-duration-slow)] ease-[var(--joborc-motion-ease-presence)]',
              phase === 'succeeded' ? 'bg-success' : 'bg-execution',
            )}
            style={{ left: `${16.6667 + PHASE_INDEX[phase] * 33.3333}%` }}
          />
          {PHASES.map((state, index) => {
            const reached = index <= PHASE_INDEX[phase];
            const current = index === PHASE_INDEX[phase];
            return (
              <li key={state} className="relative min-w-0 text-center">
                {index > 0 ? (
                  <span className="absolute right-1/2 top-[7px] h-px w-full bg-execution-border">
                    <span
                      className={cn(
                        'block h-px origin-left bg-execution transition-transform duration-[var(--joborc-motion-duration-slow)]',
                        reached ? 'scale-x-100' : 'scale-x-0',
                      )}
                    />
                  </span>
                ) : null}
                <span
                  className={cn(
                    'relative z-10 mx-auto block h-3.5 w-3.5 rounded-full border-2 transition-colors duration-[var(--joborc-motion-duration-normal)]',
                    current
                      ? state === 'succeeded'
                        ? 'border-success bg-execution-surface'
                        : 'border-execution bg-execution-surface'
                      : reached
                        ? state === 'running'
                          ? 'border-execution bg-execution'
                          : 'border-execution-surface-muted bg-execution-surface-muted'
                        : 'border-execution-border bg-execution-surface',
                  )}
                />
                <p
                  className={cn(
                    'mt-4 font-mono text-[11px] font-semibold uppercase tracking-wider sm:text-xs',
                    current && state === 'running'
                      ? 'text-execution'
                      : current && state === 'succeeded'
                        ? 'text-success'
                        : reached
                          ? 'text-execution-surface-fg'
                          : 'text-execution-surface-muted',
                  )}
                >
                  {state}
                </p>
                <p className="mt-1 hidden font-mono text-[11px] text-execution-surface-muted sm:block">
                  {index === 0
                    ? '14:29:01.004'
                    : index === 1
                      ? '14:29:01.018'
                      : phase === 'succeeded'
                        ? `+${job.duration}`
                        : '—'}
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid grid-cols-2 border-t border-execution-border font-mono text-[11px] sm:grid-cols-4 sm:text-xs">
        <div className="px-3 py-3 text-execution-surface-muted sm:px-5">
          attempt <span className="text-execution-surface-fg">1 / 3</span>
        </div>
        <div className="border-l border-execution-border px-3 py-3 text-execution-surface-muted sm:px-5">
          worker <span className="text-execution-surface-fg">{workerId}</span>
        </div>
        <div className="border-t border-execution-border px-3 py-3 text-execution-surface-muted sm:border-l sm:border-t-0 sm:px-5">
          duration{' '}
          <span
            className={
              phase === 'succeeded' ? 'text-success' : 'text-execution-surface-fg'
            }
          >
            {phase === 'queued' ? '—' : phase === 'running' ? '86ms' : job.duration}
          </span>
        </div>
        <div className="border-l border-t border-execution-border px-3 py-3 text-right text-execution-surface-muted sm:border-t-0 sm:px-5">
          region <span className="text-execution-surface-fg">{region}</span>
        </div>
      </div>
    </div>
  );
}
