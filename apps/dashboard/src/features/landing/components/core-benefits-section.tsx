'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, RotateCcw, Clock, Check } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';

export function CoreBenefitsSection() {
  const { pillars } = LANDING_CONFIG;

  // Visual behavior 1: Reliable (running -> fail -> retry -> success)
  const [reliablePhase, setReliablePhase] = useState<'running' | 'failed' | 'retry' | 'success'>('running');

  // Visual behavior 2: Flexible (timeline selector: now -> delayed -> tomorrow)
  const [flexibleSchedule, setFlexibleSchedule] = useState<'now' | 'delayed' | 'tomorrow'>('delayed');

  // Visual behavior 3: Observable (trace events count: 1 -> 2 -> 3 -> 4)
  const [traceStep, setTraceStep] = useState(4);

  useEffect(() => {
    // Loop Reliable phase
    const phases = ['running', 'failed', 'retry', 'success'] as const;
    const relInterval = setInterval(() => {
      setReliablePhase((curr) => {
        const nextIdx = (phases.indexOf(curr) + 1) % phases.length;
        return phases[nextIdx];
      });
    }, 1800);

    // Loop Flexible schedule
    const scheds = ['now', 'delayed', 'tomorrow'] as const;
    const flexInterval = setInterval(() => {
      setFlexibleSchedule((curr) => {
        const nextIdx = (scheds.indexOf(curr) + 1) % scheds.length;
        return scheds[nextIdx];
      });
    }, 2400);

    // Loop Observable trace steps
    const obsInterval = setInterval(() => {
      setTraceStep((curr) => (curr >= 4 ? 1 : curr + 1));
    }, 1200);

    return () => {
      clearInterval(relInterval);
      clearInterval(flexInterval);
      clearInterval(obsInterval);
    };
  }, []);

  return (
    <section className="py-24 sm:py-36 border-b border-border/80 bg-bg text-fg">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="space-y-16 sm:space-y-24 max-w-4xl mx-auto">
          {/* ROW 1: RELIABLE */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-12 items-center border-b border-border/40 pb-16">
            <div className="md:col-span-5 space-y-2">
              <span className="text-xs font-mono text-brand font-bold">01</span>
              <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
                RELIABLE
              </h3>
              <h4 className="font-sans text-lg font-bold text-fg tracking-tight">
                Jobs keep running.
              </h4>
              <p className="font-sans text-sm text-fg-secondary leading-relaxed">
                Automatic backoff and worker leases guarantee zero dropped executions.
              </p>
            </div>

            {/* Visual Proof 1: RUNNING ──×── RETRY ──✓ */}
            <div className="md:col-span-7">
              <div className="rounded border border-border/80 bg-surface/50 p-5 font-mono text-xs shadow-sm">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  {/* Stage 1: Running */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'running'
                        ? 'border-brand/80 bg-brand/10 text-brand font-bold'
                        : 'border-border/60 bg-surface text-fg-muted'
                    )}
                  >
                    RUNNING
                  </div>

                  <span className="text-border text-xs hidden sm:inline">──────</span>

                  {/* Stage 2: Failed */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'failed'
                        ? 'border-danger/80 bg-danger/10 text-danger font-bold'
                        : 'border-border/60 bg-surface text-fg-muted'
                    )}
                  >
                    TIMEOUT 504
                  </div>

                  <span className="text-border text-xs hidden sm:inline">──────</span>

                  {/* Stage 3: Retry */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'retry'
                        ? 'border-warning/80 bg-warning/10 text-warning font-bold'
                        : 'border-border/60 bg-surface text-fg-muted'
                    )}
                  >
                    RETRY #1
                  </div>

                  <span className="text-border text-xs hidden sm:inline">──────</span>

                  {/* Stage 4: Succeeded */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'success'
                        ? 'border-success/80 bg-success/10 text-success font-bold'
                        : 'border-border/60 bg-surface text-fg-muted'
                    )}
                  >
                    SUCCEEDED ✓
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 2: FLEXIBLE */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-12 items-center border-b border-border/40 pb-16">
            <div className="md:col-span-5 space-y-2">
              <span className="text-xs font-mono text-brand font-bold">02</span>
              <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
                FLEXIBLE
              </h3>
              <h4 className="font-sans text-lg font-bold text-fg tracking-tight">
                Now, later, or on a schedule.
              </h4>
              <p className="font-sans text-sm text-fg-secondary leading-relaxed">
                Run immediate tasks, delayed jobs, or distributed cron schedules without servers.
              </p>
            </div>

            {/* Visual Proof 2: Interactive Timeline Rail */}
            <div className="md:col-span-7">
              <div className="rounded border border-border/80 bg-surface/50 p-5 font-mono text-xs shadow-sm space-y-3">
                <div className="flex items-center justify-between text-[11px] text-fg-muted border-b border-border/60 pb-2">
                  <span>EXECUTION TIMELINE</span>
                  <span className="text-brand font-bold">● Active Trigger</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div
                    className={cn(
                      'p-2.5 rounded border transition-all',
                      flexibleSchedule === 'now'
                        ? 'border-brand bg-brand/10 text-fg font-bold'
                        : 'border-border/60 bg-surface text-fg-muted'
                    )}
                  >
                    <span className="block text-[10px] uppercase text-fg-muted">Immediate</span>
                    <span className="block font-bold mt-0.5">NOW</span>
                  </div>

                  <div
                    className={cn(
                      'p-2.5 rounded border transition-all',
                      flexibleSchedule === 'delayed'
                        ? 'border-brand bg-brand/10 text-fg font-bold'
                        : 'border-border/60 bg-surface text-fg-muted'
                    )}
                  >
                    <span className="block text-[10px] uppercase text-fg-muted">Delayed</span>
                    <span className="block font-bold mt-0.5">+10 mins</span>
                  </div>

                  <div
                    className={cn(
                      'p-2.5 rounded border transition-all',
                      flexibleSchedule === 'tomorrow'
                        ? 'border-brand bg-brand/10 text-fg font-bold'
                        : 'border-border/60 bg-surface text-fg-muted'
                    )}
                  >
                    <span className="block text-[10px] uppercase text-fg-muted">Recurring</span>
                    <span className="block font-bold mt-0.5">0 2 * * *</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 3: OBSERVABLE */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-12 items-center">
            <div className="md:col-span-5 space-y-2">
              <span className="text-xs font-mono text-brand font-bold">03</span>
              <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
                OBSERVABLE
              </h3>
              <h4 className="font-sans text-lg font-bold text-fg tracking-tight">
                Know what happened when it matters.
              </h4>
              <p className="font-sans text-sm text-fg-secondary leading-relaxed">
                Instant audit trace with attempts, duration, payloads, and live stdout streams.
              </p>
            </div>

            {/* Visual Proof 3: Sequential Trace Tree */}
            <div className="md:col-span-7">
              <div className="rounded border border-border/80 bg-surface/50 p-5 font-mono text-xs shadow-sm space-y-1.5 text-neutral-300">
                <div className="text-fg-muted text-[10px] uppercase font-bold tracking-wider mb-2">
                  LIFECYCLE TRACE (job_88a910)
                </div>

                <div className="space-y-1 text-[11px]">
                  {traceStep >= 1 && (
                    <div className="flex items-center gap-2 text-fg animate-in fade-in duration-200">
                      <span className="text-neutral-500">├──</span>
                      <span className="text-fg-muted">14:20:01</span>
                      <span className="text-neutral-400">queued (durable buffer)</span>
                    </div>
                  )}
                  {traceStep >= 2 && (
                    <div className="flex items-center gap-2 text-fg animate-in fade-in duration-200">
                      <span className="text-neutral-500">├──</span>
                      <span className="text-fg-muted">14:20:01</span>
                      <span className="text-neutral-400">lease acquired by wrk-04</span>
                    </div>
                  )}
                  {traceStep >= 3 && (
                    <div className="flex items-center gap-2 text-brand animate-in fade-in duration-200">
                      <span className="text-neutral-500">├──</span>
                      <span className="text-fg-muted">14:20:02</span>
                      <span className="font-bold">running handler logic</span>
                    </div>
                  )}
                  {traceStep >= 4 && (
                    <div className="flex items-center gap-2 text-success font-bold animate-in fade-in duration-200">
                      <span className="text-neutral-500">└──</span>
                      <span className="text-fg-muted">14:20:02</span>
                      <span>completed in 142ms ✓</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
