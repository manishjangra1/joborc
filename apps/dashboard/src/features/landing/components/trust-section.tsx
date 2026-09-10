import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { Bot, CreditCard, HeartPulse, Laptop, Server, Terminal } from 'lucide-react';

export function TrustSection() {
  const icons = [Bot, Laptop, CreditCard, HeartPulse, Terminal, Server];

  return (
    <section className="py-16 sm:py-20 border-b border-border/60 bg-bg">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="text-center mb-10">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-fg-muted">
            {LANDING_CONFIG.trust.headline}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {LANDING_CONFIG.trust.categories.map((cat, idx) => {
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={cat.name}
                className="group flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5 text-left transition-colors duration-150 hover:border-border-strong"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg-secondary group-hover:text-fg transition-colors">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-xs text-fg tracking-tight mb-0.5">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-fg-muted leading-snug">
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
