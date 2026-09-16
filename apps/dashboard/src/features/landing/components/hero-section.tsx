'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import {
  useInViewport,
  useJobLifecycle,
  usePrefersReducedMotion,
} from '@/features/landing/motion';

const PHASE_INDEX = { queued: 0, running: 1, succeeded: 2 } as const;
const PHASES = ['queued', 'running', 'succeeded'] as const;

export function HeroSection() {
  const { brand, hero } = LANDING_CONFIG;
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.15 });
  const reduced = usePrefersReducedMotion();
  const { job, phase } = useJobLifecycle({
    jobs: hero.sampleJobs,
    active: inView && !reduced,
  });

  return (
    <SectionBackground id="overview" className="pb-12 pt-12 sm:pb-16 sm:pt-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            {brand.name} execution cloud
          </p>
          <h1 className="mt-5 text-balance font-sans text-[2.75rem] font-bold leading-[0.98] tracking-[-0.045em] text-fg sm:text-6xl lg:text-[5rem]">
            {hero.headlineLine1}
            <br />
            {hero.headlineLine2}
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg leading-7 text-fg-secondary sm:text-xl">
            {hero.subheading}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={hero.primaryCta.href}
              className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'gap-2')}
            >
              <span>{hero.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={hero.secondaryCta.href}
              className={buttonVariants({ variant: 'secondary', size: 'lg' })}
            >
              {hero.secondaryCta.label}
            </Link>
          </div>
        </div>

        <div ref={ref} className="mx-auto mt-12 max-w-4xl sm:mt-14" aria-live="polite">
          <div className="overflow-hidden rounded-lg border border-execution-border bg-execution-surface text-execution-surface-fg shadow-card">
            <div className="flex items-center justify-between gap-4 border-b border-execution-border px-5 py-4 sm:px-7 sm:py-5">
              <div className="min-w-0 text-left">
                <p className="truncate font-mono text-base font-semibold sm:text-lg">
                  {job.jobType}
                </p>
                <p className="mt-1 font-mono text-xs text-execution-surface-muted sm:text-sm">
                  {job.id}
                  <span className="mx-2 opacity-50">·</span>
                  {job.queue}
                </p>
              </div>
              <JobStatusBadge status={phase} tone="execution" />
            </div>

            <div className="px-5 py-7 sm:px-8 sm:py-8">
              <ol className="relative grid grid-cols-3" aria-label="Job execution lifecycle">
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-0 z-20 h-4 w-4 -translate-x-1/2 rounded-full transition-[left,background-color] duration-700 ease-out',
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
                        <span className="absolute right-1/2 top-2 h-px w-full bg-execution-border">
                          <span
                            className={cn(
                              'block h-px origin-left bg-execution transition-transform duration-700',
                              reached ? 'scale-x-100' : 'scale-x-0',
                            )}
                          />
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          'relative z-10 mx-auto block h-4 w-4 rounded-full border-2 transition-colors duration-300',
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
                          'mt-4 font-mono text-xs font-semibold uppercase tracking-wider sm:text-sm',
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
                      <p className="mt-1 hidden font-mono text-xs text-execution-surface-muted sm:block">
                        {index === 0 ? '14:29:01.004' : index === 1 ? '14:29:01.018' : phase === 'succeeded' ? `+${job.duration}` : '—'}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div className="grid grid-cols-2 border-t border-execution-border font-mono text-xs sm:grid-cols-4">
              <div className="px-5 py-3 text-execution-surface-muted sm:px-6">attempt <span className="text-execution-surface-fg">1 / 3</span></div>
              <div className="border-l border-execution-border px-5 py-3 text-execution-surface-muted sm:px-6">worker <span className="text-execution-surface-fg">wrk_04a1</span></div>
              <div className="border-t border-execution-border px-5 py-3 text-execution-surface-muted sm:border-l sm:border-t-0 sm:px-6">duration <span className={phase === 'succeeded' ? 'text-success' : 'text-execution-surface-fg'}>{phase === 'queued' ? '—' : phase === 'running' ? '86ms' : job.duration}</span></div>
              <div className="border-l border-t border-execution-border px-5 py-3 text-right text-execution-surface-muted sm:border-t-0 sm:px-6">region <span className="text-execution-surface-fg">iad</span></div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
