'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Play, CheckCircle2, RotateCcw } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function HeroSection() {
  const { hero } = LANDING_CONFIG;
  const [activeStep, setActiveStep] = useState<number>(2); // 0: Producer, 1: Queue, 2: Worker, 3: Completed
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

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
    <section className="relative overflow-hidden border-b border-border bg-bg pt-12 pb-16 sm:pt-16 sm:pb-20">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Top Text Content */}
        <div className="mx-auto max-w-3xl text-center space-y-5">
          {/* Headline */}
          <h1 className="font-sans text-3xl font-bold tracking-tight text-fg sm:text-5xl lg:text-6xl sm:leading-[1.1]">
            The operating system for <span className="text-fg">asynchronous work.</span>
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
                'h-10 px-5 text-xs font-mono font-semibold gap-1.5 group'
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
          <div className="rounded border border-border bg-surface shadow-sm overflow-hidden">
            {/* Visualizer Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-elevated px-4 py-2.5 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="text-fg-muted font-bold text-[11px]">&gt;_</span>
                <span className="font-semibold text-fg">EXECUTION TRANSIT MODEL</span>
                <span className="text-fg-muted hidden sm:inline">|</span>
                <span className="text-fg-muted text-[11px] hidden sm:inline">
                  job_88a910 • queue: billing-critical
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={triggerNext}
                  className="flex items-center gap-1 rounded border border-border bg-surface px-2.5 py-1 text-[11px] font-mono text-fg hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <Play className="h-3 w-3 text-fg-secondary" />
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
                        activeStep === idx ? 'w-5 bg-fg' : 'w-2 bg-border-strong hover:bg-fg-muted'
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Architecture Node Stream */}
            <div className="p-4 sm:p-6 bg-bg">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
                {steps.map((step, idx) => {
                  const isCurrent = activeStep === idx;
                  const isPast = activeStep > idx;

                  return (
                    <div
                      key={step.id}
                      onClick={() => setActiveStep(idx)}
                      className={cn(
                        'rounded border p-3.5 transition-all cursor-pointer flex flex-col justify-between text-left',
                        isCurrent
                          ? 'border-border-strong bg-surface ring-1 ring-border-strong'
                          : isPast
                          ? 'border-border bg-surface/80 opacity-90'
                          : 'border-border/60 bg-surface/40 opacity-70 hover:opacity-100 hover:border-border'
                      )}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded font-medium',
                              isCurrent
                                ? 'bg-surface-elevated text-fg border border-border'
                                : 'text-fg-muted'
                            )}
                          >
                            0{idx + 1} &bull; {step.badge}
                          </span>
                          {isPast && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                          {isCurrent && (
                            <span className="h-2 w-2 rounded-full bg-success animate-ping" />
                          )}
                        </div>

                        <div>
                          <p className="font-sans text-xs font-semibold text-fg tracking-tight">
                            {step.label}
                          </p>
                          <p className="font-mono text-[11px] text-fg-muted truncate mt-0.5">
                            {step.sub}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-2 border-t border-border/60 text-[11px] font-mono text-fg-secondary">
                        {step.info}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Transit Inspector Details Bar */}
              <div className="mt-4 rounded border border-border bg-surface p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase tracking-wider text-fg-muted font-semibold">
                    ACTIVE STATE:
                  </span>
                  <span className="rounded bg-surface-elevated px-2 py-0.5 text-fg font-medium border border-border">
                    {steps[activeStep].label}
                  </span>
                  <span className="text-fg-secondary text-[11px] hidden md:inline">
                    &rarr; {steps[activeStep].info}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-fg-muted">
                  <span>Partition: 0</span>
                  <span>•</span>
                  <span>Latency: 0.8ms</span>
                  <span>•</span>
                  <span className="text-success">At-least-once guaranteed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
