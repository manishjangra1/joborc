'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG, WorkloadItem } from '@/config/landing';
import {
  Activity,
  Layers,
  CheckCircle2,
  Clock,
  RotateCcw,
  Cpu,
  Mail,
  CreditCard,
  Calendar,
  Webhook,
  Database,
  Bell,
  Sliders,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function RealWorkloadsSection() {
  const { workloads } = LANDING_CONFIG;
  const [selectedWorkloadId, setSelectedWorkloadId] = useState(workloads[0].id);

  const selectedWorkload =
    workloads.find((w) => w.id === selectedWorkloadId) || workloads[0];

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'COMMUNICATIONS':
        return <Mail className="h-4 w-4 text-brand" />;
      case 'FINANCIAL':
        return <CreditCard className="h-4 w-4 text-brand" />;
      case 'CRON SCHEDULE':
        return <Calendar className="h-4 w-4 text-brand" />;
      case 'OUTBOUND HTTP':
        return <Webhook className="h-4 w-4 text-brand" />;
      case 'AI / PIPELINES':
        return <Database className="h-4 w-4 text-brand" />;
      case 'MOBILE PUSH':
        return <Bell className="h-4 w-4 text-brand" />;
      default:
        return <Activity className="h-4 w-4 text-brand" />;
    }
  };

  const getStatusBadge = (status: WorkloadItem['status']) => {
    switch (status) {
      case 'RUNNING':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-brand/15 text-brand border border-brand/30 font-bold">
            <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
            RUNNING
          </span>
        );
      case 'SUCCEEDED':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-success/15 text-success border border-success/30 font-bold">
            <CheckCircle2 className="h-2.5 w-2.5" />
            SUCCEEDED
          </span>
        );
      case 'SCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 font-bold">
            <Clock className="h-2.5 w-2.5" />
            SCHEDULED
          </span>
        );
      case 'RETRYING':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold">
            <RotateCcw className="h-2.5 w-2.5" />
            RETRYING
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 font-bold">
            QUEUED
          </span>
        );
    }
  };

  return (
    <SectionBackground className="py-20 sm:py-28 border-b border-border bg-[#050505]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18 space-y-3">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
            <Layers className="h-3 w-3 text-brand" />
            <span>PRODUCTION WORKLOADS</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            Real background work.
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl mx-auto font-sans">
            From high-throughput webhook delivery to heavy distributed AI batch pipelines. See how diverse production workloads run side-by-side with strict concurrency isolation.
          </p>
        </div>

        {/* WORKLOAD SYSTEM MATRIX */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Workload Queue Cards (7 Cols) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {workloads.map((item) => {
              const isSelected = selectedWorkloadId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedWorkloadId(item.id)}
                  className={cn(
                    'p-4 rounded border text-left transition-all cursor-pointer font-mono flex flex-col justify-between relative overflow-hidden',
                    isSelected
                      ? 'border-brand/90 bg-[#141414] text-white ring-1 ring-brand/30 shadow-lg'
                      : 'border-neutral-800/80 bg-[#0B0B0B] text-neutral-300 hover:border-neutral-700 hover:bg-[#101010]'
                  )}
                >
                  {isSelected && (
                    <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />
                  )}

                  <div>
                    <div className="flex items-center justify-between text-[10px] mb-2.5">
                      <div className="flex items-center gap-1.5 text-neutral-400">
                        {getCategoryIcon(item.category)}
                        <span className="uppercase font-bold tracking-wider">{item.category}</span>
                      </div>
                      {getStatusBadge(item.status)}
                    </div>

                    <h3 className="font-sans text-sm font-bold text-white tracking-tight">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-neutral-400 truncate mt-1">
                      queue: <code className="text-neutral-200">{item.queue}</code>
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-neutral-800 text-[11px] flex items-center justify-between text-neutral-400">
                    <div>
                      <span>Rate: </span>
                      <span className="font-bold text-white">{item.ratePerMin}</span>
                    </div>
                    <div>
                      <span>p95: </span>
                      <span className="text-neutral-300">{item.p95Duration}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Live Workload Partition Detail & Concurrency Monitor (5 Cols) */}
          <div className="lg:col-span-5 rounded border border-neutral-800 bg-[#0E0E0E] p-6 shadow-2xl text-neutral-100 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-neutral-500 font-bold">
                  PARTITION MONITOR
                </span>
                <span className="text-neutral-700">|</span>
                <span className="font-mono text-xs text-white font-bold">
                  {selectedWorkload.queue}
                </span>
              </div>
              {getStatusBadge(selectedWorkload.status)}
            </div>

            {/* Metric Tiles */}
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 rounded border border-neutral-800 bg-[#141414]">
                <span className="text-[10px] text-neutral-500 block uppercase font-bold">Throughput</span>
                <span className="text-base font-bold text-white mt-0.5 block">
                  {selectedWorkload.ratePerMin}
                </span>
              </div>
              <div className="p-3 rounded border border-neutral-800 bg-[#141414]">
                <span className="text-[10px] text-neutral-500 block uppercase font-bold">p95 Latency</span>
                <span className="text-base font-bold text-white mt-0.5 block">
                  {selectedWorkload.p95Duration}
                </span>
              </div>
              <div className="p-3 rounded border border-neutral-800 bg-[#141414]">
                <span className="text-[10px] text-neutral-500 block uppercase font-bold">Queue Backlog</span>
                <span className="text-base font-bold text-white mt-0.5 block">
                  {selectedWorkload.pendingCount} pending
                </span>
              </div>
              <div className="p-3 rounded border border-neutral-800 bg-[#141414]">
                <span className="text-[10px] text-neutral-500 block uppercase font-bold">Assigned Worker</span>
                <span className="text-xs font-bold text-brand mt-1 block truncate">
                  {selectedWorkload.activeWorker}
                </span>
              </div>
            </div>

            {/* Input Payload Snippet */}
            <div className="space-y-1.5 font-mono text-xs">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
                Sample Input Payload
              </span>
              <div className="rounded border border-neutral-800 bg-[#080808] p-3 text-[11px] text-neutral-300 font-mono overflow-x-auto">
                <code>{selectedWorkload.payloadPreview}</code>
              </div>
            </div>

            {/* Concurrency Isolation Callout */}
            <div className="p-3.5 rounded border border-neutral-800 bg-[#121212] font-mono text-xs space-y-1 text-neutral-400">
              <div className="flex items-center gap-1.5 text-white font-bold text-xs">
                <Sliders className="h-3.5 w-3.5 text-brand" />
                <span>Isolated Concurrency Quota</span>
              </div>
              <p className="text-[11px] text-neutral-400 leading-relaxed font-sans">
                Worker slot pool is partitioned by tenant and queue name. Spikes in webhook dispatching will never starve transactional billing jobs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
