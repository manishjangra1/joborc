'use client';

import { useState, type CSSProperties } from 'react';
import { Check, CircleAlert, Copy } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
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
    <SectionBackground className="bg-surface/55 py-12 sm:py-14">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-4 md:col-start-2">
            <h2 className="text-balance font-sans text-3xl font-bold tracking-[-0.035em] text-fg sm:text-4xl">
              {simpleCode.headline}
            </h2>
          </div>

          <div ref={ref} className="md:col-span-6">
            <div className="overflow-hidden rounded-lg border border-border-strong bg-surface text-left text-fg shadow-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <span className="font-mono text-sm text-fg-muted">{simpleCode.fileName}</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-sm text-fg-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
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
                      <Check className="h-3.5 w-3.5 text-success" />
                      <span className="text-success">{simpleCode.copiedLabel}</span>
                    </>
                  ) : copyState === 'error' ? (
                    <>
                      <CircleAlert className="h-3.5 w-3.5 text-danger" />
                      <span className="text-danger">{simpleCode.copyErrorLabel}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{simpleCode.copyLabel}</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="overflow-x-auto p-5 font-mono text-[15px] leading-relaxed sm:p-6 sm:text-base">
                <code>{simpleCode.snippet}</code>
              </pre>

              <div
                className="flex items-center gap-3 border-t border-border bg-surface-elevated px-5 py-3 font-mono text-sm sm:px-6"
                aria-live="polite"
              >
                <JobStatusBadge status={execution.status} />
                <span className="text-fg-secondary">{execution.result}</span>
              </div>

              <div className="border-t border-border px-5 py-4 sm:px-6">
                <ol
                  className="relative grid [grid-template-columns:repeat(var(--stage-count),minmax(0,1fr))]"
                  style={timelineStyle}
                  aria-label={simpleCode.lifecycleAriaLabel}
                >
                  <span
                    className="absolute left-[var(--edge-position)] right-[var(--edge-position)] top-1.5 h-px bg-border-strong"
                    aria-hidden="true"
                  />
                  <span
                    className="absolute left-[var(--marker-position)] top-1.5 z-30 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand transition-[left] duration-700 ease-out"
                    aria-hidden="true"
                  />
                  {simpleCode.lifecycle.map((item, index) => (
                    <li
                      key={item.status}
                      className={cn(
                        'relative pt-6 text-center font-mono text-[11px] uppercase tracking-wider transition-opacity duration-[var(--joborc-motion-duration-normal)]',
                        index <= executionStage
                          ? 'text-fg opacity-100'
                          : 'text-fg-muted opacity-65',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute left-1/2 top-1.5 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-surface',
                          index <= executionStage ? 'border-brand' : 'border-border-strong',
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
      </div>
    </SectionBackground>
  );
}
