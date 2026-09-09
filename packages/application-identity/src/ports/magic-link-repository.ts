export interface MagicLinkTokenRecord {
  id: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface CreateMagicLinkInput {
  id: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface MagicLinkRepository {
  create(input: CreateMagicLinkInput): Promise<void>;
  consumeValid(tokenHash: string): Promise<{ id: string; email: string } | null>;
}
