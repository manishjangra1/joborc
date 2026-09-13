/**
 * @joborc/application-workers — Heartbeat Use Case
 * Strictly per /docs/04-backend/worker-runtime/README.md §5.4, §8.2 and /docs/04-backend/worker-runtime/api.md §12
 */

import {
  LeaseToken,
  WorkerLeaseInvalidError,
  WorkerLeaseFenceError,
} from '@joborc/domain-workers';
import {
  LeaseFenceConflictError,
} from '@joborc/domain-jobs';
import {
  QueuePort,
  ClockPort,
  TenantRef,
  JobRepository,
  UnitOfWorkFactory,
} from '@joborc/application-jobs';
import { WorkerPresenceRepository } from '../ports/worker-presence-repository.port.js';
import { HeartbeatRequest, HeartbeatResponse } from '../dto/heartbeat.dto.js';

export interface HeartbeatInput {
  organizationId: string;
  projectId: string;
  request: HeartbeatRequest;
  leaseSecret: string;
  visibilityTimeoutSeconds?: number;
}

export class HeartbeatUseCase {
  constructor(
    private queuePort: QueuePort,
    private presenceRepo: WorkerPresenceRepository,
    private clock: ClockPort,
    private jobRepo?: JobRepository,
    private uowFactory?: UnitOfWorkFactory
  ) { }

  async execute(input: HeartbeatInput): Promise<HeartbeatResponse> {
    const { organizationId, projectId, request, leaseSecret } = input;

    // 1. Verify and parse lease token
    const token = LeaseToken.parse(request.leaseToken, leaseSecret);

    // 2. Validate project scope matches
    if (token.claims.projectId !== projectId) {
      throw new WorkerLeaseInvalidError('Lease token project mismatch');
    }

    const tenant: TenantRef = { organizationId, projectId };
    const vtSeconds = input.visibilityTimeoutSeconds ?? 30;

    // 3. Extend visibility in QueuePort (validates fence and updates TTL)
    let visibilityDeadline: Date;
    try {
      const res = await this.queuePort.extendVisibility(
        tenant,
        token.claims.jobId,
        token.raw,
        vtSeconds
      );
      visibilityDeadline = res.visibilityDeadline;
    } catch (err: unknown) {
      if (err instanceof LeaseFenceConflictError) {
        throw new WorkerLeaseFenceError(err.message);
      }
      throw err;
    }

    // 4. Update Postgres lockFencedAt timestamp if jobRepo available
    if (this.jobRepo && this.uowFactory) {
      try {
        const existing = await this.jobRepo.get(tenant, token.claims.jobId);
        if (existing && existing.status === 'running') {
          const uow = await this.uowFactory.create();
          await uow.begin();
          try {
            await this.jobRepo.casUpdate(
              tenant,
              existing.id,
              existing.version,
              {
                status: existing.status,
                lockFencedAt: this.clock.now(),
              },
              uow
            );
            await uow.commit();
          } catch {
            await uow.rollback();
          }
        }
      } catch {
        // Non-fatal if postgres touch fails
      }
    }

    // 5. Update worker presence heartbeat
    const presence = await this.presenceRepo.findByWorkerId(
      organizationId,
      projectId,
      token.claims.workerId,
    );
    if (presence) {
      presence.touchHeartbeat(this.clock.now());
      await this.presenceRepo.save(presence, 60);
    }

    return {
      ok: true,
      expiresAt: visibilityDeadline.toISOString(),
    };
  }
}
