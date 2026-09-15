'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Activity } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';

export function ProductPreviewSection() {
  const { productPreview } = LANDING_CONFIG;
  const { job } = productPreview;

  const [consolePhase, setConsolePhase] = useState<'queued' | 'running' | 'completed'>('running');
  const [activeDuration, setActiveDuration] = useState(142);

  useEffect(() => {
    const phases = ['queued', 'running', 'completed'] as const;
    const interval = setInterval(() => {
      setConsolePhase((curr) => {
        const nextIdx = (phases.indexOf(curr) + 1) % phases.length;
        return phases[nextIdx];
      });
    }, 2400);

    return () => clearInterval(interval);
  }, []);

  return (
    <section id="product" className="py-24 sm:py-36 border-b border-border/80 bg-[#070707] text-neutral-100">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-14 sm:mb-20">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {productPreview.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            {productPreview.headline}
          </h2>
        </div>

        {/* FOCUSED LIVING PRODUCT CONSOLE PREVIEW */}
        <div className="max-w-3xl mx-auto rounded border border-neutral-800 bg-[#0C0C0C] shadow-2xl overflow-hidden font-mono text-xs text-neutral-200">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-neutral-800 bg-[#121212] px-5 py-3 text-xs">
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

            <Link
              href="/app"
              className="text-neutral-400 hover:text-white text-xs flex items-center gap-1 transition-colors"
            >
              <span>Console</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </Link>
          </div>

          {/* Metric Strips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-neutral-800 bg-[#0E0E0E] text-[11px]">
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

          {/* Stepped Timeline & Payload */}
          <div className="p-5 sm:p-6 space-y-4 bg-[#090909]">
            {/* Miniature Timeline Track */}
            <div className="space-y-1.5 border-b border-neutral-800/80 pb-4">
              <span className="uppercase font-bold tracking-wider text-[10px] text-neutral-500">
                Execution Timeline
              </span>
              <div className="flex items-center gap-3 text-[11px]">
                <div className="flex items-center gap-1.5 text-neutral-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-400" />
                  <span>Queued</span>
                </div>
                <span className="text-neutral-600">→</span>
                <div
                  className={cn(
                    'flex items-center gap-1.5 transition-colors',
                    consolePhase === 'running' || consolePhase === 'completed' ? 'text-brand' : 'text-neutral-600'
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span>Running</span>
                </div>
                <span className="text-neutral-600">→</span>
                <div
                  className={cn(
                    'flex items-center gap-1.5 transition-colors',
                    consolePhase === 'completed' ? 'text-success font-bold' : 'text-neutral-600'
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  <span>Completed (142ms)</span>
                </div>
              </div>
            </div>

            {/* Simple Payload View */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-neutral-400">
                <span className="uppercase font-bold tracking-wider text-[10px]">Payload</span>
                <span className="flex items-center gap-1 text-success text-[10px]">
                  <CheckCircle2 className="h-3 w-3" />
                  Durable write
                </span>
              </div>
              <div className="rounded border border-neutral-800/80 bg-[#121212] p-3.5 text-[11px] text-neutral-300 overflow-x-auto">
                <pre>{JSON.stringify(job.payload, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
