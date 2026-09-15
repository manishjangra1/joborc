'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, RefreshCw, Terminal, Activity } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

type HeroState = 'queued' | 'running' | 'completed';

const SAMPLE_JOBS = [
  { name: 'send-welcome-email', queue: 'notifications', duration: '142ms', id: 'job_88a910' },
  { name: 'process-settlement', queue: 'billing', duration: '842ms', id: 'job_44b201' },
  { name: 'generate-embeddings', queue: 'ai-pipeline', duration: '1,280ms', id: 'job_71c508' },
  { name: 'dispatch-webhook', queue: 'integrations', duration: '210ms', id: 'job_99d312' },
];

export function HeroSection() {
  const { hero } = LANDING_CONFIG;
  const [jobIndex, setJobIndex] = useState(0);
  const [jobState, setJobState] = useState<HeroState>('queued');
  const [elapsedMs, setElapsedMs] = useState(0);

  const currentJob = SAMPLE_JOBS[jobIndex];

  // Lifecycle execution loop: queued -> running -> completed -> next job
  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (jobState === 'queued') {
      setElapsedMs(0);
      timer = setTimeout(() => {
        setJobState('running');
      }, 900);
    } else if (jobState === 'running') {
      const start = Date.now();
      const interval = setInterval(() => {
        setElapsedMs((prev) => prev + 35);
      }, 40);

      timer = setTimeout(() => {
        clearInterval(interval);
        setJobState('completed');
      }, 1400);

      return () => {
        clearInterval(interval);
        clearTimeout(timer);
      };
    } else if (jobState === 'completed') {
      timer = setTimeout(() => {
        setJobIndex((prev) => (prev + 1) % SAMPLE_JOBS.length);
        setJobState('queued');
      }, 2000);
    }

    return () => clearTimeout(timer);
  }, [jobState, jobIndex]);

  return (
    <SectionBackground className="pt-24 pb-20 sm:pt-36 sm:pb-32 border-b border-border/80">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Typographic Hero Block */}
        <div className="mx-auto max-w-3xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-1 text-[11px] font-mono tracking-widest uppercase text-fg-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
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

        {/* ELEGANT LIVING HERO PRODUCT VIGNETTE */}
        <div className="mt-16 sm:mt-24 max-w-xl mx-auto">
          <div className="rounded border border-border bg-[#0C0C0C] p-5 sm:p-6 shadow-2xl text-neutral-200 font-mono text-xs relative overflow-hidden">
            {/* Top Bar: Job Identity & Live State */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-brand animate-pulse" />
                <span className="font-bold text-white tracking-wide">{currentJob.name}</span>
                <span className="text-neutral-600 hidden sm:inline">•</span>
                <span className="text-neutral-500 text-[11px] hidden sm:inline">{currentJob.id}</span>
              </div>

              {/* Status Pill */}
              <div className="flex items-center">
                {jobState === 'queued' && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-neutral-800 text-neutral-300 border border-neutral-700">
                    QUEUED
                  </span>
                )}
                {jobState === 'running' && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-brand/20 text-brand border border-brand/40 flex items-center gap-1">
                    <Activity className="h-3 w-3 animate-spin" />
                    RUNNING ({elapsedMs}ms)
                  </span>
                )}
                {jobState === 'completed' && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-success/20 text-success border border-success/40 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    COMPLETED ({currentJob.duration})
                  </span>
                )}
              </div>
            </div>

            {/* Visual Lifecycle Transit */}
            <div className="pt-6 pb-2 grid grid-cols-3 gap-2.5 text-center">
              {/* State 1: Queued */}
              <div
                className={cn(
                  'p-3.5 rounded border transition-all duration-300',
                  jobState === 'queued'
                    ? 'border-neutral-500 bg-[#1A1A1A] text-white shadow-md'
                    : 'border-neutral-800/80 bg-[#0E0E0E] text-neutral-500'
                )}
              >
                <span className="text-[10px] uppercase font-bold block">01. Queued</span>
                <span className="text-[11px] text-neutral-400 mt-1 block">Durable buffer</span>
              </div>

              {/* State 2: Running */}
              <div
                className={cn(
                  'p-3.5 rounded border transition-all duration-300',
                  jobState === 'running'
                    ? 'border-brand bg-[#1A1A1A] text-white ring-1 ring-brand/40 shadow-md'
                    : 'border-neutral-800/80 bg-[#0E0E0E] text-neutral-500'
                )}
              >
                <span
                  className={cn(
                    'text-[10px] uppercase font-bold block',
                    jobState === 'running' ? 'text-brand' : 'text-neutral-500'
                  )}
                >
                  02. Running
                </span>
                <span className="text-[11px] text-neutral-400 mt-1 block">
                  {jobState === 'running' ? `Lease active (${elapsedMs}ms)` : 'Worker lease'}
                </span>
              </div>

              {/* State 3: Completed */}
              <div
                className={cn(
                  'p-3.5 rounded border transition-all duration-300',
                  jobState === 'completed'
                    ? 'border-success bg-[#1A1A1A] text-white ring-1 ring-success/40 shadow-md'
                    : 'border-neutral-800/80 bg-[#0E0E0E] text-neutral-500'
                )}
              >
                <span
                  className={cn(
                    'text-[10px] uppercase font-bold block',
                    jobState === 'completed' ? 'text-success' : 'text-neutral-500'
                  )}
                >
                  03. Completed
                </span>
                <span className="text-[11px] text-neutral-400 mt-1 block">
                  {jobState === 'completed' ? currentJob.duration : 'ACK & telemetry'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
