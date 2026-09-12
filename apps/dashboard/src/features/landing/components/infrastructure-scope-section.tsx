'use client';

import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { Check, X } from 'lucide-react';

export function InfrastructureScopeSection() {
  const { infrastructureScope } = LANDING_CONFIG;

  return (
    <section className="py-16 sm:py-24 border-b border-border bg-bg">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-muted mb-3">
            <span>ENGINEERING ARCHITECTURE</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            Infrastructure you don&apos;t have to build.
          </h2>
          <p className="mt-2 text-sm sm:text-base text-fg-secondary leading-relaxed">
            Stop stitching fragile DIY queues, ad-hoc retry timeouts, and uncoordinated cron daemons. Build your production systems on hardened primitives.
          </p>
        </div>

        {/* Comparison Matrix Table */}
        <div className="rounded border border-border bg-surface overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-elevated text-[11px] text-fg-muted">
                  <th className="py-3 px-4 sm:px-6 font-semibold uppercase tracking-wider w-1/4">
                    Infrastructure Primitive
                  </th>
                  <th className="py-3 px-4 sm:px-6 font-semibold uppercase tracking-wider w-3/8 text-fg-muted">
                    Fragile DIY Plumbing
                  </th>
                  <th className="py-3 px-4 sm:px-6 font-semibold uppercase tracking-wider w-3/8 text-fg">
                    Jobinn Engine
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {infrastructureScope.map((item, idx) => (
                  <tr key={idx} className="hover:bg-surface-elevated/50 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 font-bold text-fg">
                      {item.primitive}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-fg-muted leading-relaxed">
                      <div className="flex items-start gap-2">
                        <X className="h-3.5 w-3.5 text-danger shrink-0 mt-0.5 opacity-80" />
                        <span>{item.legacyStitchedStack}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-fg-secondary leading-relaxed bg-surface-elevated/20">
                      <div className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                        <span className="text-fg">{item.jobinnEngine}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
