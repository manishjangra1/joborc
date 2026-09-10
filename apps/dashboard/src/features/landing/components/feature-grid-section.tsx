import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import {
  Activity,
  Bell,
  CalendarClock,
  GitBranch,
  Layers,
  Puzzle,
  RotateCcw,
  ScrollText,
  Server,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function FeatureGridSection() {
  const iconMap: Record<string, React.ElementType> = {
    'queue-engine': Layers,
    retries: RotateCcw,
    scheduler: CalendarClock,
    workflows: GitBranch,
    workers: Server,
    metrics: Activity,
    logs: ScrollText,
    alerts: Bell,
    integrations: Puzzle,
  };

  return (
    <SectionContainer
      id="features"
      eyebrow="CAPABILITIES"
      title="Everything you need to run background workloads"
      subtitle="A complete infrastructure surface engineered for determinism, sub-millisecond dispatch, and total operational visibility."
      className="bg-surface-elevated/40"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {LANDING_CONFIG.features.map((feature) => {
          const Icon = iconMap[feature.id] || Layers;

          return (
            <div
              key={feature.id}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:border-fg-muted hover:shadow-card"
            >
              <div>
                {/* Header: Tag + Icon */}
                <div className="flex items-center justify-between mb-4">
                  <span className="rounded bg-surface-elevated border border-border px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-fg-secondary group-hover:border-fg-muted transition-colors">
                    {feature.tag}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-elevated border border-border text-fg group-hover:bg-fg group-hover:text-surface transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                {/* Title & Description */}
                <h3 className="text-lg font-bold text-fg tracking-tight">
                  {feature.title}
                </h3>
                <p className="mt-2 text-xs text-fg-secondary leading-relaxed">
                  {feature.description}
                </p>
              </div>

              {/* Mini Interactive Preview Element */}
              <div className="mt-6 pt-4 border-t border-border/70 flex items-center justify-between text-xs font-mono">
                <span className="text-fg-muted flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  {feature.highlight}
                </span>
                <span className="text-[11px] font-semibold text-fg group-hover:underline">
                  Explore →
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </SectionContainer>
  );
}
