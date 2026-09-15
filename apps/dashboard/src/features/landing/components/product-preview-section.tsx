'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';

export function ProductPreviewSection() {
  const { productPreview } = LANDING_CONFIG;
  const { job } = productPreview;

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

        {/* FOCUSED PRODUCT CONSOLE PREVIEW */}
        <div className="max-w-3xl mx-auto rounded border border-neutral-800 bg-[#0C0C0C] shadow-2xl overflow-hidden font-mono text-xs text-neutral-200">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-neutral-800 bg-[#121212] px-5 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-white tracking-wide">{job.name}</span>
              <span className="text-neutral-600">•</span>
              <span className="text-neutral-500 text-[11px]">{job.id}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-success/15 text-success border border-success/30">
                {job.status}
              </span>
            </div>

            <Link
              href="/app"
              className="text-neutral-400 hover:text-white text-xs flex items-center gap-1 transition-colors"
            >
              <span>Explore Console</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </Link>
          </div>

          {/* Clean Metric Strips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-neutral-800 bg-[#0E0E0E] text-[11px]">
            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase block font-bold">Queue</span>
              <span className="font-bold text-white mt-0.5 block">{job.queue}</span>
            </div>
            <div className="p-3.5 border-r border-b sm:border-b-0 border-neutral-800">
              <span className="text-[10px] text-neutral-500 uppercase block font-bold">Duration</span>
              <span className="font-bold text-white mt-0.5 block">{job.duration}</span>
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

          {/* Simple Payload View */}
          <div className="p-5 sm:p-6 space-y-2 bg-[#090909]">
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
    </section>
  );
}
