import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { AlertTriangle, CheckCircle2, XCircle, ArrowRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ProblemSolutionSection() {
  const { problemVsSolution } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="problem"
      eyebrow="ARCHITECTURE PARADIGM"
      title={problemVsSolution.headline}
      subtitle={problemVsSolution.subheading}
      className="bg-bg"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        {/* OLD WAY CARD */}
        <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-surface p-6 sm:p-8 shadow-sm">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <div>
                <span className="text-xs font-mono font-semibold text-danger tracking-wider uppercase">
                  {problemVsSolution.oldWay.badge}
                </span>
                <h3 className="text-xl font-bold text-fg mt-0.5">
                  {problemVsSolution.oldWay.title}
                </h3>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger/10 text-danger border border-danger/20">
                <XCircle className="h-5 w-5" />
              </div>
            </div>

            <div className="space-y-4">
              {problemVsSolution.oldWay.items.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
                    <span className="text-[10px] font-bold">✕</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-fg">{item.title}</h4>
                    <p className="text-xs text-fg-secondary mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-danger/20 bg-danger/5 p-4 text-xs font-mono text-danger">
            {problemVsSolution.oldWay.verdict}
          </div>
        </div>

        {/* NEW WAY CARD (JOBINN) */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-fg bg-surface p-6 sm:p-8 shadow-lg relative overflow-hidden">
          {/* Subtle brand corner accent */}
          <div className="absolute top-0 right-0 h-16 w-16 bg-brand opacity-20 -mr-8 -mt-8 rounded-full blur-xl" />

          <div>
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <div>
                <span className="text-xs font-mono font-semibold text-success tracking-wider uppercase flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  {problemVsSolution.newWay.badge}
                </span>
                <h3 className="text-xl font-bold text-fg mt-0.5">
                  {problemVsSolution.newWay.title}
                </h3>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fg text-surface shadow-sm">
                <CheckCircle2 className="h-5 w-5 text-brand" />
              </div>
            </div>

            <div className="space-y-4">
              {problemVsSolution.newWay.items.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/20 text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-fg">{item.title}</h4>
                    <p className="text-xs text-fg-secondary mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-border bg-fg p-4 text-xs font-mono text-surface flex items-center justify-between">
            <span>{problemVsSolution.newWay.verdict}</span>
            <span className="h-2 w-2 rounded-full bg-brand animate-pulse" />
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
