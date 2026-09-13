/**
 * @joborc/application-workers — ClaimJobs Use Case
 * Strictly per /docs/04-backend/worker-runtime/README.md §5.1, §8.1, §33 and /docs/04-backend/worker-runtime/api.md §12
 */

import {
  WorkerIdentity,
  LeaseToken,
  WorkerPresence,
  WorkerInvalidRequestError,
} from '@joborc/domain-workers';
import {
  Job,
} from '@joborc/domain-jobs';
import {
  JOB_EVENT_TYPES,
  JobStartedEvent,
} from '@joborc/contracts-jobs';
import {
  JobRepository,
  QueueRepository,
  QueueRecord,
  AttemptRepository,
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
import { ClaimJobsRequest, ClaimJobsResponse, ClaimedJobItem } from '../dto/claim.dto.js';

export interface ClaimJobsInput {
  organizationId: string;
  projectId: string;
  request: ClaimJobsRequest;
  leaseSecret: string;
}

export class ClaimJobsUseCase {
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

  async execute(input: ClaimJobsInput): Promise<ClaimJobsResponse> {
    const { organizationId, projectId, request, leaseSecret } = input;

    // 1. Validate inputs
    const workerIdentity = new WorkerIdentity(request.workerId);
    const limit = Math.max(1, Math.min(32, request.limit ?? 1));
    const waitSeconds = Math.max(0, Math.min(25, request.waitSeconds ?? 0));

    if (request.limit !== undefined && (request.limit < 1 || request.limit > 32)) {
      throw new WorkerInvalidRequestError('limit must be between 1 and 32');
    }
    if (request.waitSeconds !== undefined && (request.waitSeconds < 0 || request.waitSeconds > 25)) {
      throw new WorkerInvalidRequestError('waitSeconds must be between 0 and 25');
    }

    const tenant: TenantRef = { organizationId, projectId };
    const startTime = this.clock.now().getTime();
    const deadline = startTime + waitSeconds * 1000;

    const claimedJobs: ClaimedJobItem[] = [];

    // Long poll loop
    while (claimedJobs.length < limit) {
      // 2. Resolve target queues
      let targetQueues: QueueRecord[] = [];
      if (request.queues && request.queues.length > 0) {
        for (const qName of request.queues) {
          const q = await this.queueRepo.getByName(tenant, qName);
          if (q) {
            targetQueues.push(q);
          }
        }
      } else {
        const queuePage = await this.queueRepo.list(tenant);
        targetQueues = queuePage.data;
      }

      // Filter out paused queues
      targetQueues = targetQueues.filter((q) => !q.isPaused);

      // 3. Round-robin lease across queues for multi-queue fairness (ADR-WR-P4-004)
      for (const queue of targetQueues) {
        if (claimedJobs.length >= limit) break;

        // Check concurrency budget
        const hasSlot = await this.concurrencyPort.tryAcquire(projectId, queue.id, 1);
        if (!hasSlot) {
          continue;
        }

        const leasedMessages = await this.queuePort.lease({
          scope: tenant,
          queueId: queue.id,
          workerId: workerIdentity.value,
          maxMessages: 1,
          visibilityTimeoutSeconds: queue.visibilityTimeoutSeconds,
        });

        if (leasedMessages.length === 0) {
          // Release unused slot
          await this.concurrencyPort.release(projectId, queue.id, 1);
          continue;
        }

        const leased = leasedMessages[0]!;

        // 4. Load and CAS update job in Postgres
        const existingRecord = await this.jobRepo.get(tenant, leased.jobId);
        if (!existingRecord) {
          await this.queuePort.remove(tenant, queue.id, leased.jobId);
          await this.concurrencyPort.release(projectId, queue.id, 1);
          continue;
        }

        const job = Job.reconstitute(existingRecord);
        if (job.status !== 'queued' && job.status !== 'retrying') {
          if (
            job.status === 'succeeded' ||
            job.status === 'cancelled' ||
            job.status === 'failed'
          ) {
            await this.queuePort.remove(tenant, queue.id, leased.jobId);
          }
          await this.concurrencyPort.release(projectId, queue.id, 1);
          continue;
        }

        const attemptId = this.idGenerator.generate();
        const startedAt = this.clock.now();

        // Mutate job state
        job.claim(workerIdentity.value, startedAt);

        const uow = await this.uowFactory.create();
        await uow.begin();

        try {
          // CAS update job row
          const updated = await this.jobRepo.casUpdate(
            tenant,
            job.id,
            existingRecord.version,
            {
              status: job.status,
              lockedByWorkerId: workerIdentity.value,
              lockFencedAt: startedAt,
              startedAt: startedAt,
              attemptCount: job.attemptCount,
            },
            uow
          );

          // Append attempt record
          await this.attemptRepo.insertRunning(
            {
              id: attemptId,
              organizationId: tenant.organizationId,
              projectId: tenant.projectId,
              jobId: job.id,
              attemptNumber: job.attemptCount,
              status: 'running',
              workerId: workerIdentity.value,
              leaseToken: `token-${leased.fenceToken}`,
              startedAt,
              createdAt: startedAt,
            },
            uow
          );

          // Append outbox event
          const event: JobStartedEvent = {
            id: this.idGenerator.generate(),
            type: JOB_EVENT_TYPES.JOB_STARTED,
            specversion: '1.0',
            source: 'joborc/worker-runtime',
            time: startedAt.toISOString(),
            subject: updated.id,
            datacontenttype: 'application/json',
            data: {
              jobId: updated.id,
              queueId: updated.queueId,
              attemptNumber: updated.attemptCount,
              workerId: workerIdentity.value,
              leaseFence: leased.fenceToken,
              startedAt: startedAt.toISOString(),
            },
            joborc: {
              organizationId: tenant.organizationId,
              projectId: tenant.projectId,
            },
          };

          await uow.outbox.append(event);
          await uow.commit();

          await notifyLifecycle(this.lifecycleObserver, 'afterClaimed', {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
            jobId: updated.id,
            queueId: updated.queueId,
            attemptId,
            attemptNumber: updated.attemptCount,
            workerId: workerIdentity.value,
            occurredAt: startedAt,
          });

          // 5. Create signed LeaseToken
          const leaseToken = LeaseToken.create(
            {
              jobId: updated.id,
              projectId: tenant.projectId,
              workerId: workerIdentity.value,
              fence: leased.fenceToken,
              visibilityTimeoutSeconds: queue.visibilityTimeoutSeconds,
            },
            leaseSecret,
            Math.floor(startedAt.getTime() / 1000)
          );

          claimedJobs.push({
            id: updated.id,
            queue: queue.name,
            jobType: updated.jobType,
            attemptNumber: updated.attemptCount,
            payload: updated.payloadInline ?? {},
            priority: updated.priority,
            leaseToken: leaseToken.raw,
            visibilityTimeoutSeconds: queue.visibilityTimeoutSeconds,
            traceparent: updated.traceparent ?? undefined,
          });
        } catch (err) {
          console.error('ClaimJobsUseCase error:', err);
          await uow.rollback();
          await this.concurrencyPort.release(projectId, queue.id, 1);
          continue;
        }
      }

      if (claimedJobs.length > 0 || this.clock.now().getTime() >= deadline) {
        break;
      }

      // Sleep 50ms before next long-poll check
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    // 6. Update or register WorkerPresence
    const existingPresence = await this.presenceRepo.findByWorkerId(
      organizationId,
      projectId,
      workerIdentity.value,
    );
    const now = this.clock.now();
    if (existingPresence) {
      existingPresence.touchClaim(now, claimedJobs.length);
      await this.presenceRepo.save(existingPresence, 60);
    } else {
      const newPresence = new WorkerPresence({
        workerId: workerIdentity.value,
        organizationId,
        projectId,
        queues: request.queues ?? ['*'],
        startedAt: now,
        lastHeartbeatAt: now,
        lastClaimAt: now,
        activeJobCount: claimedJobs.length,
      });
      await this.presenceRepo.save(newPresence, 60);
    }

    return { jobs: claimedJobs };
  }
}
