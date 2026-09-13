/**
 * @joborc/application-jobs — Queue Port
 * Strictly per /docs/02-architecture/06-queue-layer.md and /docs/04-backend/queue-service/README.md
 */

import { TenantRef } from './job-repository.port.js';

export type TenantScope = TenantRef;

export type NackDisposition =
  | { type: 'requeue'; availableAt?: Date }
  | { type: 'deadLetter'; reasonCode: string; detail?: string };

export interface EnqueueMessageInput {
  scope: TenantScope;
  queueId: string;
  queueName: string;
  jobId: string;
  attempt: number;
  availableAt: Date;
  priority: number; // higher = sooner
  payloadRef?: string | null;
  headers?: Record<string, string>;
  idempotencyKey?: string | null;
}

export interface JobReadyProjection {
  organizationId: string;
  projectId: string;
  queueId: string;
  jobId: string;
  priority: number;
  runAt: Date;
}

export interface LeaseRequest {
  scope: TenantScope;
  queueId: string;
  workerId: string;
  maxMessages: number;
  visibilityTimeoutSeconds: number;
}

export interface LeasedMessage {
  jobId: string;
  queueId: string;
  workerId: string;
  leaseToken: string; // opaque token / fence
  fenceToken: number; // monotonic fence integer
  visibilityDeadline: Date;
}

export interface QueuePort {
  projectReady(projection: JobReadyProjection): Promise<void>;
  lease(req: LeaseRequest): Promise<LeasedMessage[]>;
  ack(scope: TenantScope, jobId: string, leaseToken: string): Promise<void>;
  nack(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    disposition: NackDisposition
  ): Promise<void>;
  extendVisibility(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    visibilityTimeoutSeconds: number
  ): Promise<{ visibilityDeadline: Date }>;
  remove(scope: TenantScope, queueId: string, jobId: string): Promise<void>;
  pause?(scope: TenantScope, queueId: string): Promise<void>;
  resume?(scope: TenantScope, queueId: string): Promise<void>;
}
