import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { Bot, CreditCard, HeartPulse, Laptop, Server, Terminal } from 'lucide-react';

export function TrustSection() {
  const icons = [Bot, Laptop, CreditCard, HeartPulse, Terminal, Server];

  return (
    <section className="py-14 sm:py-18 border-b border-border/60 bg-surface/50">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="text-center mb-8">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-fg-muted">
            {LANDING_CONFIG.trust.headline}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {LANDING_CONFIG.trust.categories.map((cat, idx) => {
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={cat.name}
                className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 text-left transition-all duration-200 hover:border-fg-muted hover:shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-elevated border border-border text-fg group-hover:bg-fg group-hover:text-surface transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="h-1.5 w-1.5 rounded-full bg-brand opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div>
                  <h3 className="font-semibold text-xs text-fg tracking-tight mb-1">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-fg-secondary leading-snug">
                    {cat.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
