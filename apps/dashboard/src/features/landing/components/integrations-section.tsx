'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { Puzzle, ArrowUpRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export function IntegrationsSection() {
  const { integrations } = LANDING_CONFIG;
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'All Integrations' },
    { id: 'compute', label: 'Compute & Runtimes' },
    { id: 'database', label: 'Databases & Storage' },
    { id: 'devops', label: 'CI / CD & DevOps' },
    { id: 'alerting', label: 'Alerting & Channels' },
  ];

  const filteredItems =
    activeCategory === 'all'
      ? integrations.items
      : integrations.items.filter((item) => item.category === activeCategory);

  return (
    <SectionContainer
      id="integrations"
      eyebrow="ECOSYSTEM"
      title={integrations.headline}
      subtitle={integrations.subheading}
      className="bg-bg"
    >
      {/* Category Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer',
              activeCategory === cat.id
                ? 'bg-fg text-surface font-semibold shadow-sm'
                : 'bg-surface border border-border text-fg-secondary hover:text-fg hover:bg-surface-elevated'
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item.name}
            className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-fg-muted hover:shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-sm text-fg tracking-tight">{item.name}</span>
                <span className="rounded bg-surface-elevated border border-border px-2 py-0.5 text-[10px] font-mono text-fg-secondary">
                  {item.badge}
                </span>
              </div>
              <p className="text-xs text-fg-secondary leading-relaxed">{item.description}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-[11px] font-mono text-fg-muted">
              <span>Native Connector</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-fg-secondary group-hover:text-fg transition-colors" />
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
