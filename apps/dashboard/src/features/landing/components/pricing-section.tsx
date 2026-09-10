'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { buttonVariants } from '@/components/ui/button';
import { Check, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PricingSection() {
  const { pricing } = LANDING_CONFIG;
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  return (
    <SectionContainer
      id="pricing"
      eyebrow="TRANSPARENT PRICING"
      title={pricing.headline}
      subtitle={pricing.subheading}
      className="bg-surface-elevated/40"
    >
      {/* Monthly / Annual Switcher */}
      <div className="flex items-center justify-center gap-3 mb-12">
        <div className="flex items-center bg-surface rounded-xl p-1 border border-border shadow-sm">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={cn(
              'px-4 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer',
              billingCycle === 'monthly'
                ? 'bg-fg text-surface font-semibold shadow-sm'
                : 'text-fg-secondary hover:text-fg'
            )}
          >
            Monthly billing
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={cn(
              'px-4 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer flex items-center gap-1.5',
              billingCycle === 'annual'
                ? 'bg-fg text-surface font-semibold shadow-sm'
                : 'text-fg-secondary hover:text-fg'
            )}
          >
            <span>Annual billing</span>
            <span className="rounded bg-brand px-1.5 py-0.2 text-[10px] text-[#111111] font-bold">
              -20%
            </span>
          </button>
        </div>
      </div>

      {/* 3 Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {pricing.plans.map((plan) => {
          const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;

          return (
            <div
              key={plan.id}
              className={cn(
                'flex flex-col justify-between rounded-2xl border p-6 sm:p-8 transition-all',
                plan.isPopular
                  ? 'border-2 border-fg bg-surface shadow-lg relative'
                  : 'border-border bg-surface shadow-sm hover:border-fg-muted'
              )}
            >
              {plan.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#111111] border border-[#111111]">
                  MOST POPULAR
                </div>
              )}

              <div>
                <div className="border-b border-border pb-4 mb-6">
                  <h3 className="text-xl font-bold text-fg">{plan.name}</h3>
                  <p className="text-xs text-fg-secondary mt-1 min-h-[32px]">{plan.tagline}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold font-mono text-fg">
                      ${price}
                    </span>
                    <span className="text-xs font-mono text-fg-secondary">
                      {plan.priceMonthly === 0 ? '' : `/${billingCycle === 'annual' ? 'mo (billed yearly)' : 'mo'}`}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-fg-muted block mt-0.5">
                    {plan.periodLabel}
                  </span>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-mono uppercase tracking-wider text-fg-muted font-semibold">
                    Includes:
                  </p>
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-fg">
                      <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/20 text-success">
                        <Check className="h-3 w-3" />
                      </div>
                      <span className="leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-border">
                <Link
                  href={plan.cta.href}
                  className={cn(
                    buttonVariants({
                      variant: plan.isPopular ? 'accent' : 'secondary',
                    }),
                    'w-full justify-center font-semibold'
                  )}
                >
                  <span>{plan.cta.label}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </SectionContainer>
  );
}
