/**
 * @joborc/application-jobs — ReplayJob Use Case
 * Strictly per /docs/04-backend/queue-service/README.md §26.6 and /docs/04-backend/queue-service/api.md §12.8
 */

import {
  Job,
  JobNotFoundError,
} from '@joborc/domain-jobs';
import {
  JobDto,
  JOB_EVENT_TYPES,
  JobReplayedEvent,
} from '@joborc/contracts-jobs';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { DeadLetterRepository } from '../ports/dead-letter-repository.port.js';
import { UnitOfWorkFactory } from '../ports/unit-of-work.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';

export interface ReplayJobInput {
  organizationId: string;
  projectId: string;
  jobId: string;
  resetAttempts?: boolean;
  runAt?: Date;
}

export class ReplayJobUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private deadLetterRepo: DeadLetterRepository,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort
  ) { }

  async execute(input: ReplayJobInput): Promise<JobDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.jobRepo.get(tenant, input.jobId);
    if (!existing) {
      throw new JobNotFoundError(input.jobId);
    }

    const job = Job.reconstitute(existing);
    const now = this.clock.now();

    // Domain state transition
    job.replay(
      {
        resetAttempts: input.resetAttempts,
        runAt: input.runAt ?? now,
      },
      now
    );

    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      // 1. CAS update in jobs table
      const updated = await this.jobRepo.casUpdate(
        tenant,
        job.id,
        existing.version,
        {
          status: job.status,
          runAt: job.runAt,
          attemptCount: job.attemptCount,
          lockedByWorkerId: null,
          lockFencedAt: null,
          lastErrorCode: null,
          lastErrorMessage: null,
          finishedAt: null,
        },
        uow
      );

      // 2. Mark dead letter record as redriven if exists
      await this.deadLetterRepo.markRedriven(tenant, job.id, now, uow);

      // 3. Append outbox event
      const event: JobReplayedEvent = {
        id: this.idGenerator.generate(),
        type: JOB_EVENT_TYPES.JOB_REPLAYED,
        specversion: '1.0',
        source: 'joborc/queue-service',
        time: now.toISOString(),
        subject: updated.id,
        datacontenttype: 'application/json',
        data: {
          jobId: updated.id,
          fromStatus: existing.status,
          resetAttempts: input.resetAttempts ?? false,
          runAt: updated.runAt.toISOString(),
        },
        joborc: {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
        },
      };

      await uow.outbox.append(event);
      await uow.commit();

      const queue = await this.queueRepo.getById(tenant, updated.queueId);

      return {
        id: updated.id,
        projectId: updated.projectId,
        queue: queue?.name ?? 'default',
        queueId: updated.queueId,
        jobType: updated.jobType,
        status: updated.status,
        priority: updated.priority,
        runAt: updated.runAt.toISOString(),
        attemptCount: updated.attemptCount,
        maxAttempts: updated.maxAttempts,
        payloadStorage: updated.payloadStorage,
        payloadBytes: updated.payloadBytes,
        payloadSha256: updated.payloadSha256,
        timeoutSeconds: updated.timeoutSeconds,
        lockedByWorkerId: updated.lockedByWorkerId,
        lockFencedAt: updated.lockFencedAt?.toISOString() ?? null,
        lastErrorCode: updated.lastErrorCode,
        lastErrorMessage: updated.lastErrorMessage,
        scheduledJobId: updated.scheduledJobId,
        traceparent: updated.traceparent,
        version: updated.version,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        startedAt: updated.startedAt?.toISOString() ?? null,
        finishedAt: updated.finishedAt?.toISOString() ?? null,
      };
    } catch (err) {
      await uow.rollback();
      throw err;
    }
  }
}
