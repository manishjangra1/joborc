import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { ShieldCheck } from 'lucide-react';

export function ReliabilitySection() {
  const { reliability } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="reliability"
      eyebrow="HIGH DURABILITY"
      title={reliability.headline}
      subtitle={reliability.subheading}
      className="bg-surface-elevated/40"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {reliability.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-all hover:border-fg-muted hover:shadow-sm"
          >
            <div>
              <span className="text-2xl font-extrabold font-mono tracking-tight text-fg block">
                {metric.stat}
              </span>
              <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-fg mt-2">
                {metric.label}
              </h4>
              <p className="text-xs text-fg-secondary leading-relaxed mt-1">
                {metric.detail}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 flex items-center gap-1.5 text-[11px] font-mono text-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>SLA Verified</span>
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
