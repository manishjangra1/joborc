import type { Pool } from 'pg';
import { TotpRepository, TotpSecretRecord } from '@joborc/application-identity';

/**
 * PostgreSQL adapter for TotpRepository
 * Table: identity.totp_secrets
 */
export class PostgresTotpRepository implements TotpRepository {
  constructor(private readonly pool: Pool) {}

  async saveSecret(userId: string, secretCiphertext: string): Promise<TotpSecretRecord> {
    const query = `
      INSERT INTO identity.totp_secrets (user_id, secret_ciphertext, enabled_at, created_at, updated_at)
      VALUES ($1, $2, NULL, NOW(), NOW())
      ON CONFLICT (user_id) DO UPDATE
        SET secret_ciphertext = EXCLUDED.secret_ciphertext,
            enabled_at = NULL,
            updated_at = NOW()
      RETURNING user_id, secret_ciphertext, enabled_at, created_at, updated_at;
    `;
    const { rows } = await this.pool.query(query, [userId, secretCiphertext]);
    return this.mapRow(rows[0]);
  }

  async get(userId: string): Promise<TotpSecretRecord | null> {
    const query = `
      SELECT user_id, secret_ciphertext, enabled_at, created_at, updated_at
      FROM identity.totp_secrets
      WHERE user_id = $1
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [userId]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async enable(userId: string, at: Date): Promise<void> {
    const query = `
      UPDATE identity.totp_secrets
      SET enabled_at = $2, updated_at = NOW()
      WHERE user_id = $1;
    `;
    const res = await this.pool.query(query, [userId, at]);
    if (res.rowCount === 0) {
      throw new Error(`TOTP secret not found for user: ${userId}`);
    }
  }

  async disable(userId: string): Promise<void> {
    await this.pool.query(`DELETE FROM identity.totp_secrets WHERE user_id = $1;`, [userId]);
  }

  async isEnabled(userId: string): Promise<boolean> {
    const query = `
      SELECT 1 FROM identity.totp_secrets
      WHERE user_id = $1 AND enabled_at IS NOT NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [userId]);
    return rows.length > 0;
  }

  private mapRow(row: any): TotpSecretRecord {
    return {
      userId: row.user_id,
      secretCiphertext: row.secret_ciphertext,
      enabledAt: row.enabled_at ? new Date(row.enabled_at) : null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}

export class InMemoryTotpRepository implements TotpRepository {
  private secrets = new Map<string, TotpSecretRecord>();

  async saveSecret(userId: string, secretCiphertext: string): Promise<TotpSecretRecord> {
    const now = new Date();
    const existing = this.secrets.get(userId);
    const record: TotpSecretRecord = {
      userId,
      secretCiphertext,
      enabledAt: null,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.secrets.set(userId, record);
    return { ...record };
  }

  async get(userId: string): Promise<TotpSecretRecord | null> {
    const r = this.secrets.get(userId);
    return r ? { ...r } : null;
  }

  async enable(userId: string, at: Date): Promise<void> {
    const r = this.secrets.get(userId);
    if (!r) throw new Error(`TOTP secret not found for user: ${userId}`);
    r.enabledAt = at;
    r.updatedAt = at;
  }

  async disable(userId: string): Promise<void> {
    this.secrets.delete(userId);
  }

  async isEnabled(userId: string): Promise<boolean> {
    const r = this.secrets.get(userId);
    return r?.enabledAt != null;
  }

  clear(): void {
    this.secrets.clear();
  }
}
