'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { ArrowUpRight, RotateCcw, CheckCircle2, Terminal, Copy, Check, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function OperationalVisibilitySection() {
  const { operationalDemoJob } = LANDING_CONFIG;
  const [replaying, setReplaying] = useState(false);
  const [replayed, setReplayed] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [logFilter, setLogFilter] = useState<'all' | 'info' | 'ack' | 'warn' | 'error'>('all');

  const handleReplay = () => {
    if (replaying) return;
    setReplaying(true);
    setTimeout(() => {
      setReplaying(false);
      setReplayed(true);
      setTimeout(() => setReplayed(false), 3000);
    }, 1000);
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(operationalDemoJob.payload, null, 2));
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // Fallback
    }
  };

  const filteredLogs = operationalDemoJob.logs.filter((l) => {
    if (logFilter === 'all') return true;
    return l.level === logFilter;
  });

  return (
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center gap-1.5 rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <Terminal className="h-3 w-3 text-brand" />
          <span>OPERATIONAL OBSERVABILITY</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl text-balance">
            See what every job did.
          </h2>
          <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">
            Eliminate guesswork. Inspect exact runtime payloads, attempt timelines, worker hostnames, and live structured stdout/stderr streams.
          </p>
        </div>

        {/* Real Product Execution Console Panel */}
        <TechnicalCardFrame>
          <div className="rounded border border-neutral-800 bg-[#0A0A0A] shadow-lg overflow-hidden text-neutral-100">
            {/* Top Panel Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-[#121212] px-4 py-3 text-xs font-mono text-white">
              <div className="flex items-center flex-wrap gap-2.5">
                <span className="font-bold text-white tracking-wide">{operationalDemoJob.name}</span>
                <span className="text-neutral-600">•</span>
                <span className="text-neutral-400">{operationalDemoJob.id}</span>
                <span className="rounded px-2 py-0.5 text-[10px] font-semibold bg-success/15 text-success border border-success/30">
                  {replaying ? 'EXECUTING...' : 'SUCCEEDED'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReplay}
                  disabled={replaying}
                  className={cn(
                    'flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-mono transition-all cursor-pointer',
                    replayed
                      ? 'border-success text-success bg-success/10'
                      : 'border-neutral-700 bg-neutral-800 text-neutral-200 hover:text-white hover:bg-neutral-700'
                  )}
                >
                  <RotateCcw className={cn('h-3 w-3', replaying && 'animate-spin text-brand')} />
                  <span>{replaying ? 'Replaying...' : replayed ? 'Replay Dispatched' : 'Replay Execution'}</span>
                </button>

                <Link
                  href="/app"
                  className="hidden sm:inline-flex items-center gap-1 text-neutral-400 hover:text-white text-xs px-2.5 py-1 rounded border border-neutral-800 hover:bg-neutral-800 transition-colors"
                >
                  <span>Open Console</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Execution Metadata Metric Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b border-neutral-800 text-xs font-mono bg-[#0D0D0D]">
              <div className="p-3 border-r border-b sm:border-b-0 border-neutral-800">
                <span className="text-[10px] text-neutral-500 block uppercase">Duration</span>
                <span className="font-bold text-white text-sm">{operationalDemoJob.duration}</span>
              </div>
              <div className="p-3 border-r border-b sm:border-b-0 border-neutral-800">
                <span className="text-[10px] text-neutral-500 block uppercase">Attempts</span>
                <span className="font-bold text-white text-sm">{operationalDemoJob.attempts}</span>
              </div>
              <div className="p-3 border-r border-b sm:border-b-0 border-neutral-800">
                <span className="text-[10px] text-neutral-500 block uppercase">Worker</span>
                <span className="font-bold text-white text-sm truncate">{operationalDemoJob.workerId}</span>
              </div>
              <div className="p-3 border-r border-b sm:border-b-0 border-neutral-800">
                <span className="text-[10px] text-neutral-500 block uppercase">Queue</span>
                <span className="font-bold text-white text-sm truncate">{operationalDemoJob.queue}</span>
              </div>
              <div className="p-3 border-r border-neutral-800">
                <span className="text-[10px] text-neutral-500 block uppercase">Started</span>
                <span className="font-medium text-neutral-300 text-xs truncate">10:42:18 UTC</span>
              </div>
              <div className="p-3">
                <span className="text-[10px] text-neutral-500 block uppercase">Completed</span>
                <span className="font-medium text-neutral-300 text-xs truncate">10:42:19 UTC</span>
              </div>
            </div>

            {/* Body: Split View (Input Payload + Structured Execution Logs) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-neutral-800">
              {/* Input Payload View (5 cols) */}
              <div className="lg:col-span-5 p-4 sm:p-5 space-y-3 bg-[#0C0C0C]">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-semibold text-white uppercase tracking-wider text-[11px]">
                    Input Payload
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPayload}
                    className="flex items-center gap-1 text-[10px] text-neutral-400 hover:text-white px-1.5 py-0.5 rounded border border-neutral-800 hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    {copiedPayload ? (
                      <>
                        <Check className="h-2.5 w-2.5 text-success" />
                        <span className="text-success">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="rounded border border-neutral-800 bg-[#121212] p-3 font-mono text-xs text-neutral-200 overflow-x-auto shadow-2xs">
                  <pre className="text-[11px] leading-relaxed">{JSON.stringify(operationalDemoJob.payload, null, 2)}</pre>
                </div>
                <div className="text-[11px] font-mono text-neutral-400 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-success" />
                  <span>Payload encrypted with AES-256 at rest</span>
                </div>
              </div>

              {/* Execution Logs Terminal View (7 cols) */}
              <div className="lg:col-span-7 p-4 sm:p-5 space-y-3 bg-[#080808]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-3.5 w-3.5 text-neutral-500" />
                    <span className="font-semibold text-white uppercase tracking-wider text-[11px]">
                      Execution Trace Logs
                    </span>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex items-center gap-1 text-[10px]">
                    <Filter className="h-2.5 w-2.5 text-neutral-500 mr-0.5" />
                    {(['all', 'info', 'ack'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLogFilter(lvl)}
                        className={cn(
                          'px-1.5 py-0.5 rounded uppercase font-semibold transition-colors cursor-pointer',
                          logFilter === lvl
                            ? 'bg-brand/20 text-brand border border-brand/40'
                            : 'text-neutral-500 hover:text-neutral-300'
                        )}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded border border-neutral-800 bg-[#050505] text-white p-3.5 font-mono text-xs space-y-1.5 overflow-x-auto shadow-inner min-h-[140px]">
                  {filteredLogs.map((log, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 leading-relaxed text-[11px]">
                      <span className="text-neutral-600 shrink-0 select-none font-mono">{log.timestamp}</span>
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

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-neutral-500 pt-1">
                  <span>Lease lock duration: 30,000ms</span>
                  <span>Telemetry index latency: 0.2ms</span>
                </div>
              </div>
            </div>
          </div>
        </TechnicalCardFrame>
      </div>
    </SectionBackground>
  );
}
