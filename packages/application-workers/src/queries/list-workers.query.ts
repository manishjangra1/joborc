/**
 * @joborc/application-workers — ListWorkers Query
 * Strictly per /docs/04-backend/worker-runtime/api.md §12
 */

import { WorkerPresenceRepository } from '../ports/worker-presence-repository.port.js';
import { ListWorkersResponse, WorkerPresenceItem } from '../dto/worker-presence.dto.js';

export interface ListWorkersInput {
  organizationId: string;
  projectId: string;
}

export class ListWorkersQuery {
  constructor(private presenceRepo: WorkerPresenceRepository) { }

  async execute(input: ListWorkersInput): Promise<ListWorkersResponse> {
    const list = await this.presenceRepo.listByOrganizationProject(
      input.organizationId,
      input.projectId,
    );

    const workers: WorkerPresenceItem[] = list.map((p) => ({
      workerId: p.workerId,
      organizationId: p.organizationId,
      projectId: p.projectId,
      queues: [...p.queues],
      version: p.version,
      startedAt: p.startedAt.toISOString(),
      lastHeartbeatAt: p.lastHeartbeatAt.toISOString(),
      lastClaimAt: p.lastClaimAt.toISOString(),
      activeJobCount: p.activeJobCount,
    }));

    return { workers };
  }
}
