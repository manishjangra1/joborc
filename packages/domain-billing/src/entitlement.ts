/**
 * @joborc/domain-billing — Entitlement Snapshot & Evaluator
 */

import { Plan } from './plan.js';
import { Subscription } from './subscription.js';
import { SpendLimit } from './spend-limit.js';
import { QuotaExceededError, SpendLimitHitError, FeatureDisabledError } from './errors.js';

export interface EntitlementSnapshot {
  organizationId: string;
  planCode: string;
  planTier: 'free' | 'pro' | 'team' | 'enterprise';
  planVersion: number;
  includedExecutions: number;
  usedExecutions: number;
  remainingExecutions: number;
  overageAllowed: boolean;
  maxConcurrency: number;
  retentionDays: number;
  includedSeats: number;
  usedSeats: number;
  features: Record<string, boolean | number | string>;
  spendLimitCents: number | null;
  spendLimitMode: 'hard_stop' | 'alert_only';
  periodStart: Date;
  periodEnd: Date;
}

export class EntitlementEvaluator {
  static buildSnapshot(
    subscription: Subscription,
    plan: Plan,
    usedExecutions: number,
    usedSeats = 1,
    spendLimit?: SpendLimit | null
  ): EntitlementSnapshot {
    const includedExec = plan.getIncludedQuota('executions');
    const remainingExec = includedExec === -1 ? Infinity : Math.max(0, includedExec - usedExecutions);
    const maxConcurrency = plan.getIncludedQuota('concurrency') || 5;
    const retentionDays = plan.getIncludedQuota('retention_tier_days') || 3;
    const includedSeats = plan.getIncludedQuota('seats') || 1;

    const featuresObj: Record<string, boolean | number | string> = {};
    for (const [key, feat] of plan.features.entries()) {
      featuresObj[key] = feat.limitValue !== undefined && feat.limitValue !== null ? feat.limitValue : feat.isEnabled;
    }

    return {
      organizationId: subscription.organizationId,
      planCode: plan.code,
      planTier: plan.code as 'free' | 'pro' | 'team' | 'enterprise',
      planVersion: plan.version,
      includedExecutions: includedExec,
      usedExecutions,
      remainingExecutions: remainingExec === Infinity ? -1 : remainingExec,
      overageAllowed: plan.allowsOverage && (spendLimit?.overageEnabled ?? true),
      maxConcurrency,
      retentionDays,
      includedSeats,
      usedSeats,
      features: featuresObj,
      spendLimitCents: spendLimit?.monthlySpendCapCents ?? null,
      spendLimitMode: spendLimit?.mode ?? 'hard_stop',
      periodStart: subscription.currentPeriodStart,
      periodEnd: subscription.currentPeriodEnd,
    };
  }

  static authorizeEnqueue(
    snapshot: EntitlementSnapshot,
    units = 1,
    currentEstimatedSpendCents = 0
  ): { allowed: boolean; code?: string; reason?: string; overage?: boolean } {
    // 1. Check feature / status
    if (snapshot.planTier === 'free') {
      // Hard cap: Free forbids overage
      if (snapshot.includedExecutions !== -1 && snapshot.usedExecutions + units > snapshot.includedExecutions) {
        throw new QuotaExceededError('executions', snapshot.remainingExecutions);
      }
      return { allowed: true, overage: false };
    }

    // 2. Paid tiers (Pro / Team / Enterprise)
    const isExceedingIncluded =
      snapshot.includedExecutions !== -1 && snapshot.usedExecutions + units > snapshot.includedExecutions;

    if (isExceedingIncluded) {
      if (!snapshot.overageAllowed) {
        throw new QuotaExceededError('executions', 0);
      }

      // Check spend limit if configured and in hard_stop mode
      if (
        snapshot.spendLimitCents !== null &&
        snapshot.spendLimitMode === 'hard_stop' &&
        currentEstimatedSpendCents >= snapshot.spendLimitCents
      ) {
        throw new SpendLimitHitError(currentEstimatedSpendCents, snapshot.spendLimitCents);
      }

      return { allowed: true, overage: true };
    }

    return { allowed: true, overage: false };
  }
}
