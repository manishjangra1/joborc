import type { Pool } from 'pg';
import { UserRepository, UserRecord, CreateUserInput } from '@joborc/application-identity';

/**
 * PostgreSQL adapter for UserRepository
 * Table: identity.users
 * Enforces:
 * - Unique active email (citext)
 * - Soft-delete filtering (deleted_at IS NULL)
 */
export class PostgresUserRepository implements UserRepository {
  constructor(private readonly pool: Pool) { }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const existing = await this.findActiveByEmail(input.email);
    if (existing) {
      const err = new Error(`User with email ${input.email} already exists`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-EMAIL-TAKEN';
      throw err;
    }

    const query = `
      INSERT INTO identity.users (id, email, password_hash, name, email_verified_at, created_at, updated_at, deleted_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), NULL)
      RETURNING id, email, password_hash, name, email_verified_at, created_at, updated_at, deleted_at;
    `;
    const values = [
      input.id,
      input.email.trim().toLowerCase(),
      input.passwordHash,
      input.name ?? null,
      input.emailVerifiedAt ?? null,
    ];
    const { rows } = await this.pool.query(query, values);
    return this.mapRow(rows[0]);
  }

  async findActiveByEmail(email: string): Promise<UserRecord | null> {
    const query = `
      SELECT id, email, password_hash, name, email_verified_at, created_at, updated_at, deleted_at
      FROM identity.users
      WHERE email = $1 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [email.trim().toLowerCase()]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async findActiveById(id: string): Promise<UserRecord | null> {
    const query = `
      SELECT id, email, password_hash, name, email_verified_at, created_at, updated_at, deleted_at
      FROM identity.users
      WHERE id = $1 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [id]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    const query = `
      UPDATE identity.users
      SET password_hash = $1, updated_at = NOW()
      WHERE id = $2 AND deleted_at IS NULL;
    `;
    const res = await this.pool.query(query, [passwordHash, userId]);
    if (res.rowCount === 0) {
      throw new Error(`Active user not found: ${userId}`);
    }
  }

  async markEmailVerified(userId: string, at: Date): Promise<void> {
    const query = `
      UPDATE identity.users
      SET email_verified_at = $1, updated_at = NOW()
      WHERE id = $2 AND deleted_at IS NULL;
    `;
    const res = await this.pool.query(query, [at, userId]);
    if (res.rowCount === 0) {
      throw new Error(`Active user not found: ${userId}`);
    }
  }

  async softDelete(userId: string): Promise<void> {
    const query = `
      UPDATE identity.users
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE id = $1;
    `;
    await this.pool.query(query, [userId]);
  }

  private mapRow(row: any): UserRecord {
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      name: row.name,
      emailVerifiedAt: row.email_verified_at ? new Date(row.email_verified_at) : null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
    };
  }
}

/**
 * In-memory fallback adapter for tests
 */
export class InMemoryUserRepository implements UserRepository {
  private users: Map<string, UserRecord> = new Map();

  async create(input: CreateUserInput): Promise<UserRecord> {
    const emailLower = input.email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.deletedAt === null && u.email.toLowerCase() === emailLower) {
        const err = new Error(`User with email ${input.email} already exists`);
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-EMAIL-TAKEN';
        throw err;
      }
    }

    const now = new Date();
    const user: UserRecord = {
      id: input.id,
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      name: input.name ?? null,
      emailVerifiedAt: input.emailVerifiedAt ?? null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.users.set(user.id, user);
    return { ...user };
  }

  async findActiveByEmail(email: string): Promise<UserRecord | null> {
    const emailLower = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.deletedAt === null && u.email.toLowerCase() === emailLower) {
        return { ...u };
      }
    }
    return null;
  }

  async findActiveById(id: string): Promise<UserRecord | null> {
    const u = this.users.get(id);
    if (u && u.deletedAt === null) {
      return { ...u };
    }
    return null;
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    const u = this.users.get(userId);
    if (!u || u.deletedAt !== null) {
      throw new Error(`Active user not found: ${userId}`);
    }
    u.passwordHash = passwordHash;
    u.updatedAt = new Date();
  }

  async markEmailVerified(userId: string, at: Date): Promise<void> {
    const u = this.users.get(userId);
    if (!u || u.deletedAt !== null) {
      throw new Error(`Active user not found: ${userId}`);
    }
    u.emailVerifiedAt = at;
    u.updatedAt = at;
  }

  async softDelete(userId: string): Promise<void> {
    const u = this.users.get(userId);
    if (u) {
      u.deletedAt = new Date();
      u.updatedAt = new Date();
    }
  }

  clear(): void {
    this.users.clear();
  }
}
