/**
 * BFF proxy security regression — internal/webhook ingress must never reach /v1 via browser proxy.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isBlockedProxyPath } from './bff-blocklist.ts';

describe('Dashboard BFF blocklist', () => {
  it('blocks internal storage operator paths', () => {
    assert.equal(isBlockedProxyPath('internal/storage/orphans'), true);
    assert.equal(isBlockedProxyPath('/internal/storage/objects/foo'), true);
    assert.equal(isBlockedProxyPath('INTERNAL/storage/orphans'), true);
  });

  it('blocks billing webhook ingress aliases', () => {
    assert.equal(isBlockedProxyPath('webhooks/paddle'), true);
    assert.equal(isBlockedProxyPath('webhooks/stripe'), true);
  });

  it('allows public org/project API surfaces', () => {
    assert.equal(isBlockedProxyPath('organizations'), false);
    assert.equal(isBlockedProxyPath('organizations/org_1/projects/proj_1/jobs'), false);
    assert.equal(isBlockedProxyPath('auth/me'), false);
    assert.equal(isBlockedProxyPath('pricing/catalog'), false);
    assert.equal(isBlockedProxyPath('organizations/org_1/webhook-endpoints'), false);
  });
});
