/**
 * Session aggregate
 * Cited from /docs/04-backend/auth/README.md and /docs/03-database/03-identity-organizations-schema.md
 */

export interface SessionProps {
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

export class Session {
  private props: SessionProps;

  constructor(props: SessionProps) {
    this.props = { ...props };
  }

  static create(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    userAgent?: string | null;
    ipInet?: string | null;
    now?: Date;
  }): Session {
    const now = input.now ?? new Date();
    return new Session({
      id: input.id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      createdAt: now,
      lastSeenAt: now,
      revokedAt: null,
      userAgent: input.userAgent ?? null,
      ipInet: input.ipInet ?? null,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get tokenHash(): string {
    return this.props.tokenHash;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get lastSeenAt(): Date | null {
    return this.props.lastSeenAt;
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  get userAgent(): string | null {
    return this.props.userAgent;
  }

  get ipInet(): string | null {
    return this.props.ipInet;
  }

  isValid(now = new Date()): boolean {
    if (this.props.revokedAt !== null) {
      return false;
    }
    return this.props.expiresAt.getTime() > now.getTime();
  }

  revoke(now = new Date()): void {
    if (this.props.revokedAt === null) {
      this.props.revokedAt = now;
    }
  }

  touchLastSeen(now = new Date()): void {
    this.props.lastSeenAt = now;
  }

  toJSON(): SessionProps {
    return { ...this.props };
  }
}
