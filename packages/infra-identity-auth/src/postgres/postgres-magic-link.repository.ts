import type { Pool } from 'pg';
import {
  MagicLinkRepository,
  CreateMagicLinkInput,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for MagicLinkRepository
 * Table: identity.magic_link_tokens
 */
export class PostgresMagicLinkRepository implements MagicLinkRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: CreateMagicLinkInput): Promise<void> {
    const query = `
      INSERT INTO identity.magic_link_tokens (
        id, email, token_hash, expires_at, consumed_at, created_at
      ) VALUES ($1, $2, $3, $4, NULL, NOW());
    `;
    await this.pool.query(query, [
      input.id,
      input.email.trim().toLowerCase(),
      input.tokenHash,
      input.expiresAt,
    ]);
  }

  async consumeValid(tokenHash: string): Promise<{ id: string; email: string } | null> {
    const query = `
      UPDATE identity.magic_link_tokens
      SET consumed_at = NOW()
      WHERE token_hash = $1
        AND consumed_at IS NULL
        AND expires_at > NOW()
      RETURNING id, email;
    `;
    const { rows } = await this.pool.query(query, [tokenHash]);
    if (rows.length === 0) return null;
    return {
      id: String(rows[0].id),
      email: String(rows[0].email),
    };
  }
}
