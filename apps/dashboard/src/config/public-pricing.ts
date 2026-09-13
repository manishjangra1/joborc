/**
 * Public pricing fallback — mirrors packages/application-billing createStandardPlanCatalog.
 * Prefer live GET /v1/pricing/catalog; this keeps marketing accurate if the API is unreachable.
 */

import type { PlanCatalogItem } from '@/features/billing/types';

export const PUBLIC_PRICING_FALLBACK: PlanCatalogItem[] = [
  {
    id: 'plan_free_v1',
    code: 'free',
    version: 1,
    tier: 'free',
    displayName: 'Free',
    description: 'Developer tier with hard execution caps. No overage.',
    isPublic: true,
    allowsOverage: false,
    prices: [{ id: 'price_free_monthly', interval: 'month', amountCents: 0, currency: 'usd' }],
    includedQuotas: [
      { dimension: 'executions', quantity: 25000 },
      { dimension: 'concurrency', quantity: 5 },
      { dimension: 'retention_tier_days', quantity: 3 },
      { dimension: 'seats', quantity: 1 },
      { dimension: 'projects', quantity: 1 },
      { dimension: 'schedules', quantity: 5 },
    ],
    overageRates: [],
    features: { schedules: 5, webhooks: 2, workflows: false, sso: false, audit_export: false },
  },
  {
    id: 'plan_pro_v1',
    code: 'pro',
    version: 1,
    tier: 'pro',
    displayName: 'Pro',
    description: 'Production jobs for indie builders — higher limits, workflows, optional overage.',
    isPublic: true,
    allowsOverage: true,
    prices: [
      { id: 'price_pro_monthly', interval: 'month', amountCents: 1900, currency: 'usd' },
      { id: 'price_pro_yearly', interval: 'year', amountCents: 19000, currency: 'usd' },
    ],
    includedQuotas: [
      { dimension: 'executions', quantity: 500000 },
      { dimension: 'concurrency', quantity: 25 },
      { dimension: 'retention_tier_days', quantity: 14 },
      { dimension: 'seats', quantity: 3 },
      { dimension: 'projects', quantity: 5 },
      { dimension: 'schedules', quantity: 50 },
    ],
    overageRates: [{ dimension: 'executions', unitAmountMicros: 100 }],
    features: { schedules: 50, webhooks: 25, workflows: true, sso: false, audit_export: false },
  },
  {
    id: 'plan_team_v1',
    code: 'team',
    version: 1,
    tier: 'team',
    displayName: 'Team',
    description: 'Team collaboration with elevated quotas, SSO, and audit export.',
    isPublic: true,
    allowsOverage: true,
    prices: [
      { id: 'price_team_monthly', interval: 'month', amountCents: 4900, currency: 'usd' },
      { id: 'price_team_yearly', interval: 'year', amountCents: 49000, currency: 'usd' },
    ],
    includedQuotas: [
      { dimension: 'executions', quantity: 3000000 },
      { dimension: 'concurrency', quantity: 100 },
      { dimension: 'retention_tier_days', quantity: 30 },
      { dimension: 'seats', quantity: 5 },
      { dimension: 'projects', quantity: 25 },
      { dimension: 'schedules', quantity: 500 },
    ],
    overageRates: [
      { dimension: 'executions', unitAmountMicros: 80 },
      { dimension: 'seats', unitAmountMicros: 20000000 },
    ],
    features: { schedules: 500, webhooks: true, workflows: true, sso: true, audit_export: true },
  },
  {
    id: 'plan_enterprise_v1',
    code: 'enterprise',
    version: 1,
    tier: 'enterprise',
    displayName: 'Enterprise',
    description: 'Custom contracts, dedicated infrastructure, and 24/7 SLA.',
    isPublic: true,
    allowsOverage: true,
    prices: [{ id: 'price_enterprise_custom', interval: 'year', amountCents: 0, currency: 'usd' }],
    includedQuotas: [
      { dimension: 'executions', quantity: -1 },
      { dimension: 'concurrency', quantity: 500 },
      { dimension: 'retention_tier_days', quantity: 365 },
      { dimension: 'seats', quantity: -1 },
      { dimension: 'projects', quantity: -1 },
      { dimension: 'schedules', quantity: -1 },
    ],
    overageRates: [],
    features: { schedules: true, workflows: true, sso: true, audit_export: true },
  },
];

export function planSortOrder(code: string): number {
  switch (code.toLowerCase()) {
    case 'free':
      return 1;
    case 'pro':
      return 2;
    case 'team':
      return 3;
    case 'enterprise':
      return 4;
    default:
      return 99;
  }
}
