'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function WorkflowFlowSection() {
  const { lifecycleSteps, jobStates } = LANDING_CONFIG;
  const [selectedState, setSelectedState] = useState<string>('RUNNING');

  return (
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <span>DETERMINISTIC PIPELINE</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            From enqueue to completion.
          </h2>
          <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">
            One unified lifecycle guarantees durability from the instant your application dispatches a payload to final state commitment.
          </p>
        </div>

        {/* 1. Connected Workflow Lifecycle Sequence with crisp borders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {lifecycleSteps.map((step) => (
            <div
              key={step.number}
              className="rounded border border-border bg-surface text-fg p-4 flex flex-col justify-between transition-colors shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                  <span className="text-sm font-bold font-mono text-fg">{step.number}</span>
                  <span className="text-[10px] font-mono uppercase text-fg-secondary px-1.5 py-0.5 rounded bg-surface-elevated border border-border">
                    {step.badge}
                  </span>
                </div>

                <h3 className="font-sans text-sm font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
                  {step.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-border font-mono text-[11px] text-fg-muted">
                <code>{step.detail}</code>
              </div>
            </div>
          ))}
        </div>

        {/* 2. Job State Machine Architecture Visualizer */}
        <div className="mt-12">
          <TechnicalCardFrame>
            <div className="rounded border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#0A0A0A] p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <h3 className="font-sans text-sm font-bold text-neutral-900 dark:text-white tracking-tight">
                    State Machine Lifecycle
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Strict transitions prevent race conditions, orphan leases, and duplicate runs.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" />
                  <span>Consensus State Replicated</span>
                </div>
              </div>

              {/* Interactive State Graph Strip */}
              <div className="pt-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {jobStates.map((st) => {
                    const isSelected = selectedState === st.state;
                    return (
                      <button
                        key={st.state}
                        type="button"
                        onClick={() => setSelectedState(st.state)}
                        className={cn(
                          'p-3 rounded text-left font-mono transition-all cursor-pointer',
                          isSelected
                            ? 'border-2 border-brand/90 bg-brand/5 text-neutral-900 dark:border-brand/90 dark:bg-[#181818] dark:text-white font-bold ring-1 ring-brand/30'
                            : 'border border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-neutral-700 dark:text-neutral-300 hover:border-neutral-500 dark:hover:border-neutral-600'
                        )}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-bold">{st.state}</span>
                          {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
                        </div>
                        <span className="text-[10px] opacity-80 line-clamp-2 leading-tight block">
                          {st.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* State Transition Explanation Box */}
                <div className="mt-4 rounded bg-neutral-50 dark:bg-[#141414] border border-neutral-300 dark:border-neutral-800 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="text-neutral-500 uppercase tracking-wider text-[10px]">TRANSITION:</span>
                    <span className="font-bold text-neutral-900 dark:text-white">{selectedState}</span>
                    <span className="text-neutral-600 dark:text-neutral-300 text-[11px]">&rarr; {jobStates.find((s) => s.state === selectedState)?.description}</span>
                  </div>
                  <div className="text-[10px] text-neutral-500">
                    Audit event logged to append-only raft storage
                  </div>
                </div>
              </div>
            </div>
          </TechnicalCardFrame>
        </div>
      </div>
    </SectionBackground>
  );
}
