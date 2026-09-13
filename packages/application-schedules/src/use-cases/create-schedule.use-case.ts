/**
 * @joborc/application-schedules — Create Schedule Use Case
 * Strictly per /docs/04-backend/scheduler/api.md §12, §20 and /docs/04-backend/scheduler/README.md §8.1
 */

import {
  Schedule,
  ScheduleKind,
  CatchUpPolicy,
  OverlapPolicy,
  CronExpression,
  ScheduleConflictError,
  ScheduleValidationError,
} from '@joborc/domain-schedules';
import { ScheduleRepository, TenantRef, NewScheduleRecord } from '../ports/schedule-repository.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';
import { ScheduleDto, toScheduleDto } from '../dto/schedule.dto.js';

export interface CreateScheduleInput {
  organizationId: string;
  projectId: string;
  name: string;
  description?: string | null;
  kind: ScheduleKind;
  cronExpression?: string | null;
  timezone?: string; // default UTC
  runAt?: string | Date | null;
  queue?: string;
  jobType: string;
  payload?: unknown;
  priority?: number;
  overlapPolicy?: OverlapPolicy;
  catchUpPolicy?: CatchUpPolicy;
  maxCatchUp?: number;
  actorId?: string;
}

export class CreateScheduleUseCase {
  constructor(
    private scheduleRepo: ScheduleRepository,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort
  ) { }

  async execute(input: CreateScheduleInput): Promise<ScheduleDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    // Check name uniqueness per project
    const existing = await this.scheduleRepo.getByName(tenant, input.name);
    if (existing && existing.status !== 'deleted') {
      throw new ScheduleConflictError(`Schedule with name "${input.name}" already exists in project`);
    }

    const now = this.clock.now();
    const tz = input.timezone || 'UTC';
    let runAtDate: Date | null = null;
    let nextRunAt: Date | null = null;

    if (input.kind === 'cron') {
      if (!input.cronExpression) {
        throw new ScheduleValidationError('cronExpression is required for cron schedules');
      }
      const cron = new CronExpression(input.cronExpression, tz);
      nextRunAt = cron.getNextRun(now);
    } else if (input.kind === 'one_shot') {
      if (!input.runAt) {
        throw new ScheduleValidationError('runAt is required for one_shot schedules');
      }
      runAtDate = typeof input.runAt === 'string' ? new Date(input.runAt) : input.runAt;
      if (isNaN(runAtDate.getTime())) {
        throw new ScheduleValidationError('Invalid runAt timestamp');
      }
      if (runAtDate.getTime() < now.getTime()) {
        throw new ScheduleValidationError('runAt must be in the future for one_shot schedules');
      }
      nextRunAt = runAtDate;
    }

    const scheduleId = this.idGenerator.generate();

    // Instantiate domain aggregate for full invariant validation
    const scheduleDomain = new Schedule({
      id: scheduleId,
      organizationId: input.organizationId,
      projectId: input.projectId,
      name: input.name,
      description: input.description,
      kind: input.kind,
      cronExpression: input.cronExpression,
      timezone: tz,
      runAt: runAtDate,
      queueName: input.queue ?? 'default',
      jobType: input.jobType,
      payloadInline: input.payload ?? {},
      priority: input.priority ?? 0,
      catchUpPolicy: input.catchUpPolicy ?? 'fire_once',
      maxCatchUp: input.maxCatchUp ?? 10,
      overlapPolicy: input.overlapPolicy ?? 'forbid',
      nextRunAt,
      catchUpCursorAt: now,
      status: 'active',
      createdByActorId: input.actorId,
      createdAt: now,
      updatedAt: now,
    });

    const newRecord: NewScheduleRecord = {
      id: scheduleDomain.id,
      organizationId: scheduleDomain.organizationId,
      projectId: scheduleDomain.projectId,
      name: scheduleDomain.name,
      description: scheduleDomain.description,
      kind: scheduleDomain.kind,
      cronExpression: scheduleDomain.cronExpression,
      timezone: scheduleDomain.timezone,
      runAt: scheduleDomain.runAt,
      queueName: scheduleDomain.queueName,
      jobType: scheduleDomain.jobType,
      payloadInline: scheduleDomain.payloadInline,
      priority: scheduleDomain.priority,
      catchUpPolicy: scheduleDomain.catchUpPolicy,
      maxCatchUp: scheduleDomain.maxCatchUp,
      overlapPolicy: scheduleDomain.overlapPolicy,
      nextRunAt: scheduleDomain.nextRunAt,
      catchUpCursorAt: scheduleDomain.catchUpCursorAt,
      status: scheduleDomain.status,
      createdByActorId: scheduleDomain.createdByActorId,
      createdAt: scheduleDomain.createdAt,
      updatedAt: scheduleDomain.updatedAt,
      metadata: scheduleDomain.metadata,
    };

    const inserted = await this.scheduleRepo.insert(newRecord);
    return toScheduleDto(inserted);
  }
}
