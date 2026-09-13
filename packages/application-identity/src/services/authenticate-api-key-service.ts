import {
  AuthenticateApiKey,
  ApiKeyRepository,
  ApiKeyHasher,
  ApiKeyCache,
  Clock,
} from '../ports/index.js';
import { Principal } from '@joborc/contracts-identity';

/**
 * Fast API key verification service for API Gateway and HTTP middleware.
 * Verifies Bearer keys (jk_live_... / jk_test_...) with constant-time hash compare and optional Redis cache.
 * Cited from /docs/04-backend/api-keys/README.md §5 and §12.
 */
export class AuthenticateApiKeyService implements AuthenticateApiKey {
  constructor(
    private readonly apiKeyRepo: ApiKeyRepository,
    private readonly apiKeyHasher: ApiKeyHasher,
    private readonly apiKeyCache?: ApiKeyCache,
    private readonly clock?: Clock,
    private readonly cacheTtlSeconds = 60
  ) { }

  async authenticate(bearerToken: string): Promise<Principal & { type: 'api_key' }> {
    const rawKey = bearerToken.trim().replace(/^Bearer\s+/i, '');
    if (!rawKey || (!rawKey.startsWith('jk_live_') && !rawKey.startsWith('jk_test_'))) {
      const err = new Error('Invalid API key format');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-API-KEY';
      throw err;
    }

    // Format: jk_<env>_<publicPrefix>_<secretPart>
    const parts = rawKey.split('_');
    if (parts.length < 4) {
      const err = new Error('Invalid API key format');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-API-KEY';
      throw err;
    }

    // Deterministic prefix: jk_<env>_<publicPrefix>
    const keyPrefix = `${parts[0]}_${parts[1]}_${parts[2]}`;
    const secretPart = rawKey.substring(keyPrefix.length + 1);

    // 1. Check cache first if configured
    if (this.apiKeyCache) {
      const cached = await this.apiKeyCache.get(keyPrefix);
      if (cached) {
        return cached;
      }
    }

    // 2. Lookup DB by indexed unique key_prefix
    const record = await this.apiKeyRepo.findActiveByPrefix(keyPrefix);
    if (!record) {
      const err = new Error('Invalid API key');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-API-KEY';
      throw err;
    }

    // Check revocation & expiration
    const now = this.clock ? this.clock.now() : new Date();
    if (record.revokedAt !== null) {
      const err = new Error('API key has been revoked');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-API-KEY';
      throw err;
    }

    if (record.expiresAt !== null && record.expiresAt.getTime() <= now.getTime()) {
      const err = new Error('API key has expired');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-API-KEY';
      throw err;
    }

    // 3. Constant-time HMAC verification
    const isValid = await this.apiKeyHasher.verify(secretPart, record.keyHash);
    if (!isValid) {
      const err = new Error('Invalid API key');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-API-KEY';
      throw err;
    }

    // Touch last used throttled (best-effort)
    this.apiKeyRepo.touchLastUsed(record.id, now).catch(() => { });

    const principal: Principal & { type: 'api_key' } = {
      type: 'api_key',
      apiKeyId: record.id,
      organizationId: record.organizationId,
      projectId: record.projectId,
      scopes: record.scopes,
    };

    // 4. Store in cache
    if (this.apiKeyCache) {
      await this.apiKeyCache.set(keyPrefix, principal, this.cacheTtlSeconds);
    }

    return principal;
  }
}
