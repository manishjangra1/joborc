import { Role } from './role.js';

/**
 * Invitation entity
 * Cited from /docs/04-backend/organizations/README.md and /docs/03-database/03-identity-organizations-schema.md
 */

export interface InvitationProps {
  id: string;
  organizationId: string;
  email: string;
  role: Role;
  tokenHash: string;
  invitedByUserId: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  acceptedByUserId: string | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Invitation {
  private props: InvitationProps;

  constructor(props: InvitationProps) {
    this.props = { ...props };
  }

  static create(input: {
    id: string;
    organizationId: string;
    email: string;
    role: Role;
    tokenHash: string;
    invitedByUserId: string;
    expiresAt: Date;
    now?: Date;
  }): Invitation {
    const now = input.now ?? new Date();
    return new Invitation({
      id: input.id,
      organizationId: input.organizationId,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      tokenHash: input.tokenHash,
      invitedByUserId: input.invitedByUserId,
      expiresAt: input.expiresAt,
      acceptedAt: null,
      acceptedByUserId: null,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get organizationId(): string {
    return this.props.organizationId;
  }

  get email(): string {
    return this.props.email;
  }

  get role(): Role {
    return this.props.role;
  }

  get tokenHash(): string {
    return this.props.tokenHash;
  }

  get invitedByUserId(): string {
    return this.props.invitedByUserId;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get acceptedAt(): Date | null {
    return this.props.acceptedAt;
  }

  get acceptedByUserId(): string | null {
    return this.props.acceptedByUserId;
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  isValid(now = new Date()): boolean {
    if (this.props.acceptedAt !== null) {
      return false;
    }
    if (this.props.revokedAt !== null) {
      return false;
    }
    return this.props.expiresAt.getTime() > now.getTime();
  }

  accept(acceptedByUserId: string, now = new Date()): void {
    if (!this.isValid(now)) {
      throw new Error('Invitation is not valid for acceptance');
    }
    this.props.acceptedAt = now;
    this.props.acceptedByUserId = acceptedByUserId;
    this.props.updatedAt = now;
  }

  revoke(now = new Date()): void {
    if (this.props.revokedAt === null && this.props.acceptedAt === null) {
      this.props.revokedAt = now;
      this.props.updatedAt = now;
    }
  }

  toJSON(): InvitationProps {
    return { ...this.props };
  }
}
