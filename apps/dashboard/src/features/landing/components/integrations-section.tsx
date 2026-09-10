'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function IntegrationsSection() {
  const { integrations } = LANDING_CONFIG;
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'compute', label: 'Compute & Runtimes' },
    { id: 'database', label: 'Databases' },
    { id: 'devops', label: 'CI / CD' },
    { id: 'alerting', label: 'Alerting' },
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
      className="bg-surface-elevated"
    >
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mb-8">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={cn(
              'px-3 py-1 rounded-[6px] text-xs font-mono transition-all cursor-pointer',
              activeCategory === cat.id
                ? 'bg-fg text-surface font-medium shadow-sm'
                : 'bg-surface border border-border text-fg-secondary hover:text-fg'
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {filteredItems.map((item) => (
          <div
            key={item.name}
            className="group flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-4 transition-colors duration-150 hover:border-border-strong"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-xs text-fg tracking-tight">{item.name}</span>
                <span className="rounded-[4px] bg-surface-elevated border border-border px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
                  {item.badge}
                </span>
              </div>
              <p className="text-xs text-fg-muted leading-relaxed">{item.description}</p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-[10px] font-mono text-fg-muted">
              <span>Native Connector</span>
              <ArrowUpRight className="h-3 w-3 text-fg-secondary group-hover:text-fg transition-colors" />
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
