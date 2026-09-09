import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Argon2PasswordHasher,
  HmacApiKeyHasher,
  SessionTokenService,
  MagicLinkTokenService,
  InMemoryUserRepository,
  InMemorySessionRepository,
  InMemoryApiKeyRepository,
  InMemoryApiKeyCache,
} from './index.js';

describe('Infra Identity Auth Adapters & Cryptography Tests', () => {
  it('Argon2PasswordHasher hashes and verifies with constant-time equality', async () => {
    const hasher = new Argon2PasswordHasher();
    const hash = await hasher.hash('secretPassword123');

    assert.ok(hash.startsWith('v1:'));
    assert.equal(await hasher.verify('secretPassword123', hash), true);
    assert.equal(await hasher.verify('wrongPassword', hash), false);
  });

  it('HmacApiKeyHasher hashes with pepper and verifies with constant-time equality', async () => {
    const hasher = new HmacApiKeyHasher('custom-pepper');
    const hash = await hasher.hash('apiSecretPart');

    assert.ok(hash.startsWith('v1:'));
    assert.equal(await hasher.verify('apiSecretPart', hash), true);
    assert.equal(await hasher.verify('wrongSecretPart', hash), false);
  });

  it('SessionTokenService and MagicLinkTokenService generate high-entropy tokens and hash them', () => {
    const sessionSecret = SessionTokenService.generateSecret();
    assert.ok(sessionSecret.startsWith('jsess_'));
    const sessionHash = SessionTokenService.hashSecret(sessionSecret);
    assert.equal(typeof sessionHash, 'string');
    assert.equal(sessionHash.length, 64); // SHA-256 hex length

    const magicSecret = MagicLinkTokenService.generateSecret();
    assert.ok(magicSecret.startsWith('jml_'));
    const magicHash = MagicLinkTokenService.hashSecret(magicSecret);
    assert.equal(typeof magicHash, 'string');
    assert.equal(magicHash.length, 64);
  });

  it('InMemoryApiKeyCache caches and invalidates keys correctly', async () => {
    const cache = new InMemoryApiKeyCache();
    const principal = {
      type: 'api_key' as const,
      apiKeyId: 'key-1',
      organizationId: 'org-1',
      projectId: 'proj-1',
      scopes: ['jobs:enqueue'],
    };

    await cache.set('jk_live_prefix1', principal, 60);
    const cached = await cache.get('jk_live_prefix1');
    assert.deepEqual(cached, principal);

    await cache.delete('jk_live_prefix1');
    const deleted = await cache.get('jk_live_prefix1');
    assert.equal(deleted, null);
  });
});
