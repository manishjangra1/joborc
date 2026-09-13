/**
 * @joborc/application-jobs — CancelJob Use Case
 * Strictly per /docs/04-backend/queue-service/README.md §26.5 and /docs/04-backend/queue-service/api.md §12.7
 */

import {
  Job,
  JobNotFoundError,
} from '@joborc/domain-jobs';
import {
  JobDto,
  JOB_EVENT_TYPES,
  JobCancelledEvent,
} from '@joborc/contracts-jobs';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { QueuePort } from '../ports/queue-port.js';
import { UnitOfWorkFactory } from '../ports/unit-of-work.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';
import {
  type JobLifecycleObserver,
  notifyLifecycle,
} from '../ports/job-lifecycle-observer.port.js';

export interface CancelJobInput {
  organizationId: string;
  projectId: string;
  jobId: string;
}

export class CancelJobUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private queuePort: QueuePort,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort,
    private lifecycleObserver?: JobLifecycleObserver,
  ) { }

  async execute(input: CancelJobInput): Promise<JobDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.jobRepo.get(tenant, input.jobId);
    if (!existing) {
      throw new JobNotFoundError(input.jobId);
    }

    const job = Job.reconstitute(existing);
    const fromStatus = job.status;
    const now = this.clock.now();

    // Domain state transition
    job.cancel(now);

    // Remove from Redis hot index
    await this.queuePort.remove(tenant, existing.queueId, existing.id);

    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      const updated = await this.jobRepo.casUpdate(
        tenant,
        job.id,
        existing.version,
        {
          status: job.status,
          lockedByWorkerId: job.lockedByWorkerId,
          lockFencedAt: job.lockFencedAt,
          finishedAt: job.finishedAt,
        },
        uow
      );

      const event: JobCancelledEvent = {
        id: this.idGenerator.generate(),
        type: JOB_EVENT_TYPES.JOB_CANCELLED,
        specversion: '1.0',
        source: 'joborc/queue-service',
        time: now.toISOString(),
        subject: updated.id,
        datacontenttype: 'application/json',
        data: {
          jobId: updated.id,
          fromStatus,
          cancelledAt: now.toISOString(),
        },
        joborc: {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
        },
      };

      await uow.outbox.append(event);
      await uow.commit();

      await notifyLifecycle(this.lifecycleObserver, 'afterCancelled', {
        organizationId: tenant.organizationId,
        projectId: tenant.projectId,
        jobId: updated.id,
        queueId: updated.queueId,
        occurredAt: now,
        fromStatus,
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
