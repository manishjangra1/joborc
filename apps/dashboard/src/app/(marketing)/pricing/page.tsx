import { resolveApiBaseUrl } from '@joborc/config';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage } from '@/features/landing/components/public-page';
import { PublicPricingCatalog } from '@/features/landing/components/public-pricing-catalog';
import { PUBLIC_PRICING_FALLBACK } from '@/config/public-pricing';
import { API_PATHS } from '@/config/api-paths';
import { PUBLIC_ROUTES, PUBLIC_SITE } from '@/config/public-routes';
import type { PlanCatalogItem } from '@/features/billing/types';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'JobOrc plans from the same public billing catalog used in the console. Transparent limits, no fabricated discounts.',
  openGraph: {
    title: 'Pricing — JobOrc',
    description: 'Transparent plans for background job infrastructure.',
    url: `${PUBLIC_SITE.origin}/pricing`,
    siteName: PUBLIC_SITE.siteName,
    type: 'website',
  },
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
        title: 'Simple plans. Same catalog as billing.',
        description:
          'Limits and prices come from the public billing catalog. Private beta checkout uses Paddle sandbox.',
      }}
    >
      <PublicPricingCatalog plans={plans} />
      <p className="mt-8 max-w-2xl text-xs font-mono text-fg-muted">
        Quotas are enforced after signup. See{' '}
        <Link href={PUBLIC_ROUTES.docsLimits} className="text-brand hover:underline">
          Limits
        </Link>{' '}
        and Billing in the console for overage behavior.
      </p>
    </PublicPage>
  );
}
