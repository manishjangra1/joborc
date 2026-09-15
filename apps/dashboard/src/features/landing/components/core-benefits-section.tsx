'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Calendar, Eye, CheckCircle2, RotateCcw, Activity } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { NarrativeSpineNode, NarrativeSpineLine } from './narrative-spine';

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
    <SectionBackground className="py-20 sm:py-28 border-b border-neutral-800/80">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Narrative Milestone Node */}
        <div className="flex justify-center mb-8">
          <NarrativeSpineNode
            icon={ShieldCheck}
            label="03 / CORE CAPABILITIES"
            sublabel="Engineered for mission-critical asynchronous workloads"
            active={true}
          />
        </div>

        <div className="space-y-16 sm:space-y-24 max-w-4xl mx-auto">
          {/* ROW 1: RELIABLE */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-12 items-center border-b border-neutral-800/60 pb-16">
            <div className="md:col-span-5 space-y-2">
              <span className="text-xs font-mono text-brand font-bold">01</span>
              <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                RELIABLE
              </h3>
              <h4 className="font-sans text-lg font-bold text-neutral-200 tracking-tight">
                Jobs keep running.
              </h4>
              <p className="font-sans text-sm text-neutral-400 leading-relaxed">
                Automatic exponential backoff with full decorrelated jitter stops thundering herds and recovers failed executions.
              </p>
            </div>

            {/* Visual Proof 1: RUNNING ──×── RETRY ──✓ */}
            <div className="md:col-span-7">
              <div className="rounded-xl border border-neutral-800 bg-[#0B0F19] p-5 font-mono text-xs shadow-lg">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  {/* Stage 1: Running */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'running'
                        ? 'border-brand/80 bg-brand/15 text-brand font-bold shadow-sm'
                        : 'border-neutral-800 bg-[#0E1320] text-neutral-500'
                    )}
                  >
                    RUNNING
                  </div>

                  <span className="text-neutral-700 text-xs hidden sm:inline">──────</span>

                  {/* Stage 2: Failed */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'failed'
                        ? 'border-danger/80 bg-danger/15 text-danger font-bold shadow-sm'
                        : 'border-neutral-800 bg-[#0E1320] text-neutral-500'
                    )}
                  >
                    TIMEOUT 504
                  </div>

                  <span className="text-neutral-700 text-xs hidden sm:inline">──────</span>

                  {/* Stage 3: Retry */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'retry'
                        ? 'border-warning/80 bg-warning/15 text-warning font-bold shadow-sm'
                        : 'border-neutral-800 bg-[#0E1320] text-neutral-500'
                    )}
                  >
                    RETRY #1
                  </div>

                  <span className="text-neutral-700 text-xs hidden sm:inline">──────</span>

                  {/* Stage 4: Succeeded */}
                  <div
                    className={cn(
                      'px-2.5 py-1 rounded border transition-all',
                      reliablePhase === 'success'
                        ? 'border-success/80 bg-success/15 text-success font-bold shadow-sm'
                        : 'border-neutral-800 bg-[#0E1320] text-neutral-500'
                    )}
                  >
                    SUCCEEDED ✓
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 2: FLEXIBLE */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-12 items-center border-b border-neutral-800/60 pb-16">
            <div className="md:col-span-5 space-y-2">
              <span className="text-xs font-mono text-brand font-bold">02</span>
              <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                FLEXIBLE
              </h3>
              <h4 className="font-sans text-lg font-bold text-neutral-200 tracking-tight">
                Now, later, or on a schedule.
              </h4>
              <p className="font-sans text-sm text-neutral-400 leading-relaxed">
                Run immediate tasks, delayed jobs, or distributed cron schedules without running cron daemons.
              </p>
            </div>

            {/* Visual Proof 2: Interactive Timeline Rail */}
            <div className="md:col-span-7">
              <div className="rounded-xl border border-neutral-800 bg-[#0B0F19] p-5 font-mono text-xs shadow-lg space-y-3">
                <div className="flex items-center justify-between text-[11px] text-neutral-400 border-b border-neutral-800 pb-2">
                  <span>SCHEDULE TRIGGER SPEC</span>
                  <span className="text-brand font-bold">● Raft Consensus Lock</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div
                    onClick={() => setFlexibleSchedule('now')}
                    className={cn(
                      'p-2.5 rounded border transition-all cursor-pointer',
                      flexibleSchedule === 'now'
                        ? 'border-brand bg-brand/15 text-white font-bold'
                        : 'border-neutral-800 bg-[#0E1320] text-neutral-500'
                    )}
                  >
                    <span className="block text-[10px] uppercase text-neutral-500">Immediate</span>
                    <span className="block font-bold mt-0.5">NOW</span>
                  </div>

                  <div
                    onClick={() => setFlexibleSchedule('delayed')}
                    className={cn(
                      'p-2.5 rounded border transition-all cursor-pointer',
                      flexibleSchedule === 'delayed'
                        ? 'border-brand bg-brand/15 text-white font-bold'
                        : 'border-neutral-800 bg-[#0E1320] text-neutral-500'
                    )}
                  >
                    <span className="block text-[10px] uppercase text-neutral-500">Delayed</span>
                    <span className="block font-bold mt-0.5">+10 mins</span>
                  </div>

                  <div
                    onClick={() => setFlexibleSchedule('tomorrow')}
                    className={cn(
                      'p-2.5 rounded border transition-all cursor-pointer',
                      flexibleSchedule === 'tomorrow'
                        ? 'border-brand bg-brand/15 text-white font-bold'
                        : 'border-neutral-800 bg-[#0E1320] text-neutral-500'
                    )}
                  >
                    <span className="block text-[10px] uppercase text-neutral-500">Recurring</span>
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
              <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                OBSERVABLE
              </h3>
              <h4 className="font-sans text-lg font-bold text-neutral-200 tracking-tight">
                Know what happened when it matters.
              </h4>
              <p className="font-sans text-sm text-neutral-400 leading-relaxed">
                Direct lifecycle traces and payload snapshots bound directly to every job ID for instant debugging.
              </p>
            </div>

            {/* Visual Proof 3: Sequential Trace Tree */}
            <div className="md:col-span-7">
              <div className="rounded-xl border border-neutral-800 bg-[#0B0F19] p-5 font-mono text-xs shadow-lg space-y-1.5 text-neutral-300">
                <div className="text-neutral-500 text-[10px] uppercase font-bold tracking-wider mb-2">
                  LIFECYCLE TRACE (job_88a910)
                </div>

                <div className="space-y-1 text-[11px]">
                  {traceStep >= 1 && (
                    <div className="flex items-center gap-2 text-white animate-in fade-in duration-200">
                      <span className="text-neutral-600">├──</span>
                      <span className="text-neutral-500">14:20:01</span>
                      <span className="text-neutral-300">queued (durable partition #03)</span>
                    </div>
                  )}
                  {traceStep >= 2 && (
                    <div className="flex items-center gap-2 text-white animate-in fade-in duration-200">
                      <span className="text-neutral-600">├──</span>
                      <span className="text-neutral-500">14:20:01</span>
                      <span className="text-neutral-300">lease claimed by wrk-04 (heartbeat active)</span>
                    </div>
                  )}
                  {traceStep >= 3 && (
                    <div className="flex items-center gap-2 text-brand animate-in fade-in duration-200">
                      <span className="text-neutral-600">├──</span>
                      <span className="text-neutral-500">14:20:02</span>
                      <span className="font-bold">executing handler logic</span>
                    </div>
                  )}
                  {traceStep >= 4 && (
                    <div className="flex items-center gap-2 text-success font-bold animate-in fade-in duration-200">
                      <span className="text-neutral-600">└──</span>
                      <span className="text-neutral-500">14:20:02</span>
                      <span>completed in 142ms • ACK</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Narrative Spine Down-Connector */}
        <div className="flex justify-center mt-12">
          <NarrativeSpineLine height="h-16" pulse={true} />
        </div>
      </div>
    </SectionBackground>
  );
}
