import {
  CreateProjectCommand,
  UpdateProjectCommand,
  SoftDeleteProjectCommand,
  ListProjectsQuery,
  ProjectRepository,
  AuthorizePort,
} from '@joborc/application-identity';
import { CreateProjectDto, UpdateProjectDto, ProjectDto, Principal } from '@joborc/contracts-identity';

/**
 * ProjectsController — Thin controller for project CRUD.
 * Cited from /docs/04-backend/organizations/api.md §12.2.
 */
export class ProjectsController {
  constructor(
    private readonly createProjectCmd: CreateProjectCommand,
    private readonly updateProjectCmd: UpdateProjectCommand,
    private readonly deleteProjectCmd: SoftDeleteProjectCommand,
    private readonly listProjectsQuery: ListProjectsQuery,
    private readonly projectRepo: ProjectRepository,
    private readonly authz: AuthorizePort
  ) { }

  async create(orgId: string, body: CreateProjectDto, principal: Principal): Promise<ProjectDto> {
    await this.authz.requirePermission(principal, 'projects:manage', { organizationId: orgId });
    return this.createProjectCmd.execute(orgId, body);
  }

  async list(orgId: string, principal: Principal): Promise<ProjectDto[]> {
    await this.authz.requirePermission(principal, 'jobs:read', { organizationId: orgId });
    return this.listProjectsQuery.execute(orgId);
  }

  async get(projectId: string, principal: Principal): Promise<ProjectDto> {
    const project = await this.projectRepo.getActiveById(projectId);
    if (!project) {
      const err = new Error(`Project not found: ${projectId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-PROJECT-NOT-FOUND';
      throw err;
    }
    await this.authz.requirePermission(principal, 'jobs:read', { organizationId: project.organizationId });
    return {
      id: project.id,
      organizationId: project.organizationId,
      name: project.name,
      slug: project.slug,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }

  async update(projectId: string, body: UpdateProjectDto, principal: Principal): Promise<ProjectDto> {
    const project = await this.projectRepo.getActiveById(projectId);
    if (!project) {
      const err = new Error(`Project not found: ${projectId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-PROJECT-NOT-FOUND';
      throw err;
    }
    await this.authz.requirePermission(principal, 'projects:manage', { organizationId: project.organizationId });
    return this.updateProjectCmd.execute(project.organizationId, projectId, body);
  }

  async delete(projectId: string, principal: Principal): Promise<void> {
    const project = await this.projectRepo.getActiveById(projectId);
    if (!project) {
      const err = new Error(`Project not found: ${projectId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-PROJECT-NOT-FOUND';
      throw err;
    }
    await this.authz.requirePermission(principal, 'projects:manage', { organizationId: project.organizationId });
    return this.deleteProjectCmd.execute(project.organizationId, projectId);
  }
}
