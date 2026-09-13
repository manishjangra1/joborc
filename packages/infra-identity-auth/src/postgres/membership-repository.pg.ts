import type { Pool } from 'pg';
import {
  MembershipRepository,
  MembershipRecord,
  AddMembershipInput,
  OrganizationRole,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for MembershipRepository
 * Table: identity.memberships joined with identity.users
 */
export class PostgresMembershipRepository implements MembershipRepository {
  constructor(private readonly pool: Pool) { }

  async add(input: AddMembershipInput): Promise<MembershipRecord> {
    const checkQuery = `
      SELECT id FROM identity.memberships
      WHERE organization_id = $1 AND user_id = $2 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows: existing } = await this.pool.query(checkQuery, [input.organizationId, input.userId]);
    if (existing.length > 0) {
      const err = new Error(`User '${input.userId}' is already a member of organization '${input.organizationId}'`);
      (err as unknown as { code: string }).code = 'JOBORC-MEMBER-ALREADY-EXISTS';
      throw err;
    }

    const query = `
      INSERT INTO identity.memberships (id, organization_id, user_id, role, created_at, updated_at, deleted_at)
      VALUES ($1, $2, $3, $4, NOW(), NOW(), NULL)
      RETURNING id, organization_id, user_id, role, created_at, updated_at, deleted_at;
    `;
    const { rows } = await this.pool.query(query, [input.id, input.organizationId, input.userId, input.role]);
    return this.mapRow(rows[0]);
  }

  async getActive(organizationId: string, userId: string): Promise<MembershipRecord | null> {
    const query = `
      SELECT m.id, m.organization_id, m.user_id, m.role, m.created_at, m.updated_at, m.deleted_at,
             u.email as user_email, u.name as user_name
      FROM identity.memberships m
      LEFT JOIN identity.users u ON u.id = m.user_id
      WHERE m.organization_id = $1 AND m.user_id = $2 AND m.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [organizationId, userId]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async listByOrg(organizationId: string): Promise<MembershipRecord[]> {
    const query = `
      SELECT m.id, m.organization_id, m.user_id, m.role, m.created_at, m.updated_at, m.deleted_at,
             u.email as user_email, u.name as user_name
      FROM identity.memberships m
      LEFT JOIN identity.users u ON u.id = m.user_id
      WHERE m.organization_id = $1 AND m.deleted_at IS NULL
      ORDER BY m.created_at ASC;
    `;
    const { rows } = await this.pool.query(query, [organizationId]);
    return rows.map((r: any) => this.mapRow(r));
  }

  async listByUser(userId: string): Promise<MembershipRecord[]> {
    const query = `
      SELECT m.id, m.organization_id, m.user_id, m.role, m.created_at, m.updated_at, m.deleted_at,
             u.email as user_email, u.name as user_name
      FROM identity.memberships m
      LEFT JOIN identity.users u ON u.id = m.user_id
      WHERE m.user_id = $1 AND m.deleted_at IS NULL
      ORDER BY m.created_at ASC;
    `;
    const { rows } = await this.pool.query(query, [userId]);
    return rows.map((r: any) => this.mapRow(r));
  }

  async changeRole(organizationId: string, userId: string, newRole: OrganizationRole): Promise<void> {
    const query = `
      UPDATE identity.memberships
      SET role = $1, updated_at = NOW()
      WHERE organization_id = $2 AND user_id = $3 AND deleted_at IS NULL;
    `;
    const res = await this.pool.query(query, [newRole, organizationId, userId]);
    if (res.rowCount === 0) {
      const err = new Error(`Membership not found for user '${userId}' in org '${organizationId}'`);
      (err as unknown as { code: string }).code = 'JOBORC-NOT-FOUND-MEMBERSHIP';
      throw err;
    }
  }

  async softDelete(organizationId: string, userId: string): Promise<void> {
    const query = `
      UPDATE identity.memberships
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE organization_id = $1 AND user_id = $2 AND deleted_at IS NULL;
    `;
    await this.pool.query(query, [organizationId, userId]);
  }

  async countActiveOwners(organizationId: string): Promise<number> {
    const query = `
      SELECT COUNT(*)::int AS cnt
      FROM identity.memberships
      WHERE organization_id = $1 AND role = 'owner' AND deleted_at IS NULL;
    `;
    const { rows } = await this.pool.query(query, [organizationId]);
    return rows[0]?.cnt ?? 0;
  }

  async softDeleteAllForOrg(organizationId: string): Promise<number> {
    const query = `
      UPDATE identity.memberships
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE organization_id = $1 AND deleted_at IS NULL;
    `;
    const res = await this.pool.query(query, [organizationId]);
    return res.rowCount ?? 0;
  }

  private mapRow(row: any): MembershipRecord {
    return {
      id: row.id,
      organizationId: row.organization_id,
      userId: row.user_id,
      role: row.role as OrganizationRole,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      userEmail: row.user_email,
      userName: row.user_name,
    };
  }
}

/**
 * In-memory fallback adapter for tests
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
        const err = new Error(`User '${input.userId}' is already a member of organization '${input.organizationId}'`);
        (err as unknown as { code: string }).code = 'JOBORC-MEMBER-ALREADY-EXISTS';
        throw err;
      }
    }

    const now = new Date();
    const mem: MembershipRecord = {
      id: input.id,
      organizationId: input.organizationId,
      userId: input.userId,
      role: input.role,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.memberships.set(mem.id, mem);
    return { ...mem };
  }

  async getActive(organizationId: string, userId: string): Promise<MembershipRecord | null> {
    for (const m of this.memberships.values()) {
      if (
        m.organizationId === organizationId &&
        m.userId === userId &&
        m.deletedAt === null
      ) {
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

  async changeRole(organizationId: string, userId: string, newRole: OrganizationRole): Promise<void> {
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.userId === userId && m.deletedAt === null) {
        m.role = newRole;
        m.updatedAt = new Date();
        return;
      }
    }
    const err = new Error(`Membership not found for user '${userId}' in org '${organizationId}'`);
    (err as unknown as { code: string }).code = 'JOBORC-NOT-FOUND-MEMBERSHIP';
    throw err;
  }

  async softDelete(organizationId: string, userId: string): Promise<void> {
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.userId === userId && m.deletedAt === null) {
        m.deletedAt = new Date();
        m.updatedAt = new Date();
        return;
      }
    }
  }

  async countActiveOwners(organizationId: string): Promise<number> {
    let count = 0;
    for (const m of this.memberships.values()) {
      if (
        m.organizationId === organizationId &&
        m.role === 'owner' &&
        m.deletedAt === null
      ) {
        count++;
      }
    }
    return count;
  }

  async softDeleteAllForOrg(organizationId: string): Promise<number> {
    let count = 0;
    const now = new Date();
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
