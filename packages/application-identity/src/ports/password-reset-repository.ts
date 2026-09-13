export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface CreatePasswordResetInput {
  id: string;
  userId: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
  requestIp?: string | null;
  userAgent?: string | null;
}

export interface PasswordResetRepository {
  /** Invalidate outstanding unused tokens for the user (new request supersedes prior). */
  invalidateActiveForUser(userId: string): Promise<void>;
  create(input: CreatePasswordResetInput): Promise<void>;
  /** Atomically consume a valid, unexpired, unused token. */
  consumeValid(tokenHash: string): Promise<{ id: string; userId: string; email: string } | null>;
}
