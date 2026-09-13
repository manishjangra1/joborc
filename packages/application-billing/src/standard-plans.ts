/**
 * @joborc/application-billing — Standard Plan Catalog Seed
 * Aligns strictly with /docs/00-product/07-pricing-strategy.md §19–§20
 */

import { Plan, PlanPrice, PlanFeature } from '@joborc/domain-billing';

export function createStandardPlanCatalog(): Plan[] {
  // 1. FREE PLAN
  const freeIncludedQuotas = new Map<string, number>([
    ['executions', 25000],
    ['concurrency', 5],
    ['retention_tier_days', 3],
    ['seats', 1],
    ['projects', 1],
    ['schedules', 5],
  ]);
  const freeOverageRates = new Map<string, number>(); // No overage
  const freeFeatures = new Map<string, PlanFeature>([
    ['schedules', { featureKey: 'schedules', isEnabled: true, limitValue: 5 }],
    ['workflows', { featureKey: 'workflows', isEnabled: false }],
    ['sso', { featureKey: 'sso', isEnabled: false }],
    ['audit_export', { featureKey: 'audit_export', isEnabled: false }],
  ]);
  const freePrices: PlanPrice[] = [
    {
      id: 'price_free_monthly',
      planCode: 'free',
      planVersion: 1,
      currency: 'usd',
      interval: 'month',
      unitAmountCents: 0,
    },
  ];
  const freePlan = new Plan(
    'free',
    1,
    'Free',
    'Generous developer tier with hard execution cap.',
    true,
    true,
    false, // allowsOverage = false
    freePrices,
    freeIncludedQuotas,
    freeOverageRates,
    freeFeatures
  );

  // 2. PRO PLAN
  const proIncludedQuotas = new Map<string, number>([
    ['executions', 500000],
    ['concurrency', 25],
    ['retention_tier_days', 14],
    ['seats', 3],
    ['projects', 5],
    ['schedules', 50],
  ]);
  const proOverageRates = new Map<string, number>([
    ['executions', 100], // $0.000100 per execution (100 micros)
  ]);
  const proFeatures = new Map<string, PlanFeature>([
    ['schedules', { featureKey: 'schedules', isEnabled: true, limitValue: 50 }],
    ['workflows', { featureKey: 'workflows', isEnabled: true }],
    ['sso', { featureKey: 'sso', isEnabled: false }],
    ['audit_export', { featureKey: 'audit_export', isEnabled: false }],
  ]);
  const proPrices: PlanPrice[] = [
    {
      id: 'price_pro_monthly',
      planCode: 'pro',
      planVersion: 1,
      currency: 'usd',
      interval: 'month',
      unitAmountCents: 4900, // $49/mo
      stripePriceId: 'price_stripe_pro_monthly',
    },
  ];
  const proPlan = new Plan(
    'pro',
    1,
    'Pro',
    'Production power for growing applications.',
    true,
    true,
    true,
    proPrices,
    proIncludedQuotas,
    proOverageRates,
    proFeatures
  );

  // 3. TEAM PLAN
  const teamIncludedQuotas = new Map<string, number>([
    ['executions', 3000000],
    ['concurrency', 100],
    ['retention_tier_days', 30],
    ['seats', 5],
    ['projects', 25],
    ['schedules', 500],
  ]);
  const teamOverageRates = new Map<string, number>([
    ['executions', 80], // $0.000080 per execution
    ['seats', 20000000], // $20/mo per extra seat
  ]);
  const teamFeatures = new Map<string, PlanFeature>([
    ['schedules', { featureKey: 'schedules', isEnabled: true, limitValue: 500 }],
    ['workflows', { featureKey: 'workflows', isEnabled: true }],
    ['sso', { featureKey: 'sso', isEnabled: true }],
    ['audit_export', { featureKey: 'audit_export', isEnabled: true }],
  ]);
  const teamPrices: PlanPrice[] = [
    {
      id: 'price_team_monthly',
      planCode: 'team',
      planVersion: 1,
      currency: 'usd',
      interval: 'month',
      unitAmountCents: 29900, // $299/mo
      stripePriceId: 'price_stripe_team_monthly',
    },
  ];
  const teamPlan = new Plan(
    'team',
    1,
    'Team',
    'Scale and collaboration for engineering teams.',
    true,
    true,
    true,
    teamPrices,
    teamIncludedQuotas,
    teamOverageRates,
    teamFeatures
  );

  // 4. ENTERPRISE PLAN
  const entIncludedQuotas = new Map<string, number>([
    ['executions', -1], // unlimited / custom commit
    ['concurrency', 500],
    ['retention_tier_days', 365],
    ['seats', -1],
    ['projects', -1],
    ['schedules', -1],
  ]);
  const entOverageRates = new Map<string, number>();
  const entFeatures = new Map<string, PlanFeature>([
    ['schedules', { featureKey: 'schedules', isEnabled: true }],
    ['workflows', { featureKey: 'workflows', isEnabled: true }],
    ['sso', { featureKey: 'sso', isEnabled: true }],
    ['audit_export', { featureKey: 'audit_export', isEnabled: true }],
  ]);
  const entPrices: PlanPrice[] = [
    {
      id: 'price_enterprise_custom',
      planCode: 'enterprise',
      planVersion: 1,
      currency: 'usd',
      interval: 'year',
      unitAmountCents: 0,
    },
  ];
  const entPlan = new Plan(
    'enterprise',
    1,
    'Enterprise',
    'Custom contracts, dedicated infrastructure, and 24/7 SLA.',
    true,
    false,
    true,
    entPrices,
    entIncludedQuotas,
    entOverageRates,
    entFeatures
  );

  return [freePlan, proPlan, teamPlan, entPlan];
}
