'use client';

import React, { useState, useEffect } from 'react';
import { GitFork, ArrowRight, CheckCircle2, Terminal, Layers, Cpu } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { NarrativeSpineNode, NarrativeSpineLine } from './narrative-spine';

export function ProductConceptSection() {
  const { concept } = LANDING_CONFIG;
  const [activeStep, setActiveStep] = useState(0);

  // Smooth job indicator moving through 0 -> 1 -> 2
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <SectionBackground className="py-20 sm:py-28 border-b border-neutral-800/80">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Narrative Milestone Node */}
        <div className="flex justify-center mb-8">
          <NarrativeSpineNode
            icon={GitFork}
            label="02 / ARCHITECTURE"
            sublabel="Clean separation of application & execution"
            active={true}
          />
        </div>

        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16 sm:mb-20">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {concept.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            {concept.headline}
          </h2>
          <p className="text-base text-neutral-400 font-sans max-w-xl mx-auto">
            Your application only needs to submit work. JobOrc handles all coordination, leasing, and reliable execution.
          </p>
        </div>

        {/* Editorial Flow with Interactive Stage Highlights */}
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {concept.steps.map((item, idx) => {
            const isActive = activeStep === idx;
            return (
              <div
                key={item.step}
                onClick={() => setActiveStep(idx)}
                className={cn(
                  'p-6 sm:p-8 rounded-xl border transition-all duration-300 flex flex-col justify-between space-y-5 text-left relative overflow-hidden cursor-pointer',
                  isActive
                    ? 'border-brand bg-[#111624] shadow-[0_0_30px_rgba(198,93,46,0.15)] ring-1 ring-brand/30'
                    : 'border-neutral-800/80 bg-[#0B0F19]/80 text-neutral-400 hover:border-neutral-700'
                )}
              >
                {/* Active Indicator Top Glow */}
                {isActive && (
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-brand" />
                )}

                <div className="flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full transition-colors',
                        isActive ? 'bg-brand animate-pulse' : 'bg-neutral-700'
                      )}
                    />
                    <span className={cn('font-bold', isActive ? 'text-brand' : 'text-neutral-500')}>
                      {item.step}
                    </span>
                  </div>

                  {idx === 0 && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#141A28] text-neutral-300 border border-neutral-700">
                      POST /v1/jobs
                    </span>
                  )}
                  {idx === 1 && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#141A28] text-neutral-300 border border-neutral-700">
                      Raft Leases
                    </span>
                  )}
                  {idx === 2 && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#141A28] text-neutral-300 border border-neutral-700">
                      Worker Fleet
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="font-sans text-lg sm:text-xl font-bold text-white tracking-tight">
                    {item.title}
                  </h3>
                  <p className="font-sans text-sm text-neutral-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Narrative Spine Down-Connector */}
        <div className="flex justify-center mt-12">
          <NarrativeSpineLine height="h-16" pulse={true} />
        </div>
      </div>
    </SectionBackground>
  );
}
