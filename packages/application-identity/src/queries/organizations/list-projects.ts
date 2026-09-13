import { ProjectRepository } from '../../ports/index.js';
import { ProjectDto } from '@joborc/contracts-identity';

export class ListProjectsQuery {
  constructor(private readonly projectRepo: ProjectRepository) { }

  async execute(organizationId: string): Promise<ProjectDto[]> {
    const projects = await this.projectRepo.listByOrg(organizationId);
    return projects.map((p) => ({
      id: p.id,
      organizationId: p.organizationId,
      name: p.name,
      slug: p.slug,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }));
  }
}
