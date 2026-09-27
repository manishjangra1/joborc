'use client';

import { LANDING_CONFIG } from '@/config/landing';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { PublicSection } from './public-section';
import { SectionEyebrow } from './section-eyebrow';
import {
  useInViewport,
  usePrefersReducedMotion,
  useStagedSequence,
} from '@/features/landing/motion';

export function ProductPreviewSection() {
  const { productPreview } = LANDING_CONFIG;
  const { job, lifecycle } = productPreview;
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.15 });
  const reduced = usePrefersReducedMotion();
  const stage = useStagedSequence({
    stageCount: lifecycle.length,
    timings: productPreview.stageTimings,
    active: inView && !reduced,
  });
  const visibleStage = reduced ? lifecycle.length - 1 : stage;
  const execution = lifecycle[visibleStage];
  const metadata = [
    { label: 'Queue', value: job.queue },
    { label: 'Attempt', value: `${job.attempts} / ${job.maxAttempts}` },
    { label: 'Duration', value: execution.duration, emphasize: execution.status === 'succeeded' },
    {
      label: 'Worker',
      value: execution.status === 'queued' ? 'unassigned' : job.workerId,
    },
  ];

  return (
    <PublicSection id="product" className="py-14 sm:py-20">
      <SectionEyebrow>{productPreview.eyebrow}</SectionEyebrow>
      <h2 className="mt-3 max-w-2xl text-balance font-sans text-[1.75rem] font-bold leading-tight tracking-[-0.035em] text-fg min-[380px]:text-3xl sm:text-4xl lg:text-[2.75rem]">
        {productPreview.headlineLine1}
        <br />
        <span className="text-fg-secondary">{productPreview.headlineLine2}</span>
      </h2>

      <div ref={ref} className="mt-10">
        <div className="overflow-hidden border border-border-strong bg-surface text-fg">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex w-full min-w-0 items-center justify-between gap-3 sm:w-auto sm:justify-start">
              <span className="truncate font-mono text-sm font-semibold sm:text-base">
                {job.jobType}
              </span>
              <JobStatusBadge status={execution.status} />
            </div>
            <span className="font-mono text-xs text-fg-muted">{job.id}</span>
          </div>

          <div className="grid grid-cols-2 border-b border-border bg-surface-elevated sm:grid-cols-4">
            {metadata.map((item, index) => (
              <MetaCell key={item.label} {...item} index={index} />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-0 lg:grid-cols-2">
            <div className="border-b border-border p-4 sm:p-6 lg:border-b-0 lg:border-r">
              <p className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Timeline
              </p>
              <ol className="relative mt-4">
                <span
                  className="absolute bottom-3 left-1.5 top-3 z-10 w-px bg-border"
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'absolute left-1.5 z-30 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[top,background-color] duration-[var(--joborc-motion-duration-normal)] ease-[var(--joborc-motion-ease-presence)]',
                    execution.status === 'succeeded' ? 'bg-success' : 'bg-execution',
                  )}
                  style={{ top: `${((visibleStage + 0.5) / lifecycle.length) * 100}%` }}
                  aria-hidden="true"
                />
                {lifecycle.map((event, index) => {
                  const reached = index <= visibleStage;
                  const current = index === visibleStage;
                  return (
                    <li
                      key={event.status}
                      className={cn(
                        'relative grid min-h-14 grid-cols-[0.75rem_minmax(0,1fr)] items-stretch gap-3 transition-opacity duration-[var(--joborc-motion-duration-normal)] [&:last-child>div]:border-b-0',
                        current ? 'opacity-100' : reached ? 'opacity-85' : 'opacity-55',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'z-20 h-2 w-2 place-self-center rounded-full border bg-surface',
                          current
                            ? event.status === 'succeeded'
                              ? 'border-success'
                              : 'border-execution'
                            : 'border-border-strong',
                        )}
                      />
                      <div
                        className={cn(
                          'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 border-b border-border px-2 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]',
                          current ? 'bg-surface-elevated' : 'bg-transparent',
                        )}
                      >
                        <JobStatusBadge
                          status={event.status}
                          inactive={!reached}
                          className="row-span-2 sm:row-auto"
                        />
                        <span className="min-w-0 font-mono text-xs text-fg sm:text-sm">
                          {event.label}
                          <span className="mt-1 block whitespace-nowrap text-fg-muted min-[400px]:ml-2 min-[400px]:mt-0 min-[400px]:inline">
                            {event.occurredAt}
                          </span>
                        </span>
                        <span className="col-start-2 font-mono text-xs text-fg-muted sm:col-auto">
                          {event.duration}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="min-w-0 p-4 sm:p-6">
              <p className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Payload
              </p>
              <pre className="mt-4 overflow-x-auto border border-border bg-surface-elevated p-4 font-mono text-sm leading-relaxed text-fg-secondary">
                {JSON.stringify(job.payload, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </PublicSection>
  );
}

function MetaCell({
  label,
  value,
  emphasize = false,
  index,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
  index: number;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col justify-between p-4 sm:border-t-0 sm:p-5',
        index % 2 === 1 && 'border-l border-border',
        index >= 2 && 'border-t border-border',
        index > 0 && 'sm:border-l',
      )}
    >
      <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
        {label}
      </span>
      <span
        className={cn(
          'mt-1.5 truncate font-mono text-sm font-semibold',
          emphasize ? 'text-success-fg' : 'text-fg',
        )}
      >
        {value}
      </span>
    </div>
  );
}
