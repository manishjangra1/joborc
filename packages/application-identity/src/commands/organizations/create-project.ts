import { generateUuidV7 } from '@joborc/domain-identity';
import { ProjectRepository, OutboxPort, Clock } from '../../ports/index.js';
import { CreateProjectDto, ProjectDto, IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

export class CreateProjectCommand {
  constructor(
    private readonly projectRepo: ProjectRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(organizationId: string, dto: CreateProjectDto): Promise<ProjectDto> {
    const projectId = generateUuidV7();
    const project = await this.projectRepo.create({
      id: projectId,
      organizationId,
      name: dto.name,
      slug: dto.slug ?? dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    });

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.PROJECT_CREATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: project.id,
      datacontenttype: 'application/json',
      data: { projectId: project.id, organizationId, name: project.name, slug: project.slug },
      joborc: { organizationId, projectId: project.id },
    });

    return {
      id: project.id,
      organizationId: project.organizationId,
      name: project.name,
      slug: project.slug,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }
}
