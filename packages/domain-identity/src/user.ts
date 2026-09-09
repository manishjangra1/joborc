/**
 * User aggregate and email value validation
 * Cited from /docs/04-backend/auth/README.md and /docs/03-database/03-identity-organizations-schema.md
 */

export interface UserProps {
  id: string;
  email: string;
  passwordHash: string | null;
  name: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export class User {
  private props: UserProps;

  constructor(props: UserProps) {
    this.validateEmail(props.email);
    this.props = { ...props };
  }

  static create(input: { id: string; email: string; passwordHash: string | null; name?: string | null; now?: Date }): User {
    const now = input.now ?? new Date();
    return new User({
      id: input.id,
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      name: input.name ?? null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string | null {
    return this.props.passwordHash;
  }

  get name(): string | null {
    return this.props.name;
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

  updatePasswordHash(newHash: string, now = new Date()): void {
    if (!this.isActive) {
      throw new Error('Cannot update password for soft-deleted user');
    }
    this.props.passwordHash = newHash;
    this.props.updatedAt = now;
  }

  updateProfile(input: { name?: string | null }, now = new Date()): void {
    if (!this.isActive) {
      throw new Error('Cannot update profile for soft-deleted user');
    }
    if (input.name !== undefined) {
      this.props.name = input.name;
    }
    this.props.updatedAt = now;
  }

  softDelete(now = new Date()): void {
    this.props.deletedAt = now;
    this.props.updatedAt = now;
  }

  private validateEmail(email: string): void {
    if (!email || !email.includes('@') || email.length > 255) {
      throw new Error('Invalid email format');
    }
  }

  toJSON(): UserProps {
    return { ...this.props };
  }
}
