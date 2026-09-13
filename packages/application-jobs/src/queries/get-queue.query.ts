/**
 * @joborc/application-jobs — GetQueue Query
 * Strictly per /docs/04-backend/queue-service/api.md §12.3
 */

import { QueueNotFoundError } from '@joborc/domain-jobs';
import { QueueDto } from '@joborc/contracts-jobs';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { TenantRef } from '../ports/job-repository.port.js';

export interface GetQueueInput {
  organizationId: string;
  projectId: string;
  name: string;
}

export class GetQueueQuery {
  constructor(private queueRepo: QueueRepository) { }

  async execute(input: GetQueueInput): Promise<QueueDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.queueRepo.getByName(tenant, input.name);
    if (!existing) {
      throw new QueueNotFoundError(input.name);
    }

    return {
      id: existing.id,
      projectId: existing.projectId,
      name: existing.name,
      description: existing.description,
      concurrencyLimit: existing.concurrencyLimit,
      defaultPriority: existing.defaultPriority,
      visibilityTimeoutSeconds: existing.visibilityTimeoutSeconds,
      rateLimitPerSecond: existing.rateLimitPerSecond,
      isPaused: existing.isPaused,
      createdAt: existing.createdAt.toISOString(),
      updatedAt: existing.updatedAt.toISOString(),
    };
  }
}
