'use client';

import { useState, type CSSProperties } from 'react';
import { Check, CircleAlert, Copy } from 'lucide-react';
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

export function SimpleCodeSection() {
  const { simpleCode } = LANDING_CONFIG;
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [ref, inView] = useInViewport<HTMLDivElement>({ once: false, threshold: 0.3 });
  const reduced = usePrefersReducedMotion();
  const stage = useStagedSequence({
    stageCount: simpleCode.lifecycle.length,
    timings: simpleCode.stageTimings,
    active: inView && !reduced,
  });
  const executionStage = reduced ? simpleCode.lifecycle.length - 1 : stage;
  const execution = simpleCode.lifecycle[executionStage];
  const stageCount = simpleCode.lifecycle.length;
  const timelineStyle = {
    '--edge-position': `${100 / (stageCount * 2)}%`,
    '--marker-position': `${((executionStage + 0.5) / stageCount) * 100}%`,
    '--stage-count': stageCount,
  } as CSSProperties;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(simpleCode.snippet);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), simpleCode.copyFeedbackDurationMs);
    } catch {
      setCopyState('error');
      setTimeout(() => setCopyState('idle'), simpleCode.copyFeedbackDurationMs);
    }
  };

  return (
    <PublicSection tone="subtle" className="py-14 sm:py-20">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4 lg:col-start-2">
          <SectionEyebrow>{simpleCode.eyebrow}</SectionEyebrow>
          <h2 className="mt-3 text-balance font-sans text-[1.75rem] font-bold tracking-[-0.035em] text-fg min-[380px]:text-3xl sm:text-4xl">
            {simpleCode.headline}
          </h2>
        </div>

        <div ref={ref} className="min-w-0 lg:col-span-6">
          <div className="overflow-hidden border border-execution-border bg-execution-surface text-left text-execution-surface-fg">
            <div className="flex items-center justify-between gap-3 border-b border-execution-border px-4 py-2.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="min-w-0 truncate font-mono text-xs text-execution-surface-muted sm:text-sm">
                  {simpleCode.fileName}
                </span>
                <span className="hidden font-mono text-[10px] uppercase tracking-wider text-execution-surface-muted sm:inline">
                  {simpleCode.language}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 px-2 font-mono text-xs text-execution-surface-muted transition-colors hover:text-execution-surface-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-execution-surface sm:text-sm"
                aria-label={
                  copyState === 'copied'
                    ? simpleCode.copiedLabel
                    : copyState === 'error'
                      ? simpleCode.copyErrorLabel
                      : simpleCode.copyLabel
                }
              >
                {copyState === 'copied' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    <span className="text-success">{simpleCode.copiedLabel}</span>
                  </>
                ) : copyState === 'error' ? (
                  <>
                    <CircleAlert className="h-3.5 w-3.5 text-error" aria-hidden="true" />
                    <span className="text-error">{simpleCode.copyErrorLabel}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{simpleCode.copyLabel}</span>
                  </>
                )}
              </button>
            </div>

            <pre className="max-w-full overflow-x-auto p-4 font-mono text-[13px] leading-relaxed sm:p-6 sm:text-[15px]">
              <code>{simpleCode.snippet}</code>
            </pre>

            <div className="flex flex-wrap items-center gap-2 border-t border-execution-border bg-execution-surface-elevated px-4 py-3 font-mono text-xs sm:gap-3 sm:px-6 sm:text-sm">
              <JobStatusBadge status={execution.status} tone="execution" />
              <span className="text-execution-surface-muted">{execution.result}</span>
            </div>

            <div className="border-t border-execution-border px-3 py-4 min-[380px]:px-4 sm:px-6">
              <ol
                className="relative grid [grid-template-columns:repeat(var(--stage-count),minmax(0,1fr))]"
                style={timelineStyle}
                aria-label={simpleCode.lifecycleAriaLabel}
              >
                <span
                  className="absolute left-[var(--edge-position)] right-[var(--edge-position)] top-1.5 h-px bg-execution-border"
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'absolute left-[var(--marker-position)] top-1.5 z-30 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left,background-color] duration-[var(--joborc-motion-duration-slow)] ease-[var(--joborc-motion-ease-presence)]',
                    execution.status === 'succeeded' ? 'bg-success' : 'bg-execution',
                  )}
                  aria-hidden="true"
                />
                {simpleCode.lifecycle.map((item, index) => (
                  <li
                    key={item.status}
                    className={cn(
                      'relative pt-6 text-center font-mono text-[11px] uppercase tracking-tight transition-opacity duration-[var(--joborc-motion-duration-normal)] min-[380px]:tracking-wide sm:text-xs',
                      index <= executionStage
                        ? index === executionStage
                          ? item.status === 'succeeded'
                            ? 'text-success opacity-100'
                            : 'text-execution opacity-100'
                          : 'text-execution-surface-fg opacity-85'
                        : 'text-execution-surface-muted opacity-100',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute left-1/2 top-1.5 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-execution-surface',
                        index === executionStage
                          ? item.status === 'succeeded'
                            ? 'border-success'
                            : 'border-execution'
                          : 'border-execution-border',
                      )}
                      aria-hidden="true"
                    />
                    {item.label}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </PublicSection>
  );
}
