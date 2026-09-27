import { describe, it } from 'node:test';
import assert from 'node:assert';
import { SDK_USER_AGENT, SDK_VERSION } from '../../version.js';
import { buildHeaders } from '../../http/headers.js';

describe('Version & User-Agent (P7-07)', () => {
  it('formats User-Agent with expected product token and version', () => {
    assert.strictEqual(SDK_VERSION, '0.2.0');
    assert.strictEqual(SDK_USER_AGENT, 'joborc-sdk-node/0.2.0');
  });

  it('builds headers with User-Agent and appends sanitized userAgentSuffix', () => {
    const { headers } = buildHeaders({
      apiKey: 'jk_test_key',
      userAgentSuffix: 'myapp/2.0',
    });

    assert.strictEqual(headers['user-agent'], 'joborc-sdk-node/0.2.0 myapp/2.0');
    assert.strictEqual(headers['authorization'], 'Bearer jk_test_key');
    assert.strictEqual(headers['accept'], 'application/json');
    assert.ok(headers['x-request-id']);
  });
});
