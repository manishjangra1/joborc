import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Plan, Subscription, SpendLimit, EntitlementEvaluator, QuotaExceededError, SpendLimitHitError } from './index.js';

describe('Domain Billing Aggregates & Invariants', () => {
  it('creates default free subscription with valid period dates', () => {
    const sub = Subscription.createDefaultFree('org_123');
    assert.equal(sub.organizationId, 'org_123');
    assert.equal(sub.planCode, 'free');
    assert.equal(sub.status, 'active');
    assert.ok(sub.currentPeriodEnd > sub.currentPeriodStart);
  });

  it('evaluates entitlement with free tier hard cap', () => {
    const plan = new Plan(
      'free',
      1,
      'Free',
      'Developer tier',
      true,
      true,
      false,
      [],
      new Map([['executions', 25000]]),
      new Map(),
      new Map()
    );

    const sub = Subscription.createDefaultFree('org_123');
    const snapshot = EntitlementEvaluator.buildSnapshot(sub, plan, 20000, 1, null);
    assert.equal(snapshot.planTier, 'free');
    assert.equal(snapshot.remainingExecutions, 5000);

    // Within quota
    const res = EntitlementEvaluator.authorizeEnqueue(snapshot, 100);
    assert.equal(res.allowed, true);
    assert.equal(res.overage, false);

    // Over quota throws QuotaExceededError
    assert.throws(
      () => EntitlementEvaluator.authorizeEnqueue(snapshot, 6000),
      QuotaExceededError
    );
  });

  it('evaluates entitlement with pro tier overage and hard spend limit', () => {
    const plan = new Plan(
      'pro',
      1,
      'Pro',
      'Pro tier',
      true,
      true,
      true, // allows overage
      [],
      new Map([['executions', 500000]]),
      new Map([['executions', 100]]), // 100 micros per exec
      new Map()
    );

    const sub = new Subscription(
      'sub_1',
      'org_pro',
      'pro',
      1,
      'active',
      new Date(),
      new Date(Date.now() + 86400000 * 30),
      false
    );

    const spendLimit = new SpendLimit('org_pro', 5000, true, 'hard_stop');
    const snapshot = EntitlementEvaluator.buildSnapshot(sub, plan, 600000, 1, spendLimit);
    assert.equal(snapshot.overageAllowed, true);

    // When estimated spend is below $50.00 (5000 cents)
    const allowedRes = EntitlementEvaluator.authorizeEnqueue(snapshot, 10, 4000);
    assert.equal(allowedRes.allowed, true);
    assert.equal(allowedRes.overage, true);

    // When estimated spend reaches or exceeds $50.00 cap
    assert.throws(
      () => EntitlementEvaluator.authorizeEnqueue(snapshot, 10, 5000),
      SpendLimitHitError
    );
  });
});
