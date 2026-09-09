export interface ProjectRecord {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateProjectInput {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
}

export interface ProjectRepository {
  create(input: CreateProjectInput): Promise<ProjectRecord>;
  getActive(organizationId: string, projectId: string): Promise<ProjectRecord | null>;
  getActiveById(projectId: string): Promise<ProjectRecord | null>;
  listByOrg(organizationId: string): Promise<ProjectRecord[]>;
  update(organizationId: string, projectId: string, input: { name?: string; slug?: string }): Promise<ProjectRecord>;
  softDelete(organizationId: string, projectId: string): Promise<void>;
  countActive(organizationId: string): Promise<number>;
  softDeleteAllForOrg(organizationId: string): Promise<number>;
}
