/**
 * @jobinn/application-schedules — Fire Due Schedules Use Case (Scheduler Tick Service)
 * Strictly per /docs/04-backend/scheduler/README.md §26, §31 and /docs/02-architecture/07-scheduler.md §5.4
 */

import {
  toFireBucket,
  buildScheduleFireIdempotencyKey,
} from '@jobinn/domain-schedules';
import { ScheduleRepository, ScheduleRecord } from '../ports/schedule-repository.port.js';
import { ScheduleRunRepository } from '../ports/schedule-run-repository.port.js';
import { JobEnqueuePort } from '../ports/job-enqueue.port.js';
import { ClockPort } from '../ports/clock.port.js';
import { CatchUpEvaluator } from '../policies/catch-up-evaluator.js';
import { OverlapGuard } from '../policies/overlap-guard.js';

export interface FireDueSchedulesInput {
  shardId?: string;
  fencingToken: number;
  batchSize?: number;
}

export interface FireDueSchedulesResult {
  dueCount: number;
  firedCount: number;
  skippedOverlapCount: number;
  skippedCatchUpCount: number;
  failedCount: number;
}

export class FireDueSchedulesUseCase {
  private catchUpEvaluator: CatchUpEvaluator;
  private overlapGuard: OverlapGuard;

  constructor(
    private scheduleRepo: ScheduleRepository,
    private runRepo: ScheduleRunRepository,
    private jobEnqueuePort: JobEnqueuePort,
    private clock: ClockPort
  ) {
    this.catchUpEvaluator = new CatchUpEvaluator();
    this.overlapGuard = new OverlapGuard(runRepo);
  }

  async execute(input: FireDueSchedulesInput): Promise<FireDueSchedulesResult> {
    const now = this.clock.now();
    const batchSize = input.batchSize ?? 100;
    const dueSchedules = await this.scheduleRepo.listDue(now, batchSize);

    const stats: FireDueSchedulesResult = {
      dueCount: dueSchedules.length,
      firedCount: 0,
      skippedOverlapCount: 0,
      skippedCatchUpCount: 0,
      failedCount: 0,
    };

    for (const schedule of dueSchedules) {
      await this.processSingleSchedule(schedule, input.fencingToken, now, stats);
    }

    return stats;
  }

  private async processSingleSchedule(
    schedule: ScheduleRecord,
    fencingToken: number,
    now: Date,
    stats: FireDueSchedulesResult
  ): Promise<void> {
    // 1. Overlap check
    const overlapCheck = await this.overlapGuard.check(schedule);
    if (!overlapCheck.canFire) {
      stats.skippedOverlapCount++;
      return;
    }

    // 2. Evaluate Catch-Up plan
    const plan = this.catchUpEvaluator.evaluate(schedule, now);
    stats.skippedCatchUpCount += plan.skippedCount;

    let lastFiredJobId: string | undefined;
    let lastFireAt: Date | undefined;

    // 3. Fire each planned bucket
    for (const nominalFireAt of plan.bucketsToFire) {
      const fireBucket = toFireBucket(nominalFireAt);
      const idempotencyKey = buildScheduleFireIdempotencyKey(schedule.id, fireBucket);

      const beginResult = await this.runRepo.tryBeginFire({
        organizationId: schedule.organizationId,
        projectId: schedule.projectId,
        scheduleId: schedule.id,
        fireBucket,
        nominalFireAt,
        status: 'claimed',
        idempotencyKey,
        fencingToken,
      });

      if (beginResult.status === 'exists') {
        // Duplicate tick suppressed
        continue;
      }

      try {
        // Enqueue job via Jobs ACL (PC-01: same lifecycle)
        const enqueueResult = await this.jobEnqueuePort.enqueue({
          organizationId: schedule.organizationId,
          projectId: schedule.projectId,
          queueName: schedule.queueName ?? 'default',
          jobType: schedule.jobType,
          payload: schedule.payloadInline ?? {},
          priority: schedule.priority,
          idempotencyKey,
          scheduledJobId: schedule.id,
        });

        await this.runRepo.recordOutcome(
          schedule.id,
          fireBucket,
          'enqueued',
          enqueueResult.jobId
        );

        lastFiredJobId = enqueueResult.jobId;
        lastFireAt = now;
        stats.firedCount++;
      } catch (err: unknown) {
        stats.failedCount++;
        const errorMessage = err instanceof Error ? err.message : String(err);
        await this.runRepo.recordOutcome(
          schedule.id,
          fireBucket,
          'enqueue_failed',
          null,
          'JOBINN-ENQUEUE-FAILED',
          errorMessage
        );
      }
    }

    // 4. Advance schedule due cursor & next_run_at
    await this.scheduleRepo.advance(schedule.id, {
      nextRunAt: plan.nextRunAt,
      catchUpCursorAt: plan.newCursorAt,
      lastFireAt,
      lastJobId: lastFiredJobId,
      status: schedule.kind === 'one_shot' && plan.nextRunAt === null ? 'completed' : schedule.status,
    });
  }
}
