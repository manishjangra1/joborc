'use client';

import React from 'react';
import {
  Layers,
  RotateCcw,
  CalendarClock,
  Server,
  Sliders,
  TerminalSquare,
} from 'lucide-react';
import { SectionBackground } from './section-background';

export function CapabilitiesSection() {
  return (
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <span>CORE PRIMITIVES</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            Built for real background work.
          </h2>
          <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">
            Hardened developer infrastructure designed for predictable throughput, fault tolerance, and zero operational mystery.
          </p>
        </div>

        {/* Asymmetric Capabilities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* 1. LARGE PRIMARY FEATURE: Reliable Distributed Execution (High-contrast with crisp borders) */}
          <div className="md:col-span-8 rounded border border-neutral-900 bg-[#0A0A0A] text-[#FAFAF8] dark:border-neutral-400 dark:bg-white dark:text-neutral-900 p-5 sm:p-6 flex flex-col justify-between shadow-xs transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-600 font-bold">
                  EXECUTION ENGINE
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#181818] border border-[#333333] text-white dark:bg-neutral-100 dark:border-neutral-300 dark:text-neutral-900">
                  <Layers className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-lg font-bold text-white dark:text-neutral-900 tracking-tight">
                Reliable Distributed Execution
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-300 dark:text-neutral-600 leading-relaxed max-w-xl">
                Partition-based queue scheduling with deterministic at-least-once delivery, tenant isolation, and microsecond lease handoffs.
              </p>
            </div>

            {/* Product Surface: Partition Concurrency & Backpressure Table */}
            <div className="mt-6 rounded border border-[#2A2A2A] bg-[#141414] dark:border-neutral-300 dark:bg-neutral-50 p-4 font-mono text-xs space-y-3">
              <div className="flex justify-between items-center text-[11px] text-neutral-400 dark:text-neutral-600 border-b border-[#2A2A2A] dark:border-neutral-300 pb-2">
                <span>QUEUE PARTITION BUFFER</span>
                <span className="text-success text-[10px] font-bold">✓ 14 QUEUES HEALTHY</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="p-2.5 rounded border border-[#333333] bg-[#1C1C1C] dark:border-neutral-300 dark:bg-white text-white dark:text-neutral-900">
                  <div className="flex justify-between items-center text-[10px] text-neutral-400 dark:text-neutral-600">
                    <span>billing-critical</span>
                    <span className="text-success">0 lag</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-bold text-sm">2,480/m</span>
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-600">16/16 slots</span>
                  </div>
                </div>
                <div className="p-2.5 rounded border border-[#333333] bg-[#1C1C1C] dark:border-neutral-300 dark:bg-white text-white dark:text-neutral-900">
                  <div className="flex justify-between items-center text-[10px] text-neutral-400 dark:text-neutral-600">
                    <span>data-export</span>
                    <span className="text-success">0 lag</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-bold text-sm">940/m</span>
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-600">8/8 slots</span>
                  </div>
                </div>
                <div className="p-2.5 rounded border border-[#333333] bg-[#1C1C1C] dark:border-neutral-300 dark:bg-white text-white dark:text-neutral-900">
                  <div className="flex justify-between items-center text-[10px] text-neutral-400 dark:text-neutral-600">
                    <span>webhooks</span>
                    <span className="text-success">0 lag</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-bold text-sm">8,120/m</span>
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-600">32/32 slots</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. SUPPORTING FEATURE: Retry Policy & Jitter (Crisp visible borders) */}
          <div className="md:col-span-4 rounded border border-neutral-300 dark:border-neutral-800 hover:border-neutral-900 dark:hover:border-neutral-600 bg-white dark:bg-[#111111] text-neutral-900 dark:text-white p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400 font-semibold">
                  FAULT TOLERANCE
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white">
                  <RotateCcw className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight">
                Retries & Exponential Backoff
              </h3>
              <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Automated backoff with full jitter stops thundering herds when external services degrade.
              </p>
            </div>

            {/* Product Surface: Retry Table */}
            <div className="mt-6 rounded border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#161616] p-3.5 font-mono text-xs space-y-2">
              <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400 uppercase">
                <span>RETRY INTERVAL MATRIX</span>
                <span>MAX 5 ATTEMPTS</span>
              </div>
              <div className="font-medium text-[11px] p-2 rounded bg-white dark:bg-[#0E0E0E] border border-neutral-200 dark:border-neutral-800">
                1s &rarr; 5s &rarr; 25s &rarr; 2m &rarr; DLQ
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400 flex justify-between">
                <span>Jitter: Full decorrelated</span>
                <span className="text-success font-medium">✓ Zero Lost Payloads</span>
              </div>
            </div>
          </div>

          {/* 3. SUPPORTING FEATURE: Distributed Scheduler (Crisp visible borders) */}
          <div className="md:col-span-4 rounded border border-neutral-300 dark:border-neutral-800 hover:border-neutral-900 dark:hover:border-neutral-600 bg-white dark:bg-[#111111] text-neutral-900 dark:text-white p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400 font-semibold">
                  SCHEDULING
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white">
                  <CalendarClock className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight">
                Distributed Cron Scheduler
              </h3>
              <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Cron intervals and ISO schedules executed with distributed consensus locks. Zero duplicate runs.
              </p>
            </div>

            {/* Product Surface: Cron spec */}
            <div className="mt-6 rounded border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#161616] p-3.5 font-mono text-xs space-y-1.5">
              <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400 uppercase">
                <span>SCHEDULE SPEC</span>
                <span>ACTIVE</span>
              </div>
              <div className="font-medium text-[11px] p-2 rounded bg-white dark:bg-[#0E0E0E] border border-neutral-200 dark:border-neutral-800">
                0 2 * * * (America/New_York)
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400 flex justify-between">
                <span>Overlap: Skip if running</span>
                <span className="text-success font-medium">✓ Lock Acquired</span>
              </div>
            </div>
          </div>

          {/* 4. LARGE PRIMARY FEATURE: Worker Fleet Orchestration (High-contrast with crisp borders) */}
          <div className="md:col-span-8 rounded border border-neutral-900 bg-[#0A0A0A] text-[#FAFAF8] dark:border-neutral-400 dark:bg-white dark:text-neutral-900 p-5 sm:p-6 flex flex-col justify-between shadow-xs transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-600 font-bold">
                  WORKER ORCHESTRATION
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#181818] border border-[#333333] text-white dark:bg-neutral-100 dark:border-neutral-300 dark:text-neutral-900">
                  <Server className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-lg font-bold text-white dark:text-neutral-900 tracking-tight">
                Worker Fleet Balancing & Heartbeats
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-300 dark:text-neutral-600 leading-relaxed max-w-xl">
                Dynamic worker registration, heartbeat liveness monitoring, and zero-downtime graceful drain timeouts during rolling deployments.
              </p>
            </div>

            {/* Product Surface: Connected Fleet Nodes */}
            <div className="mt-6 rounded border border-[#2A2A2A] bg-[#141414] dark:border-neutral-300 dark:bg-neutral-50 p-4 font-mono text-xs space-y-2.5">
              <div className="flex justify-between items-center text-[11px] text-neutral-400 dark:text-neutral-600 border-b border-[#2A2A2A] dark:border-neutral-300 pb-2">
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
                  <div key={w.id} className="p-2 rounded border border-[#333333] bg-[#1C1C1C] dark:border-neutral-300 dark:bg-white text-white dark:text-neutral-900">
                    <div className="flex justify-between items-center text-[10px] text-neutral-400 dark:text-neutral-600 truncate">
                      <span className="truncate">{w.id}</span>
                      <span className="text-success">●</span>
                    </div>
                    <div className="mt-1 text-[11px] font-bold">{w.slots}</div>
                    <div className="text-[9px] text-neutral-400 dark:text-neutral-600">{w.hb}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5. SUPPORTING FEATURE: Concurrency Controls (Crisp visible borders) */}
          <div className="md:col-span-6 rounded border border-neutral-300 dark:border-neutral-800 hover:border-neutral-900 dark:hover:border-neutral-600 bg-white dark:bg-[#111111] text-neutral-900 dark:text-white p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400 font-semibold">
                  THROTTLING
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white">
                  <Sliders className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight">
                Concurrency & Rate Limiting
              </h3>
              <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Throttle execution per tenant, queue, or custom key to prevent exceeding downstream database connection pools.
              </p>
            </div>

            <div className="mt-6 rounded border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#161616] p-3.5 font-mono text-xs space-y-1.5">
              <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
                <span>TENANT RATE LIMITS</span>
                <span>TOKEN BUCKET</span>
              </div>
              <div className="p-2 rounded bg-white dark:bg-[#0E0E0E] border border-neutral-200 dark:border-neutral-800 text-[11px]">
                org_acme: 50 req/sec • max concurrent: 10
              </div>
            </div>
          </div>

          {/* 6. SUPPORTING FEATURE: Operational Diagnostics (Crisp visible borders) */}
          <div className="md:col-span-6 rounded border border-neutral-300 dark:border-neutral-800 hover:border-neutral-900 dark:hover:border-neutral-600 bg-white dark:bg-[#111111] text-neutral-900 dark:text-white p-5 sm:p-6 flex flex-col justify-between transition-colors shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400 font-semibold">
                  DIAGNOSTICS
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white">
                  <TerminalSquare className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold tracking-tight">
                Structured per-job telemetry
              </h3>
              <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Direct stdout/stderr logs and lifecycle traces bound directly to every job ID for instant debugging.
              </p>
            </div>

            <div className="mt-6 rounded border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#161616] p-3.5 font-mono text-xs space-y-1 text-neutral-500 dark:text-neutral-400">
              <div className="flex justify-between text-[10px]">
                <span>LIVE LOG TRACE</span>
                <span className="font-medium text-neutral-900 dark:text-white">job_88a910</span>
              </div>
              <div className="p-2 rounded bg-white dark:bg-[#0E0E0E] border border-neutral-200 dark:border-neutral-800 text-[10px] space-y-0.5">
                <p className="text-neutral-700 dark:text-neutral-300">10:42:18 [info] lease acquired by wrk-04</p>
                <p className="text-success font-medium">10:42:19 [ack] completed in 842ms</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
