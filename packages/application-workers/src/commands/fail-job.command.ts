/**
 * @joborc/application-workers — FailJob Worker Use Case
 * Strictly per /docs/04-backend/worker-runtime/README.md §5.7, §8.3, §34 and /docs/04-backend/worker-runtime/api.md §12
 */

import {
  LeaseToken,
  WorkerLeaseInvalidError,
  WorkerLeaseFenceError,
} from '@joborc/domain-workers';
import {
  Job,
  JobNotFoundError,
  LeaseFenceConflictError,
  RetryPolicyService,
} from '@joborc/domain-jobs';
import {
  JOB_EVENT_TYPES,
  JobFailedEvent,
  JobDeadLetteredEvent,
} from '@joborc/contracts-jobs';
import {
  JobRepository,
  QueueRepository,
  AttemptRepository,
  AttemptRecord,
  DeadLetterRepository,
  QueuePort,
  UnitOfWorkFactory,
  IdGeneratorPort,
  ClockPort,
  TenantRef,
  type JobLifecycleObserver,
  notifyLifecycle,
} from '@joborc/application-jobs';
import { ConcurrencyPort } from '../ports/concurrency-port.js';
import { WorkerPresenceRepository } from '../ports/worker-presence-repository.port.js';
import { FailJobRequest, FailJobResponse } from '../dto/fail.dto.js';

export interface FailJobWorkerInput {
  organizationId: string;
  projectId: string;
  request: FailJobRequest;
  leaseSecret: string;
}

export class FailJobWorkerUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private attemptRepo: AttemptRepository,
    private deadLetterRepo: DeadLetterRepository,
    private queuePort: QueuePort,
    private concurrencyPort: ConcurrencyPort,
    private presenceRepo: WorkerPresenceRepository,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort,
    private lifecycleObserver?: JobLifecycleObserver,
  ) { }

  async execute(input: FailJobWorkerInput): Promise<FailJobResponse> {
    const { organizationId, projectId, request, leaseSecret } = input;

    // 1. Verify and parse lease token
    const token = LeaseToken.parse(request.leaseToken, leaseSecret);

    // 2. Validate tenant scope
    if (token.claims.projectId !== projectId) {
      throw new WorkerLeaseInvalidError('Lease token project mismatch');
    }

    const tenant: TenantRef = { organizationId, projectId };

    // 3. Load job record
    const existing = await this.jobRepo.get(tenant, token.claims.jobId);
    if (!existing) {
      throw new JobNotFoundError(token.claims.jobId);
    }

    const job = Job.reconstitute(existing);
    const now = this.clock.now();
    const isExplicitNonRetryable = request.retryable === false;

    // 4. Delegate retry decision to Jobs RetryPolicyService (SoR)
    const policyResult = RetryPolicyService.evaluate(
      job.attemptCount,
      job.maxAttempts,
      now,
      isExplicitNonRetryable
    );

    // 5. Nack in QueuePort with fence check
    try {
      if (policyResult.shouldRetry && policyResult.nextRunAt) {
        await this.queuePort.nack(tenant, job.id, token.raw, {
          type: 'requeue',
          availableAt: policyResult.nextRunAt,
        });
      } else {
        await this.queuePort.nack(tenant, job.id, token.raw, {
          type: 'deadLetter',
          reasonCode: request.errorCode,
          detail: request.errorMessage,
        });
      }
    } catch (err: unknown) {
      if (err instanceof LeaseFenceConflictError) {
        throw new WorkerLeaseFenceError(err.message);
      }
      throw err;
    }

    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      const resultingStatus = policyResult.shouldRetry ? 'retrying' : 'failed';

      // 6. CAS update job status
      const updated = await this.jobRepo.casUpdate(
        tenant,
        job.id,
        existing.version,
        {
          status: resultingStatus,
          runAt: policyResult.nextRunAt ?? job.runAt,
          lockedByWorkerId: null,
          lockFencedAt: null,
          lastErrorCode: request.errorCode,
          lastErrorMessage: request.errorMessage,
          finishedAt: resultingStatus === 'failed' ? now : null,
        },
        uow
      );

      // 7. Finalize attempt
      const attempts = await this.attemptRepo.listForJob(tenant, job.id);
      const activeAttempt = attempts.find((a: AttemptRecord) => a.workerId === token.claims.workerId && a.status === 'running');
      if (activeAttempt) {
        await this.attemptRepo.finalize(
          tenant,
          activeAttempt.id,
          {
            status: 'failed',
            errorCode: request.errorCode,
            errorMessage: request.errorMessage,
            finishedAt: now,
          },
          uow
        );
      }

      // 8. Write to DeadLetter repository if terminal
      if (resultingStatus === 'failed') {
        await this.deadLetterRepo.insert(
          {
            id: this.idGenerator.generate(),
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
            jobId: job.id,
            queueId: job.queueId,
            reasonCode: request.errorCode,
            reasonDetail: request.errorMessage,
            lastAttemptId: activeAttempt?.id ?? null,
            deadLetteredAt: now,
            createdAt: now,
          },
          uow
        );

        const dlqEvent: JobDeadLetteredEvent = {
          id: this.idGenerator.generate(),
          type: JOB_EVENT_TYPES.JOB_DEAD_LETTERED,
          specversion: '1.0',
          source: 'joborc/worker-runtime',
          time: now.toISOString(),
          subject: updated.id,
          datacontenttype: 'application/json',
          data: {
            jobId: updated.id,
            queueId: updated.queueId,
            reasonCode: request.errorCode,
            lastErrorCode: request.errorCode,
            deadLetteredAt: now.toISOString(),
          },
          joborc: {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
          },
        };
        await uow.outbox.append(dlqEvent);
      } else {
        const failEvent: JobFailedEvent = {
          id: this.idGenerator.generate(),
          type: JOB_EVENT_TYPES.JOB_FAILED,
          specversion: '1.0',
          source: 'joborc/worker-runtime',
          time: now.toISOString(),
          subject: updated.id,
          datacontenttype: 'application/json',
          data: {
            jobId: updated.id,
            queueId: updated.queueId,
            attemptNumber: updated.attemptCount,
            retrying: true,
            nextRunAt: policyResult.nextRunAt?.toISOString() ?? null,
            errorCode: request.errorCode,
            errorMessage: request.errorMessage,
            terminal: false,
          },
          joborc: {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
          },
        };
        await uow.outbox.append(failEvent);
      }

      await uow.commit();

      const terminal = resultingStatus === 'failed';
      await notifyLifecycle(this.lifecycleObserver, 'afterFailed', {
        organizationId: tenant.organizationId,
        projectId: tenant.projectId,
        jobId: updated.id,
        queueId: updated.queueId,
        attemptId: activeAttempt?.id ?? null,
        attemptNumber: updated.attemptCount,
        occurredAt: now,
        terminal,
        retrying: !terminal,
        errorCode: request.errorCode ?? null,
        errorMessage: request.errorMessage ?? null,
      });

      if (terminal) {
        await notifyLifecycle(this.lifecycleObserver, 'afterDeadLettered', {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          jobId: updated.id,
          queueId: updated.queueId,
          attemptId: activeAttempt?.id ?? null,
          occurredAt: now,
          reasonCode: request.errorCode ?? policyResult.reason,
          errorCode: request.errorCode ?? null,
        });
      }

      // 9. Release concurrency slot
      await this.concurrencyPort.release(projectId, updated.queueId, 1);

      // 10. Update worker presence
      const presence = await this.presenceRepo.findByWorkerId(
        organizationId,
        projectId,
        token.claims.workerId,
      );
      if (presence) {
        presence.jobFinished();
        await this.presenceRepo.save(presence, 60);
      }

      return {
        id: updated.id,
        status: resultingStatus,
      };
    } catch (err) {
      await uow.rollback();
      throw err;
    }
  }
}
