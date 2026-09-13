/**
 * @joborc/application-jobs — FailJob Use Case
 * Strictly per /docs/04-backend/queue-service/README.md §5.7, §24 and /docs/04-backend/queue-service/events.md
 */

import {
  Job,
  JobNotFoundError,
  RetryPolicyService,
} from '@joborc/domain-jobs';
import {
  JobDto,
  JOB_EVENT_TYPES,
  JobFailedEvent,
  JobDeadLetteredEvent,
} from '@joborc/contracts-jobs';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { AttemptRepository } from '../ports/attempt-repository.port.js';
import { DeadLetterRepository } from '../ports/dead-letter-repository.port.js';
import { QueuePort } from '../ports/queue-port.js';
import { UnitOfWorkFactory } from '../ports/unit-of-work.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';
import {
  type JobLifecycleObserver,
  notifyLifecycle,
} from '../ports/job-lifecycle-observer.port.js';

export interface FailJobInput {
  organizationId: string;
  projectId: string;
  jobId: string;
  leaseToken: string;
  attemptId?: string;
  errorCode?: string;
  errorMessage?: string;
  isExplicitNonRetryable?: boolean;
}

export class FailJobUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private attemptRepo: AttemptRepository,
    private deadLetterRepo: DeadLetterRepository,
    private queuePort: QueuePort,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort,
    private lifecycleObserver?: JobLifecycleObserver,
  ) { }

  async execute(input: FailJobInput): Promise<JobDto> {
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

    // Pure domain retry policy evaluation
    const retryEvaluation = RetryPolicyService.evaluate(
      job.attemptCount,
      job.maxAttempts,
      now,
      input.isExplicitNonRetryable
    );

    if (retryEvaluation.shouldRetry && retryEvaluation.nextRunAt) {
      // 1. Release / requeue in Redis
      await this.queuePort.nack(tenant, input.jobId, input.leaseToken, {
        type: 'requeue',
        availableAt: retryEvaluation.nextRunAt,
      });

      // 2. Domain state transition
      job.failRetryable(
        retryEvaluation.nextRunAt,
        input.errorCode,
        input.errorMessage,
        now
      );

      const uow = await this.uowFactory.create();
      await uow.begin();

      try {
        const updated = await this.jobRepo.casUpdate(
          tenant,
          job.id,
          existing.version,
          {
            status: job.status,
            runAt: job.runAt,
            lockedByWorkerId: null,
            lockFencedAt: null,
            lastErrorCode: job.lastErrorCode,
            lastErrorMessage: job.lastErrorMessage,
          },
          uow
        );

        if (input.attemptId) {
          await this.attemptRepo.finalize(
            tenant,
            input.attemptId,
            {
              status: 'failed',
              errorCode: input.errorCode,
              errorMessage: input.errorMessage,
              finishedAt: now,
            },
            uow
          );
        }

        const failEvent: JobFailedEvent = {
          id: this.idGenerator.generate(),
          type: JOB_EVENT_TYPES.JOB_FAILED,
          specversion: '1.0',
          source: 'joborc/queue-service',
          time: now.toISOString(),
          subject: updated.id,
          datacontenttype: 'application/json',
          data: {
            jobId: updated.id,
            queueId: updated.queueId,
            attemptNumber: updated.attemptCount,
            retrying: true,
            nextRunAt: retryEvaluation.nextRunAt.toISOString(),
            errorCode: input.errorCode ?? null,
            errorMessage: input.errorMessage ?? null,
            terminal: false,
          },
          joborc: {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
          },
        };

        await uow.outbox.append(failEvent);
        await uow.commit();

        await notifyLifecycle(this.lifecycleObserver, 'afterFailed', {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          jobId: updated.id,
          queueId: updated.queueId,
          attemptId: input.attemptId ?? null,
          attemptNumber: updated.attemptCount,
          occurredAt: now,
          terminal: false,
          retrying: true,
          errorCode: input.errorCode ?? null,
          errorMessage: input.errorMessage ?? null,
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
    } else {
      // Terminal Failure -> DLQ
      await this.queuePort.nack(tenant, input.jobId, input.leaseToken, {
        type: 'deadLetter',
        reasonCode: retryEvaluation.reason,
        detail: input.errorMessage,
      });

      job.failTerminal(input.errorCode, input.errorMessage, now);

      const uow = await this.uowFactory.create();
      await uow.begin();

      try {
        const updated = await this.jobRepo.casUpdate(
          tenant,
          job.id,
          existing.version,
          {
            status: job.status,
            lockedByWorkerId: null,
            lockFencedAt: null,
            lastErrorCode: job.lastErrorCode,
            lastErrorMessage: job.lastErrorMessage,
            finishedAt: job.finishedAt,
          },
          uow
        );

        if (input.attemptId) {
          await this.attemptRepo.finalize(
            tenant,
            input.attemptId,
            {
              status: 'failed',
              errorCode: input.errorCode,
              errorMessage: input.errorMessage,
              finishedAt: now,
            },
            uow
          );
        }

        // Insert into dead_letter_jobs
        await this.deadLetterRepo.insert(
          {
            id: this.idGenerator.generate(),
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
            jobId: updated.id,
            queueId: updated.queueId,
            reasonCode: retryEvaluation.reason,
            reasonDetail: input.errorMessage ?? null,
            lastAttemptId: input.attemptId ?? null,
            deadLetteredAt: now,
            createdAt: now,
          },
          uow
        );

        const failEvent: JobFailedEvent = {
          id: this.idGenerator.generate(),
          type: JOB_EVENT_TYPES.JOB_FAILED,
          specversion: '1.0',
          source: 'joborc/queue-service',
          time: now.toISOString(),
          subject: updated.id,
          datacontenttype: 'application/json',
          data: {
            jobId: updated.id,
            queueId: updated.queueId,
            attemptNumber: updated.attemptCount,
            retrying: false,
            nextRunAt: null,
            errorCode: input.errorCode ?? null,
            errorMessage: input.errorMessage ?? null,
            terminal: true,
          },
          joborc: {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
          },
        };

        const dlqEvent: JobDeadLetteredEvent = {
          id: this.idGenerator.generate(),
          type: JOB_EVENT_TYPES.JOB_DEAD_LETTERED,
          specversion: '1.0',
          source: 'joborc/queue-service',
          time: now.toISOString(),
          subject: updated.id,
          datacontenttype: 'application/json',
          data: {
            jobId: updated.id,
            queueId: updated.queueId,
            reasonCode: retryEvaluation.reason,
            lastErrorCode: input.errorCode ?? null,
            deadLetteredAt: now.toISOString(),
          },
          joborc: {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
          },
        };

        await uow.outbox.append(failEvent);
        await uow.outbox.append(dlqEvent);
        await uow.commit();

        await notifyLifecycle(this.lifecycleObserver, 'afterFailed', {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          jobId: updated.id,
          queueId: updated.queueId,
          attemptId: input.attemptId ?? null,
          attemptNumber: updated.attemptCount,
          occurredAt: now,
          terminal: true,
          retrying: false,
          errorCode: input.errorCode ?? null,
          errorMessage: input.errorMessage ?? null,
        });

        await notifyLifecycle(this.lifecycleObserver, 'afterDeadLettered', {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          jobId: updated.id,
          queueId: updated.queueId,
          attemptId: input.attemptId ?? null,
          occurredAt: now,
          reasonCode: retryEvaluation.reason,
          errorCode: input.errorCode ?? null,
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
}
