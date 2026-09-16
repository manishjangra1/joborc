'use client';

import type { CSSProperties } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import {
  useInViewport,
  usePrefersReducedMotion,
  useStagedSequence,
} from '@/features/landing/motion';

export function FailureRecoverySection() {
  const { failureRecovery } = LANDING_CONFIG;
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.2 });
  const reduced = usePrefersReducedMotion();
  const stage = useStagedSequence({
    stageCount: failureRecovery.stages.length,
    timings: failureRecovery.stageTimings,
    pauseExtraMs: {
      [failureRecovery.pauseAfterStage.stage]: failureRecovery.pauseAfterStage.durationMs,
    },
    active: inView && !reduced,
  });
  const visibleStage = reduced ? failureRecovery.stages.length - 1 : stage;
  const stageCount = failureRecovery.stages.length;
  const edgePosition = 100 / (stageCount * 2);
  const markerPosition = ((visibleStage + 0.5) / stageCount) * 100;
  const timelineStyle = {
    '--edge-position': `${edgePosition}%`,
    '--marker-position': `${markerPosition}%`,
    '--stage-count': stageCount,
  } as CSSProperties;
  const { job } = failureRecovery;
  const currentStatus = failureRecovery.stages[visibleStage].status;
  const markerClass =
    currentStatus === 'failed'
      ? 'bg-error'
      : currentStatus === 'succeeded'
        ? 'bg-success'
        : 'bg-execution';

  return (
    <SectionBackground id="reliability" className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <h2 className="mx-auto max-w-3xl text-balance text-center font-sans text-3xl font-bold leading-tight tracking-[-0.035em] text-fg sm:text-4xl lg:text-5xl">
          {failureRecovery.headlineLine1}
          <br />
          {failureRecovery.headlineLine2}
        </h2>

        <div ref={ref} className="mx-auto mt-8 max-w-5xl sm:mt-10">
          <div className="overflow-hidden rounded-lg border border-border-strong bg-surface text-fg shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-5 sm:px-7">
              <div>
                <p className="font-mono text-sm font-semibold sm:text-base">{job.jobType}</p>
                <p className="mt-1 font-mono text-xs text-fg-muted">
                  {job.id} · attempt {job.attempt} / {job.maxAttempts}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-fg-muted">{job.recoveryMode}</span>
                <JobStatusBadge status={currentStatus} />
              </div>
            </div>

            <div className="px-5 py-5 sm:px-7 sm:py-7">
              <ol
                className="relative grid grid-cols-1 sm:[grid-template-columns:repeat(var(--stage-count),minmax(0,1fr))]"
                style={timelineStyle}
                aria-live="polite"
              >
                <span
                  className="absolute bottom-[var(--edge-position)] left-1.5 top-[var(--edge-position)] z-10 w-px bg-border sm:bottom-auto sm:left-[var(--edge-position)] sm:right-[var(--edge-position)] sm:top-1.5 sm:h-px sm:w-auto"
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'absolute left-1.5 top-[var(--marker-position)] z-30 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left,top,background-color] duration-700 ease-out sm:left-[var(--marker-position)] sm:top-1.5',
                    markerClass,
                  )}
                  aria-hidden="true"
                />
                {failureRecovery.stages.map((item, index) => {
                  const reached = index <= visibleStage;
                  const current = index === visibleStage;
                  return (
                    <li
                      key={item.status}
                      className={cn(
                        'relative grid min-h-20 grid-cols-[0.75rem_minmax(0,1fr)] items-stretch gap-3 transition-opacity duration-[var(--joborc-motion-duration-normal)] sm:block sm:min-h-0',
                        current ? 'opacity-100' : reached ? 'opacity-85' : 'opacity-65',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'z-20 h-2 w-2 place-self-center rounded-full border bg-surface sm:absolute sm:left-1/2 sm:top-1.5 sm:-translate-x-1/2 sm:-translate-y-1/2',
                          current
                            ? item.status === 'failed'
                              ? 'border-error'
                              : item.status === 'succeeded'
                                ? 'border-success'
                                : 'border-execution'
                            : 'border-border-strong',
                        )}
                      />
                      <div
                        className={cn(
                          'border-b border-border bg-transparent px-3 py-4 sm:mt-6 sm:border-b-0 sm:border-l sm:px-5 sm:pb-4 sm:pt-2',
                          index === 0 && 'sm:border-l-0',
                        )}
                      >
                        <JobStatusBadge status={item.status} inactive={!reached} />
                        <p className="mt-3 font-mono text-xs font-medium text-fg">{item.label}</p>
                        <p className="mt-1 font-mono text-xs text-fg-muted">{item.occurredAt}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
