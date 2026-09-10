/**
 * @jobinn/domain-jobs — Job Aggregate
 * Strictly per /docs/04-backend/queue-service/README.md §5.5 and /docs/03-database/04-queues-jobs-attempts-schema.md §11.3
 */

import { JobStateConflictError, PayloadTooLargeError, ValidationError } from '../errors/job-errors.js';

export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export interface JobProps {
  id: string; // UUIDv7
  organizationId: string;
  projectId: string;
  queueId: string;
  jobType: string;
  status: JobStatus;
  priority: number;
  runAt: Date;
  version: number;
  attemptCount: number;
  maxAttempts: number;
  idempotencyKey?: string | null;
  payloadStorage: 'inline' | 'object';
  payloadInline?: unknown | null;
  payloadRef?: string | null;
  payloadSha256?: string | null;
  payloadBytes: number;
  timeoutSeconds?: number | null;
  lockedByWorkerId?: string | null;
  lockFencedAt?: Date | null;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  scheduledJobId?: string | null;
  traceparent?: string | null;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date | null;
  finishedAt?: Date | null;
  deletedAt?: Date | null;
}

export class Job {
  private props: JobProps;
  private constructor(props: JobProps) {
    this.props = { ...props };
  }

  public static create(input: {
    id: string;
    organizationId: string;
    projectId: string;
    queueId: string;
    jobType: string;
    payloadStorage: 'inline' | 'object';
    payloadBytes: number;
    payloadInline?: unknown | null;
    payloadRef?: string | null;
    payloadSha256?: string | null;
    priority?: number;
    runAt?: Date;
    maxAttempts?: number;
    timeoutSeconds?: number | null;
    idempotencyKey?: string | null;
    traceparent?: string | null;
    scheduledJobId?: string | null;
    createdAt?: Date;
    maxAllowedPayloadBytes?: number;
  }): Job {
    const maxAllowed = input.maxAllowedPayloadBytes ?? 262144; // 256 KiB
    if (input.payloadBytes > maxAllowed) {
      throw new PayloadTooLargeError(input.payloadBytes, maxAllowed);
    }
    if (input.payloadBytes < 0) {
      throw new ValidationError('payloadBytes cannot be negative');
    }

    if (input.payloadStorage === 'inline') {
      if (input.payloadInline === undefined || input.payloadInline === null) {
        throw new ValidationError('payloadInline must be defined when payloadStorage is inline');
      }
      if (input.payloadRef) {
        throw new ValidationError('payloadRef must be null when payloadStorage is inline');
      }
    } else if (input.payloadStorage === 'object') {
      if (!input.payloadRef) {
        throw new ValidationError('payloadRef must be defined when payloadStorage is object');
      }
      if (input.payloadInline !== undefined && input.payloadInline !== null) {
        throw new ValidationError('payloadInline must be null when payloadStorage is object');
      }
    }

    const maxAttempts = input.maxAttempts ?? 5;
    if (maxAttempts <= 0) {
      throw new ValidationError('maxAttempts must be greater than 0');
    }

    const now = input.createdAt ?? new Date();

    return new Job({
      id: input.id,
      organizationId: input.organizationId,
      projectId: input.projectId,
      queueId: input.queueId,
      jobType: input.jobType,
      status: 'queued',
      priority: input.priority ?? 0,
      runAt: input.runAt ?? now,
      version: 1,
      attemptCount: 0,
      maxAttempts,
      idempotencyKey: input.idempotencyKey ?? null,
      payloadStorage: input.payloadStorage,
      payloadInline: input.payloadInline ?? null,
      payloadRef: input.payloadRef ?? null,
      payloadSha256: input.payloadSha256 ?? null,
      payloadBytes: input.payloadBytes,
      timeoutSeconds: input.timeoutSeconds ?? null,
      lockedByWorkerId: null,
      lockFencedAt: null,
      lastErrorCode: null,
      lastErrorMessage: null,
      scheduledJobId: input.scheduledJobId ?? null,
      traceparent: input.traceparent ?? null,
      createdAt: now,
      updatedAt: now,
      startedAt: null,
      finishedAt: null,
      deletedAt: null,
    });
  }

  public static reconstitute(props: JobProps): Job {
    return new Job({ ...props });
  }

  /**
   * Transition: queued | retrying -> running
   */
  public claim(workerId: string, fenceTime = new Date()): void {
    if (this.props.status !== 'queued' && this.props.status !== 'retrying') {
      throw new JobStateConflictError(
        `Cannot claim job in '${this.props.status}' state. Only 'queued' or 'retrying' jobs can be claimed.`
      );
    }
    this.props.status = 'running';
    this.props.lockedByWorkerId = workerId;
    this.props.lockFencedAt = fenceTime;
    if (!this.props.startedAt) {
      this.props.startedAt = fenceTime;
    }
    this.props.attemptCount += 1;
    this.bumpVersion(fenceTime);
  }

  /**
   * Transition: running -> succeeded
   */
  public complete(finishedAt = new Date()): void {
    if (this.props.status !== 'running') {
      throw new JobStateConflictError(
        `Cannot complete job in '${this.props.status}' state. Only 'running' jobs can be completed.`
      );
    }
    this.props.status = 'succeeded';
    this.props.lockedByWorkerId = null;
    this.props.lockFencedAt = null;
    this.props.finishedAt = finishedAt;
    this.bumpVersion(finishedAt);
  }

  /**
   * Transition: running -> retrying
   */
  public failRetryable(nextRunAt: Date, errorCode?: string | null, errorMessage?: string | null, now = new Date()): void {
    if (this.props.status !== 'running') {
      throw new JobStateConflictError(
        `Cannot retry job in '${this.props.status}' state. Only 'running' jobs can fail with retry.`
      );
    }
    this.props.status = 'retrying';
    this.props.runAt = nextRunAt;
    this.props.lockedByWorkerId = null;
    this.props.lockFencedAt = null;
    this.props.lastErrorCode = errorCode ?? null;
    this.props.lastErrorMessage = errorMessage ?? null;
    this.bumpVersion(now);
  }

  /**
   * Transition: running -> failed (terminal / DLQ)
   */
  public failTerminal(errorCode?: string | null, errorMessage?: string | null, finishedAt = new Date()): void {
    if (this.props.status !== 'running') {
      throw new JobStateConflictError(
        `Cannot mark job failed in '${this.props.status}' state. Only 'running' jobs can fail terminally.`
      );
    }
    this.props.status = 'failed';
    this.props.lockedByWorkerId = null;
    this.props.lockFencedAt = null;
    this.props.lastErrorCode = errorCode ?? null;
    this.props.lastErrorMessage = errorMessage ?? null;
    this.props.finishedAt = finishedAt;
    this.bumpVersion(finishedAt);
  }

  /**
   * Transition: retrying -> queued (when run_at is reached)
   */
  public promoteToQueued(now = new Date()): void {
    if (this.props.status !== 'retrying') {
      throw new JobStateConflictError(
        `Cannot promote job in '${this.props.status}' state to queued. Only 'retrying' jobs can be promoted.`
      );
    }
    this.props.status = 'queued';
    this.bumpVersion(now);
  }

  /**
   * Transition: queued | retrying | running -> cancelled
   */
  public cancel(cancelledAt = new Date()): void {
    if (this.props.status === 'succeeded' || this.props.status === 'failed' || this.props.status === 'cancelled') {
      throw new JobStateConflictError(
        `Cannot cancel job in '${this.props.status}' terminal state.`
      );
    }
    this.props.status = 'cancelled';
    this.props.lockedByWorkerId = null;
    this.props.lockFencedAt = null;
    this.props.finishedAt = cancelledAt;
    this.bumpVersion(cancelledAt);
  }

  /**
   * Transition: failed -> queued (replay)
   */
  public replay(options?: { resetAttempts?: boolean; runAt?: Date }, now = new Date()): void {
    if (this.props.status !== 'failed') {
      throw new JobStateConflictError(
        `Cannot replay job in '${this.props.status}' state. Only 'failed' jobs can be replayed.`
      );
    }
    this.props.status = 'queued';
    this.props.runAt = options?.runAt ?? now;
    if (options?.resetAttempts) {
      this.props.attemptCount = 0;
    }
    this.props.lastErrorCode = null;
    this.props.lastErrorMessage = null;
    this.props.finishedAt = null;
    this.bumpVersion(now);
  }

  private bumpVersion(updatedAt: Date): void {
    this.props.version += 1;
    this.props.updatedAt = updatedAt;
  }

  // Getters
  get id(): string { return this.props.id; }
  get organizationId(): string { return this.props.organizationId; }
  get projectId(): string { return this.props.projectId; }
  get queueId(): string { return this.props.queueId; }
  get jobType(): string { return this.props.jobType; }
  get status(): JobStatus { return this.props.status; }
  get priority(): number { return this.props.priority; }
  get runAt(): Date { return this.props.runAt; }
  get version(): number { return this.props.version; }
  get attemptCount(): number { return this.props.attemptCount; }
  get maxAttempts(): number { return this.props.maxAttempts; }
  get idempotencyKey(): string | null | undefined { return this.props.idempotencyKey; }
  get payloadStorage(): 'inline' | 'object' { return this.props.payloadStorage; }
  get payloadInline(): unknown | null | undefined { return this.props.payloadInline; }
  get payloadRef(): string | null | undefined { return this.props.payloadRef; }
  get payloadSha256(): string | null | undefined { return this.props.payloadSha256; }
  get payloadBytes(): number { return this.props.payloadBytes; }
  get timeoutSeconds(): number | null | undefined { return this.props.timeoutSeconds; }
  get lockedByWorkerId(): string | null | undefined { return this.props.lockedByWorkerId; }
  get lockFencedAt(): Date | null | undefined { return this.props.lockFencedAt; }
  get lastErrorCode(): string | null | undefined { return this.props.lastErrorCode; }
  get lastErrorMessage(): string | null | undefined { return this.props.lastErrorMessage; }
  get scheduledJobId(): string | null | undefined { return this.props.scheduledJobId; }
  get traceparent(): string | null | undefined { return this.props.traceparent; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
  get startedAt(): Date | null | undefined { return this.props.startedAt; }
  get finishedAt(): Date | null | undefined { return this.props.finishedAt; }
  get deletedAt(): Date | null | undefined { return this.props.deletedAt; }
}
