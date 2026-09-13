/**
 * @joborc/application-jobs — ListDeadLetters Query
 * Strictly per /docs/04-backend/queue-service/api.md §12.9
 */

import { ValidationError } from '@joborc/domain-jobs';
import { DeadLetterListResponse } from '@joborc/contracts-jobs';
import { DeadLetterRepository } from '../ports/dead-letter-repository.port.js';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';

export interface ListDeadLettersInput {
  organizationId: string;
  projectId: string;
  cursor?: string;
  limit?: number;
}

export class ListDeadLettersQuery {
  constructor(
    private deadLetterRepo: DeadLetterRepository,
    private jobRepo: JobRepository
  ) { }

  async execute(input: ListDeadLettersInput): Promise<DeadLetterListResponse> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    let parsedCursor: { deadLetteredAt: Date; id: string } | null = null;
    if (input.cursor) {
      try {
        const decoded = Buffer.from(input.cursor, 'base64url').toString('utf8');
        const json = JSON.parse(decoded);
        if (!json.c || !json.i) {
          throw new Error('Invalid cursor structure');
        }
        parsedCursor = {
          deadLetteredAt: new Date(json.c),
          id: String(json.i),
        };
      } catch {
        throw new ValidationError('Invalid pagination cursor format', 'JOBORC-VALIDATION-CURSOR');
      }
    }

    const limit = Math.min(100, Math.max(1, input.limit ?? 50));
    const result = await this.deadLetterRepo.list(tenant, parsedCursor, limit);

    const data = await Promise.all(
      result.data.map(async (dl) => {
        const job = await this.jobRepo.get(tenant, dl.jobId);
        return {
          id: dl.id,
          projectId: dl.projectId,
          jobId: dl.jobId,
          queueId: dl.queueId,
          reasonCode: dl.reasonCode,
          reasonDetail: dl.reasonDetail,
          lastAttemptId: dl.lastAttemptId,
          deadLetteredAt: dl.deadLetteredAt.toISOString(),
          redrivenAt: dl.redrivenAt?.toISOString() ?? null,
          createdAt: dl.createdAt.toISOString(),
          jobType: job?.jobType,
          status: job?.status,
          attemptCount: job?.attemptCount,
        };
      })
    );

    return {
      data,
      nextCursor: result.nextCursor,
    };
  }
}
