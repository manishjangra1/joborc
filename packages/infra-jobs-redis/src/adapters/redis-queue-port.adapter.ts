/**
 * @joborc/infra-jobs-redis — Redis QueuePort Adapter (production)
 * Key layout mirrors InMemoryRedisQueuePort:
 *   joborc:{projectId}:q:{queueId}:ready     ZSET score = -priority*1e15 + runAtMs
 *   joborc:{projectId}:q:{queueId}:delayed   ZSET score = runAtMs
 *   joborc:{projectId}:q:{queueId}:inflight  SET
 *   joborc:{projectId}:lease:{jobId}         HASH
 *   joborc:{projectId}:fence:{jobId}         STRING counter
 *   joborc:paused:{projectId}:{queueId}      STRING
 */
import {
  QueuePort,
  TenantScope,
  JobReadyProjection,
  LeaseRequest,
  LeasedMessage,
  NackDisposition,
} from '@joborc/application-jobs';
import { LeaseFenceConflictError } from '@joborc/domain-jobs';
import { createClient, type RedisClientType } from 'redis';

function readyScore(priority: number, runAt: Date): number {
  return -priority * 1e15 + runAt.getTime();
}

function extractJobId(member: string): string {
  if (member.startsWith('{')) {
    try {
      const parsed = JSON.parse(member) as { jobId?: string };
      if (parsed.jobId) return parsed.jobId;
    } catch {
      return member;
    }
  }
  return member;
}

export class RedisQueuePort implements QueuePort {
  private client: RedisClientType | null = null;

  constructor(
    private readonly redisUrl: string,
    private clock?: { now(): Date },
  ) { }

  async connect(): Promise<void> {
    if (this.client?.isOpen) return;
    this.client = createClient({ url: this.redisUrl });
    this.client.on('error', (err: unknown) => {
      console.error('[RedisQueuePort]', err);
    });
    await this.client.connect();
  }

  async disconnect(): Promise<void> {
    if (this.client?.isOpen) {
      await this.client.quit();
    }
    this.client = null;
  }

  private async redis(): Promise<RedisClientType> {
    if (!this.client?.isOpen) {
      await this.connect();
    }
    return this.client!;
  }

  private now(): Date {
    return this.clock ? this.clock.now() : new Date();
  }

  private readyKey(projectId: string, queueId: string): string {
    return `joborc:${projectId}:q:${queueId}:ready`;
  }
  private delayedKey(projectId: string, queueId: string): string {
    return `joborc:${projectId}:q:${queueId}:delayed`;
  }
  private inflightKey(projectId: string, queueId: string): string {
    return `joborc:${projectId}:q:${queueId}:inflight`;
  }
  private leaseKey(projectId: string, jobId: string): string {
    return `joborc:${projectId}:lease:${jobId}`;
  }
  private fenceKey(projectId: string, jobId: string): string {
    return `joborc:${projectId}:fence:${jobId}`;
  }
  private pausedKey(projectId: string, queueId: string): string {
    return `joborc:paused:${projectId}:${queueId}`;
  }

  async projectReady(projection: JobReadyProjection): Promise<void> {
    const r = await this.redis();
    const now = this.now();
    const delayedKey = this.delayedKey(projection.projectId, projection.queueId);
    const readyKey = this.readyKey(projection.projectId, projection.queueId);
    const inflightKey = this.inflightKey(projection.projectId, projection.queueId);
    const leaseKey = this.leaseKey(projection.projectId, projection.jobId);
    const jobId = projection.jobId;

    // Guard: If job is currently in-flight or has an active lease, never re-project into ready/delayed
    const isInflight = await r.sIsMember(inflightKey, jobId);
    const hasLease = await r.exists(leaseKey);
    if (isInflight || hasLease > 0) {
      return;
    }

    // Clean up any existing member for this jobId across ready/delayed to ensure idempotency
    for (const key of [readyKey, delayedKey]) {
      await r.zRem(key, jobId);
      const members = await r.zRange(key, 0, -1);
      for (const m of members) {
        if (extractJobId(m) === jobId) {
          await r.zRem(key, m);
        }
      }
    }

    if (projection.runAt.getTime() > now.getTime()) {
      await r.zAdd(delayedKey, {
        score: projection.runAt.getTime(),
        value: jobId,
      });
    } else {
      await r.zAdd(readyKey, {
        score: readyScore(projection.priority, projection.runAt),
        value: jobId,
      });
    }
  }

  async lease(req: LeaseRequest): Promise<LeasedMessage[]> {
    const r = await this.redis();
    if (await r.exists(this.pausedKey(req.scope.projectId, req.queueId))) {
      return [];
    }

    const now = this.now();
    const delayedKey = this.delayedKey(req.scope.projectId, req.queueId);
    const readyKey = this.readyKey(req.scope.projectId, req.queueId);

    // Promote matured delayed jobs
    const due = await r.zRangeByScore(delayedKey, 0, now.getTime());
    for (const member of due) {
      const jobId = extractJobId(member);
      await r.zRem(delayedKey, member);
      await r.zAdd(readyKey, {
        score: readyScore(0, now),
        value: jobId,
      });
    }

    const members = await r.zRange(readyKey, 0, req.maxMessages - 1);
    const leased: LeasedMessage[] = [];
    const deadline = new Date(now.getTime() + req.visibilityTimeoutSeconds * 1000);
    const inflight = this.inflightKey(req.scope.projectId, req.queueId);

    for (const member of members) {
      const removed = await r.zRem(readyKey, member);
      if (removed === 0) continue;
      const jobId = extractJobId(member);
      const fence = await r.incr(this.fenceKey(req.scope.projectId, jobId));
      const leaseToken = `lease_${jobId}_f${fence}_${now.getTime()}`;
      await r.hSet(this.leaseKey(req.scope.projectId, jobId), {
        workerId: req.workerId,
        leaseToken,
        fenceToken: String(fence),
        visibilityDeadline: deadline.toISOString(),
        queueId: req.queueId,
      });
      await r.sAdd(inflight, jobId);
      leased.push({
        jobId,
        queueId: req.queueId,
        workerId: req.workerId,
        leaseToken,
        fenceToken: fence,
        visibilityDeadline: deadline,
      });
    }

    return leased;
  }

  private matchLeaseFence(
    stored: { leaseToken: string; fenceToken: string },
    leaseToken: string,
  ): boolean {
    if (stored.leaseToken === leaseToken) return true;
    if (leaseToken.includes('.')) {
      try {
        const claims = JSON.parse(Buffer.from(leaseToken.split('.')[0]!, 'base64url').toString('utf8'));
        return typeof claims.fence === 'number' && String(claims.fence) === stored.fenceToken;
      } catch {
        return false;
      }
    }
    return false;
  }

  private async requireLease(scope: TenantScope, jobId: string, leaseToken: string) {
    const r = await this.redis();
    const key = this.leaseKey(scope.projectId, jobId);
    const stored = await r.hGetAll(key);
    if (!stored.leaseToken || !this.matchLeaseFence(stored as { leaseToken: string; fenceToken: string }, leaseToken)) {
      throw new LeaseFenceConflictError(
        `Invalid or expired lease token for job '${jobId}'. Stored lease token does not match.`,
      );
    }
    return { r, key, stored };
  }

  async ack(scope: TenantScope, jobId: string, leaseToken: string): Promise<void> {
    const { r, key, stored } = await this.requireLease(scope, jobId, leaseToken);
    await r.del(key);
    await r.sRem(this.inflightKey(scope.projectId, stored.queueId!), jobId);
  }

  async nack(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    disposition: NackDisposition,
  ): Promise<void> {
    const { r, key, stored } = await this.requireLease(scope, jobId, leaseToken);
    const queueId = stored.queueId!;
    await r.del(key);
    await r.sRem(this.inflightKey(scope.projectId, queueId), jobId);

    if (disposition.type === 'requeue') {
      const now = this.now();
      const targetTime = disposition.availableAt ?? now;
      if (targetTime.getTime() > now.getTime()) {
        await r.zAdd(this.delayedKey(scope.projectId, queueId), {
          score: targetTime.getTime(),
          value: jobId,
        });
      } else {
        await r.zAdd(this.readyKey(scope.projectId, queueId), {
          score: readyScore(0, targetTime),
          value: jobId,
        });
      }
    }
  }

  async extendVisibility(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    visibilityTimeoutSeconds: number,
  ): Promise<{ visibilityDeadline: Date }> {
    const { r, key } = await this.requireLease(scope, jobId, leaseToken);
    const newDeadline = new Date(this.now().getTime() + visibilityTimeoutSeconds * 1000);
    await r.hSet(key, { visibilityDeadline: newDeadline.toISOString() });
    return { visibilityDeadline: newDeadline };
  }

  async remove(scope: TenantScope, queueId: string, jobId: string): Promise<void> {
    const r = await this.redis();
    for (const key of [this.readyKey(scope.projectId, queueId), this.delayedKey(scope.projectId, queueId)]) {
      await r.zRem(key, jobId);
      const members = await r.zRange(key, 0, -1);
      for (const m of members) {
        if (extractJobId(m) === jobId) {
          await r.zRem(key, m);
        }
      }
    }
    await r.sRem(this.inflightKey(scope.projectId, queueId), jobId);
    await r.del(this.leaseKey(scope.projectId, jobId));
  }

  async pause(scope: TenantScope, queueId: string): Promise<void> {
    const r = await this.redis();
    await r.set(this.pausedKey(scope.projectId, queueId), '1');
  }

  async resume(scope: TenantScope, queueId: string): Promise<void> {
    const r = await this.redis();
    await r.del(this.pausedKey(scope.projectId, queueId));
  }
}
