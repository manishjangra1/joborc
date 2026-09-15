'use client';

import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';

export function CoreBenefitsSection() {
  const { pillars } = LANDING_CONFIG;

  return (
    <section className="py-24 sm:py-36 border-b border-border/80 bg-bg text-fg">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="space-y-16 sm:space-y-24 max-w-4xl mx-auto">
          {pillars.map((pillar) => (
            <div
              key={pillar.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-12 items-baseline border-b border-border/40 pb-16 last:border-b-0 last:pb-0"
            >
              {/* Left Column: Number & Title (4 Cols) */}
              <div className="md:col-span-4 space-y-1">
                <span className="text-xs font-mono text-brand font-bold">
                  {pillar.number}
                </span>
                <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
                  {pillar.title}
                </h3>
              </div>

              {/* Right Column: Tagline & Body (8 Cols) */}
              <div className="md:col-span-8 space-y-3">
                <h4 className="font-sans text-xl sm:text-2xl font-bold text-fg tracking-tight">
                  {pillar.tagline}
                </h4>
                <p className="font-sans text-base sm:text-lg text-fg-secondary leading-relaxed max-w-xl">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
