'use client';

import { LANDING_CONFIG } from '@/config/landing';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import {
  useInViewport,
  usePrefersReducedMotion,
  useStagedSequence,
} from '@/features/landing/motion';

function ReliableVisual() {
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.25 });
  const reduced = usePrefersReducedMotion();
  const stage = useStagedSequence({
    stageCount: 4,
    timings: [1200, 1000, 1400, 1800],
    pauseExtraMs: { 1: 700 },
    active: inView && !reduced,
  });
  const states = [
    { status: 'running' as const, detail: 'Worker accepted execution', time: '14:29:02.104' },
    { status: 'failed' as const, detail: 'Connection reset by peer', time: '+96ms' },
    { status: 'retrying' as const, detail: 'Backoff complete · retry 2', time: '+1.0s' },
    { status: 'succeeded' as const, detail: 'Completed in 142ms', time: '+1.2s' },
  ];
  const currentStatus = states[stage].status;
  const markerClass =
    currentStatus === 'failed'
      ? 'bg-error'
      : currentStatus === 'succeeded'
        ? 'bg-success'
        : 'bg-execution';

  return (
    <div ref={ref} className="rounded-lg border border-execution-border bg-execution-surface-elevated p-5 text-execution-surface-fg shadow-card sm:p-6">
        <div className="mb-2 flex items-center justify-between border-b border-execution-border pb-5">
          <div>
            <p className="font-mono text-sm font-semibold sm:text-base">send-welcome-email</p>
            <p className="mt-1 font-mono text-xs text-execution-surface-muted">attempt 2 of 3 · notifications</p>
          </div>
          <JobStatusBadge status={currentStatus} tone="execution" />
        </div>

        <ol className="relative pl-7">
          <span className="absolute bottom-5 left-1.5 top-5 w-px bg-execution-border" aria-hidden="true" />
          <span
            className={cn(
              'absolute left-1.5 h-3 w-3 -translate-x-1/2 rounded-full transition-[top,background-color] duration-700 ease-out',
              markerClass,
            )}
            style={{ top: `${10 + stage * 25.5}%` }}
            aria-hidden="true"
          />
          {states.map((item, index) => (
            <li
              key={item.status}
              className={cn(
                'grid min-h-16 grid-cols-1 items-center gap-2 border-b border-execution-border py-3 transition-opacity duration-[var(--joborc-motion-duration-normal)] last:border-b-0 sm:grid-cols-[auto_1fr_auto] sm:gap-4',
                index === stage ? 'opacity-100' : index < stage ? 'opacity-85' : 'opacity-70',
              )}
            >
              <JobStatusBadge status={item.status} inactive={index > stage} tone="execution" />
              <span className="font-mono text-xs text-execution-surface-fg sm:text-sm">{item.detail}</span>
              <span className="font-mono text-[11px] text-execution-surface-muted sm:text-xs">{item.time}</span>
            </li>
          ))}
        </ol>
    </div>
  );
}

function FlexibleVisual() {
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.3 });
  const reduced = usePrefersReducedMotion();
  const stage = useStagedSequence({
    stageCount: 4,
    timings: [1500, 1500, 1500, 1800],
    active: inView && !reduced,
  });
  const points = [
    { id: 'now', label: 'Now', time: '14:20', mode: 'immediate' },
    { id: 'today', label: 'Today', time: '18:00', mode: 'delayed' },
    { id: 'tomorrow', label: 'Tomorrow', time: '09:00', mode: 'scheduled' },
    { id: 'friday', label: 'Friday', time: '18:00', mode: 'recurring' },
  ] as const;

  return (
    <div ref={ref} className="overflow-hidden rounded-lg bg-surface shadow-card">
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
        <div>
          <p className="font-mono text-sm font-semibold text-fg sm:text-base">send-welcome-email</p>
          <p className="mt-1 font-mono text-xs text-fg-muted">notifications · schedule</p>
        </div>
        <JobStatusBadge status={stage === 0 ? 'running' : 'queued'} />
      </div>

      <div className="relative px-5 pb-7 pt-8 sm:px-6">
        <div className="relative">
          <div className="absolute left-[12.5%] right-[12.5%] top-[6px] h-px bg-border" />
          <div
            className="absolute left-[12.5%] top-[6px] h-px bg-execution transition-[width] duration-700 ease-out"
            style={{ width: `${stage * 25}%` }}
          />
          <span
            aria-hidden="true"
            className="absolute top-[-2px] z-20 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-surface bg-execution transition-[left] duration-700 ease-out"
            style={{ left: `${12.5 + stage * 25}%` }}
          />
          <div className="relative grid grid-cols-4">
            {points.map((point) => (
              <div key={point.id} className="flex flex-col items-center text-center">
                <span className={cn('relative z-10 h-3 w-3 rounded-full border-2 bg-surface', points[stage].id === point.id ? 'border-execution' : 'border-border-strong')} />
                <p className={cn('mt-4 font-sans text-sm font-semibold sm:text-base', points[stage].id === point.id ? 'text-fg' : 'text-fg-muted')}>
                  {point.label}
                </p>
                <p className="mt-1 font-mono text-[11px] text-fg-muted sm:text-xs">{point.time}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 border-t border-border bg-surface-elevated">
        <div className="px-4 py-3 sm:px-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">Mode</p>
          <p className="mt-1 font-mono text-xs font-semibold text-fg sm:text-sm">{points[stage].mode}</p>
        </div>
        <div className="border-x border-border px-4 py-3 sm:px-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">Run at</p>
          <p className="mt-1 font-mono text-xs font-semibold text-fg sm:text-sm">{points[stage].time}</p>
        </div>
        <div className="px-4 py-3 sm:px-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">Queue</p>
          <p className="mt-1 truncate font-mono text-xs font-semibold text-fg sm:text-sm">notifications</p>
        </div>
      </div>
    </div>
  );
}

function ObservableVisual() {
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.3 });
  const reduced = usePrefersReducedMotion();
  const stage = useStagedSequence({
    stageCount: 4,
    timings: [900, 900, 900, 1600],
    active: inView && !reduced,
  });
  const events: Array<{ status: 'queued' | 'running' | 'succeeded'; time: string; detail?: string }> =
    [
      { status: 'queued', time: '14:20:01' },
      { status: 'running', time: '14:20:01', detail: 'started' },
      { status: 'running', time: '14:20:02', detail: 'running' },
      { status: 'succeeded', time: '14:20:03', detail: 'completed · 142ms' },
    ];
  const visibleStage = reduced ? events.length - 1 : stage;

  return (
    <div ref={ref} className="rounded-lg bg-surface p-5 shadow-card sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="font-mono text-base font-semibold text-fg sm:text-lg">
            send-welcome-email
          </p>
          <p className="mt-1 font-mono text-xs text-fg-muted">job_88a910 · notifications</p>
        </div>
        <JobStatusBadge status={events[visibleStage].status} />
      </div>

      <ol className="relative pl-6">
        <span className="absolute bottom-2 left-1.5 top-2 w-px bg-border" aria-hidden="true" />
        <span
          className={cn(
            'absolute left-1.5 z-20 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[top,background-color] duration-500 ease-out',
            events[visibleStage].status === 'succeeded' ? 'bg-success' : 'bg-execution',
          )}
          style={{ top: `${12.5 + visibleStage * 25}%` }}
          aria-hidden="true"
        />
        {events.map((event, index) => {
          const reached = index <= visibleStage;
          const current = index === visibleStage;
          return (
            <li
              key={`${event.status}-${index}`}
              className={cn(
                'relative flex min-h-12 items-center gap-4 border-b border-border px-2 py-3 transition-[background-color,opacity] duration-[var(--joborc-motion-duration-normal)] last:border-b-0',
                current ? 'opacity-100' : reached ? 'opacity-85' : 'opacity-65',
                current ? 'bg-surface-elevated' : 'bg-transparent',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -left-[22px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border bg-surface',
                  current
                    ? event.status === 'succeeded'
                      ? 'border-success'
                      : 'border-execution'
                    : 'border-border-strong',
                )}
              />
              <span className="w-16 shrink-0 font-mono text-xs text-fg-muted sm:text-sm">
                {event.time}
              </span>
              <span
                className={cn(
                  'font-mono text-sm font-semibold capitalize sm:text-base',
                  current ? 'text-fg' : 'text-fg-secondary',
                )}
              >
                {event.detail ?? event.status}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function CoreBenefitsSection() {
  const { pillars } = LANDING_CONFIG;

  return (
    <SectionBackground>
      <div
        data-execution-node="reliable"
        className="bg-execution-surface py-12 text-execution-surface-fg sm:py-16"
      >
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h3 className="font-sans text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
              {pillars[0].title}
            </h3>
            <p className="mt-2 text-lg text-execution-surface-muted">{pillars[0].tagline}</p>
          </div>
          <div className="mx-auto mt-8 max-w-4xl">
            <ReliableVisual />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] space-y-14 px-4 py-12 sm:space-y-16 sm:px-6 sm:py-16 lg:px-8">
        <div
          data-execution-node="flexible"
          className="grid items-center gap-8 md:grid-cols-12 md:gap-8 lg:gap-10"
        >
          <div className="md:col-span-4 md:col-start-1">
            <h3 className="font-sans text-3xl font-bold tracking-[-0.035em] text-fg sm:text-4xl">
              {pillars[1].title}
            </h3>
            <p className="mt-3 text-lg leading-7 text-fg-secondary">{pillars[1].tagline}</p>
          </div>
          <div className="md:col-span-7 md:col-start-6">
            <FlexibleVisual />
          </div>
        </div>

        <div data-execution-node="observable">
          <div className="mx-auto max-w-2xl text-center">
            <h3 className="font-sans text-3xl font-bold tracking-[-0.035em] text-fg sm:text-4xl">
              {pillars[2].title}
            </h3>
            <p className="mt-3 text-lg leading-7 text-fg-secondary">{pillars[2].tagline}</p>
          </div>
          <div className="mx-auto mt-8 max-w-4xl">
            <ObservableVisual />
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
