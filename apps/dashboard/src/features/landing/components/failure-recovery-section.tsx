'use client';

import React, { useState, useEffect } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { Activity, AlertTriangle, RotateCcw, CheckCircle2, ShieldAlert } from 'lucide-react';
import { SectionBackground } from './section-background';
import { NarrativeSpineNode, NarrativeSpineLine } from './narrative-spine';

type RecoveryStage = 0 | 1 | 2 | 3;

export function FailureRecoverySection() {
  const { failureRecovery } = LANDING_CONFIG;
  const [activeStage, setActiveStage] = useState<RecoveryStage>(0);
  const [countdown, setCountdown] = useState(2.0);

  // Automatic realistic incident recovery loop
  useEffect(() => {
    const timings = [2000, 1600, 2400, 2800];
    const timer = setTimeout(() => {
      setActiveStage((curr) => ((curr + 1) % 4) as RecoveryStage);
    }, timings[activeStage]);

    return () => clearTimeout(timer);
  }, [activeStage]);

  // Countdown timer effect during backoff stage
  useEffect(() => {
    if (activeStage === 2) {
      setCountdown(2.0);
      const interval = setInterval(() => {
        setCountdown((prev) => (prev > 0.1 ? Number((prev - 0.2).toFixed(1)) : 0));
      }, 200);
      return () => clearInterval(interval);
    }
  }, [activeStage]);

  const steps = [
    {
      state: 'RUNNING',
      label: '01. Running',
      time: '09:41:02',
      desc: 'Attempt 1 executing via worker wrk-04',
      icon: Activity,
    },
    {
      state: 'FAILED',
      label: '02. Failed (504)',
      time: '09:41:04',
      desc: 'Payment provider timed out after 2000ms',
      icon: AlertTriangle,
    },
    {
      state: 'RETRYING',
      label: '03. Backoff & Retry',
      time: '09:41:06',
      desc: `Backoff delay: ${countdown}s remaining (+jitter)`,
      icon: RotateCcw,
    },
    {
      state: 'SUCCEEDED',
      label: '04. Completed ✓',
      time: '09:41:08',
      desc: 'Attempt 2 succeeded in 842ms — state committed',
      icon: CheckCircle2,
    },
  ];

  return (
    <section id="reliability" className="py-20 sm:py-28 border-b border-neutral-800/80 bg-[#080C15] text-neutral-100 overflow-hidden">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 text-center">
        {/* Narrative Milestone Node */}
        <div className="flex justify-center mb-8">
          <NarrativeSpineNode
            icon={RotateCcw}
            label="05 / SELF-HEALING RECOVERY"
            sublabel="Automatic transient error resolution"
            active={activeStage === 1 || activeStage === 2}
            completed={activeStage === 3}
          />
        </div>

        <div className="max-w-3xl mx-auto space-y-4 mb-16 sm:mb-20">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {failureRecovery.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            {failureRecovery.headline}
          </h2>
          <p className="text-base text-neutral-400 font-sans max-w-xl mx-auto">
            {failureRecovery.subheading}
          </p>
        </div>

        {/* ELEGANT LIVING 4-STAGE RECOVERY STRIP */}
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left font-mono text-xs">
          {steps.map((step, idx) => {
            const isCurrent = activeStage === idx;
            const Icon = step.icon;

            return (
              <div
                key={step.state}
                onClick={() => setActiveStage(idx as RecoveryStage)}
                className={cn(
                  'p-5 rounded-xl border transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-4',
                  isCurrent
                    ? step.state === 'FAILED'
                      ? 'border-danger bg-danger/10 text-white ring-1 ring-danger/40 shadow-lg'
                      : step.state === 'RETRYING'
                        ? 'border-warning bg-warning/10 text-white ring-1 ring-warning/40 shadow-lg'
                        : step.state === 'SUCCEEDED'
                          ? 'border-success bg-success/10 text-white ring-1 ring-success/40 shadow-lg'
                          : 'border-brand bg-brand/10 text-white ring-1 ring-brand/40 shadow-lg'
                    : 'border-neutral-800 bg-[#0B0F19]/80 text-neutral-500 hover:border-neutral-700 hover:text-neutral-300'
                )}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className={cn('font-bold', isCurrent ? 'text-white' : 'text-neutral-400')}>
                    {step.label}
                  </span>
                  <Icon
                    className={cn(
                      'h-3.5 w-3.5',
                      isCurrent
                        ? step.state === 'FAILED'
                          ? 'text-danger'
                          : step.state === 'RETRYING'
                            ? 'text-warning animate-spin'
                            : step.state === 'SUCCEEDED'
                              ? 'text-success'
                              : 'text-brand animate-pulse'
                        : 'text-neutral-600'
                    )}
                  />
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] text-neutral-500 font-mono">
                    {step.time}
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-relaxed font-sans">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Narrative Spine Down-Connector */}
        <div className="flex justify-center mt-12">
          <NarrativeSpineLine height="h-16" pulse={true} />
        </div>
      </div>
    </section>
  );
}
