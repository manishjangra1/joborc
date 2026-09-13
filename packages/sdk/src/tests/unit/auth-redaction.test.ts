import { describe, it } from 'node:test';
import assert from 'node:assert';
import { redactSecrets, validateApiKey } from '../../auth/api-key.js';
import { JobOrcError } from '../../errors/types.js';

describe('Auth & Redaction (P7-06 / P7-09)', () => {
  it('redacts Authorization Bearer tokens', () => {
    const raw = 'Request failed: Bearer jk_live_secret1234567890';
    const redacted = redactSecrets(raw);
    assert.ok(!redacted.includes('secret1234567890'));
    assert.ok(redacted.includes('Bearer jk_***'));
  });

  it('redacts standalone JobOrc keys (jk_ and jw_)', () => {
    const raw = 'Config dump: projectKey=jk_test_abc123 workerKey=jw_test_xyz789';
    const redacted = redactSecrets(raw);
    assert.ok(!redacted.includes('abc123'));
    assert.ok(!redacted.includes('xyz789'));
    assert.ok(redacted.includes('jk_***'));
    assert.ok(redacted.includes('jw_***'));
  });

  it('sanitizes messages in JobOrcError instances', () => {
    const err = new JobOrcError('Failed with key jk_live_supersecretkey', {
      code: 'JOBORC-TEST',
      detail: 'Details with Bearer jw_workersecretkey inside',
    });

    assert.ok(!err.message.includes('supersecretkey'));
    assert.ok(!err.detail?.includes('workersecretkey'));
  });

  it('validates apiKey correctly', () => {
    assert.strictEqual(validateApiKey('  jk_valid_key  '), 'jk_valid_key');
    assert.throws(() => validateApiKey(''), /API key must be a non-empty string/);
    assert.throws(() => validateApiKey('   '), /API key must be a non-empty string/);
    assert.throws(() => validateApiKey(null), /API key must be a non-empty string/);
  });
});
