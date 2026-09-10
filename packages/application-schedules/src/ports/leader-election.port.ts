/**
 * @jobinn/application-schedules — Leader Election Port
 * Strictly per /docs/04-backend/scheduler/README.md §11, §35 and /docs/02-architecture/07-scheduler.md §5.3
 */

export interface AcquireLeaderResult {
  acquired: boolean;
  fencingToken: number;
}

export interface SchedulerLeaderPort {
  tryAcquire(shardId: string, holderId: string, ttlSeconds: number): Promise<AcquireLeaderResult>;
  renew(shardId: string, holderId: string, fencingToken: number, ttlSeconds: number): Promise<boolean>;
  release(shardId: string, holderId: string, fencingToken: number): Promise<void>;
}
