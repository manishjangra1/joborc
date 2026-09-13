/**
 * @joborc/infra-schedules-postgres — In-Memory Leader Election Adapter
 */

import {
  SchedulerLeaderPort,
  AcquireLeaderResult,
} from '@joborc/application-schedules';

export class InMemorySchedulerLeaderAdapter implements SchedulerLeaderPort {
  private leases: Map<
    string,
    { holderId: string; fencingToken: number; expiresAt: Date }
  > = new Map();

  async tryAcquire(
    shardId: string,
    holderId: string,
    ttlSeconds: number
  ): Promise<AcquireLeaderResult> {
    const now = new Date();
    const existing = this.leases.get(shardId);

    if (!existing || existing.expiresAt.getTime() < now.getTime()) {
      const nextFence = (existing?.fencingToken ?? 0) + 1;
      const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      this.leases.set(shardId, {
        holderId,
        fencingToken: nextFence,
        expiresAt,
      });
      return { acquired: true, fencingToken: nextFence };
    }

    if (existing.holderId === holderId) {
      existing.expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      return { acquired: true, fencingToken: existing.fencingToken };
    }

    return { acquired: false, fencingToken: existing.fencingToken };
  }

  async renew(
    shardId: string,
    holderId: string,
    fencingToken: number,
    ttlSeconds: number
  ): Promise<boolean> {
    const now = new Date();
    const existing = this.leases.get(shardId);

    if (
      existing &&
      existing.holderId === holderId &&
      existing.fencingToken === fencingToken &&
      existing.expiresAt.getTime() >= now.getTime()
    ) {
      existing.expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      return true;
    }

    return false;
  }

  async release(
    shardId: string,
    holderId: string,
    fencingToken: number
  ): Promise<void> {
    const existing = this.leases.get(shardId);
    if (
      existing &&
      existing.holderId === holderId &&
      existing.fencingToken === fencingToken
    ) {
      existing.expiresAt = new Date(0);
    }
  }
}
