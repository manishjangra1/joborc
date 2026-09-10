/**
 * @jobinn/application-schedules — Catch-Up Evaluator
 * Strictly per /docs/04-backend/scheduler/README.md §5.5, §34 and ADR-SCH-004
 */

import { CronExpression } from '@jobinn/domain-schedules';
import { ScheduleRecord } from '../ports/schedule-repository.port.js';

export interface CatchUpPlan {
  bucketsToFire: Date[];
  skippedCount: number;
  newCursorAt: Date;
  nextRunAt: Date | null;
}

export class CatchUpEvaluator {
  evaluate(schedule: ScheduleRecord, now: Date): CatchUpPlan {
    if (schedule.kind === 'one_shot') {
      const runAt = schedule.runAt!;
      if (runAt.getTime() <= now.getTime()) {
        return {
          bucketsToFire: [runAt],
          skippedCount: 0,
          newCursorAt: now,
          nextRunAt: null,
        };
      }
      return {
        bucketsToFire: [],
        skippedCount: 0,
        newCursorAt: schedule.catchUpCursorAt,
        nextRunAt: runAt,
      };
    }

    // Cron schedule
    const cron = new CronExpression(schedule.cronExpression!, schedule.timezone);
    const missedRuns = cron.getMissedRuns(schedule.catchUpCursorAt, now, 1000);
    const nextFutureRun = cron.getNextRun(now);

    if (missedRuns.length === 0) {
      return {
        bucketsToFire: [],
        skippedCount: 0,
        newCursorAt: now,
        nextRunAt: nextFutureRun,
      };
    }

    switch (schedule.catchUpPolicy) {
      case 'skip': {
        return {
          bucketsToFire: [],
          skippedCount: missedRuns.length,
          newCursorAt: now,
          nextRunAt: nextFutureRun,
        };
      }

      case 'fire_once': {
        const latestMissed = missedRuns[missedRuns.length - 1]!;
        const skipped = missedRuns.length - 1;
        return {
          bucketsToFire: [latestMissed],
          skippedCount: skipped,
          newCursorAt: now,
          nextRunAt: nextFutureRun,
        };
      }

      case 'fire_all_capped': {
        const cap = Math.min(schedule.maxCatchUp || 10, missedRuns.length);
        const bucketsToFire = missedRuns.slice(0, cap);
        const skippedCount = missedRuns.length - cap;
        return {
          bucketsToFire,
          skippedCount,
          newCursorAt: now,
          nextRunAt: nextFutureRun,
        };
      }

      default: {
        return {
          bucketsToFire: [missedRuns[missedRuns.length - 1]!],
          skippedCount: Math.max(0, missedRuns.length - 1),
          newCursorAt: now,
          nextRunAt: nextFutureRun,
        };
      }
    }
  }
}
