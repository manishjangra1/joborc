'use client';

import React, { useState, useEffect } from 'react';
import { ArrowRight, CheckCircle2, AlertTriangle, RotateCcw, Activity } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';

type RecoveryStage = 0 | 1 | 2 | 3;

export function FailureRecoverySection() {
  const { failureRecovery } = LANDING_CONFIG;
  const [activeStage, setActiveStage] = useState<RecoveryStage>(2);

  // Gentle automatic stepping
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStage((curr) => ((curr + 1) % 4) as RecoveryStage);
    }, 2400);
    return () => clearInterval(interval);
  }, []);

  const steps = failureRecovery.steps;

  return (
    <section id="reliability" className="py-24 sm:py-36 border-b border-border/80 bg-bg text-fg">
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

        {/* ELEGANT 4-STAGE RECOVERY STRIP */}
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left font-mono text-xs">
          {steps.map((step, idx) => {
            const isCurrent = activeStage === idx;
            return (
              <div
                key={step.state}
                onClick={() => setActiveStage(idx as RecoveryStage)}
                className={cn(
                  'p-5 rounded border transition-all cursor-pointer flex flex-col justify-between space-y-3',
                  isCurrent
                    ? step.state === 'FAILED'
                      ? 'border-danger/80 bg-danger/10 text-fg ring-1 ring-danger/30'
                      : step.state === 'RETRYING'
                        ? 'border-warning/80 bg-warning/10 text-fg ring-1 ring-warning/30'
                        : step.state === 'SUCCEEDED'
                          ? 'border-success/80 bg-success/10 text-fg ring-1 ring-success/30'
                          : 'border-brand/80 bg-brand/10 text-fg ring-1 ring-brand/30'
                    : 'border-border/60 bg-surface/30 text-fg-muted hover:border-border hover:text-fg'
                )}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-fg">0{idx + 1}</span>
                  <span className="text-fg-muted">{step.time}</span>
                </div>

                <div className="space-y-1">
                  <div className="font-bold text-sm text-fg font-sans">
                    {step.label}
                  </div>
                  <div className="text-[11px] text-fg-secondary font-mono">
                    {step.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
