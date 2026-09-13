import { generateUuidV7 } from '@joborc/domain-identity';
import { ProjectRepository, OutboxPort, Clock } from '../../ports/index.js';
import { UpdateProjectDto, ProjectDto, IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

export class UpdateProjectCommand {
  constructor(
    private readonly projectRepo: ProjectRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(organizationId: string, projectId: string, dto: UpdateProjectDto): Promise<ProjectDto> {
    const updated = await this.projectRepo.update(organizationId, projectId, {
      name: dto.name,
      slug: dto.slug,
    });

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.PROJECT_UPDATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: projectId,
      datacontenttype: 'application/json',
      data: { projectId, organizationId, name: updated.name, slug: updated.slug },
      joborc: { organizationId, projectId },
    });

    return {
      id: updated.id,
      organizationId: updated.organizationId,
      name: updated.name,
      slug: updated.slug,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }
}
