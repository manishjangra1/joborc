import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ensureIdempotencyKey } from '../../http/idempotency.js';

describe('Idempotency Key Generation (P7-05 / ADR-SDK-003)', () => {
  it('preserves user-provided non-empty idempotencyKey', () => {
    const customKey = 'order-charge-42';
    const key = ensureIdempotencyKey(customKey, true);
    assert.strictEqual(key, customKey);
  });

  it('auto-generates a UUIDv4 key when omitted and autoIdempotencyKey is true', () => {
    const key = ensureIdempotencyKey(undefined, true);
    assert.ok(typeof key === 'string');
    assert.strictEqual(key.length, 36);
    // Matches UUID format: 8-4-4-4-12
    assert.match(key, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it('generates unique keys across multiple invocations', () => {
    const key1 = ensureIdempotencyKey(undefined, true);
    const key2 = ensureIdempotencyKey(undefined, true);
    assert.notStrictEqual(key1, key2);
  });

  it('returns undefined when autoIdempotencyKey is false and no key is provided', () => {
    const key = ensureIdempotencyKey(undefined, false);
    assert.strictEqual(key, undefined);
  });

  it('auto-generates key if empty string is provided and autoIdempotencyKey is true', () => {
    const key = ensureIdempotencyKey('   ', true);
    assert.ok(typeof key === 'string');
    assert.strictEqual(key.length, 36);
  });
});
