/**
 * @joborc/application-jobs — CompleteJob Use Case
 * Strictly per /docs/04-backend/queue-service/README.md §5.7 and /docs/04-backend/queue-service/events.md
 */

import {
  Job,
  JobNotFoundError,
} from '@joborc/domain-jobs';
import {
  JobDto,
  JOB_EVENT_TYPES,
  JobSucceededEvent,
} from '@joborc/contracts-jobs';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { AttemptRepository } from '../ports/attempt-repository.port.js';
import { QueuePort } from '../ports/queue-port.js';
import { UnitOfWorkFactory } from '../ports/unit-of-work.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';
import {
  type JobLifecycleObserver,
  notifyLifecycle,
} from '../ports/job-lifecycle-observer.port.js';

export interface CompleteJobInput {
  organizationId: string;
  projectId: string;
  jobId: string;
  leaseToken: string;
  attemptId?: string;
  finishedAt?: Date;
}

export class CompleteJobUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private attemptRepo: AttemptRepository,
    private queuePort: QueuePort,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort,
    private lifecycleObserver?: JobLifecycleObserver,
  ) { }

  async execute(input: CompleteJobInput): Promise<JobDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    // 1. Validate and release Redis lease with fence check
    await this.queuePort.ack(tenant, input.jobId, input.leaseToken);

    const existing = await this.jobRepo.get(tenant, input.jobId);
    if (!existing) {
      throw new JobNotFoundError(input.jobId);
    }

    const job = Job.reconstitute(existing);
    const finishedAt = input.finishedAt ?? this.clock.now();

    // Domain state transition
    job.complete(finishedAt);

    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      // 2. CAS update in Postgres
      const updated = await this.jobRepo.casUpdate(
        tenant,
        job.id,
        existing.version,
        {
          status: job.status,
          lockedByWorkerId: null,
          lockFencedAt: null,
          finishedAt: job.finishedAt,
        },
        uow
      );

      // 3. Finalize attempt if attemptId provided
      if (input.attemptId) {
        await this.attemptRepo.finalize(
          tenant,
          input.attemptId,
          {
            status: 'succeeded',
            finishedAt,
          },
          uow
        );
      }

      // 4. Append outbox event
      const event: JobSucceededEvent = {
        id: this.idGenerator.generate(),
        type: JOB_EVENT_TYPES.JOB_SUCCEEDED,
        specversion: '1.0',
        source: 'joborc/queue-service',
        time: finishedAt.toISOString(),
        subject: updated.id,
        datacontenttype: 'application/json',
        data: {
          jobId: updated.id,
          queueId: updated.queueId,
          attemptNumber: updated.attemptCount,
          finishedAt: finishedAt.toISOString(),
          durationMs: existing.startedAt ? finishedAt.getTime() - existing.startedAt.getTime() : null,
        },
        joborc: {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
        },
      };

      await uow.outbox.append(event);
      await uow.commit();

      const durationMs = existing.startedAt
        ? finishedAt.getTime() - existing.startedAt.getTime()
        : null;

      await notifyLifecycle(this.lifecycleObserver, 'afterCompleted', {
        organizationId: tenant.organizationId,
        projectId: tenant.projectId,
        jobId: updated.id,
        queueId: updated.queueId,
        attemptId: input.attemptId ?? null,
        attemptNumber: updated.attemptCount,
        occurredAt: finishedAt,
        durationMs,
      });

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
