'use client';

import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { ShieldCheck, RotateCcw, AlertTriangle, CheckCircle2, Lock, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function ReliabilitySection() {
  const { retryLifecycleData } = LANDING_CONFIG;

  return (
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <span>RESILIENCE ENGINE</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            Failure is part of the system.
          </h2>
          <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">
            Networks drop connections. Downstream services timeout. JobOrc ensures failed executions recover automatically without dropping payloads or corrupting state.
          </p>
        </div>

        {/* Retry Attempt Progression Timeline Visualizer */}
        <TechnicalCardFrame>
          <div className="rounded border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#0A0A0A] p-5 sm:p-8 shadow-sm text-neutral-900 dark:text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold">
                  EXECUTION RECOVERY TRACE
                </span>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white font-sans mt-0.5">
                  Automated Transient Failure Recovery
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-neutral-600 dark:text-neutral-300">
                <span>Policy: maxRetries = 3</span>
                <span>•</span>
                <span className="text-success font-medium">Auto-Recovered</span>
              </div>
            </div>

            {/* Timeline Nodes */}
            <div className="pt-6 space-y-4">
              {retryLifecycleData.map((step) => (
                <React.Fragment key={step.attempt}>
                  <div
                    className={cn(
                      'rounded border p-4 font-mono text-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs',
                      step.status === 'SUCCESS'
                        ? 'border-success/40 bg-success/5 text-neutral-900 dark:text-white'
                        : 'border-danger/30 bg-danger/5 text-neutral-900 dark:text-white'
                    )}
                  >
                    <div className="flex items-start sm:items-center gap-3">
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded text-[11px] font-bold',
                          step.status === 'SUCCESS'
                            ? 'bg-success text-black font-bold'
                            : 'bg-danger text-white font-bold'
                        )}
                      >
                        0{step.attempt}
                      </span>

                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'font-bold text-xs uppercase',
                              step.status === 'SUCCESS' ? 'text-success' : 'text-danger'
                            )}
                          >
                            Attempt {step.attempt}: {step.status}
                          </span>
                          <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">({step.duration})</span>
                        </div>
                        <p className="text-neutral-700 dark:text-neutral-300 text-xs mt-0.5">{step.reason}</p>
                      </div>
                    </div>

                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0 sm:text-right font-mono">
                      {step.status === 'SUCCESS' ? (
                        <span className="text-success font-semibold flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Persisted & Acked
                        </span>
                      ) : (
                        <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                          {step.nextDelay}
                        </span>
                      )}
                    </div>
                  </div>

                  {step.nextDelay && (
                    <div className="flex items-center justify-center py-0.5 text-neutral-400 dark:text-neutral-500">
                      <ArrowDown className="h-3.5 w-3.5 animate-bounce opacity-60" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Reliability Guarantees Grid */}
            <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
              <div className="space-y-1">
                <span className="font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 text-neutral-500" />
                  Jittered Backoff
                </span>
                <p className="text-neutral-500 leading-relaxed text-[11px]">
                  Decorrelated jitter prevents synchronized worker thundering herds.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-neutral-500" />
                  Strict Idempotency
                </span>
                <p className="text-neutral-500 leading-relaxed text-[11px]">
                  Unique keys guarantee identical payloads execute exactly once.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-neutral-500" />
                  Dead-Letter Isolation
                </span>
                <p className="text-neutral-500 leading-relaxed text-[11px]">
                  Exhausted attempts route safely to DLQ with zero data loss.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-neutral-500" />
                  Raft State Consensus
                </span>
                <p className="text-neutral-500 leading-relaxed text-[11px]">
                  Leases and state transitions replicated across clustered nodes.
                </p>
              </div>
            </div>
          </div>
        </TechnicalCardFrame>
      </div>
    </SectionBackground>
  );
}
