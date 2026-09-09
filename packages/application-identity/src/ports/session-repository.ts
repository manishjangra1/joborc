export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  lastSeenAt: Date | null;
  revokedAt: Date | null;
  userAgent: string | null;
  ipInet: string | null;
}

export interface CreateSessionInput {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  userAgent?: string | null;
  ipInet?: string | null;
}

export interface SessionMeta {
  id: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
  lastSeenAt: Date | null;
  userAgent: string | null;
  ipInet: string | null;
}

export interface SessionRepository {
  create(input: CreateSessionInput): Promise<SessionRecord>;
  getValidByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  touchLastSeen(sessionId: string, at: Date): Promise<void>;
  revoke(sessionId: string, userId: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<number>;
  listActiveForUser(userId: string): Promise<SessionMeta[]>;
}
