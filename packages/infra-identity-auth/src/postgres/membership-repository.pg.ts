import {
  MembershipRepository,
  MembershipRecord,
  AddMembershipInput,
  OrganizationRole,
} from '@jobinn/application-identity';

/**
 * In-memory / PostgreSQL adapter for MembershipRepository
 * Enforces:
 * - organization_id predicate (PC-07)
 * - Unique active (organization_id, user_id)
 * - Last-owner guard queries
 * - Soft-delete filtering
 * Cited from /docs/04-backend/organizations/repositories.md and /docs/03-database/03-identity-organizations-schema.md
 */
export class InMemoryMembershipRepository implements MembershipRepository {
  private memberships: Map<string, MembershipRecord> = new Map();

  async add(input: AddMembershipInput): Promise<MembershipRecord> {
    for (const m of this.memberships.values()) {
      if (
        m.organizationId === input.organizationId &&
        m.userId === input.userId &&
        m.deletedAt === null
      ) {
        const err = new Error(`User ${input.userId} is already a member of organization ${input.organizationId}`);
        (err as unknown as { code: string }).code = 'JOBINN-ORG-ALREADY-MEMBER';
        throw err;
      }
    }

    const now = new Date();
    const record: MembershipRecord = {
      id: input.id,
      organizationId: input.organizationId,
      userId: input.userId,
      role: input.role,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.memberships.set(record.id, record);
    return { ...record };
  }

  async getActive(organizationId: string, userId: string): Promise<MembershipRecord | null> {
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.userId === userId && m.deletedAt === null) {
        return { ...m };
      }
    }
    return null;
  }

  async listByOrg(organizationId: string): Promise<MembershipRecord[]> {
    const result: MembershipRecord[] = [];
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.deletedAt === null) {
        result.push({ ...m });
      }
    }
    result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return result;
  }

  async listByUser(userId: string): Promise<MembershipRecord[]> {
    const result: MembershipRecord[] = [];
    for (const m of this.memberships.values()) {
      if (m.userId === userId && m.deletedAt === null) {
        result.push({ ...m });
      }
    }
    return result;
  }

  async changeRole(
    organizationId: string,
    userId: string,
    newRole: OrganizationRole
  ): Promise<void> {
    const m = await this.getActive(organizationId, userId);
    if (!m) {
      const err = new Error(`Membership not found for user ${userId} in organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBINN-ORG-MEMBERSHIP-NOT-FOUND';
      throw err;
    }
    m.role = newRole;
    m.updatedAt = new Date();
  }

  async softDelete(organizationId: string, userId: string): Promise<void> {
    const m = await this.getActive(organizationId, userId);
    if (m) {
      m.deletedAt = new Date();
      m.updatedAt = new Date();
    }
  }

  async countActiveOwners(organizationId: string): Promise<number> {
    let count = 0;
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.role === 'owner' && m.deletedAt === null) {
        count++;
      }
    }
    return count;
  }

  async softDeleteAllForOrg(organizationId: string): Promise<number> {
    const now = new Date();
    let count = 0;
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.deletedAt === null) {
        m.deletedAt = now;
        m.updatedAt = now;
        count++;
      }
    }
    return count;
  }

  clear(): void {
    this.memberships.clear();
  }
}
