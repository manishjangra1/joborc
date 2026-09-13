/**
 * @joborc/application-billing — Standard Plan Catalog Seed
 * Launch self-serve: Free / Pro $19 / Team $49 (annual ≈ 2 months free).
 */

import { Plan, PlanPrice, PlanFeature } from '@joborc/domain-billing';

export function createStandardPlanCatalog(): Plan[] {
  const freeIncludedQuotas = new Map<string, number>([
    ['executions', 25000],
    ['concurrency', 5],
    ['retention_tier_days', 3],
    ['seats', 1],
    ['projects', 1],
    ['schedules', 5],
  ]);
  const freeOverageRates = new Map<string, number>();
  const freeFeatures = new Map<string, PlanFeature>([
    ['schedules', { featureKey: 'schedules', isEnabled: true, limitValue: 5 }],
    ['webhooks', { featureKey: 'webhooks', isEnabled: true, limitValue: 2 }],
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
    'Developer tier with hard execution caps. No overage.',
    true,
    true,
    false,
    freePrices,
    freeIncludedQuotas,
    freeOverageRates,
    freeFeatures
  );

  const proIncludedQuotas = new Map<string, number>([
    ['executions', 500000],
    ['concurrency', 25],
    ['retention_tier_days', 14],
    ['seats', 3],
    ['projects', 5],
    ['schedules', 50],
  ]);
  const proOverageRates = new Map<string, number>([
    ['executions', 100],
  ]);
  const proFeatures = new Map<string, PlanFeature>([
    ['schedules', { featureKey: 'schedules', isEnabled: true, limitValue: 50 }],
    ['webhooks', { featureKey: 'webhooks', isEnabled: true, limitValue: 25 }],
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
      unitAmountCents: 1900,
    },
    {
      id: 'price_pro_yearly',
      planCode: 'pro',
      planVersion: 1,
      currency: 'usd',
      interval: 'year',
      unitAmountCents: 19000,
    },
  ];
  const proPlan = new Plan(
    'pro',
    1,
    'Pro',
    'Production jobs for indie builders — higher limits, workflows, optional overage.',
    true,
    true,
    true,
    proPrices,
    proIncludedQuotas,
    proOverageRates,
    proFeatures
  );

  const teamIncludedQuotas = new Map<string, number>([
    ['executions', 3000000],
    ['concurrency', 100],
    ['retention_tier_days', 30],
    ['seats', 5],
    ['projects', 25],
    ['schedules', 500],
  ]);
  const teamOverageRates = new Map<string, number>([
    ['executions', 80],
    ['seats', 20000000],
  ]);
  const teamFeatures = new Map<string, PlanFeature>([
    ['schedules', { featureKey: 'schedules', isEnabled: true, limitValue: 500 }],
    ['webhooks', { featureKey: 'webhooks', isEnabled: true }],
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
      unitAmountCents: 4900,
    },
    {
      id: 'price_team_yearly',
      planCode: 'team',
      planVersion: 1,
      currency: 'usd',
      interval: 'year',
      unitAmountCents: 49000,
    },
  ];
  const teamPlan = new Plan(
    'team',
    1,
    'Team',
    'Team collaboration with elevated quotas, SSO, and audit export.',
    true,
    true,
    true,
    teamPrices,
    teamIncludedQuotas,
    teamOverageRates,
    teamFeatures
  );

  const entIncludedQuotas = new Map<string, number>([
    ['executions', -1],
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
