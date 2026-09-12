/**
 * @jobinn/application-workers — Heartbeat Use Case
 * Strictly per /docs/04-backend/worker-runtime/README.md §5.4, §8.2 and /docs/04-backend/worker-runtime/api.md §12
 */

import {
  LeaseToken,
  WorkerLeaseInvalidError,
} from '@jobinn/domain-workers';
import {
  QueuePort,
  ClockPort,
  TenantRef,
} from '@jobinn/application-jobs';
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
    private clock: ClockPort
  ) {}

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
    const { visibilityDeadline } = await this.queuePort.extendVisibility(
      tenant,
      token.claims.jobId,
      token.raw,
      vtSeconds
    );

    // 4. Update worker presence heartbeat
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
