/**
 * @joborc/infra-jobs-redis — Redis QueuePort Adapter
 * Strictly per /docs/02-architecture/06-queue-layer.md §5.5, §12.1 and /docs/04-backend/queue-service/README.md §10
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

interface StoredLease {
  workerId: string;
  leaseToken: string;
  fenceToken: number;
  visibilityDeadline: Date;
  queueId: string;
}

interface QueuedItem {
  jobId: string;
  priority: number;
  runAt: Date;
}

export class InMemoryRedisQueuePort implements QueuePort {
  // Key: `joborc:{projectId}:q:{queueId}:ready` -> map of jobId -> QueuedItem
  private readyZsets: Map<string, Map<string, QueuedItem>> = new Map();

  // Key: `joborc:{projectId}:q:{queueId}:delayed` -> map of jobId -> QueuedItem
  private delayedZsets: Map<string, Map<string, QueuedItem>> = new Map();

  // Key: `joborc:{projectId}:lease:{jobId}` -> StoredLease
  private leases: Map<string, StoredLease> = new Map();

  // Key: `joborc:{projectId}:q:{queueId}:inflight` -> Set of jobId
  private inflightSets: Map<string, Set<string>> = new Map();

  // Monotonic fence counter per job
  private jobFenceCounters: Map<string, number> = new Map();

  // Paused queues set
  private pausedQueues: Set<string> = new Set();

  constructor(private clock?: { now(): Date }) { }

  private now(): Date {
    return this.clock ? this.clock.now() : new Date();
  }

  private getReadyKey(projectId: string, queueId: string): string {
    return `joborc:${projectId}:q:${queueId}:ready`;
  }

  private getDelayedKey(projectId: string, queueId: string): string {
    return `joborc:${projectId}:q:${queueId}:delayed`;
  }

  private getInflightKey(projectId: string, queueId: string): string {
    return `joborc:${projectId}:q:${queueId}:inflight`;
  }

  private getLeaseKey(projectId: string, jobId: string): string {
    return `joborc:${projectId}:lease:${jobId}`;
  }

  async projectReady(projection: JobReadyProjection): Promise<void> {
    const now = this.now();
    const isDelayed = projection.runAt.getTime() > now.getTime();

    if (isDelayed) {
      const key = this.getDelayedKey(projection.projectId, projection.queueId);
      if (!this.delayedZsets.has(key)) {
        this.delayedZsets.set(key, new Map());
      }
      this.delayedZsets.get(key)!.set(projection.jobId, {
        jobId: projection.jobId,
        priority: projection.priority,
        runAt: projection.runAt,
      });
    } else {
      const key = this.getReadyKey(projection.projectId, projection.queueId);
      if (!this.readyZsets.has(key)) {
        this.readyZsets.set(key, new Map());
      }
      this.readyZsets.get(key)!.set(projection.jobId, {
        jobId: projection.jobId,
        priority: projection.priority,
        runAt: projection.runAt,
      });
    }
  }

  async lease(req: LeaseRequest): Promise<LeasedMessage[]> {
    if (this.pausedQueues.has(`${req.scope.projectId}:${req.queueId}`)) {
      return [];
    }

    const now = this.now();

    // Promote delayed items that have matured
    const delayedKey = this.getDelayedKey(req.scope.projectId, req.queueId);
    const delayedMap = this.delayedZsets.get(delayedKey);
    const readyKey = this.getReadyKey(req.scope.projectId, req.queueId);

    if (delayedMap && delayedMap.size > 0) {
      if (!this.readyZsets.has(readyKey)) {
        this.readyZsets.set(readyKey, new Map());
      }
      const readyMapTarget = this.readyZsets.get(readyKey)!;
      for (const [jobId, item] of delayedMap.entries()) {
        if (item.runAt.getTime() <= now.getTime()) {
          delayedMap.delete(jobId);
          readyMapTarget.set(jobId, item);
        }
      }
    }

    const readyMap = this.readyZsets.get(readyKey);
    if (!readyMap || readyMap.size === 0) {
      return [];
    }

    const items = Array.from(readyMap.values());
    // Sort by priority DESC, runAt ASC
    items.sort((a, b) => b.priority - a.priority || a.runAt.getTime() - b.runAt.getTime());

    const toLease = items.slice(0, req.maxMessages);
    const deadline = new Date(now.getTime() + req.visibilityTimeoutSeconds * 1000);
    const leasedMessages: LeasedMessage[] = [];

    const inflightKey = this.getInflightKey(req.scope.projectId, req.queueId);
    if (!this.inflightSets.has(inflightKey)) {
      this.inflightSets.set(inflightKey, new Set());
    }
    const inflightSet = this.inflightSets.get(inflightKey)!;

    for (const item of toLease) {
      readyMap.delete(item.jobId);
      inflightSet.add(item.jobId);

      const nextFence = (this.jobFenceCounters.get(item.jobId) ?? 0) + 1;
      this.jobFenceCounters.set(item.jobId, nextFence);

      const leaseToken = `lease_${item.jobId}_f${nextFence}_${now.getTime()}`;
      const leaseKey = this.getLeaseKey(req.scope.projectId, item.jobId);

      this.leases.set(leaseKey, {
        workerId: req.workerId,
        leaseToken,
        fenceToken: nextFence,
        visibilityDeadline: deadline,
        queueId: req.queueId,
      });

      leasedMessages.push({
        jobId: item.jobId,
        queueId: req.queueId,
        workerId: req.workerId,
        leaseToken,
        fenceToken: nextFence,
        visibilityDeadline: deadline,
      });
    }

    return leasedMessages;
  }

  private matchLeaseFence(stored: StoredLease, leaseToken: string): boolean {
    if (stored.leaseToken === leaseToken) {
      return true;
    }
    if (leaseToken.includes('.')) {
      try {
        const headerAndPayload = leaseToken.split('.');
        const claims = JSON.parse(Buffer.from(headerAndPayload[0]!, 'base64url').toString('utf8'));
        if (typeof claims.fence === 'number') {
          return stored.fenceToken === claims.fence;
        }
      } catch {
        return false;
      }
    }
    return false;
  }

  async ack(scope: TenantScope, jobId: string, leaseToken: string): Promise<void> {
    const leaseKey = this.getLeaseKey(scope.projectId, jobId);
    const stored = this.leases.get(leaseKey);

    if (!stored || !this.matchLeaseFence(stored, leaseToken)) {
      throw new LeaseFenceConflictError(
        `Invalid or expired lease token for job '${jobId}'. Stored lease token does not match.`
      );
    }

    this.leases.delete(leaseKey);

    const inflightKey = this.getInflightKey(scope.projectId, stored.queueId);
    this.inflightSets.get(inflightKey)?.delete(jobId);
  }

  async nack(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    disposition: NackDisposition
  ): Promise<void> {
    const leaseKey = this.getLeaseKey(scope.projectId, jobId);
    const stored = this.leases.get(leaseKey);

    if (!stored || !this.matchLeaseFence(stored, leaseToken)) {
      throw new LeaseFenceConflictError(
        `Invalid or expired lease token for job '${jobId}' on nack.`
      );
    }

    this.leases.delete(leaseKey);
    const inflightKey = this.getInflightKey(scope.projectId, stored.queueId);
    this.inflightSets.get(inflightKey)?.delete(jobId);

    if (disposition.type === 'requeue') {
      const now = this.now();
      const targetTime = disposition.availableAt ?? now;
      if (targetTime.getTime() > now.getTime()) {
        const delayedKey = this.getDelayedKey(scope.projectId, stored.queueId);
        if (!this.delayedZsets.has(delayedKey)) {
          this.delayedZsets.set(delayedKey, new Map());
        }
        this.delayedZsets.get(delayedKey)!.set(jobId, {
          jobId,
          priority: 0,
          runAt: targetTime,
        });
      } else {
        const readyKey = this.getReadyKey(scope.projectId, stored.queueId);
        if (!this.readyZsets.has(readyKey)) {
          this.readyZsets.set(readyKey, new Map());
        }
        this.readyZsets.get(readyKey)!.set(jobId, {
          jobId,
          priority: 0,
          runAt: targetTime,
        });
      }
    }
  }

  async extendVisibility(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    visibilityTimeoutSeconds: number
  ): Promise<{ visibilityDeadline: Date }> {
    const leaseKey = this.getLeaseKey(scope.projectId, jobId);
    const stored = this.leases.get(leaseKey);

    if (!stored || !this.matchLeaseFence(stored, leaseToken)) {
      throw new LeaseFenceConflictError(
        `Invalid or expired lease token for job '${jobId}' on heartbeat extend.`
      );
    }

    const now = this.now();
    const newDeadline = new Date(now.getTime() + visibilityTimeoutSeconds * 1000);
    stored.visibilityDeadline = newDeadline;

    return { visibilityDeadline: newDeadline };
  }

  async remove(scope: TenantScope, queueId: string, jobId: string): Promise<void> {
    const readyKey = this.getReadyKey(scope.projectId, queueId);
    this.readyZsets.get(readyKey)?.delete(jobId);

    const delayedKey = this.getDelayedKey(scope.projectId, queueId);
    this.delayedZsets.get(delayedKey)?.delete(jobId);

    const inflightKey = this.getInflightKey(scope.projectId, queueId);
    this.inflightSets.get(inflightKey)?.delete(jobId);

    const leaseKey = this.getLeaseKey(scope.projectId, jobId);
    this.leases.delete(leaseKey);
  }

  async pause(scope: TenantScope, queueId: string): Promise<void> {
    this.pausedQueues.add(`${scope.projectId}:${queueId}`);
  }

  async resume(scope: TenantScope, queueId: string): Promise<void> {
    this.pausedQueues.delete(`${scope.projectId}:${queueId}`);
  }

  // Inspection helpers for testing & reconciliation
  isReady(projectId: string, queueId: string, jobId: string): boolean {
    const readyKey = this.getReadyKey(projectId, queueId);
    return this.readyZsets.get(readyKey)?.has(jobId) ?? false;
  }

  isDelayed(projectId: string, queueId: string, jobId: string): boolean {
    const delayedKey = this.getDelayedKey(projectId, queueId);
    return this.delayedZsets.get(delayedKey)?.has(jobId) ?? false;
  }

  getLease(projectId: string, jobId: string): StoredLease | undefined {
    return this.leases.get(this.getLeaseKey(projectId, jobId));
  }

  clear(): void {
    this.readyZsets.clear();
    this.delayedZsets.clear();
    this.leases.clear();
    this.inflightSets.clear();
    this.jobFenceCounters.clear();
    this.pausedQueues.clear();
  }
}
