import { describe, it } from 'node:test';
import assert from 'node:assert';
import { computeDelay, DEFAULT_RETRY_POLICY } from '../../http/retries.js';

describe('Transport Retries & Backoff (P7-05 / ADR-P7-RID-002 / ADR-P7-RID-006)', () => {
  it('computes exponential backoff within bounds', () => {
    const policy = {
      ...DEFAULT_RETRY_POLICY,
      baseDelayMs: 100,
      maxDelayMs: 2000,
      jitterRatio: 0, // Disable jitter for deterministic math
    };

    assert.strictEqual(computeDelay(0, policy), 100);
    assert.strictEqual(computeDelay(1, policy), 200);
    assert.strictEqual(computeDelay(2, policy), 400);
    assert.strictEqual(computeDelay(3, policy), 800);
    assert.strictEqual(computeDelay(4, policy), 1600);
    assert.strictEqual(computeDelay(5, policy), 2000); // Clamped at maxDelayMs
  });

  it('honors Retry-After header within safety bounds', () => {
    const policy = {
      ...DEFAULT_RETRY_POLICY,
      baseDelayMs: 100,
      maxDelayMs: 2000,
      jitterRatio: 0,
    };

    // Retry-After of 5 seconds -> 5000ms
    const delay5s = computeDelay(0, policy, 5);
    assert.strictEqual(delay5s, 5000);

    // Huge Retry-After of 120s is capped to maxDelayMs * 5 (10,000ms per ADR-P7-RID-006)
    const delayHuge = computeDelay(0, policy, 120);
    assert.strictEqual(delayHuge, 10000);
  });

  it('applies jitter within ratio range', () => {
    const policy = {
      ...DEFAULT_RETRY_POLICY,
      baseDelayMs: 1000,
      maxDelayMs: 5000,
      jitterRatio: 0.2, // ±20%
    };

    for (let i = 0; i < 20; i++) {
      const delay = computeDelay(0, policy);
      assert.ok(delay >= 800 && delay <= 1200, `Delay ${delay} should be between 800 and 1200`);
    }
  });
});
