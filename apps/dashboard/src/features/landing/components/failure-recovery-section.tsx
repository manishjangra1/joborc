'use client';

import React, { useState, useEffect } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { Activity, AlertTriangle, RotateCcw, CheckCircle2 } from 'lucide-react';

type RecoveryStage = 0 | 1 | 2 | 3;

export function FailureRecoverySection() {
  const { failureRecovery } = LANDING_CONFIG;
  const [activeStage, setActiveStage] = useState<RecoveryStage>(0);

  // Automatic realistic incident recovery loop
  useEffect(() => {
    const timings = [2000, 1600, 2200, 2600]; // Duration for each step
    const timer = setTimeout(() => {
      setActiveStage((curr) => ((curr + 1) % 4) as RecoveryStage);
    }, timings[activeStage]);

    return () => clearTimeout(timer);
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
      desc: 'Deterministic delay: 2.0s (+340ms jitter)',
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
    <section id="reliability" className="py-24 sm:py-36 border-b border-border/80 bg-bg text-fg overflow-hidden">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto space-y-4 mb-16 sm:mb-24">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {failureRecovery.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-fg font-sans text-balance">
            {failureRecovery.headline}
          </h2>
          <p className="text-base sm:text-lg text-fg-secondary font-sans max-w-xl mx-auto">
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
                  'p-5 rounded border transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-4',
                  isCurrent
                    ? step.state === 'FAILED'
                      ? 'border-danger bg-danger/10 text-fg ring-1 ring-danger/40 shadow-md'
                      : step.state === 'RETRYING'
                        ? 'border-warning bg-warning/10 text-fg ring-1 ring-warning/40 shadow-md'
                        : step.state === 'SUCCEEDED'
                          ? 'border-success bg-success/10 text-fg ring-1 ring-success/40 shadow-md'
                          : 'border-brand bg-brand/10 text-fg ring-1 ring-brand/40 shadow-md'
                    : 'border-border/60 bg-surface/30 text-fg-muted hover:border-border hover:text-fg'
                )}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className={cn('font-bold', isCurrent ? 'text-fg' : 'text-fg-muted')}>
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
                        : 'text-fg-muted'
                    )}
                  />
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] text-fg-muted font-mono">
                    {step.time}
                  </div>
                  <p className="text-[11px] text-fg-secondary leading-relaxed font-sans">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
