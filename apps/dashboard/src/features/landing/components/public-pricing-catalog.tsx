import Link from 'next/link';
import { Check } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { planSortOrder } from '@/config/public-pricing';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import type { PlanCatalogItem } from '@/features/billing/types';

function quota(plan: PlanCatalogItem, dimension: string, fallback: number): number {
  return plan.includedQuotas.find((q) => q.dimension === dimension)?.quantity ?? fallback;
}

function featureOn(plan: PlanCatalogItem, key: string): boolean {
  const v = plan.features?.[key];
  return v === true || (typeof v === 'number' && v !== 0);
}

function priceLabel(plan: PlanCatalogItem): { amount: string; interval: string } {
  if (plan.code === 'enterprise') {
    return { amount: 'Custom', interval: 'contact sales' };
  }
  const price = plan.prices?.find((p) => p.interval === 'month') ?? plan.prices?.[0];
  if (!price || price.amountCents === 0) {
    return { amount: '$0', interval: '/ month' };
  }
  return {
    amount: `$${(price.amountCents / 100).toFixed(0)}`,
    interval: `/${price.interval || 'month'}`,
  };
}

export function PublicPricingCatalog({ plans }: { plans: PlanCatalogItem[] }) {
  const sorted = [...plans]
    .filter((p) => p.isPublic !== false)
    .sort((a, b) => planSortOrder(a.code) - planSortOrder(b.code));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="py-3 pr-4 font-mono text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
              Plan
            </th>
            {sorted.map((plan) => (
              <th
                key={plan.code}
                className={cn(
                  'px-4 py-3 font-sans text-base font-semibold tracking-tight text-fg',
                  plan.code === 'pro' && 'bg-surface-elevated',
                )}
              >
                {plan.displayName}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-border">
            <td className="py-4 pr-4 font-mono text-xs text-fg-muted">Price</td>
            {sorted.map((plan) => {
              const { amount, interval } = priceLabel(plan);
              const hasAnnual = plan.prices.some(
                (p) => p.interval === 'year' && p.amountCents > 0,
              );
              return (
                <td
                  key={plan.code}
                  className={cn('px-4 py-4 align-top', plan.code === 'pro' && 'bg-surface-elevated')}
                >
                  <div className="font-mono text-xl font-bold tracking-tight text-fg">
                    {amount}
                  </div>
                  <div className="mt-0.5 text-xs text-fg-muted">{interval}</div>
                  {hasAnnual ? (
                    <div className="mt-1 font-mono text-[11px] text-fg-muted">
                      Annual available
                    </div>
                  ) : null}
                </td>
              );
            })}
          </tr>

          {(
            [
              { key: 'executions', label: 'Executions / mo', dim: 'executions', fb: 25000 },
              { key: 'concurrency', label: 'Concurrency', dim: 'concurrency', fb: 5 },
              { key: 'projects', label: 'Projects', dim: 'projects', fb: 1 },
              { key: 'seats', label: 'Seats', dim: 'seats', fb: 1 },
              { key: 'retention', label: 'Retention (days)', dim: 'retention_tier_days', fb: 3 },
            ] as const
          ).map((row) => (
            <tr key={row.key} className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-xs text-fg-muted">{row.label}</td>
              {sorted.map((plan) => {
                const value = quota(plan, row.dim, row.fb);
                return (
                  <td
                    key={plan.code}
                    className={cn(
                      'px-4 py-3 font-mono text-sm text-fg',
                      plan.code === 'pro' && 'bg-surface-elevated',
                    )}
                  >
                    {value === -1 ? 'Unlimited' : formatNumber(value)}
                  </td>
                );
              })}
            </tr>
          ))}

          {(
            [
              { key: 'workflows', label: 'Workflows' },
              { key: 'sso', label: 'SSO' },
              { key: 'audit_export', label: 'Audit export' },
              { key: 'overage', label: 'Overage' },
            ] as const
          ).map((row) => (
            <tr key={row.key} className="border-b border-border">
              <td className="py-3 pr-4 font-mono text-xs text-fg-muted">{row.label}</td>
              {sorted.map((plan) => {
                const on =
                  row.key === 'overage' ? plan.allowsOverage : featureOn(plan, row.key);
                return (
                  <td
                    key={plan.code}
                    className={cn(
                      'px-4 py-3 text-sm',
                      plan.code === 'pro' && 'bg-surface-elevated',
                    )}
                  >
                    {on ? (
                      <span className="inline-flex items-center gap-1.5 text-fg">
                        <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                        <span className="sr-only">Included</span>
                        <span aria-hidden="true" className="font-mono text-xs">
                          Yes
                        </span>
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-fg-muted">—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}

          {/* CTA row */}
          <tr>
            <td className="py-4 pr-4" />
            {sorted.map((plan) => {
              const ctaHref =
                plan.code === 'enterprise' ? PUBLIC_ROUTES.contact : PUBLIC_ROUTES.signup;
              const ctaLabel = plan.code === 'enterprise' ? 'Contact sales' : 'Get started';
              return (
                <td
                  key={plan.code}
                  className={cn('px-4 py-4', plan.code === 'pro' && 'bg-surface-elevated')}
                >
                  <Link
                    href={ctaHref}
                    className={cn(
                      buttonVariants({
                        variant:
                          plan.code === 'pro' || plan.code === 'enterprise'
                            ? 'primary'
                            : 'secondary',
                        size: 'md',
                      }),
                      'w-full justify-center',
                    )}
                  >
                    {ctaLabel}
                  </Link>
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
