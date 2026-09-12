'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { ArrowUpRight, RotateCcw, CheckCircle2, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function OperationalVisibilitySection() {
  const { operationalDemoJob } = LANDING_CONFIG;
  const [replaying, setReplaying] = useState(false);
  const [replayed, setReplayed] = useState(false);

  const handleReplay = () => {
    setReplaying(true);
    setTimeout(() => {
      setReplaying(false);
      setReplayed(true);
      setTimeout(() => setReplayed(false), 3000);
    }, 1200);
  };

  return (
    <SectionBackground
      variant="data"
      className="py-16 sm:py-24 border-b border-border bg-bg"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary mb-3 shadow-2xs">
            <span className="text-brand font-bold text-[10px]">●</span>
            <span>OPERATIONAL OBSERVABILITY</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            See what every job did.
          </h2>
          <p className="mt-2 text-sm sm:text-base text-fg-secondary leading-relaxed">
            Eliminate guesswork. Inspect exact runtime payloads, attempt timelines, worker hostnames, and live structured stdout/stderr streams.
          </p>
        </div>

        {/* Real Product Execution Console Panel with framing */}
        <TechnicalCardFrame
          headerTag="OBSERVABILITY // TELEMETRY"
          ambientGlow={true}
          cornerMarkers={true}
        >
          <div className="rounded border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#0A0A0A] shadow-sm overflow-hidden text-neutral-900 dark:text-[#FAFAF8]">
          {/* Top Panel Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-[#0A0A0A] dark:bg-[#141414] px-4 py-3 text-xs font-mono text-white">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-white">{operationalDemoJob.name}</span>
              <span className="text-neutral-500">•</span>
              <span className="text-neutral-400">{operationalDemoJob.id}</span>
              <span className="rounded px-2 py-0.5 text-[10px] font-semibold bg-success/20 text-success border border-success/40">
                SUCCEEDED
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReplay}
                disabled={replaying}
                className={cn(
                  'flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-mono transition-all cursor-pointer',
                  replayed
                    ? 'border-success text-success bg-success/10'
                    : 'border-[#333333] bg-[#1A1A1A] text-white hover:bg-[#252525]'
                )}
              >
                <RotateCcw className={cn('h-3 w-3', replaying && 'animate-spin')} />
                <span>{replaying ? 'Replaying...' : replayed ? 'Replay Triggered' : 'Replay Job'}</span>
              </button>

              <Link
                href="/app/jobs"
                className="hidden sm:inline-flex items-center gap-1 text-neutral-300 hover:text-white text-xs px-2 py-1 rounded hover:bg-[#222222] transition-colors"
              >
                <span>Console</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Execution Metadata Metric Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b border-neutral-200 dark:border-neutral-800 text-xs font-mono">
            <div className="p-3 border-r border-b sm:border-b-0 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111111]">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Duration</span>
              <span className="font-bold text-neutral-900 dark:text-white text-sm">{operationalDemoJob.duration}</span>
            </div>
            <div className="p-3 border-r border-b sm:border-b-0 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111111]">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Attempts</span>
              <span className="font-bold text-neutral-900 dark:text-white text-sm">{operationalDemoJob.attempts}</span>
            </div>
            <div className="p-3 border-r border-b sm:border-b-0 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111111]">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Worker</span>
              <span className="font-bold text-neutral-900 dark:text-white text-sm truncate">{operationalDemoJob.workerId}</span>
            </div>
            <div className="p-3 border-r border-b sm:border-b-0 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111111]">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Queue</span>
              <span className="font-bold text-neutral-900 dark:text-white text-sm truncate">{operationalDemoJob.queue}</span>
            </div>
            <div className="p-3 border-r border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111111]">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Started</span>
              <span className="font-medium text-neutral-700 dark:text-neutral-300 text-xs truncate">10:42:18 UTC</span>
            </div>
            <div className="p-3 bg-neutral-50 dark:bg-[#111111]">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Completed</span>
              <span className="font-medium text-neutral-700 dark:text-neutral-300 text-xs truncate">10:42:19 UTC</span>
            </div>
          </div>

          {/* Body: Split View (Input Payload + Structured Execution Logs) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-neutral-200 dark:divide-neutral-800">
            {/* Input Payload View (5 cols) */}
            <div className="lg:col-span-5 p-4 sm:p-5 space-y-3 bg-neutral-50 dark:bg-[#0E0E0E]">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-semibold text-neutral-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Input Payload
                </span>
                <span className="text-[10px] text-neutral-500">application/json</span>
              </div>
              <div className="rounded border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#141414] p-3 font-mono text-xs text-neutral-900 dark:text-white overflow-x-auto shadow-2xs">
                <pre>{JSON.stringify(operationalDemoJob.payload, null, 2)}</pre>
              </div>
              <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-success" />
                <span>Payload encrypted with AES-256 at rest</span>
              </div>
            </div>

            {/* Execution Logs Terminal View (7 cols) */}
            <div className="lg:col-span-7 p-4 sm:p-5 space-y-3 bg-white dark:bg-[#0A0A0A]">
              <div className="flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-neutral-500" />
                  <span className="font-semibold text-neutral-900 dark:text-white uppercase tracking-wider text-[11px]">
                    Execution Trace Logs
                  </span>
                </div>
                <span className="text-[10px] text-success font-medium">✓ 6 EVENTS RECORDED</span>
              </div>

              <div className="rounded border border-neutral-900 dark:border-neutral-800 bg-[#0A0A0A] dark:bg-[#070707] text-white p-3.5 font-mono text-xs space-y-1.5 overflow-x-auto shadow-2xs">
                {operationalDemoJob.logs.map((log, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 leading-relaxed text-[11px]">
                    <span className="text-neutral-500 shrink-0 select-none">{log.timestamp}</span>
                    <span
                      className={cn(
                        'shrink-0 font-bold uppercase text-[10px]',
                        log.level === 'ack'
                          ? 'text-success'
                          : log.level === 'warn'
                          ? 'text-warning'
                          : 'text-neutral-400'
                      )}
                    >
                      [{log.level}]
                    </span>
                    <span
                      className={cn(
                        'flex-1 break-all',
                        log.level === 'ack' ? 'text-white font-semibold' : 'text-neutral-300'
                      )}
                    >
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 pt-1">
                <span>Lease lock duration: 30,000ms</span>
                <span>Ack latency: 0.2ms</span>
              </div>
            </div>
          </div>
        </div>
      </TechnicalCardFrame>
      </div>
    </SectionBackground>
  );
}
