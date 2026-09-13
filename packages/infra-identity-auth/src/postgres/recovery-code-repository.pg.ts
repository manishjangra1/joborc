import type { Pool } from 'pg';
import {
  RecoveryCodeRepository,
  CreateRecoveryCodeInput,
  RecoveryCodeRecord,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for RecoveryCodeRepository
 * Table: identity.totp_recovery_codes
 */
export class PostgresRecoveryCodeRepository implements RecoveryCodeRepository {
  constructor(private readonly pool: Pool) {}

  async replaceAll(userId: string, codes: CreateRecoveryCodeInput[]): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`DELETE FROM identity.totp_recovery_codes WHERE user_id = $1;`, [userId]);
      for (const code of codes) {
        await client.query(
          `
            INSERT INTO identity.totp_recovery_codes (id, user_id, code_hash, consumed_at, created_at)
            VALUES ($1, $2, $3, NULL, NOW());
          `,
          [code.id, code.userId, code.codeHash],
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async consumeValid(userId: string, codeHash: string): Promise<boolean> {
    const query = `
      UPDATE identity.totp_recovery_codes
      SET consumed_at = NOW()
      WHERE user_id = $1
        AND code_hash = $2
        AND consumed_at IS NULL
      RETURNING id;
    `;
    const { rows } = await this.pool.query(query, [userId, codeHash]);
    return rows.length > 0;
  }

  async deleteAll(userId: string): Promise<void> {
    await this.pool.query(`DELETE FROM identity.totp_recovery_codes WHERE user_id = $1;`, [userId]);
  }
}

export class InMemoryRecoveryCodeRepository implements RecoveryCodeRepository {
  private codes = new Map<string, RecoveryCodeRecord[]>();

  async replaceAll(userId: string, codes: CreateRecoveryCodeInput[]): Promise<void> {
    const now = new Date();
    this.codes.set(
      userId,
      codes.map((c) => ({
        id: c.id,
        userId: c.userId,
        codeHash: c.codeHash,
        consumedAt: null,
        createdAt: now,
      })),
    );
  }

  async consumeValid(userId: string, codeHash: string): Promise<boolean> {
    const list = this.codes.get(userId) ?? [];
    const match = list.find((c) => c.codeHash === codeHash && c.consumedAt === null);
    if (!match) return false;
    match.consumedAt = new Date();
    return true;
  }

  async deleteAll(userId: string): Promise<void> {
    this.codes.delete(userId);
  }

  clear(): void {
    this.codes.clear();
  }
}
