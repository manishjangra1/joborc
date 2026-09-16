'use client';

import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import {
  useInViewport,
  usePrefersReducedMotion,
  useStagedSequence,
} from '@/features/landing/motion';

export function ProductConceptSection() {
  const { concept } = LANDING_CONFIG;
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.2 });
  const reduced = usePrefersReducedMotion();
  const activeStep = useStagedSequence({
    stageCount: 3,
    timings: [1500, 1500, 1700],
    active: inView && !reduced,
  });

  return (
    <SectionBackground className="bg-bg-subtle py-10 sm:py-14">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <h2 className="mx-auto max-w-3xl text-balance text-center font-sans text-[1.75rem] font-bold leading-tight tracking-[-0.035em] text-fg min-[380px]:text-3xl sm:text-4xl lg:text-5xl">
          {concept.headline}
        </h2>

        <div ref={ref} className="mx-auto mt-8 max-w-5xl sm:mt-12">
          <div className="overflow-hidden rounded-lg bg-surface shadow-card">
          <ol className="grid md:grid-cols-3">
            {concept.steps.map((step, index) => {
              return (
                <li
                  key={step.id}
                  className={cn(
                    'relative min-w-0 px-4 py-5 sm:px-6 sm:py-6 md:min-h-40 md:py-7',
                    index > 0 && 'border-t border-border md:border-l md:border-t-0',
                    step.id === 'joborc'
                      ? 'border-execution-border bg-execution-surface text-execution-surface-fg'
                      : 'bg-surface text-fg',
                  )}
                >
                    <p className={cn('font-mono text-[11px] font-semibold uppercase tracking-[0.16em]', step.id === 'joborc' ? 'text-execution' : 'text-fg-muted')}>
                      {step.action ?? 'work'}
                    </p>
                    <p className="mt-3 font-sans text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
                      {step.title}
                    </p>
                </li>
              );
            })}
          </ol>

          <div className="relative h-24 border-t border-border bg-surface-elevated">
            <span className="absolute left-[16.666%] right-[16.666%] top-1/2 h-px bg-border" aria-hidden="true" />
            <span
              className="absolute left-[16.666%] top-1/2 h-px origin-left bg-execution transition-[width] duration-700 ease-out"
              style={{ width: `${activeStep * 33.3333}%` }}
              aria-hidden="true"
            />
            {concept.steps.map((step, index) => (
              <span
                key={`${step.id}-node`}
                aria-hidden="true"
                className={cn(
                  'absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-surface-elevated transition-colors duration-300',
                  index === activeStep ? 'border-execution' : 'border-border-strong',
                )}
                style={{ left: `${16.6667 + index * 33.3333}%` }}
              />
            ))}
            <div
              className="absolute top-1/2 z-10 flex w-[calc(33.333%_-_0.5rem)] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded border border-border-strong bg-surface px-2 py-2 font-mono text-[10px] text-fg shadow-card transition-[left] duration-700 ease-out sm:w-48 sm:gap-2 sm:px-3 sm:text-sm"
              style={{ left: `${16.6667 + activeStep * 33.3333}%` }}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-execution" />
              <span className="truncate sm:hidden">email-job</span>
              <span className="hidden truncate sm:inline">send-welcome-email</span>
            </div>
          </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
