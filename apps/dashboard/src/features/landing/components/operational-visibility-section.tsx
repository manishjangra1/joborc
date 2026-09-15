'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import {
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
  Terminal,
  Copy,
  Check,
  Filter,
  Layers,
  Activity,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function OperationalVisibilitySection() {
  const { operationalDemoJob } = LANDING_CONFIG;
  const [activeAttempt, setActiveAttempt] = useState<1 | 2>(2);
  const [replaying, setReplaying] = useState(false);
  const [replayed, setReplayed] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [logFilter, setLogFilter] = useState<'all' | 'info' | 'warn' | 'error' | 'ack'>('all');

  const handleReplay = () => {
    if (replaying) return;
    setReplaying(true);
    setTimeout(() => {
      setReplaying(false);
      setReplayed(true);
      setTimeout(() => setReplayed(false), 3000);
    }, 900);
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

  // Attempt-specific metadata & logs
  const attemptDetails = {
    1: {
      status: 'FAILED',
      worker: 'wrk-04 (us-east-1)',
      duration: '2,006ms',
      startedAt: '09:41:02 UTC',
      completedAt: '09:41:04 UTC',
      errorReason: 'HTTP 504 Gateway Timeout (payment provider unresponsive after 2000ms)',
      logs: [
        { timestamp: '09:41:02.104', level: 'info' as const, message: 'job claimed by worker [wrk-04] on queue [billing-critical]' },
        { timestamp: '09:41:02.320', level: 'info' as const, message: 'payload inv_881920 validated — initiating gateway charge' },
        { timestamp: '09:41:04.110', level: 'error' as const, message: 'upstream payment gateway timed out (HTTP 504 after 2000ms)' },
        { timestamp: '09:41:04.115', level: 'warn' as const, message: 'evaluating retry policy: scheduled backoff interval 2.34s (+340ms jitter)' },
      ],
    },
    2: {
      status: 'SUCCEEDED',
      worker: 'wrk-07 (us-east-1)',
      duration: '842ms',
      startedAt: '09:41:06 UTC',
      completedAt: '09:41:07 UTC',
      errorReason: undefined,
      logs: [
        { timestamp: '09:41:06.455', level: 'info' as const, message: 'retry attempt #2 claimed by worker [wrk-07]' },
        { timestamp: '09:41:06.780', level: 'info' as const, message: 'payment charge validated & captured ($1,450.00 USD)' },
        { timestamp: '09:41:07.120', level: 'info' as const, message: 'invoice receipt PDF rendered and dispatched to recipient' },
        { timestamp: '09:41:07.297', level: 'ack' as const, message: 'job execution completed successfully in 842ms — lease acknowledged' },
      ],
    },
  };

  const currentAttemptData = attemptDetails[activeAttempt];

  const filteredLogs = currentAttemptData.logs.filter((l) => {
    if (logFilter === 'all') return true;
    return l.level === logFilter;
  });

  return (
    <SectionBackground className="py-20 sm:py-28 border-b border-border bg-[#070707]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18 space-y-3">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
            <Terminal className="h-3 w-3 text-brand" />
            <span>OPERATIONAL OBSERVABILITY</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            Know exactly what happened.
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl mx-auto font-sans">
            Eliminate guesswork. Inspect exact runtime payloads, attempt timelines, worker hostnames, retry causes, and live structured stdout/stderr streams for every execution.
          </p>
        </div>

        {/* REAL PRODUCT EXECUTION INSPECTOR CONSOLE */}
        <div className="rounded border border-neutral-800 bg-[#0A0A0A] shadow-2xl overflow-hidden text-neutral-100">
          {/* Inspector Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-[#121212] px-4 sm:px-6 py-3.5 text-xs font-mono text-white">
            <div className="flex items-center flex-wrap gap-2.5">
              <span className="font-bold text-white tracking-wide">{operationalDemoJob.name}</span>
              <span className="text-neutral-600">•</span>
              <span className="text-neutral-400">{operationalDemoJob.id}</span>
              <span
                className={cn(
                  'rounded px-2 py-0.5 text-[10px] font-bold border',
                  currentAttemptData.status === 'SUCCEEDED'
                    ? 'bg-success/15 text-success border-success/30'
                    : 'bg-danger/15 text-danger border-danger/30'
                )}
              >
                {replaying ? 'DISPATCHING REPLAY...' : currentAttemptData.status}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReplay}
                disabled={replaying}
                className={cn(
                  'flex items-center gap-1.5 rounded border px-3 py-1 text-xs font-mono transition-all cursor-pointer',
                  replayed
                    ? 'border-success text-success bg-success/10'
                    : 'border-neutral-700 bg-neutral-800 text-neutral-200 hover:text-white hover:bg-neutral-700'
                )}
              >
                <RotateCcw className={cn('h-3 w-3', replaying && 'animate-spin text-brand')} />
                <span>{replaying ? 'Replaying...' : replayed ? 'Replay Dispatched' : 'Replay Job'}</span>
              </button>

              <Link
                href="/app"
                className="hidden sm:inline-flex items-center gap-1 text-neutral-400 hover:text-white text-xs px-3 py-1 rounded border border-neutral-800 hover:bg-neutral-800 transition-colors"
              >
                <span>Live Console</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Attempt Selector & Metric Tiles Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b border-neutral-800 text-xs font-mono bg-[#0D0D0D]">
            {/* Attempt Switcher Tile */}
            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800 flex flex-col justify-between">
              <span className="text-[10px] text-neutral-500 uppercase font-bold">ATTEMPTS</span>
              <div className="flex items-center gap-1.5 mt-1">
                <button
                  type="button"
                  onClick={() => setActiveAttempt(1)}
                  className={cn(
                    'px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors',
                    activeAttempt === 1
                      ? 'bg-danger/20 text-danger border border-danger/40'
                      : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
                  )}
                >
                  #1 (Fail)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAttempt(2)}
                  className={cn(
                    'px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors',
                    activeAttempt === 2
                      ? 'bg-success/20 text-success border border-success/40'
                      : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
                  )}
                >
                  #2 (OK)
                </button>
              </div>
            </div>

            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800">
              <span className="text-[10px] text-neutral-500 block uppercase font-bold">Duration</span>
              <span className="font-bold text-white text-sm mt-0.5 block">{currentAttemptData.duration}</span>
            </div>
            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800">
              <span className="text-[10px] text-neutral-500 block uppercase font-bold">Worker Node</span>
              <span className="font-bold text-white text-xs mt-1 block truncate">{currentAttemptData.worker}</span>
            </div>
            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800">
              <span className="text-[10px] text-neutral-500 block uppercase font-bold">Queue Partition</span>
              <span className="font-bold text-white text-xs mt-1 block truncate">{operationalDemoJob.queue}</span>
            </div>
            <div className="p-3.5 border-r border-neutral-800">
              <span className="text-[10px] text-neutral-500 block uppercase font-bold">Started</span>
              <span className="font-medium text-neutral-300 text-xs mt-1 block">{currentAttemptData.startedAt}</span>
            </div>
            <div className="p-3.5">
              <span className="text-[10px] text-neutral-500 block uppercase font-bold">Finished</span>
              <span className="font-medium text-neutral-300 text-xs mt-1 block">{currentAttemptData.completedAt}</span>
            </div>
          </div>

          {/* Split Body: Input Payload (5 cols) + Structured Logs Terminal (7 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-neutral-800">
            {/* Input Payload View */}
            <div className="lg:col-span-5 p-5 sm:p-6 space-y-3 bg-[#0B0B0B]">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-white uppercase tracking-wider text-[11px]">
                  Input Payload (Decrypted)
                </span>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-white px-2 py-0.5 rounded border border-neutral-800 hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  {copiedPayload ? (
                    <>
                      <Check className="h-3 w-3 text-success" />
                      <span className="text-success font-bold">Copied JSON</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
              </div>

              <div className="rounded border border-neutral-800 bg-[#111111] p-3.5 font-mono text-xs text-neutral-200 overflow-x-auto shadow-inner">
                <pre className="text-[11px] leading-relaxed">
                  {JSON.stringify(operationalDemoJob.payload, null, 2)}
                </pre>
              </div>

              <div className="text-[11px] font-mono text-neutral-400 flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                <span>Envelope encrypted with AES-256 at rest</span>
              </div>
            </div>

            {/* Execution Logs Terminal View */}
            <div className="lg:col-span-7 p-5 sm:p-6 space-y-3 bg-[#070707]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-neutral-500" />
                  <span className="font-bold text-white uppercase tracking-wider text-[11px]">
                    Attempt #{activeAttempt} Logs Stream
                  </span>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1 text-[10px]">
                  <Filter className="h-2.5 w-2.5 text-neutral-500 mr-0.5" />
                  {(['all', 'info', 'warn', 'error', 'ack'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLogFilter(lvl)}
                      className={cn(
                        'px-1.5 py-0.5 rounded uppercase font-bold transition-colors cursor-pointer',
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

              <div className="rounded border border-neutral-800 bg-[#050505] text-white p-4 font-mono text-xs space-y-2 overflow-x-auto shadow-inner min-h-[160px]">
                {filteredLogs.map((log, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 leading-relaxed text-[11px]">
                    <span className="text-neutral-600 shrink-0 select-none font-mono">{log.timestamp}</span>
                    <span
                      className={cn(
                        'shrink-0 font-bold uppercase text-[10px]',
                        log.level === 'ack'
                          ? 'text-success'
                          : log.level === 'error'
                            ? 'text-danger'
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
                        log.level === 'ack'
                          ? 'text-white font-bold'
                          : log.level === 'error'
                            ? 'text-danger font-medium'
                            : 'text-neutral-300'
                      )}
                    >
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-neutral-500 pt-1">
                <span>Lease Duration: 30,000ms sliding</span>
                <span>Telemetry Index Latency: 0.2ms</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
