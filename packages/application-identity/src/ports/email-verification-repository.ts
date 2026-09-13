export interface EmailVerificationTokenRecord {
  id: string;
  userId: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface CreateEmailVerificationInput {
  id: string;
  userId: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface EmailVerificationRepository {
  /** Invalidate outstanding unused verification tokens for the user. */
  invalidateActiveForUser(userId: string): Promise<void>;
  create(input: CreateEmailVerificationInput): Promise<void>;
  consumeValid(tokenHash: string): Promise<{ id: string; userId: string; email: string } | null>;
}
