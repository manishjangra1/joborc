import type { Pool } from 'pg';
import { ProjectRepository, ProjectRecord, CreateProjectInput } from '@joborc/application-identity';

/**
 * PostgreSQL adapter for ProjectRepository
 * Table: identity.projects
 */
export class PostgresProjectRepository implements ProjectRepository {
  constructor(private readonly pool: Pool) { }

  async create(input: CreateProjectInput): Promise<ProjectRecord> {
    const checkQuery = `
      SELECT id FROM identity.projects
      WHERE organization_id = $1 AND slug = $2 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows: existing } = await this.pool.query(checkQuery, [input.organizationId, input.slug.trim().toLowerCase()]);
    if (existing.length > 0) {
      const err = new Error(`Project with slug '${input.slug}' already exists in this organization`);
      (err as unknown as { code: string }).code = 'JOBORC-PROJECT-SLUG-TAKEN';
      throw err;
    }

    const query = `
      INSERT INTO identity.projects (id, organization_id, name, slug, created_at, updated_at, deleted_at)
      VALUES ($1, $2, $3, $4, NOW(), NOW(), NULL)
      RETURNING id, organization_id, name, slug, created_at, updated_at, deleted_at;
    `;
    const { rows } = await this.pool.query(query, [
      input.id,
      input.organizationId,
      input.name.trim(),
      input.slug.trim().toLowerCase(),
    ]);
    return this.mapRow(rows[0]);
  }

  async getActive(organizationId: string, projectId: string): Promise<ProjectRecord | null> {
    const query = `
      SELECT id, organization_id, name, slug, created_at, updated_at, deleted_at
      FROM identity.projects
      WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [projectId, organizationId]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async getActiveById(projectId: string): Promise<ProjectRecord | null> {
    const query = `
      SELECT id, organization_id, name, slug, created_at, updated_at, deleted_at
      FROM identity.projects
      WHERE id = $1 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [projectId]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async listByOrg(organizationId: string): Promise<ProjectRecord[]> {
    const query = `
      SELECT id, organization_id, name, slug, created_at, updated_at, deleted_at
      FROM identity.projects
      WHERE organization_id = $1 AND deleted_at IS NULL
      ORDER BY created_at ASC;
    `;
    const { rows } = await this.pool.query(query, [organizationId]);
    return rows.map((r: any) => this.mapRow(r));
  }

  async update(
    organizationId: string,
    projectId: string,
    input: { name?: string; slug?: string }
  ): Promise<ProjectRecord> {
    const proj = await this.getActive(organizationId, projectId);
    if (!proj) {
      const err = new Error(`Project '${projectId}' not found`);
      (err as unknown as { code: string }).code = 'JOBORC-NOT-FOUND-PROJECT';
      throw err;
    }

    if (input.slug && input.slug.toLowerCase() !== proj.slug.toLowerCase()) {
      const checkQuery = `
        SELECT id FROM identity.projects
        WHERE organization_id = $1 AND slug = $2 AND id != $3 AND deleted_at IS NULL
        LIMIT 1;
      `;
      const { rows: existing } = await this.pool.query(checkQuery, [organizationId, input.slug.trim().toLowerCase(), projectId]);
      if (existing.length > 0) {
        const err = new Error(`Project with slug '${input.slug}' already exists in this organization`);
        (err as unknown as { code: string }).code = 'JOBORC-PROJECT-SLUG-TAKEN';
        throw err;
      }
    }

    const name = input.name !== undefined ? input.name.trim() : proj.name;
    const slug = input.slug !== undefined ? input.slug.trim().toLowerCase() : proj.slug;

    const query = `
      UPDATE identity.projects
      SET name = $1, slug = $2, updated_at = NOW()
      WHERE id = $3 AND organization_id = $4 AND deleted_at IS NULL
      RETURNING id, organization_id, name, slug, created_at, updated_at, deleted_at;
    `;
    const { rows } = await this.pool.query(query, [name, slug, projectId, organizationId]);
    return this.mapRow(rows[0]);
  }

  async softDelete(organizationId: string, projectId: string): Promise<void> {
    const query = `
      UPDATE identity.projects
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE id = $1 AND organization_id = $2;
    `;
    await this.pool.query(query, [projectId, organizationId]);
  }

  async countActive(organizationId: string): Promise<number> {
    const query = `
      SELECT COUNT(*)::int AS cnt
      FROM identity.projects
      WHERE organization_id = $1 AND deleted_at IS NULL;
    `;
    const { rows } = await this.pool.query(query, [organizationId]);
    return rows[0]?.cnt ?? 0;
  }

  async softDeleteAllForOrg(organizationId: string): Promise<number> {
    const query = `
      UPDATE identity.projects
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE organization_id = $1 AND deleted_at IS NULL;
    `;
    const res = await this.pool.query(query, [organizationId]);
    return res.rowCount ?? 0;
  }

  private mapRow(row: any): ProjectRecord {
    return {
      id: row.id,
      organizationId: row.organization_id,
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
export class InMemoryProjectRepository implements ProjectRepository {
  private projects: Map<string, ProjectRecord> = new Map();

  async create(input: CreateProjectInput): Promise<ProjectRecord> {
    for (const p of this.projects.values()) {
      if (
        p.organizationId === input.organizationId &&
        p.deletedAt === null &&
        p.slug.toLowerCase() === input.slug.toLowerCase()
      ) {
        const err = new Error(`Project with slug '${input.slug}' already exists in this organization`);
        (err as unknown as { code: string }).code = 'JOBORC-PROJECT-SLUG-TAKEN';
        throw err;
      }
    }

    const now = new Date();
    const proj: ProjectRecord = {
      id: input.id,
      organizationId: input.organizationId,
      name: input.name,
      slug: input.slug,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.projects.set(proj.id, proj);
    return { ...proj };
  }

  async getActive(organizationId: string, projectId: string): Promise<ProjectRecord | null> {
    const p = this.projects.get(projectId);
    if (p && p.organizationId === organizationId && p.deletedAt === null) {
      return { ...p };
    }
    return null;
  }

  async getActiveById(projectId: string): Promise<ProjectRecord | null> {
    const p = this.projects.get(projectId);
    if (p && p.deletedAt === null) {
      return { ...p };
    }
    return null;
  }

  async listByOrg(organizationId: string): Promise<ProjectRecord[]> {
    const result: ProjectRecord[] = [];
    for (const p of this.projects.values()) {
      if (p.organizationId === organizationId && p.deletedAt === null) {
        result.push({ ...p });
      }
    }
    return result;
  }

  async update(
    organizationId: string,
    projectId: string,
    input: { name?: string; slug?: string }
  ): Promise<ProjectRecord> {
    const stored = this.projects.get(projectId);
    if (!stored || stored.organizationId !== organizationId || stored.deletedAt !== null) {
      const err = new Error(`Project '${projectId}' not found`);
      (err as unknown as { code: string }).code = 'JOBORC-NOT-FOUND-PROJECT';
      throw err;
    }

    if (input.slug && input.slug.toLowerCase() !== stored.slug.toLowerCase()) {
      for (const p of this.projects.values()) {
        if (
          p.organizationId === organizationId &&
          p.id !== projectId &&
          p.deletedAt === null &&
          p.slug.toLowerCase() === input.slug.toLowerCase()
        ) {
          const err = new Error(`Project with slug '${input.slug}' already exists in this organization`);
          (err as unknown as { code: string }).code = 'JOBORC-PROJECT-SLUG-TAKEN';
          throw err;
        }
      }
    }

    stored.name = input.name ?? stored.name;
    stored.slug = input.slug ?? stored.slug;
    stored.updatedAt = new Date();
    return { ...stored };
  }

  async softDelete(organizationId: string, projectId: string): Promise<void> {
    const p = this.projects.get(projectId);
    if (p && p.organizationId === organizationId) {
      p.deletedAt = new Date();
      p.updatedAt = new Date();
    }
  }

  async countActive(organizationId: string): Promise<number> {
    let count = 0;
    for (const p of this.projects.values()) {
      if (p.organizationId === organizationId && p.deletedAt === null) {
        count++;
      }
    }
    return count;
  }

  async softDeleteAllForOrg(organizationId: string): Promise<number> {
    let count = 0;
    const now = new Date();
    for (const p of this.projects.values()) {
      if (p.organizationId === organizationId && p.deletedAt === null) {
        p.deletedAt = now;
        p.updatedAt = now;
        count++;
      }
    }
    return count;
  }

  clear(): void {
    this.projects.clear();
  }
}
