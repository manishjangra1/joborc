import type { Pool } from 'pg';
import {
  OrganizationRepository,
  OrganizationRecord,
  CreateOrganizationInput,
  MembershipRepository,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for OrganizationRepository
 * Table: identity.organizations joined with identity.memberships
 */
export class PostgresOrganizationRepository implements OrganizationRepository {
  constructor(private readonly pool: Pool) { }

  async create(input: CreateOrganizationInput): Promise<OrganizationRecord> {
    const existing = await this.getActiveBySlug(input.slug);
    if (existing) {
      const err = new Error(`Organization slug '${input.slug}' is already taken`);
      (err as unknown as { code: string }).code = 'JOBORC-ORGANIZATION-SLUG-TAKEN';
      throw err;
    }

    const query = `
      INSERT INTO identity.organizations (id, name, slug, created_at, updated_at, deleted_at)
      VALUES ($1, $2, $3, NOW(), NOW(), NULL)
      RETURNING id, name, slug, created_at, updated_at, deleted_at;
    `;
    const { rows } = await this.pool.query(query, [input.id, input.name.trim(), input.slug.trim().toLowerCase()]);
    return this.mapRow(rows[0]);
  }

  async getActive(id: string): Promise<OrganizationRecord | null> {
    const query = `
      SELECT id, name, slug, created_at, updated_at, deleted_at
      FROM identity.organizations
      WHERE id = $1 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [id]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async getActiveBySlug(slug: string): Promise<OrganizationRecord | null> {
    const query = `
      SELECT id, name, slug, created_at, updated_at, deleted_at
      FROM identity.organizations
      WHERE slug = $1 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [slug.trim().toLowerCase()]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async update(input: { id: string; name?: string; slug?: string }): Promise<OrganizationRecord> {
    const org = await this.getActive(input.id);
    if (!org) {
      const err = new Error(`Organization '${input.id}' not found`);
      (err as unknown as { code: string }).code = 'JOBORC-NOT-FOUND-ORG';
      throw err;
    }

    if (input.slug && input.slug !== org.slug) {
      const existing = await this.getActiveBySlug(input.slug);
      if (existing && existing.id !== input.id) {
        const err = new Error(`Organization slug '${input.slug}' is already taken`);
        (err as unknown as { code: string }).code = 'JOBORC-ORGANIZATION-SLUG-TAKEN';
        throw err;
      }
    }

    const name = input.name !== undefined ? input.name.trim() : org.name;
    const slug = input.slug !== undefined ? input.slug.trim().toLowerCase() : org.slug;

    const query = `
      UPDATE identity.organizations
      SET name = $1, slug = $2, updated_at = NOW()
      WHERE id = $3 AND deleted_at IS NULL
      RETURNING id, name, slug, created_at, updated_at, deleted_at;
    `;
    const { rows } = await this.pool.query(query, [name, slug, input.id]);
    return this.mapRow(rows[0]);
  }

  async softDelete(id: string): Promise<void> {
    const query = `
      UPDATE identity.organizations
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE id = $1;
    `;
    await this.pool.query(query, [id]);
  }

  async listForUser(userId: string): Promise<OrganizationRecord[]> {
    const query = `
      SELECT o.id, o.name, o.slug, o.created_at, o.updated_at, o.deleted_at
      FROM identity.organizations o
      INNER JOIN identity.memberships m ON m.organization_id = o.id
      WHERE m.user_id = $1 AND m.deleted_at IS NULL AND o.deleted_at IS NULL
      ORDER BY o.created_at ASC;
    `;
    const { rows } = await this.pool.query(query, [userId]);
    return rows.map((r: any) => this.mapRow(r));
  }

  private mapRow(row: any): OrganizationRecord {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
    };
  }
}

/**
 * In-memory fallback adapter for tests
 */
export class InMemoryOrganizationRepository implements OrganizationRepository {
  private orgs: Map<string, OrganizationRecord> = new Map();

  constructor(private readonly membershipRepo?: MembershipRepository) { }

  async create(input: CreateOrganizationInput): Promise<OrganizationRecord> {
    for (const o of this.orgs.values()) {
      if (o.deletedAt === null && o.slug.toLowerCase() === input.slug.toLowerCase()) {
        const err = new Error(`Organization slug '${input.slug}' is already taken`);
        (err as unknown as { code: string }).code = 'JOBORC-ORGANIZATION-SLUG-TAKEN';
        throw err;
      }
    }

    const now = new Date();
    const org: OrganizationRecord = {
      id: input.id,
      name: input.name,
      slug: input.slug,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.orgs.set(org.id, org);
    return { ...org };
  }

  async getActive(id: string): Promise<OrganizationRecord | null> {
    const o = this.orgs.get(id);
    if (o && o.deletedAt === null) {
      return { ...o };
    }
    return null;
  }

  async getActiveBySlug(slug: string): Promise<OrganizationRecord | null> {
    const s = slug.toLowerCase();
    for (const o of this.orgs.values()) {
      if (o.deletedAt === null && o.slug.toLowerCase() === s) {
        return { ...o };
      }
    }
    return null;
  }

  async update(input: { id: string; name?: string; slug?: string }): Promise<OrganizationRecord> {
    const stored = this.orgs.get(input.id);
    if (!stored || stored.deletedAt !== null) {
      const err = new Error(`Organization '${input.id}' not found`);
      (err as unknown as { code: string }).code = 'JOBORC-NOT-FOUND-ORG';
      throw err;
    }

    if (input.slug && input.slug !== stored.slug) {
      const existing = await this.getActiveBySlug(input.slug);
      if (existing && existing.id !== input.id) {
        const err = new Error(`Organization slug '${input.slug}' is already taken`);
        (err as unknown as { code: string }).code = 'JOBORC-ORGANIZATION-SLUG-TAKEN';
        throw err;
      }
    }

    stored.name = input.name ?? stored.name;
    stored.slug = input.slug ?? stored.slug;
    stored.updatedAt = new Date();
    return { ...stored };
  }

  async softDelete(id: string): Promise<void> {
    const o = this.orgs.get(id);
    if (o) {
      o.deletedAt = new Date();
      o.updatedAt = new Date();
    }
  }

  async listForUser(userId: string): Promise<OrganizationRecord[]> {
    if (!this.membershipRepo) return [];
    const memberships = await this.membershipRepo.listByUser(userId);
    const result: OrganizationRecord[] = [];
    for (const m of memberships) {
      const org = await this.getActive(m.organizationId);
      if (org) result.push(org);
    }
    return result;
  }

  clear(): void {
    this.orgs.clear();
  }
}
