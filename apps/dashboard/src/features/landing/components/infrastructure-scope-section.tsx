'use client';

import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { Check, X } from 'lucide-react';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function InfrastructureScopeSection() {
  const { infrastructureScope } = LANDING_CONFIG;

  return (
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <span>ENGINEERING ARCHITECTURE</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            Infrastructure you don&apos;t have to build.
          </h2>
          <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">
            Stop stitching fragile DIY queues, ad-hoc retry timeouts, and uncoordinated cron daemons. Build your production systems on hardened primitives.
          </p>
        </div>

        {/* Comparison Matrix Table */}
        <TechnicalCardFrame>
          <div className="rounded border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#0A0A0A] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-800 bg-[#0A0A0A] dark:bg-[#141414] text-[11px] text-neutral-300">
                    <th className="py-3 px-4 sm:px-6 font-semibold uppercase tracking-wider w-1/4">
                      Infrastructure Primitive
                    </th>
                    <th className="py-3 px-4 sm:px-6 font-semibold uppercase tracking-wider w-3/8 text-neutral-400">
                      Fragile DIY Plumbing
                    </th>
                    <th className="py-3 px-4 sm:px-6 font-semibold uppercase tracking-wider w-3/8 text-white">
                      JobOrc Engine
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-neutral-900 dark:text-neutral-100">
                  {infrastructureScope.map((item, idx) => (
                    <tr key={idx} className="hover:bg-neutral-50 dark:hover:bg-[#141414] transition-colors">
                      <td className="py-3.5 px-4 sm:px-6 font-bold text-neutral-900 dark:text-white">
                        {item.primitive}
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        <div className="flex items-start gap-2">
                          <X className="h-3.5 w-3.5 text-danger shrink-0 mt-0.5 opacity-80" />
                          <span>{item.legacyStitchedStack}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-neutral-900 dark:text-white leading-relaxed bg-neutral-50/60 dark:bg-surface-elevated/20">
                        <div className="flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                          <span className="font-medium text-neutral-900 dark:text-white">{item.joborcEngine}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TechnicalCardFrame>
      </div>
    </SectionBackground>
  );
}
