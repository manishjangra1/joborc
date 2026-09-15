'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Activity, Terminal, Eye } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { NarrativeSpineNode, NarrativeSpineLine } from './narrative-spine';

export function ProductPreviewSection() {
  const { productPreview } = LANDING_CONFIG;
  const { job } = productPreview;

  const [activeTab, setActiveTab] = useState<'details' | 'payload' | 'logs'>('details');
  const [consolePhase, setConsolePhase] = useState<'queued' | 'running' | 'completed'>('running');

  useEffect(() => {
    const phases = ['queued', 'running', 'completed'] as const;
    const interval = setInterval(() => {
      setConsolePhase((curr) => {
        const nextIdx = (phases.indexOf(curr) + 1) % phases.length;
        return phases[nextIdx];
      });
    }, 2600);

    return () => clearInterval(interval);
  }, []);

  return (
    <section id="product" className="py-20 sm:py-28 border-b border-neutral-800/80 bg-[#080C15] text-neutral-100">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Narrative Milestone Node */}
        <div className="flex justify-center mb-8">
          <NarrativeSpineNode
            icon={Eye}
            label="04 / PRODUCT CONSOLE"
            sublabel="Unified per-job inspection & telemetry"
            active={true}
          />
        </div>

        <div className="max-w-3xl mx-auto text-center space-y-4 mb-14 sm:mb-18">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {productPreview.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            {productPreview.headline}
          </h2>
          <p className="text-base text-neutral-400 font-sans max-w-xl mx-auto">
            Inspect exact execution timelines, input payloads, worker nodes, and live stdout streams in real-time.
          </p>
        </div>

        {/* FOCUSED LIVING PRODUCT CONSOLE PREVIEW */}
        <div className="max-w-3xl mx-auto rounded-xl border border-neutral-800 bg-[#0B0F19] shadow-[0_0_50px_rgba(0,0,0,0.7)] overflow-hidden font-mono text-xs text-neutral-200">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between border-b border-neutral-800 bg-[#121624] px-5 py-3 text-xs gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-white tracking-wide">{job.name}</span>
              <span className="text-neutral-600">•</span>
              <span className="text-neutral-500 text-[11px]">{job.id}</span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold border transition-colors',
                  consolePhase === 'completed'
                    ? 'bg-success/20 text-success border-success/40'
                    : consolePhase === 'running'
                      ? 'bg-brand/20 text-brand border-brand/40'
                      : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                )}
              >
                {consolePhase === 'running' ? 'RUNNING' : consolePhase === 'completed' ? 'SUCCEEDED' : 'QUEUED'}
              </span>
            </div>

            {/* View Tabs */}
            <div className="flex items-center gap-1 bg-[#0E1320] rounded p-0.5 border border-neutral-800">
              {(['details', 'payload', 'logs'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    'px-2.5 py-1 rounded text-[10px] uppercase font-bold transition-colors cursor-pointer',
                    activeTab === tab
                      ? 'bg-white text-black shadow-xs'
                      : 'text-neutral-400 hover:text-white'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Metric Strips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-neutral-800 bg-[#0E1320] text-[11px]">
            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase block font-bold">Queue</span>
              <span className="font-bold text-white mt-0.5 block">{job.queue}</span>
            </div>
            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase block font-bold">Duration</span>
              <span className="font-bold text-white mt-0.5 block">
                {consolePhase === 'completed' ? '142ms' : consolePhase === 'running' ? 'running...' : '0ms'}
              </span>
            </div>
            <div className="p-3.5 border-r border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase block font-bold">Worker</span>
              <span className="font-bold text-white mt-0.5 block">{job.worker}</span>
            </div>
            <div className="p-3.5">
              <span className="text-[10px] text-neutral-500 uppercase block font-bold">Attempt</span>
              <span className="font-bold text-white mt-0.5 block">{job.attempt}</span>
            </div>
          </div>

          {/* Tab Content Panels */}
          <div className="p-5 sm:p-6 bg-[#080C14]">
            {activeTab === 'details' && (
              <div className="space-y-4">
                <span className="uppercase font-bold tracking-wider text-[10px] text-neutral-500 block">
                  Execution Timeline
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <div className="flex items-center gap-1.5 text-neutral-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-400" />
                    <span>Queued</span>
                  </div>
                  <span className="text-neutral-600">→</span>
                  <div
                    className={cn(
                      'flex items-center gap-1.5 transition-colors',
                      consolePhase === 'running' || consolePhase === 'completed' ? 'text-brand font-bold' : 'text-neutral-600'
                    )}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
                    <span>Running (wrk-04)</span>
                  </div>
                  <span className="text-neutral-600">→</span>
                  <div
                    className={cn(
                      'flex items-center gap-1.5 transition-colors',
                      consolePhase === 'completed' ? 'text-success font-bold' : 'text-neutral-600'
                    )}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    <span>Completed (142ms ACK)</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'payload' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-neutral-400">
                  <span className="uppercase font-bold tracking-wider text-[10px]">Encrypted Payload</span>
                  <span className="flex items-center gap-1 text-success text-[10px]">
                    <CheckCircle2 className="h-3 w-3" />
                    AES-256 Validated
                  </span>
                </div>
                <div className="rounded border border-neutral-800 bg-[#0E1320] p-3.5 text-[11px] text-neutral-300 overflow-x-auto">
                  <pre>{JSON.stringify(job.payload, null, 2)}</pre>
                </div>
              </div>
            )}

            {activeTab === 'logs' && (
              <div className="space-y-1.5">
                <span className="uppercase font-bold tracking-wider text-[10px] text-neutral-500 block">
                  Stdout Stream
                </span>
                <div className="rounded border border-neutral-800 bg-[#050810] p-3 text-[11px] text-neutral-300 space-y-1 font-mono">
                  <div className="text-neutral-500">14:20:01.104 [info] lease acquired by wrk-04</div>
                  <div className="text-neutral-400">14:20:01.210 [info] user payload validated: alex@company.com</div>
                  <div className="text-success font-semibold">14:20:01.246 [ack] email delivered via provider in 142ms</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Narrative Spine Down-Connector */}
        <div className="flex justify-center mt-12">
          <NarrativeSpineLine height="h-16" pulse={true} />
        </div>
      </div>
    </section>
  );
}
