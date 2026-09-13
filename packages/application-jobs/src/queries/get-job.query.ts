/**
 * @joborc/application-jobs — GetJob Query
 * Strictly per /docs/04-backend/queue-service/api.md §12.6
 */

import { JobNotFoundError } from '@joborc/domain-jobs';
import { JobDto } from '@joborc/contracts-jobs';
import { BlobStorePort } from '@joborc/domain-storage';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';
import { QueueRepository } from '../ports/queue-repository.port.js';

export interface GetJobInput {
  organizationId: string;
  projectId: string;
  jobId: string;
}

export class GetJobQuery {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private blobStore?: BlobStorePort
  ) { }

  async execute(input: GetJobInput): Promise<JobDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.jobRepo.get(tenant, input.jobId);
    if (!existing) {
      throw new JobNotFoundError(input.jobId);
    }

    const queue = await this.queueRepo.getById(tenant, existing.queueId);

    let payload: unknown = undefined;
    if (existing.payloadStorage === 'inline') {
      payload = existing.payloadInline;
    } else if (existing.payloadStorage === 'object' && existing.payloadRef && this.blobStore) {
      const blob = await this.blobStore.get(existing.payloadRef);
      if (blob && blob.bytes) {
        const decoded = new TextDecoder().decode(blob.bytes);
        try {
          payload = JSON.parse(decoded);
        } catch {
          payload = decoded;
        }
      }
    }

    return {
      id: existing.id,
      projectId: existing.projectId,
      queue: queue?.name ?? 'default',
      queueId: existing.queueId,
      jobType: existing.jobType,
      status: existing.status,
      priority: existing.priority,
      runAt: existing.runAt.toISOString(),
      attemptCount: existing.attemptCount,
      maxAttempts: existing.maxAttempts,
      payload,
      payloadStorage: existing.payloadStorage,
      payloadBytes: existing.payloadBytes,
      payloadSha256: existing.payloadSha256,
      timeoutSeconds: existing.timeoutSeconds,
      lockedByWorkerId: existing.lockedByWorkerId,
      lockFencedAt: existing.lockFencedAt?.toISOString() ?? null,
      lastErrorCode: existing.lastErrorCode,
      lastErrorMessage: existing.lastErrorMessage,
      scheduledJobId: existing.scheduledJobId,
      traceparent: existing.traceparent,
      version: existing.version,
      createdAt: existing.createdAt.toISOString(),
      updatedAt: existing.updatedAt.toISOString(),
      startedAt: existing.startedAt?.toISOString() ?? null,
      finishedAt: existing.finishedAt?.toISOString() ?? null,
    };
  }
}
