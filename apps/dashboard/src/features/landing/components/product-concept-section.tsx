'use client';

import React, { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';

export function ProductConceptSection() {
  const { concept } = LANDING_CONFIG;
  const [activeStep, setActiveStep] = useState(0);

  // Smooth job indicator moving through 0 -> 1 -> 2
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section id="overview" className="py-24 sm:py-36 border-b border-border/80 bg-bg text-fg overflow-hidden">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16 sm:mb-24">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {concept.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-fg font-sans text-balance">
            {concept.headline}
          </h2>
        </div>

        {/* Editorial Flow with Traveling Job Indicator */}
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {concept.steps.map((item, idx) => {
            const isActive = activeStep === idx;
            return (
              <div
                key={item.step}
                className={cn(
                  'p-6 sm:p-8 rounded border transition-all duration-500 flex flex-col justify-between space-y-5 text-left relative overflow-hidden',
                  isActive
                    ? 'border-brand/80 bg-surface shadow-lg ring-1 ring-brand/20'
                    : 'border-border/60 bg-surface/30'
                )}
              >
                {/* Active Indicator Bar */}
                {isActive && (
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-brand" />
                )}

                <div className="flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full transition-colors',
                        isActive ? 'bg-brand animate-pulse' : 'bg-border'
                      )}
                    />
                    <span className={cn('font-bold', isActive ? 'text-brand' : 'text-fg-muted')}>
                      {item.step}
                    </span>
                  </div>

                  {idx === 0 && (
                    <span className="text-[11px] font-mono text-fg-muted">enqueue()</span>
                  )}
                  {idx === 1 && (
                    <span className="text-[11px] font-mono text-fg-muted">coordinate</span>
                  )}
                  {idx === 2 && (
                    <span className="text-[11px] font-mono text-fg-muted">execute</span>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="font-sans text-lg sm:text-xl font-bold text-fg tracking-tight">
                    {item.title}
                  </h3>
                  <p className="font-sans text-sm text-fg-secondary leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
