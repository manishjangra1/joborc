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
      className="bg-bg"
    >
      {/* Monthly / Annual Switcher */}
      <div className="flex items-center justify-center gap-3 mb-10">
        <div className="flex items-center bg-surface rounded-[8px] p-0.5 border border-border">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={cn(
              'px-3 py-1 rounded-[6px] text-xs font-mono transition-colors cursor-pointer',
              billingCycle === 'monthly'
                ? 'bg-fg text-surface font-medium shadow-sm'
                : 'text-fg-secondary hover:text-fg'
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={cn(
              'px-3 py-1 rounded-[6px] text-xs font-mono transition-colors cursor-pointer flex items-center gap-1.5',
              billingCycle === 'annual'
                ? 'bg-fg text-surface font-medium shadow-sm'
                : 'text-fg-secondary hover:text-fg'
            )}
          >
            <span>Annual</span>
            <span className="text-[10px] text-success font-mono font-medium">
              (Save 20%)
            </span>
          </button>
        </div>
      </div>

      {/* 3 Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {pricing.plans.map((plan) => {
          const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;

          return (
            <div
              key={plan.id}
              className={cn(
                'flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border p-6 sm:p-7 transition-colors',
                plan.isPopular
                  ? 'border-fg bg-surface shadow-card relative'
                  : 'border-border bg-surface hover:border-border-strong'
              )}
            >
              {plan.isPopular && (
                <div className="absolute -top-3 left-6 rounded-[4px] bg-fg px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-surface">
                  POPULAR
                </div>
              )}

              <div>
                <div className="border-b border-border pb-4 mb-5">
                  <h3 className="text-lg font-bold text-fg">{plan.name}</h3>
                  <p className="text-xs text-fg-muted mt-1 min-h-[32px]">{plan.tagline}</p>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-bold font-mono text-fg">
                      ${price}
                    </span>
                    <span className="text-xs font-mono text-fg-muted">
                      {plan.priceMonthly === 0 ? '' : `/${billingCycle === 'annual' ? 'mo (annual)' : 'mo'}`}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-fg-muted block mt-0.5">
                    {plan.periodLabel}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-fg-muted font-semibold">
                    Includes:
                  </p>
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-fg">
                      <span className="text-success text-xs font-mono select-none">✓</span>
                      <span className="leading-snug text-xs">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-7 pt-4 border-t border-border">
                <Link
                  href={plan.cta.href}
                  className={cn(
                    buttonVariants({
                      variant: plan.isPopular ? 'primary' : 'secondary',
                      size: 'sm',
                    }),
                    'w-full justify-center text-xs h-9'
                  )}
                >
                  <span>{plan.cta.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </SectionContainer>
  );
}
