'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG, FailureTimelineStep } from '@/config/landing';
import {
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ArrowDown,
  ShieldCheck,
  Clock,
  Zap,
  Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function FailureRecoverySection() {
  const { failureTimeline } = LANDING_CONFIG;
  const [activeStepId, setActiveStepId] = useState<string>('step-3');

  const selectedStep =
    failureTimeline.find((s) => s.id === activeStepId) || failureTimeline[2];

  const getStepIcon = (state: FailureTimelineStep['state']) => {
    switch (state) {
      case 'RUNNING':
      case 'RETRY':
        return <Activity className="h-4 w-4 text-brand animate-pulse" />;
      case 'FAILED':
        return <AlertTriangle className="h-4 w-4 text-danger" />;
      case 'BACKOFF':
        return <Clock className="h-4 w-4 text-warning" />;
      case 'COMPLETED':
      case 'RECOVERY':
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      default:
        return <RotateCcw className="h-4 w-4 text-neutral-400" />;
    }
  };

  return (
    <SectionBackground className="py-20 sm:py-28 border-b border-border bg-[#050505]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18 space-y-3">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
            <RotateCcw className="h-3 w-3 text-brand" />
            <span>FAULT TOLERANCE & RECOVERY</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            Jobs fail. <br className="hidden sm:inline" />
            <span className="text-brand">Your system doesn&apos;t have to.</span>
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl mx-auto font-sans">
            Networks timeout. Upstream payment APIs drop sockets. JobOrc guarantees that transient errors are caught, jittered backoff is scheduled deterministically, and payloads recover without human intervention.
          </p>
        </div>

        {/* CINEMATIC TIMELINE SEQUENCE */}
        <div className="rounded border border-neutral-800 bg-[#0A0A0A] p-6 sm:p-9 shadow-2xl text-neutral-100">
          {/* Top Status Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono uppercase tracking-wider text-neutral-400 font-bold">
                INCIDENT RESOLUTION SEQUENCE
              </span>
              <span className="text-neutral-700 hidden sm:inline">|</span>
              <span className="text-xs font-mono text-white">
                Job: <code className="text-brand font-bold">send-settlement-invoice</code>
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
              <span>Policy: <code className="text-neutral-200">maxRetries: 3 (Full Jitter)</code></span>
              <span>•</span>
              <span className="text-success font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                Auto-Recovered
              </span>
            </div>
          </div>

          {/* Stepped Timeline Nodes */}
          <div className="pt-8 space-y-3">
            {failureTimeline.map((step, idx) => {
              const isSelected = activeStepId === step.id;

              return (
                <React.Fragment key={step.id}>
                  <div
                    onClick={() => setActiveStepId(step.id)}
                    className={cn(
                      'rounded border p-4 font-mono text-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer text-left',
                      step.state === 'FAILED'
                        ? 'border-danger/40 bg-danger/5 hover:bg-danger/10 text-white'
                        : step.state === 'BACKOFF'
                          ? 'border-warning/40 bg-warning/5 hover:bg-warning/10 text-white'
                          : step.state === 'COMPLETED'
                            ? 'border-success/40 bg-success/5 hover:bg-success/10 text-white'
                            : 'border-neutral-800 bg-[#121212] hover:border-neutral-700 text-neutral-300',
                      isSelected && 'ring-1 ring-brand/60 shadow-md'
                    )}
                  >
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-neutral-900 border border-neutral-800">
                        {getStepIcon(step.state)}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-neutral-500 text-[11px]">{step.time}</span>
                          <span className="font-bold text-white text-xs uppercase tracking-wide">
                            {step.label}
                          </span>
                          {step.badge && (
                            <span
                              className={cn(
                                'px-1.5 py-0.5 rounded text-[10px] font-bold',
                                step.state === 'FAILED'
                                  ? 'bg-danger/20 text-danger border border-danger/30'
                                  : step.state === 'BACKOFF'
                                    ? 'bg-warning/20 text-warning border border-warning/30'
                                    : step.state === 'COMPLETED'
                                      ? 'bg-success/20 text-success border border-success/30'
                                      : 'bg-neutral-800 text-neutral-300'
                              )}
                            >
                              {step.badge}
                            </span>
                          )}
                        </div>

                        {step.error ? (
                          <p className="text-danger text-xs font-mono mt-1 font-semibold">
                            &gt; {step.error}
                          </p>
                        ) : (
                          <p className="text-neutral-400 text-xs mt-0.5 font-sans leading-relaxed">
                            {step.detail}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-neutral-400 shrink-0 md:text-right font-mono">
                      {step.duration && (
                        <span className="text-white font-medium block">
                          Duration: {step.duration}
                        </span>
                      )}
                      {step.state === 'COMPLETED' && (
                        <span className="text-success font-bold flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Final State Committed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Flow Arrow between nodes */}
                  {idx < failureTimeline.length - 1 && (
                    <div className="flex items-center justify-center py-0.5 text-neutral-600">
                      <ArrowDown className="h-3.5 w-3.5 opacity-60" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Fault Tolerance Guarantees Grid */}
          <div className="mt-10 pt-6 border-t border-neutral-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3.5 rounded border border-neutral-800/80 bg-[#121212] space-y-1.5">
              <span className="font-bold text-white flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-brand" />
                Decorrelated Jitter
              </span>
              <p className="text-neutral-400 leading-relaxed text-[11px] font-sans">
                Full jitter randomizes backoff windows to prevent thousands of retrying workers from synchronizing spikes against databases.
              </p>
            </div>

            <div className="p-3.5 rounded border border-neutral-800/80 bg-[#121212] space-y-1.5">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-brand" />
                Strict Idempotency Keys
              </span>
              <p className="text-neutral-400 leading-relaxed text-[11px] font-sans">
                Unique idempotency keys ensure retried executions never double-bill customers or create duplicate entries.
              </p>
            </div>

            <div className="p-3.5 rounded border border-neutral-800/80 bg-[#121212] space-y-1.5">
              <span className="font-bold text-white flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-brand" />
                Dead-Letter Queue Isolation
              </span>
              <p className="text-neutral-400 leading-relaxed text-[11px] font-sans">
                Jobs that exhaust all retries safely route to the DLQ with complete execution stack traces for manual triage.
              </p>
            </div>

            <div className="p-3.5 rounded border border-neutral-800/80 bg-[#121212] space-y-1.5">
              <span className="font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                Zero State Loss
              </span>
              <p className="text-neutral-400 leading-relaxed text-[11px] font-sans">
                Payloads, attempts, timestamps, and error reasons are durably written to Postgres before leases expire.
              </p>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
