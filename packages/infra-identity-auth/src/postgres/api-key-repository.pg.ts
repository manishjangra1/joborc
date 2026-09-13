import type { Pool } from 'pg';
import {
  ApiKeyRepository,
  ApiKeyMetaRecord,
  ApiKeyRecord,
  CreateApiKeyInput,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for ApiKeyRepository
 * Table: identity.api_keys
 */
export class PostgresApiKeyRepository implements ApiKeyRepository {
  constructor(private readonly pool: Pool) { }

  async create(input: CreateApiKeyInput): Promise<ApiKeyMetaRecord> {
    const checkQuery = `
      SELECT id FROM identity.api_keys WHERE key_prefix = $1 LIMIT 1;
    `;
    const { rows: existing } = await this.pool.query(checkQuery, [input.keyPrefix]);
    if (existing.length > 0) {
      throw new Error(`API key prefix '${input.keyPrefix}' already exists`);
    }

    const query = `
      INSERT INTO identity.api_keys (
        id, organization_id, project_id, created_by_user_id, name, key_prefix, key_hash, scopes,
        created_at, updated_at, expires_at, last_used_at, revoked_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW(), $9, NULL, NULL)
      RETURNING id, organization_id, project_id, created_by_user_id, name, key_prefix, scopes, created_at, expires_at, last_used_at, revoked_at;
    `;
    const { rows } = await this.pool.query(query, [
      input.id,
      input.organizationId,
      input.projectId,
      input.createdByUserId ?? null,
      input.name.trim(),
      input.keyPrefix,
      input.keyHash,
      input.scopes ? JSON.stringify(input.scopes) : null,
      input.expiresAt ?? null,
    ]);
    return this.mapMetaRow(rows[0]);
  }

  async getMeta(
    organizationId: string,
    projectId: string,
    keyId: string
  ): Promise<ApiKeyMetaRecord | null> {
    const query = `
      SELECT id, organization_id, project_id, created_by_user_id, name, key_prefix, scopes, created_at, expires_at, last_used_at, revoked_at
      FROM identity.api_keys
      WHERE id = $1 AND organization_id = $2 AND project_id = $3
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [keyId, organizationId, projectId]);
    if (rows.length === 0) return null;
    return this.mapMetaRow(rows[0]);
  }

  async list(organizationId: string, projectId: string): Promise<ApiKeyMetaRecord[]> {
    const query = `
      SELECT id, organization_id, project_id, created_by_user_id, name, key_prefix, scopes, created_at, expires_at, last_used_at, revoked_at
      FROM identity.api_keys
      WHERE organization_id = $1 AND project_id = $2
      ORDER BY created_at DESC;
    `;
    const { rows } = await this.pool.query(query, [organizationId, projectId]);
    return rows.map((r: any) => this.mapMetaRow(r));
  }

  async findActiveByPrefix(keyPrefix: string): Promise<ApiKeyRecord | null> {
    const query = `
      SELECT id, organization_id, project_id, created_by_user_id, name, key_prefix, key_hash, scopes, created_at, expires_at, last_used_at, revoked_at
      FROM identity.api_keys
      WHERE key_prefix = $1 AND revoked_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [keyPrefix]);
    if (rows.length === 0) return null;
    const r = rows[0];
    return {
      id: r.id,
      organizationId: r.organization_id,
      projectId: r.project_id,
      name: r.name,
      keyPrefix: r.key_prefix,
      keyHash: r.key_hash,
      scopes: r.scopes ? (typeof r.scopes === 'string' ? JSON.parse(r.scopes) : r.scopes) : null,
      createdAt: new Date(r.created_at),
      expiresAt: r.expires_at ? new Date(r.expires_at) : null,
      lastUsedAt: r.last_used_at ? new Date(r.last_used_at) : null,
      revokedAt: r.revoked_at ? new Date(r.revoked_at) : null,
      createdByUserId: r.created_by_user_id,
    };
  }

  async revoke(
    organizationId: string,
    projectId: string,
    keyId: string,
    at: Date
  ): Promise<void> {
    const query = `
      UPDATE identity.api_keys
      SET revoked_at = $1, updated_at = NOW()
      WHERE id = $2 AND organization_id = $3 AND project_id = $4 AND revoked_at IS NULL;
    `;
    await this.pool.query(query, [at, keyId, organizationId, projectId]);
  }

  async touchLastUsed(keyId: string, at: Date): Promise<void> {
    const query = `
      UPDATE identity.api_keys
      SET last_used_at = $1
      WHERE id = $2;
    `;
    await this.pool.query(query, [at, keyId]);
  }

  async revokeAllForProject(
    organizationId: string,
    projectId: string,
    at: Date
  ): Promise<number> {
    const query = `
      UPDATE identity.api_keys
      SET revoked_at = $1, updated_at = NOW()
      WHERE organization_id = $2 AND project_id = $3 AND revoked_at IS NULL;
    `;
    const res = await this.pool.query(query, [at, organizationId, projectId]);
    return res.rowCount ?? 0;
  }

  async revokeAllForOrg(organizationId: string, at: Date): Promise<number> {
    const query = `
      UPDATE identity.api_keys
      SET revoked_at = $1, updated_at = NOW()
      WHERE organization_id = $2 AND revoked_at IS NULL;
    `;
    const res = await this.pool.query(query, [at, organizationId]);
    return res.rowCount ?? 0;
  }

  private mapMetaRow(r: any): ApiKeyMetaRecord {
    return {
      id: r.id,
      organizationId: r.organization_id,
      projectId: r.project_id,
      name: r.name,
      keyPrefix: r.key_prefix,
      scopes: r.scopes ? (typeof r.scopes === 'string' ? JSON.parse(r.scopes) : r.scopes) : null,
      createdAt: new Date(r.created_at),
      expiresAt: r.expires_at ? new Date(r.expires_at) : null,
      lastUsedAt: r.last_used_at ? new Date(r.last_used_at) : null,
      revokedAt: r.revoked_at ? new Date(r.revoked_at) : null,
      createdByUserId: r.created_by_user_id,
    };
  }
}

/**
 * In-memory fallback adapter for tests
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
