'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

type HeroState = 'queued' | 'running' | 'completed';

export function HeroSection() {
  const { hero } = LANDING_CONFIG;
  const [jobState, setJobState] = useState<HeroState>('running');

  // Subtle automatic cycle if user doesn't interact
  useEffect(() => {
    const cycle = ['queued', 'running', 'completed'] as const;
    const interval = setInterval(() => {
      setJobState((curr) => {
        const nextIdx = (cycle.indexOf(curr) + 1) % cycle.length;
        return cycle[nextIdx];
      });
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <SectionBackground className="pt-24 pb-20 sm:pt-36 sm:pb-32 border-b border-border/80">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Typographic Hero Block */}
        <div className="mx-auto max-w-3xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-1 text-[11px] font-mono tracking-widest uppercase text-fg-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            <span>{hero.eyebrow}</span>
          </div>

          <h1 className="font-sans text-4xl sm:text-7xl font-extrabold tracking-tight text-fg leading-[1.05] text-balance">
            Background jobs, <br />
            <span className="text-brand">without the infrastructure.</span>
          </h1>

          <p className="text-base sm:text-xl text-fg-secondary leading-relaxed font-sans max-w-xl mx-auto">
            {hero.subheading}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={hero.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-11 px-6 text-xs font-mono font-semibold gap-2 group shadow-sm'
              )}
            >
              <span>{hero.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href={hero.secondaryCta.href}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'h-11 px-5 text-xs font-mono font-medium'
              )}
            >
              <span>{hero.secondaryCta.label}</span>
            </Link>
          </div>
        </div>

        {/* ELEGANT HERO VISUAL: ONE JOB MOVING THROUGH 3 STATES */}
        <div className="mt-16 sm:mt-24 max-w-xl mx-auto">
          <div className="rounded border border-border bg-[#0C0C0C] p-5 sm:p-6 shadow-xl text-neutral-200 font-mono text-xs">
            {/* Top Bar: Job Identity */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white tracking-wide">{hero.sampleJob.name}</span>
                <span className="text-neutral-600">•</span>
                <span className="text-neutral-500 text-[11px]">{hero.sampleJob.id}</span>
              </div>

              {/* State Pills */}
              <div className="flex items-center gap-1">
                {(['queued', 'running', 'completed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setJobState(st)}
                    className={cn(
                      'px-2 py-0.5 rounded text-[10px] uppercase font-bold transition-all cursor-pointer',
                      jobState === st
                        ? st === 'completed'
                          ? 'bg-success/20 text-success border border-success/40'
                          : st === 'running'
                            ? 'bg-brand/20 text-brand border border-brand/40'
                            : 'bg-neutral-800 text-neutral-200 border border-neutral-700'
                        : 'text-neutral-500 hover:text-neutral-300'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Lifecycle Transit */}
            <div className="pt-6 pb-2 grid grid-cols-3 gap-2 text-center">
              {/* State 1: Queued */}
              <div
                onClick={() => setJobState('queued')}
                className={cn(
                  'p-3 rounded border transition-all cursor-pointer',
                  jobState === 'queued'
                    ? 'border-neutral-600 bg-[#161616] text-white'
                    : 'border-neutral-800/80 bg-[#0E0E0E] text-neutral-500'
                )}
              >
                <span className="text-[10px] uppercase font-bold block">01. Queued</span>
                <span className="text-[11px] text-neutral-400 mt-1 block">Durable buffer</span>
              </div>

              {/* State 2: Running */}
              <div
                onClick={() => setJobState('running')}
                className={cn(
                  'p-3 rounded border transition-all cursor-pointer',
                  jobState === 'running'
                    ? 'border-brand bg-[#161616] text-white ring-1 ring-brand/30'
                    : 'border-neutral-800/80 bg-[#0E0E0E] text-neutral-500'
                )}
              >
                <div className="flex items-center justify-center gap-1">
                  <span className="text-[10px] uppercase font-bold block text-brand">02. Running</span>
                </div>
                <span className="text-[11px] text-neutral-300 mt-1 block">Worker lease active</span>
              </div>

              {/* State 3: Completed */}
              <div
                onClick={() => setJobState('completed')}
                className={cn(
                  'p-3 rounded border transition-all cursor-pointer',
                  jobState === 'completed'
                    ? 'border-success bg-[#161616] text-white ring-1 ring-success/30'
                    : 'border-neutral-800/80 bg-[#0E0E0E] text-neutral-500'
                )}
              >
                <span className="text-[10px] uppercase font-bold block text-success">03. Completed</span>
                <span className="text-[11px] text-neutral-400 mt-1 block">142ms • ACK</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
