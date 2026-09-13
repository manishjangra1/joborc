/**
 * @joborc/application-jobs — ExtendLease Use Case
 * Strictly per /docs/04-backend/queue-service/README.md §26.1 and /docs/02-architecture/06-queue-layer.md §12.1
 */

import { QueuePort } from '../ports/queue-port.js';
import { TenantRef } from '../ports/job-repository.port.js';

export interface ExtendLeaseInput {
  organizationId: string;
  projectId: string;
  jobId: string;
  leaseToken: string;
  visibilityTimeoutSeconds: number;
}

export class ExtendLeaseUseCase {
  constructor(private queuePort: QueuePort) { }

  async execute(input: ExtendLeaseInput): Promise<{ visibilityDeadline: Date }> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    return this.queuePort.extendVisibility(
      tenant,
      input.jobId,
      input.leaseToken,
      input.visibilityTimeoutSeconds
    );
  }
}
