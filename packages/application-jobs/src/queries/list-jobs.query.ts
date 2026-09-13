/**
 * @joborc/application-jobs — ListJobs Query
 * Strictly per /docs/04-backend/queue-service/api.md §12.5, §22
 */

import { ValidationError } from '@joborc/domain-jobs';
import { JobListResponse, JobStatus } from '@joborc/contracts-jobs';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';
import { QueueRepository } from '../ports/queue-repository.port.js';

export interface ListJobsInput {
  organizationId: string;
  projectId: string;
  status?: JobStatus;
  queue?: string; // queue name
  jobType?: string;
  cursor?: string;
  limit?: number;
}

export class ListJobsQuery {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository
  ) { }

  async execute(input: ListJobsInput): Promise<JobListResponse> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    let queueId: string | undefined = undefined;
    if (input.queue) {
      const q = await this.queueRepo.getByName(tenant, input.queue);
      if (q) {
        queueId = q.id;
      } else {
        // Return empty page if queue does not exist
        return { data: [], nextCursor: null };
      }
    }

    let parsedCursor: { createdAt: Date; id: string } | null = null;
    if (input.cursor) {
      try {
        const decoded = Buffer.from(input.cursor, 'base64url').toString('utf8');
        const json = JSON.parse(decoded);
        if (!json.c || !json.i) {
          throw new Error('Invalid cursor structure');
        }
        parsedCursor = {
          createdAt: new Date(json.c),
          id: String(json.i),
        };
      } catch {
        throw new ValidationError('Invalid pagination cursor format', 'JOBORC-VALIDATION-CURSOR');
      }
    }

    const limit = Math.min(100, Math.max(1, input.limit ?? 50));

    const result = await this.jobRepo.list(tenant, {
      status: input.status,
      queueId,
      jobType: input.jobType,
      cursor: parsedCursor,
      limit,
    });

    // Cache queue names for response mapping
    const queueMap = new Map<string, string>();
    const data = await Promise.all(
      result.data.map(async (job) => {
        let queueName = queueMap.get(job.queueId);
        if (!queueName) {
          const q = await this.queueRepo.getById(tenant, job.queueId);
          queueName = q?.name ?? 'default';
          queueMap.set(job.queueId, queueName);
        }

        return {
          id: job.id,
          projectId: job.projectId,
          queue: queueName,
          queueId: job.queueId,
          jobType: job.jobType,
          status: job.status,
          priority: job.priority,
          runAt: job.runAt.toISOString(),
          attemptCount: job.attemptCount,
          maxAttempts: job.maxAttempts,
          payloadBytes: job.payloadBytes,
          version: job.version,
          createdAt: job.createdAt.toISOString(),
          updatedAt: job.updatedAt.toISOString(),
          startedAt: job.startedAt?.toISOString() ?? null,
          finishedAt: job.finishedAt?.toISOString() ?? null,
        };
      })
    );

    return {
      data,
      nextCursor: result.nextCursor,
    };
  }
}
