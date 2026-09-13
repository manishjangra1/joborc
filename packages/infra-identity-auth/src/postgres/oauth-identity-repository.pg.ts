import type { Pool } from 'pg';
import {
  OAuthIdentityRepository,
  OAuthIdentityRecord,
  UpsertOAuthIdentityInput,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for OAuthIdentityRepository
 * Table: identity.oauth_identities
 */
export class PostgresOAuthIdentityRepository implements OAuthIdentityRepository {
  constructor(private readonly pool: Pool) {}

  async upsert(input: UpsertOAuthIdentityInput): Promise<OAuthIdentityRecord> {
    const query = `
      INSERT INTO identity.oauth_identities (
        id, user_id, provider, provider_subject, email, raw_profile, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW(), NOW())
      ON CONFLICT (provider, provider_subject) DO UPDATE
        SET user_id = EXCLUDED.user_id,
            email = EXCLUDED.email,
            raw_profile = EXCLUDED.raw_profile,
            updated_at = NOW()
      RETURNING id, user_id, provider, provider_subject, email, raw_profile, created_at, updated_at;
    `;
    const { rows } = await this.pool.query(query, [
      input.id,
      input.userId,
      input.provider.trim().toLowerCase(),
      input.providerSubject.trim(),
      input.email ? input.email.trim().toLowerCase() : null,
      JSON.stringify(input.rawProfile ?? {}),
    ]);
    return this.mapRow(rows[0]);
  }

  async findByProviderSubject(
    provider: string,
    providerSubject: string,
  ): Promise<OAuthIdentityRecord | null> {
    const query = `
      SELECT id, user_id, provider, provider_subject, email, raw_profile, created_at, updated_at
      FROM identity.oauth_identities
      WHERE provider = $1 AND provider_subject = $2
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [
      provider.trim().toLowerCase(),
      providerSubject.trim(),
    ]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  private mapRow(row: any): OAuthIdentityRecord {
    return {
      id: row.id,
      userId: row.user_id,
      provider: row.provider,
      providerSubject: row.provider_subject,
      email: row.email ?? null,
      rawProfile: row.raw_profile ?? {},
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}

export class InMemoryOAuthIdentityRepository implements OAuthIdentityRepository {
  private byKey = new Map<string, OAuthIdentityRecord>();

  private key(provider: string, subject: string): string {
    return `${provider.trim().toLowerCase()}::${subject.trim()}`;
  }

  async upsert(input: UpsertOAuthIdentityInput): Promise<OAuthIdentityRecord> {
    const k = this.key(input.provider, input.providerSubject);
    const existing = this.byKey.get(k);
    const now = new Date();
    const record: OAuthIdentityRecord = {
      id: existing?.id ?? input.id,
      userId: input.userId,
      provider: input.provider.trim().toLowerCase(),
      providerSubject: input.providerSubject.trim(),
      email: input.email ? input.email.trim().toLowerCase() : null,
      rawProfile: input.rawProfile ?? {},
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.byKey.set(k, record);
    return { ...record };
  }

  async findByProviderSubject(
    provider: string,
    providerSubject: string,
  ): Promise<OAuthIdentityRecord | null> {
    const record = this.byKey.get(this.key(provider, providerSubject));
    return record ? { ...record } : null;
  }

  clear(): void {
    this.byKey.clear();
  }
}
