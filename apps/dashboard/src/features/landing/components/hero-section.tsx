'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Play, CheckCircle2, Terminal, Shield, RefreshCw } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function HeroSection() {
  const { hero } = LANDING_CONFIG;
  const [activeStep, setActiveStep] = useState<number>(2); // 0: Producer, 1: Queue, 2: Worker, 3: Completed
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const steps = [
    {
      id: 'enqueue',
      number: '01',
      label: 'Producer Enqueue',
      sub: 'POST /api/v1/jobs',
      badge: 'PRODUCER',
      info: 'Durable write with idempotency key: inv_88192:settle',
      meta: 'Latency: 0.4ms',
      status: 'QUEUED',
    },
    {
      id: 'queue',
      number: '02',
      label: 'Partition Buffer',
      sub: 'billing-critical [Raft Index #49102]',
      badge: 'DURABLE BUFFER',
      info: 'Prioritized partition with concurrency throttle (16/16)',
      meta: 'Lag: 0.0s',
      status: 'SCHEDULED',
    },
    {
      id: 'worker',
      number: '03',
      label: 'Worker Lease',
      sub: 'wrk-04 (us-east-1) [Lease 30s]',
      badge: 'ACTIVE EXECUTION',
      info: 'Claimed atomic lease, executing payment settlement handler',
      meta: 'Heartbeat: 200ms',
      status: 'RUNNING',
    },
    {
      id: 'completed',
      number: '04',
      label: 'Committed State',
      sub: 'SUCCEEDED (842ms • ACK)',
      badge: 'DURABLY COMMITTED',
      info: 'Receipt stored, logs indexed, telemetry updated, lease released',
      meta: 'Replication: 3/3 nodes',
      status: 'SUCCEEDED',
    },
  ];

  const triggerNext = () => {
    setActiveStep((prev) => (prev + 1) % steps.length);
  };

  const runFullCycle = () => {
    if (isSimulating) return;
    setIsSimulating(true);
    let step = 0;
    setActiveStep(0);
    const interval = setInterval(() => {
      step += 1;
      if (step < steps.length) {
        setActiveStep(step);
      } else {
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 600);
  };

  return (
    <SectionBackground className="pt-14 pb-16 sm:pt-20 sm:pb-24 border-b border-border">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Top Text Content */}
        <div className="mx-auto max-w-3xl text-center space-y-5">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-1 text-[11px] font-mono tracking-wider text-fg-secondary shadow-2xs">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
            <span className="uppercase font-semibold text-fg">{hero.eyebrow}</span>
          </div>

          {/* Headline */}
          <h1 className="font-sans text-3xl font-bold tracking-tight text-fg sm:text-5xl lg:text-6xl sm:leading-[1.1] text-balance">
            Build background jobs. JobOrc runs the rest.
          </h1>

          {/* Subheading */}
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-fg-secondary leading-relaxed">
            {hero.subheading}
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={hero.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-10 px-5 text-xs font-mono font-semibold gap-1.5 group shadow-xs'
              )}
            >
              <span>{hero.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href={hero.secondaryCta.href}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'h-10 px-4 text-xs font-mono font-medium'
              )}
            >
              <span>{hero.secondaryCta.label}</span>
            </Link>
          </div>

          {/* Reassurance Metadata Strip */}
          <div className="pt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-mono text-fg-muted">
            {hero.technicalReassurance.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="text-brand text-[10px]">■</span>
                <span className="text-fg-secondary font-medium">{item.label}</span>
                <span className="text-fg-muted text-[11px] hidden sm:inline">({item.desc})</span>
              </div>
            ))}
          </div>
        </div>

        {/* HERO TECHNICAL VISUALIZATION: The Asynchronous Execution Model */}
        <div className="mt-12 sm:mt-16">
          <TechnicalCardFrame>
            <div className="rounded border border-neutral-800 bg-[#0A0A0A] dark:bg-[#0A0A0A] shadow-lg overflow-hidden text-neutral-100">
              {/* Visualizer Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-[#121212] px-4 py-2.5 text-xs font-mono">
                <div className="flex items-center gap-2.5">
                  <span className="text-brand font-bold text-xs">&gt;_</span>
                  <span className="font-semibold text-white tracking-wide">EXECUTION TRANSIT MODEL</span>
                  <span className="text-neutral-600 hidden sm:inline">|</span>
                  <span className="text-neutral-400 text-[11px] hidden sm:inline">
                    job_88a910 • queue: billing-critical
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={runFullCycle}
                    disabled={isSimulating}
                    className="flex items-center gap-1 rounded border border-neutral-700 bg-neutral-800/80 px-2.5 py-1 text-[11px] font-mono text-neutral-200 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={cn('h-3 w-3 text-brand', isSimulating && 'animate-spin')} />
                    <span>{isSimulating ? 'Simulating...' : 'Simulate Run'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={triggerNext}
                    className="flex items-center gap-1 rounded border border-neutral-700 bg-neutral-800/80 px-2.5 py-1 text-[11px] font-mono text-neutral-200 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer"
                  >
                    <Play className="h-3 w-3 text-neutral-300" />
                    <span>Next step</span>
                  </button>

                  <div className="flex items-center gap-1 pl-1">
                    {steps.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveStep(idx)}
                        aria-label={`Go to step ${idx + 1}`}
                        className={cn(
                          'h-1.5 rounded-full transition-all cursor-pointer',
                          activeStep === idx
                            ? 'w-5 bg-brand'
                            : 'w-2 bg-neutral-700 hover:bg-neutral-500'
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Architecture Node Stream */}
              <div className="p-4 sm:p-6 bg-[#0D0D0D]">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
                  {steps.map((step, idx) => {
                    const isCurrent = activeStep === idx;
                    const isPast = activeStep > idx;

                    return (
                      <div
                        key={step.id}
                        onClick={() => setActiveStep(idx)}
                        className={cn(
                          'rounded p-4 transition-all cursor-pointer flex flex-col justify-between text-left relative overflow-hidden',
                          isCurrent
                            ? 'border-2 border-brand/80 bg-[#161616] text-white ring-1 ring-brand/20 shadow-xs'
                            : isPast
                              ? 'border border-neutral-800 bg-[#121212] text-neutral-200 hover:border-neutral-700'
                              : 'border border-neutral-800/60 bg-[#0F0F0F] text-neutral-400 hover:border-neutral-700'
                        )}
                      >
                        {isCurrent && (
                          <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />
                        )}

                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span
                              className={cn(
                                'px-1.5 py-0.5 rounded font-medium',
                                isCurrent
                                  ? 'bg-brand text-brand-fg font-bold'
                                  : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                              )}
                            >
                              {step.number} • {step.badge}
                            </span>
                            {isPast ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                            ) : (
                              <span className="text-neutral-600 text-[9px] font-mono">{step.meta}</span>
                            )}
                          </div>

                          <div>
                            <p className="font-sans text-xs font-semibold text-white tracking-tight">
                              {step.label}
                            </p>
                            <p className="font-mono text-[11px] text-neutral-400 truncate mt-0.5">
                              {step.sub}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 pt-2.5 border-t border-neutral-800 text-[11px] font-mono text-neutral-300">
                          {step.info}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Transit Inspector Details Bar */}
                <div className="mt-4 rounded border border-neutral-800 bg-[#121212] text-neutral-200 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono shadow-xs">
                  <div className="flex items-center flex-wrap gap-2.5">
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-semibold">
                      ACTIVE STATE:
                    </span>
                    <span className="rounded bg-brand/15 text-brand px-2 py-0.5 font-bold border border-brand/30 text-[11px]">
                      {steps[activeStep].status}
                    </span>
                    <span className="text-neutral-400 text-[11px]">
                      &rarr; {steps[activeStep].info}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-neutral-400 shrink-0">
                    <span className="flex items-center gap-1">
                      <Shield className="h-3 w-3 text-success" />
                      Raft Replicated
                    </span>
                    <span>•</span>
                    <span className="text-success font-medium">At-least-once guarantee</span>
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
