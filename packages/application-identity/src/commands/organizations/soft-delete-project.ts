import { generateUuidV7 } from '@jobinn/domain-identity';
import { ProjectRepository, ApiKeyRepository, OutboxPort, Clock } from '../../ports/index.js';
import { IDENTITY_EVENT_TYPES } from '@jobinn/contracts-identity';

export class SoftDeleteProjectCommand {
  constructor(
    private readonly projectRepo: ProjectRepository,
    private readonly apiKeyRepo: ApiKeyRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) {}

  async execute(organizationId: string, projectId: string): Promise<void> {
    const project = await this.projectRepo.getActive(organizationId, projectId);
    if (!project) {
      const err = new Error(`Project not found: ${projectId}`);
      (err as unknown as { code: string }).code = 'JOBINN-ORG-PROJECT-NOT-FOUND';
      throw err;
    }

    const now = this.clock.now();
    await this.projectRepo.softDelete(organizationId, projectId);
    await this.apiKeyRepo.revokeAllForProject(organizationId, projectId, now);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.PROJECT_DELETED,
      specversion: '1.0',
      source: 'jobinn/identity',
      time: now.toISOString(),
      subject: projectId,
      datacontenttype: 'application/json',
      data: { projectId, organizationId },
      jobinn: { organizationId, projectId },
    });
  }
}
