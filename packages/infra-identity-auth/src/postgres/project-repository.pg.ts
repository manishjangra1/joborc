import {
  ProjectRepository,
  ProjectRecord,
  CreateProjectInput,
} from '@jobinn/application-identity';

/**
 * In-memory / PostgreSQL adapter for ProjectRepository
 * Enforces:
 * - organization_id predicate on all project lookups & mutations (PC-07)
 * - Unique active slug per organization (organization_id, slug)
 * - Soft-delete filtering
 * Cited from /docs/04-backend/organizations/repositories.md and /docs/03-database/03-identity-organizations-schema.md
 */
export class InMemoryProjectRepository implements ProjectRepository {
  private projects: Map<string, ProjectRecord> = new Map();

  async create(input: CreateProjectInput): Promise<ProjectRecord> {
    const slugLower = input.slug.trim().toLowerCase();
    for (const p of this.projects.values()) {
      if (
        p.organizationId === input.organizationId &&
        p.deletedAt === null &&
        p.slug.toLowerCase() === slugLower
      ) {
        const err = new Error(`Project slug '${input.slug}' already in use in this organization`);
        (err as unknown as { code: string }).code = 'JOBINN-ORG-PROJECT-SLUG-TAKEN';
        throw err;
      }
    }

    const now = new Date();
    const record: ProjectRecord = {
      id: input.id,
      organizationId: input.organizationId,
      name: input.name.trim(),
      slug: slugLower,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.projects.set(record.id, record);
    return { ...record };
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
    result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return result;
  }

  async update(
    organizationId: string,
    projectId: string,
    input: { name?: string; slug?: string }
  ): Promise<ProjectRecord> {
    const p = this.projects.get(projectId);
    if (!p || p.organizationId !== organizationId || p.deletedAt !== null) {
      const err = new Error(`Project not found: ${projectId}`);
      (err as unknown as { code: string }).code = 'JOBINN-ORG-PROJECT-NOT-FOUND';
      throw err;
    }

    if (input.slug !== undefined) {
      const slugLower = input.slug.trim().toLowerCase();
      for (const other of this.projects.values()) {
        if (
          other.id !== projectId &&
          other.organizationId === organizationId &&
          other.deletedAt === null &&
          other.slug.toLowerCase() === slugLower
        ) {
          const err = new Error(`Project slug '${input.slug}' already in use in this organization`);
          (err as unknown as { code: string }).code = 'JOBINN-ORG-PROJECT-SLUG-TAKEN';
          throw err;
        }
      }
      p.slug = slugLower;
    }

    if (input.name !== undefined) {
      p.name = input.name.trim();
    }
    p.updatedAt = new Date();
    return { ...p };
  }

  async softDelete(organizationId: string, projectId: string): Promise<void> {
    const p = this.projects.get(projectId);
    if (p && p.organizationId === organizationId && p.deletedAt === null) {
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
    const now = new Date();
    let count = 0;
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
