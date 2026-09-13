/**
 * @joborc/application-workers — CompleteJob Worker Use Case
 * Strictly per /docs/04-backend/worker-runtime/README.md §5.6, §8.3, §29 and /docs/04-backend/worker-runtime/api.md §12, §21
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
} from '@joborc/domain-jobs';
import {
  JOB_EVENT_TYPES,
  JobSucceededEvent,
} from '@joborc/contracts-jobs';
import {
  JobRepository,
  QueueRepository,
  AttemptRepository,
  AttemptRecord,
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
import { CompleteJobRequest, CompleteJobResponse } from '../dto/complete.dto.js';

export interface CompleteJobWorkerInput {
  organizationId: string;
  projectId: string;
  request: CompleteJobRequest;
  leaseSecret: string;
}

export class CompleteJobWorkerUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private attemptRepo: AttemptRepository,
    private queuePort: QueuePort,
    private concurrencyPort: ConcurrencyPort,
    private presenceRepo: WorkerPresenceRepository,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort,
    private lifecycleObserver?: JobLifecycleObserver,
  ) { }

  async execute(input: CompleteJobWorkerInput): Promise<CompleteJobResponse> {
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

    // 4. Idempotent success check (ADR-WR-API §21)
    if (existing.status === 'succeeded') {
      return {
        id: existing.id,
        status: 'succeeded',
      };
    }

    // 5. Release Redis lease with fence validation
    try {
      await this.queuePort.ack(tenant, token.claims.jobId, token.raw);
    } catch (err: unknown) {
      if (err instanceof LeaseFenceConflictError) {
        throw new WorkerLeaseFenceError(err.message);
      }
      throw err;
    }

    const job = Job.reconstitute(existing);
    const finishedAt = this.clock.now();

    // Domain transition
    job.complete(finishedAt);

    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      // 6. CAS update job status in Postgres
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

      // 7. Finalize latest attempt
      const attempts = await this.attemptRepo.listForJob(tenant, job.id);
      const activeAttempt = attempts.find((a: AttemptRecord) => a.workerId === token.claims.workerId && a.status === 'running');
      if (activeAttempt) {
        await this.attemptRepo.finalize(
          tenant,
          activeAttempt.id,
          {
            status: 'succeeded',
            finishedAt,
          },
          uow
        );
      }

      // 8. Append outbox event
      const durationMs = existing.startedAt
        ? finishedAt.getTime() - existing.startedAt.getTime()
        : null;
      const event: JobSucceededEvent = {
        id: this.idGenerator.generate(),
        type: JOB_EVENT_TYPES.JOB_SUCCEEDED,
        specversion: '1.0',
        source: 'joborc/worker-runtime',
        time: finishedAt.toISOString(),
        subject: updated.id,
        datacontenttype: 'application/json',
        data: {
          jobId: updated.id,
          queueId: updated.queueId,
          attemptNumber: updated.attemptCount,
          finishedAt: finishedAt.toISOString(),
          durationMs,
        },
        joborc: {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
        },
      };

      await uow.outbox.append(event);
      await uow.commit();

      await notifyLifecycle(this.lifecycleObserver, 'afterCompleted', {
        organizationId: tenant.organizationId,
        projectId: tenant.projectId,
        jobId: updated.id,
        queueId: updated.queueId,
        attemptId: activeAttempt?.id ?? null,
        attemptNumber: updated.attemptCount,
        occurredAt: finishedAt,
        durationMs,
      });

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
        status: 'succeeded',
      };
    } catch (err) {
      await uow.rollback();
      throw err;
    }
  }
}
