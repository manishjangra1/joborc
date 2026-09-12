'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { ArrowRight, Check, RotateCw, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function WorkflowFlowSection() {
  const { lifecycleSteps, jobStates } = LANDING_CONFIG;
  const [selectedState, setSelectedState] = useState<string>('RUNNING');

  return (
    <section id="lifecycle" className="py-16 sm:py-24 border-b border-border bg-surface-elevated">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-muted mb-3">
            <span>DETERMINISTIC PIPELINE</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            From enqueue to completion.
          </h2>
          <p className="mt-2 text-sm sm:text-base text-fg-secondary leading-relaxed">
            One unified lifecycle guarantees durability from the instant your application dispatches a payload to final state commitment.
          </p>
        </div>

        {/* 1. Connected Workflow Lifecycle Sequence */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {lifecycleSteps.map((step, idx) => (
            <div
              key={step.number}
              className="rounded border border-border bg-surface p-4 flex flex-col justify-between hover:border-border-strong transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                  <span className="text-sm font-bold text-fg font-mono">{step.number}</span>
                  <span className="text-[10px] font-mono uppercase text-fg-muted px-1.5 py-0.5 rounded bg-surface-elevated border border-border">
                    {step.badge}
                  </span>
                </div>

                <h3 className="font-sans text-sm font-semibold text-fg tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
                  {step.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-border/70 font-mono text-[11px] text-fg-muted">
                <code>{step.detail}</code>
              </div>
            </div>
          ))}
        </div>

        {/* 2. Job State Machine Architecture Visualizer */}
        <div className="mt-12 rounded border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h3 className="font-sans text-sm font-bold text-fg tracking-tight">
                State Machine Lifecycle
              </h3>
              <p className="text-xs text-fg-muted mt-0.5">
                Strict transitions prevent race conditions, orphan leases, and duplicate runs.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-fg-muted">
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
                      'p-3 rounded border text-left font-mono transition-all cursor-pointer',
                      isSelected
                        ? 'border-fg bg-surface-elevated ring-1 ring-fg text-fg'
                        : 'border-border bg-bg/60 hover:bg-surface-elevated text-fg-secondary hover:text-fg'
                    )}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-bold">{st.state}</span>
                      {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-success" />}
                    </div>
                    <span className="text-[10px] text-fg-muted line-clamp-2 leading-tight block">
                      {st.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* State Transition Explanation Box */}
            <div className="mt-4 rounded bg-surface-elevated border border-border p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="text-fg-muted uppercase tracking-wider text-[10px]">TRANSITION:</span>
                <span className="font-semibold text-fg">{selectedState}</span>
                <span className="text-fg-secondary text-[11px]">&rarr; {jobStates.find((s) => s.state === selectedState)?.description}</span>
              </div>
              <div className="text-[10px] text-fg-muted">
                Audit event logged to append-only raft storage
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
