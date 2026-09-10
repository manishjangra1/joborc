/**
 * AttemptFactory — tenant-safe factory for Job Attempt DTOs
 * Strictly per /docs/09-testing/02-unit-testing.md, /docs/03-database/04-queues-jobs-attempts-schema.md, and PC-07
 */

import { DeterministicIdGenerator } from '../ids/DeterministicIdGenerator.js';

export interface JobAttemptProps {
  id: string;
  organizationId: string;
  projectId: string;
  jobId: string;
  attemptNumber: number;
  workerId: string;
  fenceToken: number;
  status: 'running' | 'succeeded' | 'failed' | 'timed_out';
  startedAt: Date;
  finishedAt?: Date | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  errorDetails?: unknown | null;
  durationMs?: number | null;
  createdAt: Date;
}

export interface AttemptBuildOverrides {
  id?: string;
  organizationId?: string;
  projectId?: string;
  jobId?: string;
  attemptNumber?: number;
  workerId?: string;
  fenceToken?: number;
  status?: 'running' | 'succeeded' | 'failed' | 'timed_out';
  startedAt?: Date;
  finishedAt?: Date | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  errorDetails?: unknown | null;
  durationMs?: number | null;
  createdAt?: Date;
}

export class AttemptFactory {
  private static idGen = new DeterministicIdGenerator();

  /**
   * Build valid JobAttemptProps with synthetic safe defaults
   */
  public static create(overrides: AttemptBuildOverrides = {}): JobAttemptProps {
    const id = overrides.id ?? this.idGen.nextUuidv7();
    const organizationId = overrides.organizationId ?? this.idGen.nextUuidv7();
    const projectId = overrides.projectId ?? this.idGen.nextUuidv7();
    const jobId = overrides.jobId ?? this.idGen.nextUuidv7();
    const now = overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z');

    return {
      id,
      organizationId,
      projectId,
      jobId,
      attemptNumber: overrides.attemptNumber ?? 1,
      workerId: overrides.workerId ?? `worker-${id.slice(-6)}`,
      fenceToken: overrides.fenceToken ?? 1,
      status: overrides.status ?? 'succeeded',
      startedAt: overrides.startedAt ?? now,
      finishedAt: overrides.finishedAt !== undefined ? overrides.finishedAt : new Date(now.getTime() + 150),
      errorCode: overrides.errorCode ?? null,
      errorMessage: overrides.errorMessage ?? null,
      errorDetails: overrides.errorDetails ?? null,
      durationMs: overrides.durationMs !== undefined ? overrides.durationMs : 150,
      createdAt: now,
    };
  }
}
