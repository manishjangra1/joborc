'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Play, CheckCircle2 } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function HeroSection() {
  const { hero } = LANDING_CONFIG;
  const [activeStep, setActiveStep] = useState<number>(2); // 0: Producer, 1: Queue, 2: Worker, 3: Completed

  const steps = [
    {
      id: 'enqueue',
      label: 'Your Application',
      sub: 'POST /api/v1/jobs',
      badge: 'PRODUCER',
      info: 'Enqueue with idempotency key: inv_88192:settle',
      statusColor: 'text-fg',
    },
    {
      id: 'queue',
      label: 'Job Queue Partition',
      sub: 'billing-critical [Raft Index #49102]',
      badge: 'DURABLE BUFFER',
      info: 'Prioritized queue with concurrency throttle (16/16)',
      statusColor: 'text-warning',
    },
    {
      id: 'worker',
      label: 'Worker Node',
      sub: 'wrk-04 (us-east-1) [Lease 30s]',
      badge: 'ACTIVE EXECUTION',
      info: 'Claimed atomic lease, executing payment settlement',
      statusColor: 'text-info',
    },
    {
      id: 'completed',
      label: 'Persisted State',
      sub: 'SUCCEEDED (842ms • ACK)',
      badge: 'DURABLY COMMITTED',
      info: 'Receipt stored, logs indexed, telemetry updated',
      statusColor: 'text-success',
    },
  ];

  const triggerNext = () => {
    setActiveStep((prev) => (prev + 1) % steps.length);
  };

  return (
    <SectionBackground
      variant="grid"
      glow="center"
      crosshairs={true}
      className="pt-12 pb-16 sm:pt-16 sm:pb-20 border-b border-border bg-bg"
    >
      {/* Abstract Distributed System Map Pattern behind hero headline & visualizer */}
      <div
        className="pointer-events-none absolute inset-0 -z-5 select-none overflow-hidden"
        aria-hidden="true"
      >
        <svg
          className="absolute top-8 left-1/2 -translate-x-1/2 w-[1100px] h-[340px] opacity-40 dark:opacity-50 stroke-fg/[0.12] dark:stroke-fg/[0.18]"
          fill="none"
          viewBox="0 0 1100 340"
        >
          {/* Subtle connecting transit tracks */}
          <path
            d="M 50 120 H 280 L 360 60 H 740 L 820 120 H 1050"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <path
            d="M 120 220 H 380 L 460 280 H 640 L 720 220 H 980"
            strokeDasharray="2 3"
            strokeWidth="1"
          />
          {/* Fine Node Markers */}
          <circle cx="280" cy="120" r="3" className="fill-fg/20" />
          <circle cx="360" cy="60" r="2.5" className="fill-fg/30" />
          <circle cx="740" cy="60" r="2.5" className="fill-fg/30" />
          <circle cx="820" cy="120" r="3" className="fill-brand/40" />
          <circle cx="380" cy="220" r="2.5" className="fill-fg/20" />
          <circle cx="720" cy="220" r="2.5" className="fill-brand/40" />
        </svg>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Top Text Content */}
        <div className="mx-auto max-w-3xl text-center space-y-4">
          {/* Eyebrow with Burnt Signal Orange Marker */}
          <div className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-0.5 text-[11px] font-mono tracking-wider text-fg-secondary shadow-2xs">
            <span className="text-brand font-bold text-[10px]">●</span>
            <span className="uppercase font-semibold">{hero.eyebrow}</span>
          </div>

          {/* Headline with subtle focal atmosphere */}
          <h1 className="font-sans text-3xl font-bold tracking-tight text-fg sm:text-5xl lg:text-6xl sm:leading-[1.1]">
            Build background jobs. Jobinn runs the rest.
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
          <div className="pt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-mono text-fg-muted">
            {hero.technicalReassurance.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="text-fg-muted">•</span>
                <span className="text-fg-secondary font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* HERO TECHNICAL VISUALIZATION: The Asynchronous Execution Model */}
        <div className="mt-12 sm:mt-16">
          <TechnicalCardFrame
            headerTag="SYS // RUNTIME"
            ambientGlow={true}
            surroundingGrid={true}
            cornerMarkers={true}
          >
            <div className="rounded border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#0A0A0A] shadow-sm overflow-hidden">
              {/* Visualizer Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-[#0A0A0A] dark:bg-[#141414] px-4 py-2.5 text-xs font-mono text-white">
                <div className="flex items-center gap-2">
                  <span className="text-brand font-bold text-[11px]">&gt;_</span>
                  <span className="font-semibold text-white">EXECUTION TRANSIT MODEL</span>
                  <span className="text-neutral-600 hidden sm:inline">|</span>
                  <span className="text-neutral-400 text-[11px] hidden sm:inline">
                    job_88a910 • queue: billing-critical
                  </span>
                </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={triggerNext}
                  className="flex items-center gap-1 rounded border border-[#333333] bg-[#1A1A1A] text-white px-2.5 py-1 text-[11px] font-mono hover:bg-[#252525] transition-colors cursor-pointer"
                >
                  <Play className="h-3 w-3 text-neutral-300" />
                  <span>Step transit</span>
                </button>
                <div className="flex items-center gap-1">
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
            <div className="p-4 sm:p-6 bg-neutral-50 dark:bg-[#0D0D0D]">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
                {steps.map((step, idx) => {
                  const isCurrent = activeStep === idx;
                  const isPast = activeStep > idx;

                  return (
                    <div
                      key={step.id}
                      onClick={() => setActiveStep(idx)}
                      className={cn(
                        'rounded p-3.5 transition-all cursor-pointer flex flex-col justify-between text-left',
                        isCurrent
                          ? 'border-2 border-brand/80 bg-white ring-1 ring-brand/30 text-neutral-900 dark:border-brand/70 dark:bg-[#1C1C1C] dark:text-white dark:ring-brand/20'
                          : isPast
                          ? 'border border-neutral-300 bg-white/90 text-neutral-800 dark:border-neutral-800 dark:bg-[#141414] dark:text-neutral-200'
                          : 'border border-neutral-200 bg-white/60 text-neutral-500 dark:border-neutral-800/60 dark:bg-[#111111]/80 dark:text-neutral-400 hover:border-neutral-400 dark:hover:border-neutral-700'
                      )}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded font-medium',
                              isCurrent
                                ? 'bg-brand text-brand-fg font-bold'
                                : 'bg-neutral-100 text-neutral-600 dark:bg-[#222222] dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700'
                            )}
                          >
                            0{idx + 1} &bull; {step.badge}
                          </span>
                          {isPast && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                          {isCurrent && (
                            <span className="h-2 w-2 rounded-full bg-brand animate-ping" />
                          )}
                        </div>

                        <div>
                          <p className="font-sans text-xs font-semibold text-neutral-900 dark:text-white tracking-tight">
                            {step.label}
                          </p>
                          <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                            {step.sub}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-2 border-t border-neutral-200 dark:border-neutral-800 text-[11px] font-mono text-neutral-600 dark:text-neutral-300">
                        {step.info}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Transit Inspector Details Bar */}
              <div className="mt-4 rounded border border-neutral-300 bg-white text-neutral-900 dark:border-neutral-800 dark:bg-[#141414] dark:text-neutral-300 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono shadow-xs">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-semibold">
                    ACTIVE STATE:
                  </span>
                  <span className="rounded bg-brand/10 text-brand dark:bg-brand/20 dark:text-brand px-2 py-0.5 font-bold border border-brand/30">
                    {steps[activeStep].label}
                  </span>
                  <span className="text-neutral-600 dark:text-neutral-400 text-[11px] hidden md:inline">
                    &rarr; {steps[activeStep].info}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span>Partition: 0</span>
                  <span>•</span>
                  <span>Latency: 0.8ms</span>
                  <span>•</span>
                  <span className="text-success font-medium">At-least-once guaranteed</span>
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
