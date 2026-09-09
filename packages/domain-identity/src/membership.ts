import { Role } from './role.js';

/**
 * Membership aggregate
 * Cited from /docs/04-backend/organizations/README.md and /docs/03-database/03-identity-organizations-schema.md
 */

export interface MembershipProps {
  id: string;
  organizationId: string;
  userId: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export class Membership {
  private props: MembershipProps;

  constructor(props: MembershipProps) {
    this.props = { ...props };
  }

  static create(input: { id: string; organizationId: string; userId: string; role: Role; now?: Date }): Membership {
    const now = input.now ?? new Date();
    return new Membership({
      id: input.id,
      organizationId: input.organizationId,
      userId: input.userId,
      role: input.role,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get organizationId(): string {
    return this.props.organizationId;
  }

  get userId(): string {
    return this.props.userId;
  }

  get role(): Role {
    return this.props.role;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  get deletedAt(): Date | null {
    return this.props.deletedAt;
  }

  get isActive(): boolean {
    return this.props.deletedAt === null;
  }

  changeRole(newRole: Role, now = new Date()): void {
    if (!this.isActive) {
      throw new Error('Cannot change role on soft-deleted membership');
    }
    this.props.role = newRole;
    this.props.updatedAt = now;
  }

  softDelete(now = new Date()): void {
    this.props.deletedAt = now;
    this.props.updatedAt = now;
  }

  toJSON(): MembershipProps {
    return { ...this.props };
  }
}
