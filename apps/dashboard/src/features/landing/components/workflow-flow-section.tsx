'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { ShieldCheck, ArrowRight, CheckCircle2, GitCommit } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function WorkflowFlowSection() {
  const { lifecycleSteps, jobStates } = LANDING_CONFIG;
  const [selectedState, setSelectedState] = useState<string>('RUNNING');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(2);

  const stateDetails: Record<string, { from: string; to: string; trigger: string; guarantee: string }> = {
    SCHEDULED: {
      from: 'Producer App',
      to: 'QUEUED',
      trigger: 'Cron interval reached or ISO timestamp matches clock',
      guarantee: 'Consensus lease lock prevents double fire across nodes',
    },
    QUEUED: {
      from: 'SCHEDULED or Producer POST',
      to: 'RUNNING',
      trigger: 'Worker polls/claims lease slot within partition quota',
      guarantee: 'Durable append-only queue buffer with zero-drop',
    },
    RUNNING: {
      from: 'QUEUED or RETRYING',
      to: 'SUCCEEDED | FAILED',
      trigger: 'Worker executes job handler and sends periodic heartbeats',
      guarantee: 'Heartbeat liveness with auto-steal on dead worker',
    },
    SUCCEEDED: {
      from: 'RUNNING',
      to: 'Terminal (Archived)',
      trigger: 'Worker handler resolves without uncaught errors and ACKs',
      guarantee: 'State persisted to replicated Raft log with telemetry',
    },
    FAILED: {
      from: 'RUNNING',
      to: 'RETRYING | DEAD_LETTER',
      trigger: 'Worker exception thrown, unhandled rejection, or heartbeat loss',
      guarantee: 'Captured stack trace, payload, and retry policy evaluated',
    },
    RETRYING: {
      from: 'FAILED',
      to: 'RUNNING',
      trigger: 'Exponential backoff timer with decorrelated jitter elapses',
      guarantee: 'Prevents thundering herds from stampeding downstream APIs',
    },
    CANCELLED: {
      from: 'SCHEDULED | QUEUED | RUNNING',
      to: 'Terminal (Archived)',
      trigger: 'Operator cancellation via Webhook, REST API, or Console',
      guarantee: 'Cooperative cancellation token dispatched to worker fleet',
    },
  };

  const activeDetail = stateDetails[selectedState] || stateDetails['RUNNING'];

  return (
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center gap-1.5 rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <GitCommit className="h-3 w-3 text-brand" />
          <span>DETERMINISTIC PIPELINE</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl text-balance">
            From enqueue to completion.
          </h2>
          <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">
            One unified lifecycle guarantees durability from the instant your application dispatches a payload to final state commitment.
          </p>
        </div>

        {/* 1. Connected Workflow Lifecycle Sequence */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {lifecycleSteps.map((step, idx) => {
            const isSelected = activeStepIndex === idx;
            return (
              <div
                key={step.number}
                onClick={() => setActiveStepIndex(idx)}
                className={cn(
                  'rounded border p-4 flex flex-col justify-between transition-all cursor-pointer shadow-2xs text-left relative',
                  isSelected
                    ? 'border-brand/80 bg-surface-elevated ring-1 ring-brand/30'
                    : 'border-border bg-surface text-fg hover:border-border-strong hover:bg-surface-elevated/60'
                )}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-3">
                    <span className={cn('text-sm font-bold font-mono', isSelected ? 'text-brand' : 'text-fg')}>
                      {step.number}
                    </span>
                    <span className="text-[10px] font-mono uppercase text-fg-secondary px-1.5 py-0.5 rounded bg-bg border border-border">
                      {step.badge}
                    </span>
                  </div>

                  <h3 className="font-sans text-sm font-semibold tracking-tight text-fg">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-border font-mono text-[11px] text-fg-muted flex items-center justify-between">
                  <code>{step.detail}</code>
                  {isSelected && <span className="text-brand text-xs">●</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* 2. Job State Machine Architecture Visualizer */}
        <div className="mt-12">
          <TechnicalCardFrame>
            <div className="rounded border border-neutral-800 bg-[#0A0A0A] p-5 sm:p-6 shadow-lg text-neutral-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-800">
                <div>
                  <h3 className="font-sans text-sm font-bold text-white tracking-tight">
                    Raft Consensus State Transitions
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Strict formal state machines prevent race conditions, orphan leases, and duplicate runs.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" />
                  <span>Consensus Replicated (3 Nodes)</span>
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
                            ? 'border-2 border-brand/90 bg-[#181818] text-white font-bold ring-1 ring-brand/30 shadow-xs'
                            : 'border border-neutral-800 bg-[#121212] text-neutral-300 hover:border-neutral-700'
                        )}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className={cn('font-bold', isSelected ? 'text-brand' : 'text-white')}>
                            {st.state}
                          </span>
                        </div>
                        <span className="text-[10px] text-neutral-400 line-clamp-2 leading-tight block">
                          {st.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* State Transition Explanation Box */}
                <div className="mt-4 rounded bg-[#121212] border border-neutral-800 p-4 font-mono text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-500 uppercase tracking-wider text-[10px] font-semibold">STATE:</span>
                      <span className="font-bold text-white bg-brand/20 text-brand px-2 py-0.5 rounded border border-brand/40 text-[11px]">
                        {selectedState}
                      </span>
                      <span className="text-neutral-400 text-xs hidden sm:inline">
                        &rarr; {jobStates.find((s) => s.state === selectedState)?.description}
                      </span>
                    </div>
                    <div className="text-[10px] text-success font-medium flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Deterministic Invariant Verified
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 text-[11px]">
                    <div>
                      <span className="text-neutral-500 block text-[10px] uppercase">Allowed Inbound:</span>
                      <span className="text-neutral-300 font-medium">{activeDetail.from}</span>
                    </div>
                    <div>
                      <span className="text-neutral-500 block text-[10px] uppercase">Next Valid Target:</span>
                      <span className="text-neutral-300 font-medium">{activeDetail.to}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-neutral-500 block text-[10px] uppercase">Guaranteed Invariant:</span>
                      <span className="text-neutral-300">{activeDetail.guarantee}</span>
                    </div>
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
