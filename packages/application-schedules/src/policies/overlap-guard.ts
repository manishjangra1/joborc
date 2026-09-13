/**
 * @joborc/application-schedules — Overlap Guard
 * Strictly per /docs/04-backend/scheduler/README.md §5.6 and /docs/02-architecture/07-scheduler.md §5.6
 */

import { ScheduleRecord } from '../ports/schedule-repository.port.js';
import { ScheduleRunRepository } from '../ports/schedule-run-repository.port.js';

export interface OverlapCheckResult {
  canFire: boolean;
  reason?: string;
}

export class OverlapGuard {
  constructor(private runRepo: ScheduleRunRepository) { }

  async check(schedule: ScheduleRecord): Promise<OverlapCheckResult> {
    if (schedule.overlapPolicy === 'allow') {
      return { canFire: true };
    }

    const lastRun = await this.runRepo.getLastRun(schedule.id);
    if (!lastRun) {
      return { canFire: true };
    }

    if (schedule.overlapPolicy === 'forbid' || schedule.overlapPolicy === 'replace') {
      // If last run is still in progress ('claimed' / 'enqueued')
      if (lastRun.status === 'claimed' || lastRun.status === 'enqueued') {
        return {
          canFire: false,
          reason: `Previous run (${lastRun.id}) is still in state "${lastRun.status}" with overlapPolicy "${schedule.overlapPolicy}"`,
        };
      }
    }

    return { canFire: true };
  }
}
