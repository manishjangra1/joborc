'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Play,
  CheckCircle2,
  RefreshCw,
  Terminal,
  Activity,
  Cpu,
  Layers,
  Shield,
  Zap,
} from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

type HeroStage = 'ENQUEUE' | 'QUEUE' | 'WORKER' | 'RUNNING' | 'COMPLETED';

export function HeroSection() {
  const { hero } = LANDING_CONFIG;
  const [selectedJobIndex, setSelectedJobIndex] = useState(0);
  const [activeStage, setActiveStage] = useState<HeroStage>('RUNNING');
  const [activeWorkerId, setActiveWorkerId] = useState<'wrk-01' | 'wrk-02' | 'wrk-03'>('wrk-02');
  const [isSimulating, setIsSimulating] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(842);

  const currentJob = hero.transitJobs[selectedJobIndex];

  const workers = [
    { id: 'wrk-01', region: 'us-east-1a', load: '6/16 slots', status: 'IDLE' },
    { id: 'wrk-02', region: 'us-east-1b', load: '14/16 slots', status: 'ACTIVE' },
    { id: 'wrk-03', region: 'eu-central-1', load: '2/16 slots', status: 'IDLE' },
  ] as const;

  const runSimulation = () => {
    if (isSimulating) return;
    setIsSimulating(true);

    const stages: HeroStage[] = ['ENQUEUE', 'QUEUE', 'WORKER', 'RUNNING', 'COMPLETED'];
    let step = 0;
    setActiveStage('ENQUEUE');
    setElapsedMs(12);

    const interval = setInterval(() => {
      step += 1;
      if (step < stages.length) {
        setActiveStage(stages[step]);
        setElapsedMs((prev) => prev + Math.floor(Math.random() * 200 + 150));
      } else {
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 700);
  };

  return (
    <SectionBackground className="pt-16 pb-20 sm:pt-24 sm:pb-28 border-b border-border overflow-hidden">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Top Text Content */}
        <div className="mx-auto max-w-3xl text-center space-y-6">
          {/* Technical Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-1 text-[11px] font-mono tracking-wider text-fg-secondary shadow-2xs">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
            <span className="uppercase font-semibold text-fg tracking-widest">{hero.eyebrow}</span>
          </div>

          {/* Master Headline */}
          <h1 className="font-sans text-4xl sm:text-6xl font-extrabold tracking-tight text-fg leading-[1.08] text-balance">
            Build background jobs. <br className="hidden sm:inline" />
            <span className="text-brand">JobOrc runs the rest.</span>
          </h1>

          {/* Technical Subheading */}
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-fg-secondary leading-relaxed font-sans">
            {hero.subheading}
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={hero.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-11 px-6 text-xs font-mono font-semibold gap-2 group shadow-xs'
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

          {/* Reassurance Metadata Strip */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-mono text-fg-muted">
            {hero.technicalReassurance.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="text-brand text-[9px]">■</span>
                <span className="text-fg-secondary font-medium">{item.label}</span>
                <span className="text-fg-muted text-[11px] hidden md:inline">({item.desc})</span>
              </div>
            ))}
          </div>
        </div>

        {/* HERO LIVING INFRASTRUCTURE SYSTEM VISUALIZATION */}
        <div className="mt-14 sm:mt-18">
          <div className="rounded border border-neutral-800 bg-[#080808] shadow-2xl overflow-hidden text-neutral-100">
            {/* System Console Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-[#111111] px-4 sm:px-6 py-3 text-xs font-mono">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brand animate-pulse" />
                  <span className="font-bold text-white tracking-wide">EXECUTION TRANSIT PIPELINE</span>
                </div>
                <span className="text-neutral-600 hidden sm:inline">|</span>
                <span className="text-neutral-400 text-[11px] hidden sm:inline">
                  CLUSTER: us-east-prod-01 (Raft Leader)
                </span>
              </div>

              {/* Simulation Controls & Job Selector */}
              <div className="flex items-center gap-2">
                <div className="hidden md:flex items-center gap-1 mr-2 text-[11px] text-neutral-400">
                  <span className="text-neutral-500">SAMPLE JOB:</span>
                  {hero.transitJobs.map((j, idx) => (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => {
                        setSelectedJobIndex(idx);
                        setActiveStage('RUNNING');
                      }}
                      className={cn(
                        'px-2 py-0.5 rounded transition-colors text-[10px] font-mono cursor-pointer',
                        selectedJobIndex === idx
                          ? 'bg-neutral-800 text-white font-bold border border-neutral-700'
                          : 'text-neutral-500 hover:text-neutral-300'
                      )}
                    >
                      {j.name.split('-')[0]}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={runSimulation}
                  disabled={isSimulating}
                  className="flex items-center gap-1.5 rounded border border-neutral-700 bg-neutral-800 px-3 py-1 text-xs font-mono text-neutral-200 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={cn('h-3 w-3 text-brand', isSimulating && 'animate-spin')} />
                  <span>{isSimulating ? 'Routing Job...' : 'Simulate Run'}</span>
                </button>
              </div>
            </div>

            {/* Architecture Node Stream & Visual Dispatch Matrix */}
            <div className="p-4 sm:p-8 bg-[#0A0A0A]">
              {/* Job Transit Track */}
              <div className="relative">
                {/* Visual Connection Rail */}
                <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-[2px] -translate-y-1/2 bg-neutral-800/80 -z-0" />

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 relative z-10">
                  {/* NODE 1: JOB INGESTION */}
                  <div
                    onClick={() => setActiveStage('ENQUEUE')}
                    className={cn(
                      'p-4 rounded border transition-all cursor-pointer flex flex-col justify-between text-left relative overflow-hidden',
                      activeStage === 'ENQUEUE'
                        ? 'border-brand bg-[#161616] text-white ring-1 ring-brand/30 shadow-md'
                        : 'border-neutral-800 bg-[#0F0F0F] text-neutral-400 hover:border-neutral-700'
                    )}
                  >
                    {activeStage === 'ENQUEUE' && (
                      <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />
                    )}
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                        <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 font-bold border border-neutral-700">
                          01 • DISPATCH
                        </span>
                        <Terminal className="h-3 w-3 text-brand" />
                      </div>
                      <p className="font-sans text-xs font-bold text-white tracking-tight">
                        App Enqueues Job
                      </p>
                      <p className="font-mono text-[11px] text-neutral-400 truncate mt-0.5">
                        POST /v1/jobs
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-neutral-800/80 text-[10px] font-mono text-neutral-400">
                      <code>{currentJob.name}</code>
                    </div>
                  </div>

                  {/* NODE 2: QUEUE PARTITION BUFFER */}
                  <div
                    onClick={() => setActiveStage('QUEUE')}
                    className={cn(
                      'p-4 rounded border transition-all cursor-pointer flex flex-col justify-between text-left relative overflow-hidden',
                      activeStage === 'QUEUE'
                        ? 'border-brand bg-[#161616] text-white ring-1 ring-brand/30 shadow-md'
                        : 'border-neutral-800 bg-[#0F0F0F] text-neutral-400 hover:border-neutral-700'
                    )}
                  >
                    {activeStage === 'QUEUE' && (
                      <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />
                    )}
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                        <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 font-bold border border-neutral-700">
                          02 • QUEUE
                        </span>
                        <Layers className="h-3 w-3 text-brand" />
                      </div>
                      <p className="font-sans text-xs font-bold text-white tracking-tight">
                        Partition Buffer
                      </p>
                      <p className="font-mono text-[11px] text-neutral-400 truncate mt-0.5">
                        {currentJob.queue}
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-neutral-800/80 text-[10px] font-mono text-neutral-400 flex items-center justify-between">
                      <span>Raft Log #49102</span>
                      <span className="text-success">0 Lag</span>
                    </div>
                  </div>

                  {/* NODE 3: WORKER LEASE CLAIM */}
                  <div
                    onClick={() => setActiveStage('WORKER')}
                    className={cn(
                      'p-4 rounded border transition-all cursor-pointer flex flex-col justify-between text-left relative overflow-hidden',
                      activeStage === 'WORKER'
                        ? 'border-brand bg-[#161616] text-white ring-1 ring-brand/30 shadow-md'
                        : 'border-neutral-800 bg-[#0F0F0F] text-neutral-400 hover:border-neutral-700'
                    )}
                  >
                    {activeStage === 'WORKER' && (
                      <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />
                    )}
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                        <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 font-bold border border-neutral-700">
                          03 • CLAIM
                        </span>
                        <Cpu className="h-3 w-3 text-brand" />
                      </div>
                      <p className="font-sans text-xs font-bold text-white tracking-tight">
                        Atomic Lease Handshake
                      </p>
                      <p className="font-mono text-[11px] text-neutral-400 truncate mt-0.5">
                        worker: {activeWorkerId}
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-neutral-800/80 text-[10px] font-mono text-neutral-400 flex items-center justify-between">
                      <span>Heartbeat: 200ms</span>
                      <span className="text-success">Active</span>
                    </div>
                  </div>

                  {/* NODE 4: EXECUTION RUNTIME */}
                  <div
                    onClick={() => setActiveStage('RUNNING')}
                    className={cn(
                      'p-4 rounded border transition-all cursor-pointer flex flex-col justify-between text-left relative overflow-hidden',
                      activeStage === 'RUNNING'
                        ? 'border-brand bg-[#161616] text-white ring-1 ring-brand/30 shadow-md'
                        : 'border-neutral-800 bg-[#0F0F0F] text-neutral-400 hover:border-neutral-700'
                    )}
                  >
                    {activeStage === 'RUNNING' && (
                      <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />
                    )}
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                        <span className="px-1.5 py-0.5 rounded bg-brand/20 text-brand font-bold border border-brand/40">
                          04 • EXECUTE
                        </span>
                        <Activity className="h-3 w-3 text-brand animate-pulse" />
                      </div>
                      <p className="font-sans text-xs font-bold text-white tracking-tight">
                        Handler Processing
                      </p>
                      <p className="font-mono text-[11px] text-brand truncate mt-0.5">
                        RUNNING ({elapsedMs}ms)
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-neutral-800/80 text-[10px] font-mono text-neutral-400">
                      <span>Stream: stdout captured</span>
                    </div>
                  </div>

                  {/* NODE 5: DURABLY COMMITTED */}
                  <div
                    onClick={() => setActiveStage('COMPLETED')}
                    className={cn(
                      'p-4 rounded border transition-all cursor-pointer flex flex-col justify-between text-left relative overflow-hidden',
                      activeStage === 'COMPLETED'
                        ? 'border-success bg-[#161616] text-white ring-1 ring-success/30 shadow-md'
                        : 'border-neutral-800 bg-[#0F0F0F] text-neutral-400 hover:border-neutral-700'
                    )}
                  >
                    {activeStage === 'COMPLETED' && (
                      <div className="absolute top-0 right-0 left-0 h-[2px] bg-success" />
                    )}
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                        <span className="px-1.5 py-0.5 rounded bg-success/20 text-success font-bold border border-success/40">
                          05 • COMMITTED
                        </span>
                        <CheckCircle2 className="h-3 w-3 text-success" />
                      </div>
                      <p className="font-sans text-xs font-bold text-white tracking-tight">
                        State Persisted & ACK
                      </p>
                      <p className="font-mono text-[11px] text-success truncate mt-0.5">
                        SUCCEEDED (1 / 1)
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-neutral-800/80 text-[10px] font-mono text-neutral-400">
                      <span>Telemetry indexed</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* LIVE WORKER FLEET SLOTS & ACTIVE TRANSIT TELEMETRY */}
              <div className="mt-6 pt-5 border-t border-neutral-800/80 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs font-mono">
                {/* Left: Active Worker Fleet Pool */}
                <div className="lg:col-span-6 rounded border border-neutral-800 bg-[#111111] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-neutral-400 pb-1 border-b border-neutral-800">
                    <span className="text-neutral-500 font-bold uppercase tracking-wider">
                      CONNECTED WORKER FLEET
                    </span>
                    <span className="text-success text-[10px] flex items-center gap-1">
                      <Zap className="h-2.5 w-2.5" />
                      AUTO-BALANCED
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {workers.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setActiveWorkerId(w.id)}
                        className={cn(
                          'p-2 rounded text-left transition-all cursor-pointer font-mono border',
                          activeWorkerId === w.id
                            ? 'border-brand/80 bg-[#1a1a1a] text-white'
                            : 'border-neutral-800 bg-[#0c0c0c] text-neutral-400 hover:border-neutral-700'
                        )}
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-white">{w.id}</span>
                          <span className={w.id === activeWorkerId ? 'text-brand' : 'text-neutral-500'}>
                            ●
                          </span>
                        </div>
                        <div className="text-[10px] text-neutral-400 mt-1">{w.load}</div>
                        <div className="text-[9px] text-neutral-500 truncate">{w.region}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: Active Transit Inspector Frame */}
                <div className="lg:col-span-6 rounded border border-neutral-800 bg-[#111111] p-3.5 flex flex-col justify-between space-y-2">
                  <div className="flex items-center justify-between text-[11px] pb-1 border-b border-neutral-800">
                    <div className="flex items-center gap-2">
                      <span className="text-neutral-500 uppercase font-bold">STATE:</span>
                      <span className="px-2 py-0.5 rounded bg-brand/15 text-brand border border-brand/30 font-bold text-[10px]">
                        {activeStage}
                      </span>
                    </div>
                    <span className="text-neutral-400 text-[10px]">
                      Job ID: <code className="text-neutral-200">{currentJob.id}</code>
                    </span>
                  </div>

                  <div className="text-[11px] text-neutral-300 font-mono space-y-1">
                    <p className="text-neutral-400">
                      Payload: <code className="text-neutral-200">{currentJob.payload}</code>
                    </p>
                    <p className="text-neutral-400">
                      Lease: claimed by <span className="text-white font-medium">{activeWorkerId}</span> for 30,000ms with sliding heartbeat renewal.
                    </p>
                  </div>

                  <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[10px] text-neutral-400">
                    <span className="flex items-center gap-1">
                      <Shield className="h-3 w-3 text-success" />
                      At-least-once execution guarantee
                    </span>
                    <span className="text-success font-medium">Replicated to 3 nodes</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
