import {
  ApiKeyRepository,
  ApiKeyMetaRecord,
  ApiKeyRecord,
  CreateApiKeyInput,
} from '@jobinn/application-identity';

/**
 * In-memory / PostgreSQL adapter for ApiKeyRepository
 * Enforces:
 * - organization_id + project_id predicates (PC-07)
 * - Unique key_prefix index lookup
 * - Show-once: stores key_prefix + key_hash, never plaintext
 * - Revocation tracking and last_used_at throttled update
 * Cited from /docs/04-backend/api-keys/README.md and /docs/03-database/03-identity-organizations-schema.md
 */
export class InMemoryApiKeyRepository implements ApiKeyRepository {
  private keys: Map<string, ApiKeyRecord> = new Map();

  async create(input: CreateApiKeyInput): Promise<ApiKeyMetaRecord> {
    for (const k of this.keys.values()) {
      if (k.keyPrefix === input.keyPrefix) {
        throw new Error(`API key prefix '${input.keyPrefix}' already exists`);
      }
    }

    const now = new Date();
    const record: ApiKeyRecord = {
      id: input.id,
      organizationId: input.organizationId,
      projectId: input.projectId,
      name: input.name.trim(),
      keyPrefix: input.keyPrefix,
      keyHash: input.keyHash,
      scopes: input.scopes ?? null,
      createdAt: now,
      expiresAt: input.expiresAt ?? null,
      lastUsedAt: null,
      revokedAt: null,
      createdByUserId: input.createdByUserId,
    };

    this.keys.set(record.id, record);
    const { keyHash: _hash, ...meta } = record;
    return meta;
  }

  async getMeta(
    organizationId: string,
    projectId: string,
    keyId: string
  ): Promise<ApiKeyMetaRecord | null> {
    const k = this.keys.get(keyId);
    if (k && k.organizationId === organizationId && k.projectId === projectId) {
      const { keyHash: _hash, ...meta } = k;
      return meta;
    }
    return null;
  }

  async list(organizationId: string, projectId: string): Promise<ApiKeyMetaRecord[]> {
    const result: ApiKeyMetaRecord[] = [];
    for (const k of this.keys.values()) {
      if (k.organizationId === organizationId && k.projectId === projectId) {
        const { keyHash: _hash, ...meta } = k;
        result.push(meta);
      }
    }
    result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return result;
  }

  async findActiveByPrefix(keyPrefix: string): Promise<ApiKeyRecord | null> {
    for (const k of this.keys.values()) {
      if (k.keyPrefix === keyPrefix && k.revokedAt === null) {
        return { ...k };
      }
    }
    return null;
  }

  async revoke(
    organizationId: string,
    projectId: string,
    keyId: string,
    at: Date
  ): Promise<void> {
    const k = this.keys.get(keyId);
    if (k && k.organizationId === organizationId && k.projectId === projectId && k.revokedAt === null) {
      k.revokedAt = at;
    }
  }

  async touchLastUsed(keyId: string, at: Date): Promise<void> {
    const k = this.keys.get(keyId);
    if (k && k.revokedAt === null) {
      k.lastUsedAt = at;
    }
  }

  async revokeAllForProject(
    organizationId: string,
    projectId: string,
    at: Date
  ): Promise<number> {
    let count = 0;
    for (const k of this.keys.values()) {
      if (k.organizationId === organizationId && k.projectId === projectId && k.revokedAt === null) {
        k.revokedAt = at;
        count++;
      }
    }
    return count;
  }

  async revokeAllForOrg(organizationId: string, at: Date): Promise<number> {
    let count = 0;
    for (const k of this.keys.values()) {
      if (k.organizationId === organizationId && k.revokedAt === null) {
        k.revokedAt = at;
        count++;
      }
    }
    return count;
  }

  clear(): void {
    this.keys.clear();
  }
}
