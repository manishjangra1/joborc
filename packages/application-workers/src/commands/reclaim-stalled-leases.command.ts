/**
 * @joborc/application-workers — ReclaimStalledLeases Use Case
 * Strictly per /docs/04-backend/worker-runtime/README.md §9.2 and /docs/04-backend/worker-runtime/events.md §13, §22
 */

import {
  RetryPolicyService,
} from '@joborc/domain-jobs';
import {
  JobRepository,
  QueuePort,
  UnitOfWorkFactory,
  IdGeneratorPort,
  ClockPort,
  TenantRef,
} from '@joborc/application-jobs';
import { ConcurrencyPort } from '../ports/concurrency-port.js';

export interface ReclaimStalledLeasesInput {
  organizationId: string;
  projectId: string;
  batchSize?: number;
  visibilityTimeoutSeconds?: number;
}

export interface ReclaimResult {
  scanned: number;
  reclaimed: number;
}

export class ReclaimStalledLeasesUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queuePort: QueuePort,
    private concurrencyPort: ConcurrencyPort,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort
  ) { }

  async execute(input: ReclaimStalledLeasesInput): Promise<ReclaimResult> {
    const { organizationId, projectId, batchSize = 50 } = input;
    const tenant: TenantRef = { organizationId, projectId };
    const now = this.clock.now();
    const vtSec = input.visibilityTimeoutSeconds ?? 30;

    // List running jobs
    const runningPage = await this.jobRepo.list(tenant, { status: 'running', limit: batchSize });
    const runningJobs = runningPage.data;
    let reclaimed = 0;

    for (const job of runningJobs) {
      if (!job.lockFencedAt) continue;

      const lockFencedAtDate = job.lockFencedAt instanceof Date ? job.lockFencedAt : new Date(job.lockFencedAt);
      const elapsedMs = now.getTime() - lockFencedAtDate.getTime();
      if (elapsedMs < vtSec * 1000) {
        continue; // Not expired yet
      }

      // Stalled job detected
      const policyResult = RetryPolicyService.evaluate(
        job.attemptCount,
        job.maxAttempts,
        now
      );

      const resultingStatus = policyResult.shouldRetry ? 'retrying' : 'failed';
      const disposition = policyResult.shouldRetry ? 'requeued' : 'dead_lettered';

      const uow = await this.uowFactory.create();
      await uow.begin();

      try {
        // CAS update job
        await this.jobRepo.casUpdate(
          tenant,
          job.id,
          job.version,
          {
            status: resultingStatus,
            runAt: policyResult.nextRunAt ?? now,
            lockedByWorkerId: null,
            lockFencedAt: null,
            lastErrorCode: 'JOBORC-WORKER-LEASE_EXPIRED',
            lastErrorMessage: 'Visibility timeout expired without heartbeat',
          },
          uow
        );

        // Append lease.expired event to outbox
        const expiredEvent = {
          id: this.idGenerator.generate(),
          type: 'joborc.workers.lease.expired.v1',
          specversion: '1.0' as const,
          source: 'joborc/worker-runtime',
          time: now.toISOString(),
          subject: job.id,
          datacontenttype: 'application/json' as const,
          data: {
            jobId: job.id,
            projectId: tenant.projectId,
            workerId: job.lockedByWorkerId ?? 'unknown',
            fence: 'stale',
            expiredAt: now.toISOString(),
            disposition,
          },
          joborc: {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
          },
        };

        await uow.outbox.append(expiredEvent);
        await uow.commit();

        // Clear lease and reproject ready if requeued
        await this.queuePort.remove(tenant, job.queueId, job.id);
        if (disposition === 'requeued') {
          await this.queuePort.projectReady({
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
            queueId: job.queueId,
            jobId: job.id,
            priority: job.priority,
            runAt: policyResult.nextRunAt ?? now,
          });
        }

        // Release concurrency slot
        await this.concurrencyPort.release(projectId, job.queueId, 1);
        reclaimed++;
      } catch (err) {
        await uow.rollback();
        // If CAS failed, someone else updated the job
        continue;
      }
    }

    return {
      scanned: runningJobs.length,
      reclaimed,
    };
  }
}
