'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import {
  GitCommit,
  CheckCircle2,
  Clock,
  Cpu,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
  Database,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function FollowTheJobSection() {
  const { lifecycleSteps } = LANDING_CONFIG;
  const [activeStepIndex, setActiveStepIndex] = useState(2);

  const activeStep = lifecycleSteps[activeStepIndex];

  // Live simulation data tied to current step
  const mockExecutionState = [
    {
      step: 0,
      timestamp: '14:20:01.102 UTC',
      jobId: 'job_88a910',
      action: 'Producer HTTP POST dispatched with idempotency key',
      idempotencyKey: 'inv_881920:settle',
      partition: 'billing-critical (Partition #03)',
      statusText: 'QUEUED IN DURABLE BUFFER',
      worker: 'Pending assignment',
      duration: '0.4ms append',
      consensusLog: 'Raft Entry #49102 appended to WAL',
    },
    {
      step: 1,
      timestamp: '14:20:01.103 UTC',
      jobId: 'job_88a910',
      action: 'Consensus scheduler verifies partition concurrency quota',
      idempotencyKey: 'inv_881920:settle',
      partition: 'billing-critical (16/16 active slots available)',
      statusText: 'SCHEDULED FOR LEASE CLAIM',
      worker: 'Eligible fleet nodes notified',
      duration: '0.1ms slot gate',
      consensusLog: 'Concurrency lock acquired across cluster',
    },
    {
      step: 2,
      timestamp: '14:20:01.105 UTC',
      jobId: 'job_88a910',
      action: 'Worker wrk-04 acquires atomic lease and runs payment handler',
      idempotencyKey: 'inv_881920:settle',
      partition: 'billing-critical [Lease #3910]',
      statusText: 'RUNNING (ATTEMPT #1)',
      worker: 'wrk-04 (us-east-1) • Heartbeat: 200ms',
      duration: '842ms processing',
      consensusLog: 'Lease registered with 30s TTL sliding renewal',
    },
    {
      step: 3,
      timestamp: '14:20:03.109 UTC',
      jobId: 'job_88a910',
      action: 'Transient HTTP timeout caught; exponential backoff calculated',
      idempotencyKey: 'inv_881920:settle',
      partition: 'billing-critical [Backoff Delay Queue]',
      statusText: 'RETRYING (BACKOFF ACTIVE)',
      worker: 'wrk-07 (assigned for attempt #2)',
      duration: 'Delay: 2,000ms + 340ms jitter',
      consensusLog: 'Retry counter incremented to 1/3; DLQ skipped',
    },
    {
      step: 4,
      timestamp: '14:20:05.449 UTC',
      jobId: 'job_88a910',
      action: 'Handler resolves cleanly; telemetry and logs durably persisted',
      idempotencyKey: 'inv_881920:settle',
      partition: 'billing-critical (Committed)',
      statusText: 'SUCCEEDED & ACKNOWLEDGED',
      worker: 'wrk-07 (us-east-1) • Lease Released',
      duration: 'Total duration: 842ms active',
      consensusLog: 'Final state committed to database & telemetry index',
    },
  ];

  const currentDetails = mockExecutionState[activeStepIndex];

  return (
    <SectionBackground className="py-20 sm:py-28 border-b border-border bg-[#070707]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18 space-y-3">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
            <GitCommit className="h-3 w-3 text-brand" />
            <span>CORE NARRATIVE</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            From enqueue to completion.
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl mx-auto font-sans">
            Follow a single background job as it travels from application dispatch through durable queue buffers, atomic worker leases, transient error recovery, and final telemetry commitment.
          </p>
        </div>

        {/* 1. INTERACTIVE 5-STAGE LIFECYCLE TRACK */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {lifecycleSteps.map((step, idx) => {
            const isSelected = activeStepIndex === idx;
            const isPast = activeStepIndex > idx;

            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStepIndex(idx)}
                className={cn(
                  'rounded p-4 flex flex-col justify-between transition-all cursor-pointer text-left border relative overflow-hidden',
                  isSelected
                    ? 'border-brand bg-[#141414] text-white ring-1 ring-brand/30 shadow-lg'
                    : isPast
                      ? 'border-neutral-800 bg-[#0C0C0C] text-neutral-300 hover:border-neutral-700'
                      : 'border-neutral-800/80 bg-[#0A0A0A] text-neutral-400 hover:border-neutral-700'
                )}
              >
                {isSelected && <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />}

                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-3">
                    <span
                      className={cn(
                        'text-base font-bold font-mono',
                        isSelected ? 'text-brand' : 'text-white'
                      )}
                    >
                      {step.number}
                    </span>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 px-1.5 py-0.5 rounded bg-[#1A1A1A] border border-neutral-800">
                      {step.badge.split(' ')[0]}
                    </span>
                  </div>

                  <h3 className="font-sans text-sm font-bold tracking-tight text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed font-sans line-clamp-3">
                    {step.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-neutral-800 font-mono text-[11px] flex items-center justify-between">
                  <code className="text-neutral-400 text-[10px] truncate max-w-[140px]">
                    {step.detail}
                  </code>
                  {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* 2. DYNAMIC STATE & METADATA INSPECTOR */}
        <div className="mt-10 rounded border border-neutral-800 bg-[#0D0D0D] p-5 sm:p-7 shadow-2xl text-neutral-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono uppercase tracking-wider text-neutral-500 font-bold">
                LIFECYCLE TELEMETRY INSPECTOR
              </span>
              <span className="text-neutral-700 hidden sm:inline">|</span>
              <span className="font-mono text-xs text-white">
                STAGE {activeStep.number}: <span className="text-brand font-bold">{activeStep.title}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
              <Clock className="h-3.5 w-3.5 text-neutral-500" />
              <span>{currentDetails.timestamp}</span>
            </div>
          </div>

          {/* Metric telemetry grid for current stage */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 text-xs font-mono">
            {/* Box 1: Action & Status */}
            <div className="rounded border border-neutral-800/80 bg-[#121212] p-4 space-y-2">
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-bold block">
                EXECUTION STATE
              </span>
              <div className="font-bold text-sm text-brand">{currentDetails.statusText}</div>
              <p className="text-neutral-400 text-xs leading-relaxed font-sans">
                {currentDetails.action}
              </p>
            </div>

            {/* Box 2: Node & Assignment */}
            <div className="rounded border border-neutral-800/80 bg-[#121212] p-4 space-y-2">
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-bold block">
                ROUTING & PARTITION
              </span>
              <div className="font-bold text-sm text-white">{currentDetails.partition}</div>
              <p className="text-neutral-400 text-xs leading-relaxed font-sans">
                Worker: {currentDetails.worker}
              </p>
            </div>

            {/* Box 3: Consensus & Durability */}
            <div className="rounded border border-neutral-800/80 bg-[#121212] p-4 space-y-2">
              <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-bold block">
                CONSENSUS INVARIANT
              </span>
              <div className="font-bold text-sm text-success flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                <span>{activeStep.telemetry.guarantee}</span>
              </div>
              <p className="text-neutral-400 text-xs leading-relaxed font-sans">
                {currentDetails.consensusLog}
              </p>
            </div>
          </div>

          {/* Step Navigation Bar */}
          <div className="mt-6 pt-4 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-neutral-400">
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-neutral-500" />
              <span>Idempotency Key: <code className="text-neutral-300">{currentDetails.idempotencyKey}</code></span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveStepIndex((prev) => (prev > 0 ? prev - 1 : lifecycleSteps.length - 1))}
                className="px-2.5 py-1 rounded border border-neutral-700 bg-neutral-800 text-neutral-200 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer"
              >
                &larr; Previous Stage
              </button>
              <button
                type="button"
                onClick={() => setActiveStepIndex((prev) => (prev + 1) % lifecycleSteps.length)}
                className="px-2.5 py-1 rounded border border-brand/50 bg-brand/15 text-brand hover:bg-brand/25 transition-colors cursor-pointer font-bold"
              >
                Next Stage &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
