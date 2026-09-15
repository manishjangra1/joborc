'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, RefreshCw, Terminal, Activity, Zap, Cpu, Layers } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { NarrativeSpineNode, NarrativeSpineLine } from './narrative-spine';

type HeroState = 'queued' | 'running' | 'completed';

const SAMPLE_JOBS = [
  { name: 'send-welcome-email', queue: 'notifications', duration: '142ms', id: 'job_88a910', payload: '{ userId: "usr_9918", template: "welcome" }' },
  { name: 'process-settlement', queue: 'billing-critical', duration: '842ms', id: 'job_44b201', payload: '{ invoiceId: "inv_4920", amount: 4900 }' },
  { name: 'generate-embeddings', queue: 'ai-pipeline', duration: '1,280ms', id: 'job_71c508', payload: '{ fileId: "doc_3301", model: "text-emb-3" }' },
  { name: 'dispatch-webhook', queue: 'integrations', duration: '210ms', id: 'job_99d312', payload: '{ url: "https://api.partner.io/v1", event: "paid" }' },
];

export function HeroSection() {
  const { hero } = LANDING_CONFIG;
  const [jobIndex, setJobIndex] = useState(0);
  const [jobState, setJobState] = useState<HeroState>('queued');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activeWorker, setActiveWorker] = useState(1); // 0: wrk-01, 1: wrk-02, 2: wrk-03

  const currentJob = SAMPLE_JOBS[jobIndex];

  // Lifecycle execution loop: queued -> running -> completed -> next job
  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (jobState === 'queued') {
      setElapsedMs(0);
      timer = setTimeout(() => {
        setJobState('running');
        setActiveWorker((prev) => (prev + 1) % 3);
      }, 900);
    } else if (jobState === 'running') {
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
      }, 2200);
    }

    return () => clearTimeout(timer);
  }, [jobState, jobIndex]);

  return (
    <SectionBackground className="pt-24 pb-20 sm:pt-36 sm:pb-32 border-b border-neutral-800/80">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Narrative Milestone Node */}
        <div className="flex justify-center mb-8">
          <NarrativeSpineNode
            icon={Terminal}
            label="01 / INGESTION"
            sublabel="Durable background job submission"
            active={jobState === 'queued'}
            completed={jobState === 'completed'}
          />
        </div>

        {/* Typographic Hero Block */}
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-[#0E131F]/90 px-3.5 py-1 text-[11px] font-mono tracking-widest uppercase text-neutral-300 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
            <span className="text-white font-semibold">JOBORC ENGINE v2.4</span>
            <span className="text-neutral-600">|</span>
            <span className="text-neutral-400">DISTRIBUTED ASYNC ORCHESTRATION</span>
          </div>

          <h1 className="font-sans text-4xl sm:text-7xl font-extrabold tracking-tight text-white leading-[1.05] text-balance">
            Background jobs, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-[#E07A4A] to-amber-300">
              without the infrastructure.
            </span>
          </h1>

          <p className="text-base sm:text-xl text-neutral-400 leading-relaxed font-sans max-w-2xl mx-auto">
            {hero.subheading}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href={hero.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-11 px-6 text-xs font-mono font-semibold gap-2 group shadow-[0_0_20px_rgba(198,93,46,0.3)]'
              )}
            >
              <span>{hero.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href={hero.secondaryCta.href}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'h-11 px-5 text-xs font-mono font-medium border-neutral-700 bg-neutral-900/80 text-neutral-200 hover:text-white hover:bg-neutral-800'
              )}
            >
              <span>{hero.secondaryCta.label}</span>
            </Link>
          </div>
        </div>

        {/* GITHUB-STYLE LIVING INTERACTIVE EXECUTION PIPELINE WITH SVG DATA BEAMS */}
        <div className="mt-16 sm:mt-24 max-w-3xl mx-auto">
          <div className="rounded-xl border border-neutral-800 bg-[#0B0F19]/90 p-5 sm:p-7 shadow-[0_0_50px_rgba(0,0,0,0.8)] backdrop-blur-md text-neutral-200 font-mono text-xs relative overflow-hidden">
            {/* Ambient Background Grid Glow */}
            <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-brand/10 blur-3xl" />

            {/* Pipeline Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-brand animate-pulse" />
                <span className="font-bold text-white tracking-wide">{currentJob.name}</span>
                <span className="text-neutral-600">•</span>
                <span className="text-neutral-500 text-[11px]">{currentJob.id}</span>
              </div>

              {/* Status Pill */}
              <div className="flex items-center">
                {jobState === 'queued' && (
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-neutral-800 text-neutral-300 border border-neutral-700">
                    QUEUED
                  </span>
                )}
                {jobState === 'running' && (
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-brand/20 text-brand border border-brand/40 flex items-center gap-1">
                    <Activity className="h-3 w-3 animate-spin" />
                    RUNNING ({elapsedMs}ms)
                  </span>
                )}
                {jobState === 'completed' && (
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-success/20 text-success border border-success/40 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    COMPLETED ({currentJob.duration})
                  </span>
                )}
              </div>
            </div>

            {/* Visual Node Transit Graph (Producer -> Queue -> Worker Fleet) */}
            <div className="py-6 grid grid-cols-1 md:grid-cols-3 gap-4 relative">
              {/* NODE 1: PRODUCER INGESTION */}
              <div
                className={cn(
                  'p-4 rounded-lg border transition-all duration-300 text-left relative overflow-hidden',
                  jobState === 'queued'
                    ? 'border-brand bg-[#141A28] text-white ring-1 ring-brand/30 shadow-lg'
                    : 'border-neutral-800 bg-[#0E1320] text-neutral-400'
                )}
              >
                <div className="flex items-center justify-between text-[10px] mb-2">
                  <span className="font-bold text-brand">PRODUCER</span>
                  <Terminal className="h-3 w-3" />
                </div>
                <div className="font-bold text-white text-xs">POST /v1/jobs</div>
                <div className="text-[10px] text-neutral-500 mt-1 truncate">
                  queue: {currentJob.queue}
                </div>
              </div>

              {/* NODE 2: DURABLE PARTITION BUFFER */}
              <div
                className={cn(
                  'p-4 rounded-lg border transition-all duration-300 text-left relative overflow-hidden',
                  jobState === 'running'
                    ? 'border-brand bg-[#141A28] text-white ring-1 ring-brand/30 shadow-lg'
                    : 'border-neutral-800 bg-[#0E1320] text-neutral-400'
                )}
              >
                <div className="flex items-center justify-between text-[10px] mb-2">
                  <span className="font-bold text-brand">PARTITION BUFFER</span>
                  <Layers className="h-3 w-3" />
                </div>
                <div className="font-bold text-white text-xs">Raft Log #49102</div>
                <div className="text-[10px] text-neutral-500 mt-1">
                  0 consumer lag
                </div>
              </div>

              {/* NODE 3: ACTIVE WORKER LEASE */}
              <div
                className={cn(
                  'p-4 rounded-lg border transition-all duration-300 text-left relative overflow-hidden',
                  jobState === 'completed'
                    ? 'border-success bg-[#141A28] text-white ring-1 ring-success/30 shadow-lg'
                    : 'border-neutral-800 bg-[#0E1320] text-neutral-400'
                )}
              >
                <div className="flex items-center justify-between text-[10px] mb-2">
                  <span className={jobState === 'completed' ? 'font-bold text-success' : 'font-bold text-neutral-400'}>
                    WORKER POD
                  </span>
                  <Cpu className="h-3 w-3" />
                </div>
                <div className="font-bold text-white text-xs">
                  {jobState === 'completed' ? `wrk-0${activeWorker + 1} (ACK)` : `wrk-0${activeWorker + 1} (Lease)`}
                </div>
                <div className="text-[10px] text-neutral-500 mt-1">
                  {jobState === 'completed' ? currentJob.duration : 'heartbeat: 200ms'}
                </div>
              </div>
            </div>

            {/* Mini Payload & Telemetry Footer Bar */}
            <div className="pt-3 border-t border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-neutral-400">
              <div className="truncate">
                <span className="text-neutral-500">Payload: </span>
                <code className="text-neutral-300">{currentJob.payload}</code>
              </div>
              <div className="flex items-center gap-1 text-success text-[10px] font-semibold shrink-0">
                <CheckCircle2 className="h-3 w-3" />
                <span>Zero Payload Drop Guarantee</span>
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
