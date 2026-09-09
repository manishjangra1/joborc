import {
  OrganizationRepository,
  OrganizationRecord,
  CreateOrganizationInput,
  MembershipRepository,
} from '@jobinn/application-identity';

/**
 * In-memory / PostgreSQL adapter for OrganizationRepository
 * Enforces:
 * - Unique active slug (citext)
 * - Soft-delete filtering (deleted_at IS NULL)
 * Cited from /docs/04-backend/organizations/repositories.md and /docs/03-database/03-identity-organizations-schema.md
 */
export class InMemoryOrganizationRepository implements OrganizationRepository {
  private orgs: Map<string, OrganizationRecord> = new Map();
  private membershipRepo?: MembershipRepository;

  constructor(membershipRepo?: MembershipRepository) {
    this.membershipRepo = membershipRepo;
  }

  setMembershipRepository(membershipRepo: MembershipRepository): void {
    this.membershipRepo = membershipRepo;
  }

  async create(input: CreateOrganizationInput): Promise<OrganizationRecord> {
    const slugLower = input.slug.trim().toLowerCase();
    for (const org of this.orgs.values()) {
      if (org.deletedAt === null && org.slug.toLowerCase() === slugLower) {
        const err = new Error(`Organization slug '${input.slug}' already in use`);
        (err as unknown as { code: string }).code = 'JOBINN-ORG-SLUG-TAKEN';
        throw err;
      }
    }

    const now = new Date();
    const record: OrganizationRecord = {
      id: input.id,
      name: input.name.trim(),
      slug: slugLower,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.orgs.set(record.id, record);
    return { ...record };
  }

  async getActive(id: string): Promise<OrganizationRecord | null> {
    const org = this.orgs.get(id);
    if (org && org.deletedAt === null) {
      return { ...org };
    }
    return null;
  }

  async getActiveBySlug(slug: string): Promise<OrganizationRecord | null> {
    const slugLower = slug.trim().toLowerCase();
    for (const org of this.orgs.values()) {
      if (org.deletedAt === null && org.slug.toLowerCase() === slugLower) {
        return { ...org };
      }
    }
    return null;
  }

  async update(input: { id: string; name?: string; slug?: string }): Promise<OrganizationRecord> {
    const org = this.orgs.get(input.id);
    if (!org || org.deletedAt !== null) {
      const err = new Error(`Organization not found: ${input.id}`);
      (err as unknown as { code: string }).code = 'JOBINN-ORG-NOT-FOUND';
      throw err;
    }

    if (input.slug !== undefined) {
      const slugLower = input.slug.trim().toLowerCase();
      for (const other of this.orgs.values()) {
        if (other.id !== input.id && other.deletedAt === null && other.slug.toLowerCase() === slugLower) {
          const err = new Error(`Organization slug '${input.slug}' already in use`);
          (err as unknown as { code: string }).code = 'JOBINN-ORG-SLUG-TAKEN';
          throw err;
        }
      }
      org.slug = slugLower;
    }

    if (input.name !== undefined) {
      org.name = input.name.trim();
    }
    org.updatedAt = new Date();
    return { ...org };
  }

  async softDelete(id: string): Promise<void> {
    const org = this.orgs.get(id);
    if (org) {
      org.deletedAt = new Date();
      org.updatedAt = new Date();
    }
  }

  async listForUser(userId: string): Promise<OrganizationRecord[]> {
    if (!this.membershipRepo) {
      return [];
    }
    const memberships = await this.membershipRepo.listByUser(userId);
    const orgIds = new Set(memberships.map((m) => m.organizationId));
    const result: OrganizationRecord[] = [];
    for (const id of orgIds) {
      const org = await this.getActive(id);
      if (org) {
        result.push(org);
      }
    }
    return result;
  }

  clear(): void {
    this.orgs.clear();
  }
}
