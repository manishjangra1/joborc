/**
 * @joborc/worker — Scheduler Tick Loop
 * Strictly per /docs/04-backend/scheduler/README.md §26
 */

import {
  FireDueSchedulesUseCase,
  FireDueSchedulesResult,
} from '@joborc/application-schedules';
import { SchedulerLeaderManager } from './leader.js';

export class SchedulerTickLoop {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    private leaderManager: SchedulerLeaderManager,
    private fireDueUseCase: FireDueSchedulesUseCase,
    private intervalMs = 1000,
    private batchSize = 100
  ) { }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.timer = setInterval(() => {
      void this.tick();
    }, this.intervalMs);
  }

  stop(): void {
    this.isRunning = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async tick(): Promise<FireDueSchedulesResult | null> {
    if (!this.leaderManager.isLeader) {
      return null;
    }

    return this.fireDueUseCase.execute({
      fencingToken: this.leaderManager.fencingToken,
      batchSize: this.batchSize,
    });
  }
}
