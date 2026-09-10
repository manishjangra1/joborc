import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';

export function ProblemSolutionSection() {
  const { problemVsSolution } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="problem"
      eyebrow="ARCHITECTURE PARADIGM"
      title={problemVsSolution.headline}
      subtitle={problemVsSolution.subheading}
      className="bg-surface-elevated"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* OLD WAY CARD */}
        <div className="flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 sm:p-8 shadow-sm">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <div>
                <span className="text-[11px] font-mono font-semibold text-danger uppercase tracking-wider">
                  {problemVsSolution.oldWay.badge}
                </span>
                <h3 className="text-lg font-bold text-fg mt-0.5">
                  {problemVsSolution.oldWay.title}
                </h3>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-danger/10 text-danger border border-danger/20 font-mono text-xs">
                ✕
              </div>
            </div>

            <div className="space-y-4">
              {problemVsSolution.oldWay.items.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <span className="mt-1 text-danger font-mono text-xs select-none">✕</span>
                  <div>
                    <h4 className="text-xs font-semibold text-fg">{item.title}</h4>
                    <p className="text-xs text-fg-muted mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3.5 text-xs font-mono text-fg-secondary">
            {problemVsSolution.oldWay.verdict}
          </div>
        </div>

        {/* NEW WAY CARD (JOBINN) */}
        <div className="flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-fg/80 bg-surface p-6 sm:p-8 shadow-card relative overflow-hidden">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <div>
                <span className="text-[11px] font-mono font-semibold text-success uppercase tracking-wider">
                  {problemVsSolution.newWay.badge}
                </span>
                <h3 className="text-lg font-bold text-fg mt-0.5">
                  {problemVsSolution.newWay.title}
                </h3>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-fg text-surface font-mono text-xs">
                ✓
              </div>
            </div>

            <div className="space-y-4">
              {problemVsSolution.newWay.items.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <span className="mt-1 text-success font-mono text-xs select-none">✓</span>
                  <div>
                    <h4 className="text-xs font-semibold text-fg">{item.title}</h4>
                    <p className="text-xs text-fg-muted mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-[var(--jobinn-radius-sm)] border border-border bg-fg p-3.5 text-xs font-mono text-surface flex items-center justify-between">
            <span>{problemVsSolution.newWay.verdict}</span>
            <span className="text-brand font-mono text-xs">✓</span>
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
