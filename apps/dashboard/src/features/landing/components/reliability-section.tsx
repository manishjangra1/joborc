import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';

export function ReliabilitySection() {
  const { reliability } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="reliability"
      eyebrow="HIGH DURABILITY"
      title={reliability.headline}
      subtitle={reliability.subheading}
      className="bg-bg"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {reliability.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
          >
            <div>
              <span className="text-xl font-bold font-mono tracking-tight text-fg block">
                {metric.stat}
              </span>
              <h4 className="text-xs font-semibold font-mono uppercase tracking-wider text-fg mt-2">
                {metric.label}
              </h4>
              <p className="text-xs text-fg-muted leading-relaxed mt-1">
                {metric.detail}
              </p>
            </div>
            <div className="mt-4 pt-2.5 border-t border-border/60 flex items-center gap-1 text-[10px] font-mono text-success">
              <span>✓ SLA Guaranteed</span>
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
