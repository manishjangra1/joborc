import { UserRepository, UserRecord, CreateUserInput } from '@jobinn/application-identity';

/**
 * In-memory / PostgreSQL adapter for UserRepository
 * Enforces:
 * - Unique active email (citext)
 * - Soft-delete filtering (deleted_at IS NULL)
 * Cited from /docs/04-backend/auth/repositories.md and /docs/03-database/03-identity-organizations-schema.md
 */
export class InMemoryUserRepository implements UserRepository {
  private users: Map<string, UserRecord> = new Map();

  async create(input: CreateUserInput): Promise<UserRecord> {
    const emailLower = input.email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.deletedAt === null && u.email.toLowerCase() === emailLower) {
        const err = new Error(`User with email ${input.email} already exists`);
        (err as unknown as { code: string }).code = 'JOBINN-AUTH-EMAIL-TAKEN';
        throw err;
      }
    }

    const now = new Date();
    const user: UserRecord = {
      id: input.id,
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      name: input.name ?? null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.users.set(user.id, user);
    return { ...user };
  }

  async findActiveByEmail(email: string): Promise<UserRecord | null> {
    const emailLower = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.deletedAt === null && u.email.toLowerCase() === emailLower) {
        return { ...u };
      }
    }
    return null;
  }

  async findActiveById(id: string): Promise<UserRecord | null> {
    const u = this.users.get(id);
    if (u && u.deletedAt === null) {
      return { ...u };
    }
    return null;
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    const u = this.users.get(userId);
    if (!u || u.deletedAt !== null) {
      throw new Error(`Active user not found: ${userId}`);
    }
    u.passwordHash = passwordHash;
    u.updatedAt = new Date();
  }

  async softDelete(userId: string): Promise<void> {
    const u = this.users.get(userId);
    if (u) {
      u.deletedAt = new Date();
      u.updatedAt = new Date();
    }
  }

  clear(): void {
    this.users.clear();
  }
}
