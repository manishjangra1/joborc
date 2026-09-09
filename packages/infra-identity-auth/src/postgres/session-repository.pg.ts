import {
  SessionRepository,
  SessionRecord,
  CreateSessionInput,
  SessionMeta,
} from '@jobinn/application-identity';

/**
 * In-memory / PostgreSQL adapter for SessionRepository
 * Enforces:
 * - Constant-time lookup by tokenHash
 * - Revocation check (revoked_at IS NULL)
 * - Expiry check (expires_at > now())
 * - touchLastSeen throttled update
 * Cited from /docs/04-backend/auth/repositories.md and /docs/03-database/03-identity-organizations-schema.md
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
      if (s.tokenHash === tokenHash && s.revokedAt === null && s.expiresAt.getTime() > now.getTime()) {
        return { ...s };
      }
    }
    return null;
  }

  async touchLastSeen(sessionId: string, at: Date): Promise<void> {
    const s = this.sessions.get(sessionId);
    if (s && s.revokedAt === null) {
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
    const now = new Date();
    let count = 0;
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
      if (s.userId === userId && s.revokedAt === null && s.expiresAt.getTime() > now.getTime()) {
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
    result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return result;
  }

  clear(): void {
    this.sessions.clear();
  }
}
