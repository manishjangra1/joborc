/**
 * @joborc/application-jobs — ListQueues Query
 * Strictly per /docs/04-backend/queue-service/api.md §12.2
 */

import { QueueListResponse } from '@joborc/contracts-jobs';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { TenantRef } from '../ports/job-repository.port.js';

export interface ListQueuesInput {
  organizationId: string;
  projectId: string;
  cursor?: string;
  limit?: number;
}

export class ListQueuesQuery {
  constructor(private queueRepo: QueueRepository) { }

  async execute(input: ListQueuesInput): Promise<QueueListResponse> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const limit = Math.min(100, Math.max(1, input.limit ?? 50));
    const result = await this.queueRepo.list(tenant, input.cursor, limit);

    return {
      data: result.data.map((q) => ({
        id: q.id,
        projectId: q.projectId,
        name: q.name,
        description: q.description,
        concurrencyLimit: q.concurrencyLimit,
        defaultPriority: q.defaultPriority,
        visibilityTimeoutSeconds: q.visibilityTimeoutSeconds,
        rateLimitPerSecond: q.rateLimitPerSecond,
        isPaused: q.isPaused,
        createdAt: q.createdAt.toISOString(),
        updatedAt: q.updatedAt.toISOString(),
      })),
      nextCursor: result.nextCursor,
    };
  }
}
