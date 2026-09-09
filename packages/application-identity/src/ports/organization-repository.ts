export interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateOrganizationInput {
  id: string;
  name: string;
  slug: string;
}

export interface OrganizationRepository {
  create(input: CreateOrganizationInput): Promise<OrganizationRecord>;
  getActive(id: string): Promise<OrganizationRecord | null>;
  getActiveBySlug(slug: string): Promise<OrganizationRecord | null>;
  update(input: { id: string; name?: string; slug?: string }): Promise<OrganizationRecord>;
  softDelete(id: string): Promise<void>;
  listForUser(userId: string): Promise<OrganizationRecord[]>;
}
