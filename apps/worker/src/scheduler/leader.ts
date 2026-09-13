/**
 * @joborc/worker — Scheduler Leader Manager
 * Strictly per /docs/04-backend/scheduler/README.md §35 and /docs/02-architecture/07-scheduler.md §5.3
 */

import { SchedulerLeaderPort } from '@joborc/application-schedules';

export class SchedulerLeaderManager {
  private holding = false;
  private currentFence = 0;
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private leaderPort: SchedulerLeaderPort,
    private shardId = 'default',
    private holderId = `worker-${Math.random().toString(36).substring(2, 9)}`,
    private ttlSeconds = 30,
    private heartbeatIntervalMs = 10000
  ) { }

  get isLeader(): boolean {
    return this.holding;
  }

  get fencingToken(): number {
    return this.currentFence;
  }

  get nodeId(): string {
    return this.holderId;
  }

  async start(): Promise<void> {
    await this.tickHeartbeat();
    this.timer = setInterval(() => {
      void this.tickHeartbeat();
    }, this.heartbeatIntervalMs);
  }

  async stop(): Promise<void> {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.holding) {
      try {
        await this.leaderPort.release(this.shardId, this.holderId, this.currentFence);
      } catch {
        // ignore release errors on shutdown
      }
      this.holding = false;
    }
  }

  async tickHeartbeat(): Promise<void> {
    if (this.holding) {
      const renewed = await this.leaderPort.renew(
        this.shardId,
        this.holderId,
        this.currentFence,
        this.ttlSeconds
      );
      if (!renewed) {
        this.holding = false;
      }
    } else {
      const res = await this.leaderPort.tryAcquire(
        this.shardId,
        this.holderId,
        this.ttlSeconds
      );
      if (res.acquired) {
        this.holding = true;
        this.currentFence = res.fencingToken;
      }
    }
  }
}
