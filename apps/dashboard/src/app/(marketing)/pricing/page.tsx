import { resolveApiBaseUrl } from '@joborc/config';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage } from '@/features/landing/components/public-page';
import { PublicPricingCatalog } from '@/features/landing/components/public-pricing-catalog';
import { PUBLIC_PRICING_FALLBACK } from '@/config/public-pricing';
import { API_PATHS } from '@/config/api-paths';
import type { PlanCatalogItem } from '@/features/billing/types';

export const metadata: Metadata = {
  title: 'Pricing — JobOrc',
  description:
    'JobOrc plans: Free $0, Pro $19/mo, Team $49/mo, and Enterprise. Same catalog as in-app billing.',
};

/**
 * Public catalog is intentionally fetched from the public `/v1` API (no session).
 * Path must stay aligned with `billingApi.getCatalog` / `API_PATHS.pricingCatalog`.
 */
async function loadPublicCatalog(): Promise<PlanCatalogItem[]> {
  const base = resolveApiBaseUrl();
  if (!base) return PUBLIC_PRICING_FALLBACK;

  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/v1${API_PATHS.pricingCatalog}`, {
      next: { revalidate: 60 },
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return PUBLIC_PRICING_FALLBACK;
    const body = (await res.json()) as { plans?: PlanCatalogItem[] };
    if (Array.isArray(body.plans) && body.plans.length > 0) {
      return body.plans;
    }
  } catch {
    // API unreachable during static/local preview
  }
  return PUBLIC_PRICING_FALLBACK;
}

export default async function PricingPage() {
  const plans = await loadPublicCatalog();

  return (
    <PublicPage
      narrow={false}
      header={{
        eyebrow: 'Pricing',
        title: 'Plans that match your console billing',
        description:
          'Same public catalog as authenticated Billing — Free, Pro ($19/mo), Team ($49/mo), and Enterprise. Private beta checkout uses Paddle sandbox.',
      }}
    >
      <PublicPricingCatalog plans={plans} />
      <p className="mt-8 text-xs font-mono text-fg-muted max-w-3xl">
        Quotas are enforced by the billing catalog after signup. Annual Pro/Team pricing is ~2 months
        free versus monthly. See{' '}
        <Link href="/docs/limits" className="text-brand hover:underline">
          Limits
        </Link>{' '}
        and Billing in the console.
      </p>
    </PublicPage>
  );
}
