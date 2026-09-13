import type { Pool } from 'pg';
import {
  EmailVerificationRepository,
  CreateEmailVerificationInput,
  EmailVerificationTokenRecord,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for EmailVerificationRepository
 * Table: identity.email_verification_tokens
 */
export class PostgresEmailVerificationRepository implements EmailVerificationRepository {
  constructor(private readonly pool: Pool) {}

  async invalidateActiveForUser(userId: string): Promise<void> {
    await this.pool.query(
      `
      UPDATE identity.email_verification_tokens
      SET consumed_at = NOW()
      WHERE user_id = $1
        AND consumed_at IS NULL
      `,
      [userId],
    );
  }

  async create(input: CreateEmailVerificationInput): Promise<void> {
    const query = `
      INSERT INTO identity.email_verification_tokens (
        id, user_id, email, token_hash, expires_at, consumed_at, created_at
      ) VALUES ($1, $2, $3, $4, $5, NULL, NOW());
    `;
    await this.pool.query(query, [
      input.id,
      input.userId,
      input.email.trim().toLowerCase(),
      input.tokenHash,
      input.expiresAt,
    ]);
  }

  async consumeValid(tokenHash: string): Promise<{ id: string; userId: string; email: string } | null> {
    const query = `
      UPDATE identity.email_verification_tokens
      SET consumed_at = NOW()
      WHERE token_hash = $1
        AND consumed_at IS NULL
        AND expires_at > NOW()
      RETURNING id, user_id, email;
    `;
    const { rows } = await this.pool.query(query, [tokenHash]);
    if (rows.length === 0) return null;
    return {
      id: String(rows[0].id),
      userId: String(rows[0].user_id),
      email: String(rows[0].email),
    };
  }
}

export class InMemoryEmailVerificationRepository implements EmailVerificationRepository {
  private tokens: Map<string, EmailVerificationTokenRecord> = new Map();

  async invalidateActiveForUser(userId: string): Promise<void> {
    const now = new Date();
    for (const record of this.tokens.values()) {
      if (record.userId === userId && record.consumedAt === null) {
        record.consumedAt = now;
      }
    }
  }

  async create(input: CreateEmailVerificationInput): Promise<void> {
    const record: EmailVerificationTokenRecord = {
      id: input.id,
      userId: input.userId,
      email: input.email.trim().toLowerCase(),
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      consumedAt: null,
      createdAt: new Date(),
    };
    this.tokens.set(record.tokenHash, record);
  }

  async consumeValid(tokenHash: string): Promise<{ id: string; userId: string; email: string } | null> {
    const record = this.tokens.get(tokenHash);
    if (!record) return null;
    const now = new Date();
    if (record.consumedAt !== null || record.expiresAt.getTime() <= now.getTime()) {
      return null;
    }
    record.consumedAt = now;
    return { id: record.id, userId: record.userId, email: record.email };
  }

  clear(): void {
    this.tokens.clear();
  }
}
