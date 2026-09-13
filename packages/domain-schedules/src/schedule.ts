/**
 * @joborc/domain-schedules — Schedule Aggregate & Entities
 * Strictly per /docs/04-backend/scheduler/README.md §33 and /docs/03-database/05-schedules-workflows-schema.md §10.2
 */

import { ScheduleStateError, ScheduleValidationError } from './errors.js';
import { CronExpression } from './cron-expression.js';

export type ScheduleKind = 'cron' | 'one_shot';
export type ScheduleStatus = 'active' | 'paused' | 'completed' | 'deleted';
export type CatchUpPolicy = 'skip' | 'fire_once' | 'fire_all_capped';
export type OverlapPolicy = 'forbid' | 'allow' | 'replace';
export type ScheduleRunStatus =
  | 'claimed'
  | 'enqueued'
  | 'enqueue_failed'
  | 'skipped_overlap'
  | 'skipped_catch_up';

export interface ScheduleProps {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  description?: string | null;
  kind: ScheduleKind;
  cronExpression?: string | null;
  timezone: string;
  runAt?: Date | null;
  queueName?: string | null;
  jobType: string;
  payloadInline?: unknown;
  payloadBlobKey?: string | null;
  payloadContentType?: string | null;
  payloadByteSize?: number | null;
  priority: number;
  catchUpPolicy: CatchUpPolicy;
  maxCatchUp: number;
  overlapPolicy: OverlapPolicy;
  nextRunAt?: Date | null;
  catchUpCursorAt: Date;
  lastFireAt?: Date | null;
  lastJobId?: string | null;
  status: ScheduleStatus;
  pausedAt?: Date | null;
  createdByActorId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  metadata?: Record<string, unknown>;
}

export class Schedule {
  constructor(private props: ScheduleProps) {
    this.validate();
  }

  get id(): string { return this.props.id; }
  get organizationId(): string { return this.props.organizationId; }
  get projectId(): string { return this.props.projectId; }
  get name(): string { return this.props.name; }
  get description(): string | null | undefined { return this.props.description; }
  get kind(): ScheduleKind { return this.props.kind; }
  get cronExpression(): string | null | undefined { return this.props.cronExpression; }
  get timezone(): string { return this.props.timezone; }
  get runAt(): Date | null | undefined { return this.props.runAt; }
  get queueName(): string | null | undefined { return this.props.queueName; }
  get jobType(): string { return this.props.jobType; }
  get payloadInline(): unknown { return this.props.payloadInline; }
  get payloadBlobKey(): string | null | undefined { return this.props.payloadBlobKey; }
  get payloadContentType(): string | null | undefined { return this.props.payloadContentType; }
  get payloadByteSize(): number | null | undefined { return this.props.payloadByteSize; }
  get priority(): number { return this.props.priority; }
  get catchUpPolicy(): CatchUpPolicy { return this.props.catchUpPolicy; }
  get maxCatchUp(): number { return this.props.maxCatchUp; }
  get overlapPolicy(): OverlapPolicy { return this.props.overlapPolicy; }
  get nextRunAt(): Date | null | undefined { return this.props.nextRunAt; }
  get catchUpCursorAt(): Date { return this.props.catchUpCursorAt; }
  get lastFireAt(): Date | null | undefined { return this.props.lastFireAt; }
  get lastJobId(): string | null | undefined { return this.props.lastJobId; }
  get status(): ScheduleStatus { return this.props.status; }
  get pausedAt(): Date | null | undefined { return this.props.pausedAt; }
  get createdByActorId(): string | null | undefined { return this.props.createdByActorId; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
  get deletedAt(): Date | null | undefined { return this.props.deletedAt; }
  get metadata(): Record<string, unknown> { return this.props.metadata ?? {}; }

  private validate(): void {
    if (!this.props.name || this.props.name.trim().length === 0) {
      throw new ScheduleValidationError('Schedule name is required');
    }
    if (this.props.name.length > 64) {
      throw new ScheduleValidationError('Schedule name must not exceed 64 characters');
    }
    if (!this.props.jobType || this.props.jobType.trim().length === 0) {
      throw new ScheduleValidationError('jobType is required');
    }

    if (this.props.kind === 'cron') {
      if (!this.props.cronExpression) {
        throw new ScheduleValidationError('cronExpression is required for cron schedules');
      }
      if (this.props.runAt) {
        throw new ScheduleValidationError('runAt must not be set for cron schedules');
      }
      // Validates expression and timezone
      new CronExpression(this.props.cronExpression, this.props.timezone);
    } else if (this.props.kind === 'one_shot') {
      if (!this.props.runAt) {
        throw new ScheduleValidationError('runAt is required for one_shot schedules');
      }
      if (this.props.cronExpression) {
        throw new ScheduleValidationError('cronExpression must not be set for one_shot schedules');
      }
    } else {
      throw new ScheduleValidationError(`Invalid schedule kind: ${this.props.kind}`);
    }

    if (this.props.maxCatchUp < 0 || this.props.maxCatchUp > 1000) {
      throw new ScheduleValidationError('maxCatchUp must be between 0 and 1000');
    }
  }

  pause(now: Date): void {
    if (this.props.status === 'paused') {
      return;
    }
    if (this.props.status !== 'active') {
      throw new ScheduleStateError(`Cannot pause schedule in "${this.props.status}" status`);
    }
    this.props.status = 'paused';
    this.props.pausedAt = now;
    this.props.updatedAt = now;
  }

  resume(now: Date, recalculatedNextRunAt: Date | null): void {
    if (this.props.status === 'active') {
      return;
    }
    if (this.props.status !== 'paused') {
      throw new ScheduleStateError(`Cannot resume schedule in "${this.props.status}" status`);
    }
    this.props.status = 'active';
    this.props.pausedAt = null;
    this.props.nextRunAt = recalculatedNextRunAt;
    this.props.catchUpCursorAt = now;
    this.props.updatedAt = now;
  }

  advanceNextRun(nextRunAt: Date | null, cursorAt: Date, lastFireAt?: Date, lastJobId?: string): void {
    this.props.nextRunAt = nextRunAt;
    this.props.catchUpCursorAt = cursorAt;
    if (lastFireAt) this.props.lastFireAt = lastFireAt;
    if (lastJobId) this.props.lastJobId = lastJobId;
    if (this.props.kind === 'one_shot' && nextRunAt === null) {
      this.props.status = 'completed';
    }
    this.props.updatedAt = new Date();
  }

  softDelete(now: Date): void {
    this.props.status = 'deleted';
    this.props.deletedAt = now;
    this.props.nextRunAt = null;
    this.props.updatedAt = now;
  }

  toJSON(): ScheduleProps {
    return { ...this.props };
  }
}

export interface ScheduleRun {
  id: string;
  organizationId: string;
  projectId: string;
  scheduleId: string;
  fireBucket: string;
  nominalFireAt: Date;
  status: ScheduleRunStatus;
  jobId?: string | null;
  idempotencyKey: string;
  fencingToken: number;
  errorCode?: string | null;
  errorMessage?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SchedulerLeaderLease {
  shardId: string;
  holderId: string;
  fencingToken: number;
  expiresAt: Date;
  renewedAt: Date;
  metadata?: Record<string, unknown>;
}
