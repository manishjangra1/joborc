'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import {
  Layers,
  RotateCcw,
  CalendarClock,
  Server,
  Sliders,
  TerminalSquare,
  ShieldCheck,
} from 'lucide-react';

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="py-16 sm:py-24 border-b border-border bg-bg">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-muted mb-3">
            <span>CORE PRIMITIVES</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            Built for real background work.
          </h2>
          <p className="mt-2 text-sm sm:text-base text-fg-secondary leading-relaxed">
            Hardened developer infrastructure designed for predictable throughput, fault tolerance, and zero operational mystery.
          </p>
        </div>

        {/* Asymmetric Capabilities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* 1. LARGE PRIMARY FEATURE: Reliable Distributed Execution (Spans 8 cols) */}
          <div className="md:col-span-8 rounded border border-border bg-surface p-5 sm:p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                  EXECUTION ENGINE
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-elevated border border-border text-fg">
                  <Layers className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-lg font-bold text-fg tracking-tight">
                Reliable Distributed Execution
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-fg-secondary leading-relaxed max-w-xl">
                Partition-based queue scheduling with deterministic at-least-once delivery, tenant isolation, and microsecond lease handoffs.
              </p>
            </div>

            {/* Product Surface: Partition Concurrency & Backpressure Table */}
            <div className="mt-6 rounded border border-border bg-surface-elevated p-4 font-mono text-xs space-y-3">
              <div className="flex justify-between items-center text-[11px] text-fg-muted border-b border-border/80 pb-2">
                <span>QUEUE PARTITION BUFFER</span>
                <span className="text-success text-[10px] font-semibold">✓ 14 QUEUES HEALTHY</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="p-2.5 rounded border border-border bg-surface">
                  <div className="flex justify-between items-center text-[10px] text-fg-muted">
                    <span>billing-critical</span>
                    <span className="text-success">0 lag</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-bold text-fg text-sm">2,480/m</span>
                    <span className="text-[10px] text-fg-muted">16/16 slots</span>
                  </div>
                </div>
                <div className="p-2.5 rounded border border-border bg-surface">
                  <div className="flex justify-between items-center text-[10px] text-fg-muted">
                    <span>data-export</span>
                    <span className="text-success">0 lag</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-bold text-fg text-sm">940/m</span>
                    <span className="text-[10px] text-fg-muted">8/8 slots</span>
                  </div>
                </div>
                <div className="p-2.5 rounded border border-border bg-surface">
                  <div className="flex justify-between items-center text-[10px] text-fg-muted">
                    <span>webhooks</span>
                    <span className="text-success">0 lag</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-bold text-fg text-sm">8,120/m</span>
                    <span className="text-[10px] text-fg-muted">32/32 slots</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. SUPPORTING FEATURE: Retry Policy & Jitter (Spans 4 cols) */}
          <div className="md:col-span-4 rounded border border-border bg-surface p-5 sm:p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                  FAULT TOLERANCE
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-elevated border border-border text-fg">
                  <RotateCcw className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold text-fg tracking-tight">
                Retries & Exponential Backoff
              </h3>
              <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
                Automated backoff with full jitter stops thundering herds when external services degrade.
              </p>
            </div>

            {/* Product Surface: Retry Table */}
            <div className="mt-6 rounded border border-border bg-surface-elevated p-3.5 font-mono text-xs space-y-2">
              <div className="flex justify-between text-[10px] text-fg-muted uppercase">
                <span>RETRY INTERVAL MATRIX</span>
                <span>MAX 5 ATTEMPTS</span>
              </div>
              <div className="text-fg font-medium text-[11px] p-2 rounded bg-surface border border-border">
                1s &rarr; 5s &rarr; 25s &rarr; 2m &rarr; DLQ
              </div>
              <div className="text-[10px] text-fg-muted flex justify-between">
                <span>Jitter: Full decorrelated</span>
                <span className="text-success font-medium">✓ Zero Lost Payloads</span>
              </div>
            </div>
          </div>

          {/* 3. SUPPORTING FEATURE: Distributed Scheduler (Spans 4 cols) */}
          <div className="md:col-span-4 rounded border border-border bg-surface p-5 sm:p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                  SCHEDULING
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-elevated border border-border text-fg">
                  <CalendarClock className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold text-fg tracking-tight">
                Distributed Cron Scheduler
              </h3>
              <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
                Cron intervals and ISO schedules executed with distributed consensus locks. Zero duplicate runs.
              </p>
            </div>

            {/* Product Surface: Cron spec */}
            <div className="mt-6 rounded border border-border bg-surface-elevated p-3.5 font-mono text-xs space-y-1.5">
              <div className="flex justify-between text-[10px] text-fg-muted uppercase">
                <span>SCHEDULE SPEC</span>
                <span>ACTIVE</span>
              </div>
              <div className="text-fg font-medium text-[11px] p-2 rounded bg-surface border border-border">
                0 2 * * * (America/New_York)
              </div>
              <div className="text-[10px] text-fg-muted flex justify-between">
                <span>Overlap: Skip if running</span>
                <span className="text-success font-medium">✓ Lock Acquired</span>
              </div>
            </div>
          </div>

          {/* 4. LARGE PRIMARY FEATURE: Worker Fleet Orchestration (Spans 8 cols) */}
          <div className="md:col-span-8 rounded border border-border bg-surface p-5 sm:p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                  WORKER ORCHESTRATION
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-elevated border border-border text-fg">
                  <Server className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-lg font-bold text-fg tracking-tight">
                Worker Fleet Balancing & Heartbeats
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-fg-secondary leading-relaxed max-w-xl">
                Dynamic worker registration, heartbeat liveness monitoring, and zero-downtime graceful drain timeouts during rolling deployments.
              </p>
            </div>

            {/* Product Surface: Connected Fleet Nodes */}
            <div className="mt-6 rounded border border-border bg-surface-elevated p-4 font-mono text-xs space-y-2.5">
              <div className="flex justify-between items-center text-[11px] text-fg-muted border-b border-border/80 pb-2">
                <span>CONNECTED FLEET (128 ACTIVE WORKERS)</span>
                <span className="text-success text-[10px] font-semibold">✓ 100% LEASES HEALTHY</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'wrk-us-east-1a', slots: '16/16', hb: '0.4s ago' },
                  { id: 'wrk-us-east-1b', slots: '14/16', hb: '0.2s ago' },
                  { id: 'wrk-eu-west-1a', slots: '8/16', hb: '0.6s ago' },
                  { id: 'wrk-ap-south-1', slots: '12/16', hb: '0.1s ago' },
                ].map((w) => (
                  <div key={w.id} className="p-2 rounded bg-surface border border-border">
                    <div className="flex justify-between items-center text-[10px] text-fg-muted truncate">
                      <span className="truncate">{w.id}</span>
                      <span className="text-success">●</span>
                    </div>
                    <div className="mt-1 text-[11px] font-bold text-fg">{w.slots}</div>
                    <div className="text-[9px] text-fg-muted">{w.hb}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5. SUPPORTING FEATURE: Concurrency Controls (Spans 6 cols) */}
          <div className="md:col-span-6 rounded border border-border bg-surface p-5 sm:p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                  THROTTLING
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-elevated border border-border text-fg">
                  <Sliders className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold text-fg tracking-tight">
                Concurrency & Rate Limiting
              </h3>
              <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
                Throttle execution per tenant, queue, or custom key to prevent exceeding downstream database connection pools.
              </p>
            </div>

            <div className="mt-6 rounded border border-border bg-surface-elevated p-3.5 font-mono text-xs space-y-1.5">
              <div className="flex justify-between text-[10px] text-fg-muted">
                <span>TENANT RATE LIMITS</span>
                <span>TOKEN BUCKET</span>
              </div>
              <div className="p-2 rounded bg-surface border border-border text-[11px] text-fg">
                org_acme: 50 req/sec • max concurrent: 10
              </div>
            </div>
          </div>

          {/* 6. SUPPORTING FEATURE: Operational Diagnostics (Spans 6 cols) */}
          <div className="md:col-span-6 rounded border border-border bg-surface p-5 sm:p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                  DIAGNOSTICS
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-elevated border border-border text-fg">
                  <TerminalSquare className="h-3.5 w-3.5" />
                </div>
              </div>
              <h3 className="font-sans text-base font-bold text-fg tracking-tight">
                Structured per-job telemetry
              </h3>
              <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
                Direct stdout/stderr logs and lifecycle traces bound directly to every job ID for instant debugging.
              </p>
            </div>

            <div className="mt-6 rounded border border-border bg-surface-elevated p-3.5 font-mono text-xs space-y-1 text-fg-muted">
              <div className="flex justify-between text-[10px] text-fg-muted">
                <span>LIVE LOG TRACE</span>
                <span className="text-fg font-medium">job_88a910</span>
              </div>
              <div className="p-2 rounded bg-surface border border-border text-[10px] space-y-0.5">
                <p className="text-fg-secondary">10:42:18 [info] lease acquired by wrk-04</p>
                <p className="text-success">10:42:19 [ack] completed in 842ms</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
