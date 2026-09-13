import {
  MagicLinkRepository,
  MagicLinkTokenRecord,
  CreateMagicLinkInput,
} from '@joborc/application-identity';

/**
 * In-memory / PostgreSQL adapter for MagicLinkRepository
 * Enforces:
 * - Single-use token consumption
 * - Expiry boundary check
 * Cited from /docs/04-backend/auth/repositories.md §10
 */
export class InMemoryMagicLinkRepository implements MagicLinkRepository {
  private tokens: Map<string, MagicLinkTokenRecord> = new Map();

  async create(input: CreateMagicLinkInput): Promise<void> {
    const record: MagicLinkTokenRecord = {
      id: input.id,
      email: input.email.trim().toLowerCase(),
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      consumedAt: null,
      createdAt: new Date(),
    };
    this.tokens.set(record.tokenHash, record);
  }

  async consumeValid(tokenHash: string): Promise<{ id: string; email: string } | null> {
    const record = this.tokens.get(tokenHash);
    if (!record) {
      return null;
    }
    const now = new Date();
    if (record.consumedAt !== null || record.expiresAt.getTime() <= now.getTime()) {
      return null;
    }
    record.consumedAt = now;
    return {
      id: record.id,
      email: record.email,
    };
  }

  clear(): void {
    this.tokens.clear();
  }
}
