'use client';

import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { PublicSection } from './public-section';
import { SectionEyebrow } from './section-eyebrow';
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
    <PublicSection tone="subtle" className="py-14 sm:py-20">
      <div className="mx-auto max-w-3xl text-center">
        <SectionEyebrow tone="muted">{concept.eyebrow}</SectionEyebrow>
        <h2 className="mt-3 text-balance font-sans text-[1.75rem] font-bold leading-tight tracking-[-0.035em] text-fg min-[380px]:text-3xl sm:text-4xl lg:text-[2.75rem]">
          {concept.headline}
        </h2>
      </div>

      <div ref={ref} className="mx-auto mt-10 max-w-4xl sm:mt-12">
        <div className="overflow-hidden border border-border bg-surface">
          <ol className="grid md:grid-cols-3">
            {concept.steps.map((step, index) => (
              <li
                key={step.id}
                className={cn(
                  'relative min-w-0 px-5 py-6 sm:px-6 sm:py-7 md:min-h-36',
                  index > 0 && 'border-t border-border md:border-l md:border-t-0',
                  step.id === 'joborc'
                    ? 'border-execution-border bg-execution-surface text-execution-surface-fg'
                    : 'bg-surface text-fg',
                )}
              >
                <p
                  className={cn(
                    'font-mono text-[11px] font-semibold uppercase tracking-[0.14em]',
                    step.id === 'joborc' ? 'text-execution' : 'text-fg-muted',
                  )}
                >
                  {step.action ?? 'work'}
                </p>
                <p className="mt-3 font-sans text-xl font-bold tracking-tight sm:text-2xl">
                  {step.title}
                </p>
              </li>
            ))}
          </ol>

          <div className="relative h-20 border-t border-border bg-surface-elevated">
            <span
              className="absolute left-[16.666%] right-[16.666%] top-1/2 h-px bg-border"
              aria-hidden="true"
            />
            <span
              className="absolute left-[16.666%] top-1/2 h-px origin-left bg-execution transition-[width] duration-[var(--joborc-motion-duration-slow)] ease-[var(--joborc-motion-ease-presence)]"
              style={{ width: `${activeStep * 33.3333}%` }}
              aria-hidden="true"
            />
            {concept.steps.map((step, index) => (
              <span
                key={`${step.id}-node`}
                aria-hidden="true"
                className={cn(
                  'absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-surface-elevated transition-colors duration-[var(--joborc-motion-duration-normal)]',
                  index === activeStep ? 'border-execution' : 'border-border-strong',
                )}
                style={{ left: `${16.6667 + index * 33.3333}%` }}
              />
            ))}
            <div
              className="absolute top-1/2 z-10 flex w-[calc(33.333%_-_0.5rem)] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 border border-border-strong bg-surface px-2 py-1.5 font-mono text-[10px] text-fg transition-[left] duration-[var(--joborc-motion-duration-slow)] ease-[var(--joborc-motion-ease-presence)] sm:w-44 sm:gap-2 sm:px-3 sm:text-xs"
              style={{ left: `${16.6667 + activeStep * 33.3333}%` }}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-execution" />
              <span className="truncate sm:hidden">email-job</span>
              <span className="hidden truncate sm:inline">send-welcome-email</span>
            </div>
          </div>
        </div>
      </div>
    </PublicSection>
  );
}
