import Link from 'next/link';
import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { planSortOrder } from '@/config/public-pricing';
import type { PlanCatalogItem } from '@/features/billing/types';

function quota(
  plan: PlanCatalogItem,
  dimension: string,
  fallback: number
): number {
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

  const colClass =
    sorted.length <= 3
      ? 'sm:grid-cols-2 lg:grid-cols-3'
      : 'sm:grid-cols-2 xl:grid-cols-4';

  return (
    <div className={cn('grid items-stretch gap-4', colClass)}>
      {sorted.map((plan) => {
        const highlight = plan.code === 'pro';
        const { amount, interval } = priceLabel(plan);
        const exec = quota(plan, 'executions', 25000);
        const projects = quota(plan, 'projects', 1);
        const concurrency = quota(plan, 'concurrency', 5);
        const retention = quota(plan, 'retention_tier_days', 3);
        const seats = quota(plan, 'seats', 1);
        const ctaHref = plan.code === 'enterprise' ? '/contact' : '/signup';
        const ctaLabel = plan.code === 'enterprise' ? 'Contact sales' : 'Get started';
        const hasAnnual = plan.prices.some((p) => p.interval === 'year' && p.amountCents > 0);

        const lines: Array<{ key: string; node: ReactNode }> = [
          {
            key: 'exec',
            node: (
              <>
                <strong className="font-mono text-fg">
                  {exec === -1 ? 'Unlimited' : formatNumber(exec)}
                </strong>{' '}
                executions/mo
              </>
            ),
          },
          {
            key: 'proj',
            node: (
              <>
                <strong className="font-mono text-fg">
                  {projects === -1 ? 'Unlimited' : projects}
                </strong>{' '}
                {projects === 1 ? 'project' : 'projects'}
              </>
            ),
          },
          {
            key: 'conc',
            node: (
              <>
                <strong className="font-mono text-fg">
                  {concurrency === -1 ? 'Unlimited' : concurrency}
                </strong>{' '}
                concurrent workers
              </>
            ),
          },
          {
            key: 'ret',
            node: (
              <>
                <strong className="font-mono text-fg">
                  {retention === -1 ? '365' : retention} days
                </strong>{' '}
                log retention
              </>
            ),
          },
          {
            key: 'seats',
            node: (
              <>
                <strong className="font-mono text-fg">
                  {seats === -1 ? 'Unlimited' : seats}
                </strong>{' '}
                {seats === 1 ? 'seat' : 'seats'}
              </>
            ),
          },
        ];

        if (featureOn(plan, 'workflows')) {
          lines.push({ key: 'workflows', node: <>Workflows engine</> });
        }
        if (featureOn(plan, 'sso')) {
          lines.push({ key: 'sso', node: <>SAML / SSO</> });
        }
        if (featureOn(plan, 'audit_export')) {
          lines.push({ key: 'audit', node: <>Audit log exports</> });
        }
        if (plan.allowsOverage) {
          lines.push({ key: 'overage', node: <>Overage billing option</> });
        }

        return (
          <div
            key={plan.code}
            className={cn(
              'relative flex h-full min-h-0 flex-col rounded border border-border bg-surface p-5',
              highlight && 'border-brand/50 ring-1 ring-brand/30'
            )}
          >
            {/* Reserved badge lane so all card tops share one baseline */}
            <div className="mb-3 flex h-5 items-start justify-end">
              {highlight ? (
                <span className="rounded bg-brand/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-brand border border-brand/20">
                  Popular
                </span>
              ) : null}
            </div>

            <div className="min-h-[4.5rem]">
              <h2 className="text-base font-bold text-fg">{plan.displayName}</h2>
              <p className="mt-1 text-xs text-fg-muted leading-relaxed">
                {plan.description || 'Infrastructure plan for background jobs.'}
              </p>
            </div>

            <div className="mt-3 border-y border-border py-2.5 min-h-[4.25rem]">
              <div className="flex items-baseline gap-1 font-mono">
                <span className="text-2xl font-bold tracking-tight text-fg">{amount}</span>
                <span className="text-xs text-fg-muted font-sans">{interval}</span>
              </div>
              <p
                className={cn(
                  'mt-1 text-[11px] font-mono text-fg-muted',
                  !hasAnnual && 'invisible'
                )}
                aria-hidden={!hasAnnual}
              >
                Annual available (~2 months free)
              </p>
            </div>

            <ul className="mt-3 flex-1 space-y-2 text-xs text-fg-secondary">
              {lines.map((line) => (
                <li key={line.key} className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
                  <span>{line.node}</span>
                </li>
              ))}
            </ul>

            <Link
              href={ctaHref}
              className={cn(
                buttonVariants({
                  variant: highlight || plan.code === 'enterprise' ? 'primary' : 'secondary',
                  size: 'md',
                }),
                'mt-5 w-full justify-center'
              )}
            >
              {ctaLabel}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
