'use client';

import React from 'react';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';

export function ProductConceptSection() {
  const { concept } = LANDING_CONFIG;

  return (
    <section id="overview" className="py-24 sm:py-36 border-b border-border/80 bg-bg text-fg">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16 sm:mb-24">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {concept.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-fg font-sans text-balance">
            {concept.headline}
          </h2>
        </div>

        {/* Editorial Horizontal 3-Step Flow */}
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-6 relative">
          {concept.steps.map((item, idx) => (
            <div
              key={item.step}
              className="p-6 sm:p-8 rounded border border-border/60 bg-surface/40 flex flex-col justify-between space-y-4 text-left"
            >
              <div className="flex items-center justify-between text-xs font-mono text-fg-muted">
                <span className="text-brand font-bold text-sm">{item.step}</span>
                {idx < 2 && <ArrowRight className="h-4 w-4 hidden md:inline text-fg-muted opacity-60" />}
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
          ))}
        </div>
      </div>
    </section>
  );
}
