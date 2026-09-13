/**
 * JobFactory — tenant-safe factory for Job aggregates
 * Strictly per /docs/09-testing/02-unit-testing.md, PC-01, and PC-07
 */

import { Job, JobProps, JobStatus } from '@joborc/domain-jobs';
import { DeterministicIdGenerator } from '../ids/DeterministicIdGenerator.js';

export interface JobBuildOverrides {
  id?: string;
  organizationId?: string;
  projectId?: string;
  queueId?: string;
  jobType?: string;
  status?: JobStatus;
  priority?: number;
  runAt?: Date;
  attemptCount?: number;
  maxAttempts?: number;
  idempotencyKey?: string | null;
  payloadStorage?: 'inline' | 'object';
  payloadInline?: unknown | null;
  payloadRef?: string | null;
  payloadSha256?: string | null;
  payloadBytes?: number;
  timeoutSeconds?: number | null;
  lockedByWorkerId?: string | null;
  lockFencedAt?: Date | null;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  startedAt?: Date | null;
  finishedAt?: Date | null;
}

export class JobFactory {
  private static idGen = new DeterministicIdGenerator();

  /**
   * Build valid Job aggregate with synthetic safe defaults
   */
  public static create(overrides: JobBuildOverrides = {}): Job {
    const id = overrides.id ?? this.idGen.nextUuidv7();
    const organizationId = overrides.organizationId ?? this.idGen.nextUuidv7();
    const projectId = overrides.projectId ?? this.idGen.nextUuidv7();
    const queueId = overrides.queueId ?? this.idGen.nextUuidv7();
    const now = overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z');
    const payloadStorage = overrides.payloadStorage ?? 'inline';
    const payloadInline = overrides.payloadInline !== undefined ? overrides.payloadInline : { test: true, data: 'sample' };

    return Job.create({
      id,
      organizationId,
      projectId,
      queueId,
      jobType: overrides.jobType ?? 'email.send',
      payloadStorage,
      payloadInline: payloadStorage === 'inline' ? payloadInline : null,
      payloadRef: overrides.payloadRef ?? (payloadStorage === 'object' ? `s3://bucket/jobs/${id}.json` : null),
      payloadSha256: overrides.payloadSha256 ?? 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      payloadBytes: overrides.payloadBytes ?? (payloadStorage === 'inline' ? 32 : 1048576),
      priority: overrides.priority ?? 0,
      runAt: overrides.runAt ?? now,
      maxAttempts: overrides.maxAttempts ?? 3,
      idempotencyKey: overrides.idempotencyKey ?? null,
      timeoutSeconds: overrides.timeoutSeconds ?? 60,
      createdAt: now,
    });
  }

  /**
   * Build plain DTO/Props
   */
  public static createProps(overrides: JobBuildOverrides = {}): JobProps {
    const job = this.create(overrides);
    return {
      id: job.id,
      organizationId: job.organizationId,
      projectId: job.projectId,
      queueId: job.queueId,
      jobType: job.jobType,
      status: job.status,
      priority: job.priority,
      runAt: job.runAt,
      version: job.version,
      attemptCount: job.attemptCount,
      maxAttempts: job.maxAttempts,
      idempotencyKey: job.idempotencyKey ?? null,
      payloadStorage: job.payloadStorage,
      payloadInline: job.payloadInline ?? null,
      payloadRef: job.payloadRef ?? null,
      payloadSha256: job.payloadSha256 ?? null,
      payloadBytes: job.payloadBytes,
      timeoutSeconds: job.timeoutSeconds ?? null,
      lockedByWorkerId: job.lockedByWorkerId ?? null,
      lockFencedAt: job.lockFencedAt ?? null,
      lastErrorCode: job.lastErrorCode ?? null,
      lastErrorMessage: job.lastErrorMessage ?? null,
      scheduledJobId: job.scheduledJobId ?? null,
      traceparent: job.traceparent ?? null,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      startedAt: job.startedAt ?? null,
      finishedAt: job.finishedAt ?? null,
      deletedAt: job.deletedAt ?? null,
    };
  }
}
