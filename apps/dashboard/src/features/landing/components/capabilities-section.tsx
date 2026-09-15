'use client';

import React, { useState } from 'react';
import {
  Layers,
  RotateCcw,
  CalendarClock,
  Server,
  Sliders,
  TerminalSquare,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function CapabilitiesSection() {
  const [activeQueue, setActiveQueue] = useState<'billing' | 'export' | 'webhooks'>('billing');

  const queueStats = {
    billing: { name: 'billing-critical', rate: '2,480/m', slots: '16/16', lag: '0.0ms', p95: '412ms' },
    export: { name: 'data-export-async', rate: '940/m', slots: '8/8', lag: '0.0ms', p95: '1,820ms' },
    webhooks: { name: 'webhooks-dispatch', rate: '8,120/m', slots: '32/32', lag: '0.0ms', p95: '98ms' },
  };

  return (
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center gap-1.5 rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <Activity className="h-3 w-3 text-brand" />
          <span>CORE PRIMITIVES</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl text-balance">
            Built for real background work.
          </h2>
          <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">
            Hardened developer infrastructure designed for predictable throughput, fault tolerance, and zero operational mystery.
          </p>
        </div>

        {/* Asymmetric Capabilities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* 1. LARGE PRIMARY FEATURE: Reliable Distributed Execution */}
          <div className="md:col-span-8 rounded border border-neutral-800 bg-[#0A0A0A] text-neutral-100 p-5 sm:p-6 flex flex-col justify-between shadow-sm transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-bold">
                  EXECUTION ENGINE
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-800 border border-neutral-700 text-white">
                  <Layers className="h-3.5 w-3.5 text-brand" />
                </div>
              </div>
              <h3 className="font-sans text-lg font-bold text-white tracking-tight">
                Reliable Distributed Execution
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-xl">
                Partition-based queue scheduling with deterministic at-least-once delivery, tenant isolation, and sub-millisecond lease handoffs.
              </p>
            </div>

            {/* Product Surface: Partition Concurrency & Backpressure Table */}
            <div className="mt-6 rounded border border-neutral-800 bg-[#121212] p-4 font-mono text-xs space-y-3">
              <div className="flex justify-between items-center text-[11px] text-neutral-400 border-b border-neutral-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-neutral-500 uppercase">BUFFER STATUS:</span>
                  <span className="text-white font-semibold">{queueStats[activeQueue].name}</span>
                </div>
                <div className="flex items-center gap-1.5 text-success text-[10px] font-bold">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>0 CONSUMER LAG</span>
                </div>
              </div>

              {/* Queue Selector Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['billing', 'export', 'webhooks'] as const).map((qKey) => {
                  const q = queueStats[qKey];
                  const isSelected = activeQueue === qKey;
                  return (
                    <button
                      key={qKey}
                      type="button"
                      onClick={() => setActiveQueue(qKey)}
                      className={cn(
                        'p-3 rounded text-left transition-all cursor-pointer font-mono',
                        isSelected
                          ? 'border border-brand/60 bg-[#1A1A1A] text-white ring-1 ring-brand/20'
                          : 'border border-neutral-800 bg-[#141414] text-neutral-400 hover:border-neutral-700'
                      )}
                    >
                      <div className="flex justify-between items-center text-[10px] text-neutral-400">
                        <span className="truncate">{q.name}</span>
                        <span className="text-success text-[9px]">● LIVE</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <span className="font-bold text-sm text-white">{q.rate}</span>
                        <span className="text-[10px] text-neutral-400">{q.slots}</span>
                      </div>
                      <div className="mt-1 text-[9px] text-neutral-500 flex justify-between">
                        <span>p95: {q.p95}</span>
                        <span>lag: {q.lag}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. SUPPORTING FEATURE: Retry Policy & Jitter */}
          <div className="md:col-span-4 rounded border border-neutral-800 bg-[#0A0A0A] text-neutral-100 p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-semibold">
                  FAULT TOLERANCE
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-800 border border-neutral-700 text-white">
                  <RotateCcw className="h-3.5 w-3.5 text-brand" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight text-white">
                Retries & Exponential Backoff
              </h3>
              <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
                Automated backoff with full decorrelated jitter stops thundering herds when downstream APIs degrade.
              </p>
            </div>

            {/* Product Surface: Retry Table */}
            <div className="mt-6 rounded border border-neutral-800 bg-[#121212] p-3.5 font-mono text-xs space-y-2">
              <div className="flex justify-between text-[10px] text-neutral-500 uppercase">
                <span>BACKOFF LADDER</span>
                <span className="text-neutral-400">MAX 5 TRIES</span>
              </div>
              <div className="font-medium text-[11px] p-2 rounded bg-[#181818] border border-neutral-800 text-neutral-200">
                1s &rarr; 5s &rarr; 25s &rarr; 2m &rarr; DLQ
              </div>
              <div className="text-[10px] text-neutral-400 flex justify-between">
                <span>Jitter: Full decorrelated</span>
                <span className="text-success font-medium">✓ Zero Lost Payloads</span>
              </div>
            </div>
          </div>

          {/* 3. SUPPORTING FEATURE: Distributed Scheduler */}
          <div className="md:col-span-4 rounded border border-neutral-800 bg-[#0A0A0A] text-neutral-100 p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-semibold">
                  SCHEDULING
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-800 border border-neutral-700 text-white">
                  <CalendarClock className="h-3.5 w-3.5 text-brand" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight text-white">
                Distributed Cron Scheduler
              </h3>
              <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
                Cron intervals and ISO schedules executed with distributed consensus locks. Zero duplicate triggers across cluster nodes.
              </p>
            </div>

            {/* Product Surface: Cron spec */}
            <div className="mt-6 rounded border border-neutral-800 bg-[#121212] p-3.5 font-mono text-xs space-y-1.5">
              <div className="flex justify-between text-[10px] text-neutral-500 uppercase">
                <span>SCHEDULE SPEC</span>
                <span className="text-success font-semibold">ACTIVE LEASE</span>
              </div>
              <div className="font-medium text-[11px] p-2 rounded bg-[#181818] border border-neutral-800 text-neutral-200">
                0 2 * * * (America/New_York)
              </div>
              <div className="text-[10px] text-neutral-400 flex justify-between">
                <span>Overlap: Skip if running</span>
                <span className="text-success font-medium">✓ Lock Replicated</span>
              </div>
            </div>
          </div>

          {/* 4. LARGE PRIMARY FEATURE: Worker Fleet Orchestration */}
          <div className="md:col-span-8 rounded border border-neutral-800 bg-[#0A0A0A] text-neutral-100 p-5 sm:p-6 flex flex-col justify-between shadow-sm transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-bold">
                  WORKER ORCHESTRATION
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-800 border border-neutral-700 text-white">
                  <Server className="h-3.5 w-3.5 text-brand" />
                </div>
              </div>
              <h3 className="font-sans text-lg font-bold text-white tracking-tight">
                Worker Fleet Balancing & Heartbeats
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-xl">
                Dynamic worker registration, heartbeat liveness monitoring, and zero-downtime graceful drain timeouts during rolling deployments.
              </p>
            </div>

            {/* Product Surface: Connected Fleet Nodes */}
            <div className="mt-6 rounded border border-neutral-800 bg-[#121212] p-4 font-mono text-xs space-y-2.5">
              <div className="flex justify-between items-center text-[11px] text-neutral-400 border-b border-neutral-800 pb-2">
                <span>CONNECTED FLEET (128 ACTIVE WORKERS)</span>
                <span className="text-success text-[10px] font-bold">✓ 100% LEASES HEALTHY</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'wrk-us-east-1a', slots: '16/16', hb: '0.4s ago' },
                  { id: 'wrk-us-east-1b', slots: '14/16', hb: '0.2s ago' },
                  { id: 'wrk-eu-west-1a', slots: '8/16', hb: '0.6s ago' },
                  { id: 'wrk-ap-south-1', slots: '12/16', hb: '0.1s ago' },
                ].map((w) => (
                  <div key={w.id} className="p-2 rounded border border-neutral-800 bg-[#181818] text-neutral-200">
                    <div className="flex justify-between items-center text-[10px] text-neutral-400 truncate">
                      <span className="truncate">{w.id}</span>
                      <span className="text-success">●</span>
                    </div>
                    <div className="mt-1 text-[11px] font-bold text-white">{w.slots}</div>
                    <div className="text-[9px] text-neutral-500">{w.hb}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5. SUPPORTING FEATURE: Concurrency Controls */}
          <div className="md:col-span-6 rounded border border-neutral-800 bg-[#0A0A0A] text-neutral-100 p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-semibold">
                  THROTTLING & FAIRNESS
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-800 border border-neutral-700 text-white">
                  <Sliders className="h-3.5 w-3.5 text-brand" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight text-white">
                Concurrency & Rate Limiting
              </h3>
              <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
                Throttle execution per tenant, queue partition, or custom key to protect database pools and downstream rate limits.
              </p>
            </div>

            <div className="mt-6 rounded border border-neutral-800 bg-[#121212] p-3.5 font-mono text-xs space-y-1.5">
              <div className="flex justify-between text-[10px] text-neutral-500">
                <span>TENANT POLICY</span>
                <span className="text-neutral-400">TOKEN BUCKET</span>
              </div>
              <div className="p-2 rounded bg-[#181818] border border-neutral-800 text-[11px] text-neutral-200">
                org_acme: 50 req/sec • max concurrent: 10 slots
              </div>
            </div>
          </div>

          {/* 6. SUPPORTING FEATURE: Operational Diagnostics */}
          <div className="md:col-span-6 rounded border border-neutral-800 bg-[#0A0A0A] text-neutral-100 p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-semibold">
                  STRUCTURED TELEMETRY
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-800 border border-neutral-700 text-white">
                  <TerminalSquare className="h-3.5 w-3.5 text-brand" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight text-white">
                Per-Job Lifecycle Tracing
              </h3>
              <p className="mt-1.5 text-xs text-neutral-400 leading-relaxed">
                Direct stdout/stderr logs and lifecycle traces bound directly to every job ID for instant single-click debugging.
              </p>
            </div>

            <div className="mt-6 rounded border border-neutral-800 bg-[#121212] p-3.5 font-mono text-xs space-y-1 text-neutral-400">
              <div className="flex justify-between text-[10px]">
                <span>LIVE LOG TRACE</span>
                <span className="font-medium text-white">job_88a910</span>
              </div>
              <div className="p-2 rounded bg-[#181818] border border-neutral-800 text-[10px] space-y-0.5">
                <p className="text-neutral-300">10:42:18.114 [info] lease acquired by wrk-04</p>
                <p className="text-success font-medium">10:42:18.954 [ack] completed in 842ms</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
