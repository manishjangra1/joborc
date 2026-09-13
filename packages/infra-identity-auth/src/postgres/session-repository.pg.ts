import type { Pool } from 'pg';
import {
  SessionRepository,
  SessionRecord,
  CreateSessionInput,
  SessionMeta,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for SessionRepository
 * Table: identity.sessions
 */
export class PostgresSessionRepository implements SessionRepository {
  constructor(private readonly pool: Pool) { }

  async create(input: CreateSessionInput): Promise<SessionRecord> {
    const query = `
      INSERT INTO identity.sessions (id, user_id, token_hash, expires_at, created_at, last_seen_at, revoked_at, user_agent, ip_inet)
      VALUES ($1, $2, $3, $4, NOW(), NOW(), NULL, $5, $6)
      RETURNING id, user_id, token_hash, expires_at, created_at, last_seen_at, revoked_at, user_agent, ip_inet;
    `;
    const { rows } = await this.pool.query(query, [
      input.id,
      input.userId,
      input.tokenHash,
      input.expiresAt,
      input.userAgent ?? null,
      input.ipInet ?? null,
    ]);
    return this.mapRow(rows[0]);
  }

  async getValidByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const query = `
      SELECT id, user_id, token_hash, expires_at, created_at, last_seen_at, revoked_at, user_agent, ip_inet
      FROM identity.sessions
      WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [tokenHash]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async touchLastSeen(sessionId: string, at: Date): Promise<void> {
    const query = `
      UPDATE identity.sessions
      SET last_seen_at = $1
      WHERE id = $2;
    `;
    await this.pool.query(query, [at, sessionId]);
  }

  async revoke(sessionId: string, userId: string): Promise<void> {
    const query = `
      UPDATE identity.sessions
      SET revoked_at = NOW()
      WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL;
    `;
    await this.pool.query(query, [sessionId, userId]);
  }

  async revokeAllForUser(userId: string): Promise<number> {
    const query = `
      UPDATE identity.sessions
      SET revoked_at = NOW()
      WHERE user_id = $1 AND revoked_at IS NULL;
    `;
    const res = await this.pool.query(query, [userId]);
    return res.rowCount ?? 0;
  }

  async listActiveForUser(userId: string): Promise<SessionMeta[]> {
    const query = `
      SELECT id, user_id, created_at, expires_at, last_seen_at, user_agent, ip_inet
      FROM identity.sessions
      WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()
      ORDER BY created_at DESC;
    `;
    const { rows } = await this.pool.query(query, [userId]);
    return rows.map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      createdAt: new Date(r.created_at),
      expiresAt: new Date(r.expires_at),
      lastSeenAt: r.last_seen_at ? new Date(r.last_seen_at) : null,
      userAgent: r.user_agent,
      ipInet: r.ip_inet,
    }));
  }

  private mapRow(row: any): SessionRecord {
    return {
      id: row.id,
      userId: row.user_id,
      tokenHash: row.token_hash,
      expiresAt: new Date(row.expires_at),
      createdAt: new Date(row.created_at),
      lastSeenAt: row.last_seen_at ? new Date(row.last_seen_at) : null,
      revokedAt: row.revoked_at ? new Date(row.revoked_at) : null,
      userAgent: row.user_agent,
      ipInet: row.ip_inet,
    };
  }
}

/**
 * In-memory fallback adapter for tests
 */
export class InMemorySessionRepository implements SessionRepository {
  private sessions: Map<string, SessionRecord> = new Map();

  async create(input: CreateSessionInput): Promise<SessionRecord> {
    const now = new Date();
    const session: SessionRecord = {
      id: input.id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      createdAt: now,
      lastSeenAt: now,
      revokedAt: null,
      userAgent: input.userAgent ?? null,
      ipInet: input.ipInet ?? null,
    };
    this.sessions.set(session.id, session);
    return { ...session };
  }

  async getValidByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const now = new Date();
    for (const s of this.sessions.values()) {
      if (s.tokenHash === tokenHash && s.revokedAt === null && s.expiresAt > now) {
        return { ...s };
      }
    }
    return null;
  }

  async touchLastSeen(sessionId: string, at: Date): Promise<void> {
    const s = this.sessions.get(sessionId);
    if (s) {
      s.lastSeenAt = at;
    }
  }

  async revoke(sessionId: string, userId: string): Promise<void> {
    const s = this.sessions.get(sessionId);
    if (s && s.userId === userId && s.revokedAt === null) {
      s.revokedAt = new Date();
    }
  }

  async revokeAllForUser(userId: string): Promise<number> {
    let count = 0;
    const now = new Date();
    for (const s of this.sessions.values()) {
      if (s.userId === userId && s.revokedAt === null) {
        s.revokedAt = now;
        count++;
      }
    }
    return count;
  }

  async listActiveForUser(userId: string): Promise<SessionMeta[]> {
    const now = new Date();
    const result: SessionMeta[] = [];
    for (const s of this.sessions.values()) {
      if (s.userId === userId && s.revokedAt === null && s.expiresAt > now) {
        result.push({
          id: s.id,
          userId: s.userId,
          createdAt: s.createdAt,
          expiresAt: s.expiresAt,
          lastSeenAt: s.lastSeenAt,
          userAgent: s.userAgent,
          ipInet: s.ipInet,
        });
      }
    }
    return result;
  }

  clear(): void {
    this.sessions.clear();
  }
}
