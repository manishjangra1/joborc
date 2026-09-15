'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG, InfrastructurePrimitive } from '@/config/landing';
import {
  Boxes,
  Database,
  Lock,
  RotateCcw,
  Calendar,
  Sliders,
  TerminalSquare,
  ArrowDown,
  Check,
  X,
  Layers,
  Sparkles,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function InfrastructureCollapseSection() {
  const { infrastructurePrimitives } = LANDING_CONFIG;
  const [activePrimitiveIndex, setActivePrimitiveIndex] = useState<number>(0);

  const selectedPrimitive = infrastructurePrimitives[activePrimitiveIndex];

  const getPrimitiveIcon = (type: InfrastructurePrimitive['iconType']) => {
    switch (type) {
      case 'storage':
        return <Database className="h-4 w-4 text-brand" />;
      case 'lock':
        return <Lock className="h-4 w-4 text-brand" />;
      case 'retry':
        return <RotateCcw className="h-4 w-4 text-brand" />;
      case 'schedule':
        return <Calendar className="h-4 w-4 text-brand" />;
      case 'concurrency':
        return <Sliders className="h-4 w-4 text-brand" />;
      case 'observability':
        return <TerminalSquare className="h-4 w-4 text-brand" />;
      default:
        return <Boxes className="h-4 w-4 text-brand" />;
    }
  };

  return (
    <SectionBackground className="py-20 sm:py-28 border-b border-border bg-[#060606]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18 space-y-3">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
            <Boxes className="h-3 w-3 text-brand" />
            <span>INFRASTRUCTURE CONSOLIDATION</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            Infrastructure you don&apos;t have to build.
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl mx-auto font-sans">
            You shouldn&apos;t have to stitch fragile DIY Redis queues, ad-hoc cron daemons, unjittered setTimeout retry loops, and scattered logs. All of it collapses into one unified engine.
          </p>
        </div>

        {/* VISUAL COLLAPSE METAPHOR CONTAINER */}
        <div className="rounded border border-neutral-800 bg-[#0A0A0A] p-6 sm:p-10 shadow-2xl text-neutral-100 space-y-10">
          {/* Top Layer: The DIY Infrastructure Accumulation */}
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800 text-xs font-mono text-neutral-400">
              <span className="text-danger font-bold uppercase tracking-wider flex items-center gap-1.5">
                <X className="h-3.5 w-3.5 text-danger" />
                THE FRAGILE DIY PLUMBING STACK
              </span>
              <span className="text-neutral-500 text-[11px] hidden sm:inline">
                Click any component to inspect the hidden maintenance burden
              </span>
            </div>

            {/* Grid of DIY Pieces */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-4">
              {infrastructurePrimitives.map((item, idx) => {
                const isSelected = activePrimitiveIndex === idx;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setActivePrimitiveIndex(idx)}
                    className={cn(
                      'p-3.5 rounded border text-left font-mono transition-all cursor-pointer flex flex-col justify-between space-y-2',
                      isSelected
                        ? 'border-brand/80 bg-[#161616] text-white ring-1 ring-brand/30 shadow-md'
                        : 'border-neutral-800/80 bg-[#0E0E0E] text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      {getPrimitiveIcon(item.iconType)}
                      <span className="text-[10px] text-neutral-600 font-bold">0{idx + 1}</span>
                    </div>
                    <span className="font-bold text-xs text-white line-clamp-2 leading-snug">
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Middle Metaphor: Convergence Arrow */}
          <div className="flex flex-col items-center justify-center space-y-2 text-neutral-500">
            <div className="h-6 w-[2px] bg-gradient-to-b from-neutral-700 to-brand" />
            <div className="px-3 py-1 rounded-full bg-brand/10 border border-brand/30 text-brand text-[11px] font-mono font-bold flex items-center gap-1.5">
              <Zap className="h-3 w-3" />
              <span>COLLAPSES ENTIRELY INTO</span>
            </div>
            <div className="h-6 w-[2px] bg-gradient-to-b from-brand to-neutral-700" />
          </div>

          {/* Bottom Destination: JOBORC UNIFIED ENGINE */}
          <div className="rounded border-2 border-brand/60 bg-[#121212] p-6 sm:p-8 text-center space-y-4 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 left-0 h-[2px] bg-brand" />

            <div className="flex items-center justify-center gap-2 text-xs font-mono text-brand font-bold tracking-widest uppercase">
              <Sparkles className="h-4 w-4 text-brand" />
              <span>JOBORC CORE ENGINE</span>
            </div>

            <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              One Unified Platform for All Asynchronous Work
            </h3>

            {/* Side-by-side contrast of selected primitive */}
            <div className="mt-6 pt-6 border-t border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-left font-mono text-xs">
              {/* DIY Burden */}
              <div className="rounded border border-danger/30 bg-danger/5 p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-danger font-bold text-xs">
                  <X className="h-3.5 w-3.5" />
                  <span>The DIY Burden: {selectedPrimitive.name}</span>
                </div>
                <p className="text-neutral-300 text-xs font-sans leading-relaxed">
                  {selectedPrimitive.diyBurden}
                </p>
              </div>

              {/* JobOrc Solution */}
              <div className="rounded border border-success/30 bg-success/5 p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-success font-bold text-xs">
                  <Check className="h-3.5 w-3.5" />
                  <span>How JobOrc Handles It</span>
                </div>
                <p className="text-white text-xs font-sans leading-relaxed">
                  {selectedPrimitive.joborcSolution}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
