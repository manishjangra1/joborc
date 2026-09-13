/**
 * @joborc/infra-jobs-redis — Redis Worker Presence Repository
 * Keys: joborc:presence:{orgId}:{projectId}:{workerId} (JSON + TTL)
 * Index: joborc:presence:index:{orgId}:{projectId} (SET of workerIds)
 */
import { WorkerPresence } from '@joborc/domain-workers';
import { createClient, type RedisClientType } from 'redis';

interface StoredPresence {
  workerId: string;
  organizationId: string;
  projectId: string;
  queues: string[];
  version?: string;
  startedAt: string;
  lastHeartbeatAt: string;
  lastClaimAt: string;
  activeJobCount: number;
}

function presenceKey(organizationId: string, projectId: string, workerId: string): string {
  return `joborc:presence:${organizationId}:${projectId}:${workerId}`;
}

function indexKey(organizationId: string, projectId: string): string {
  return `joborc:presence:index:${organizationId}:${projectId}`;
}

function serialize(presence: WorkerPresence): string {
  const stored: StoredPresence = {
    workerId: presence.workerId,
    organizationId: presence.organizationId,
    projectId: presence.projectId,
    queues: [...presence.queues],
    version: presence.version,
    startedAt: presence.startedAt.toISOString(),
    lastHeartbeatAt: presence.lastHeartbeatAt.toISOString(),
    lastClaimAt: presence.lastClaimAt.toISOString(),
    activeJobCount: presence.activeJobCount,
  };
  return JSON.stringify(stored);
}

function deserialize(raw: string): WorkerPresence {
  const stored = JSON.parse(raw) as StoredPresence;
  return new WorkerPresence({
    workerId: stored.workerId,
    organizationId: stored.organizationId,
    projectId: stored.projectId,
    queues: stored.queues,
    version: stored.version,
    startedAt: new Date(stored.startedAt),
    lastHeartbeatAt: new Date(stored.lastHeartbeatAt),
    lastClaimAt: new Date(stored.lastClaimAt),
    activeJobCount: stored.activeJobCount,
  });
}

export class RedisWorkerPresenceRepository {
  private client: RedisClientType | null = null;

  constructor(private readonly redisUrl: string) { }

  async connect(): Promise<void> {
    if (this.client?.isOpen) return;
    this.client = createClient({ url: this.redisUrl });
    this.client.on('error', (err: unknown) => {
      console.error('[RedisWorkerPresenceRepository]', err);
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

  async save(presence: WorkerPresence, ttlSeconds = 60): Promise<void> {
    const redis = await this.redis();
    const key = presenceKey(presence.organizationId, presence.projectId, presence.workerId);
    const idx = indexKey(presence.organizationId, presence.projectId);
    await redis
      .multi()
      .set(key, serialize(presence), { EX: ttlSeconds })
      .sAdd(idx, presence.workerId)
      .exec();
  }

  async findByWorkerId(
    organizationId: string,
    projectId: string,
    workerId: string,
  ): Promise<WorkerPresence | null> {
    const redis = await this.redis();
    const raw = await redis.get(presenceKey(organizationId, projectId, workerId));
    return raw ? deserialize(raw) : null;
  }

  async listByOrganizationProject(
    organizationId: string,
    projectId: string,
  ): Promise<WorkerPresence[]> {
    const redis = await this.redis();
    const workerIds = await redis.sMembers(indexKey(organizationId, projectId));
    const results: WorkerPresence[] = [];
    for (const workerId of workerIds) {
      const raw = await redis.get(presenceKey(organizationId, projectId, workerId));
      if (raw) {
        results.push(deserialize(raw));
      } else {
        await redis.sRem(indexKey(organizationId, projectId), workerId);
      }
    }
    return results;
  }

  async remove(organizationId: string, projectId: string, workerId: string): Promise<void> {
    const redis = await this.redis();
    await redis
      .multi()
      .del(presenceKey(organizationId, projectId, workerId))
      .sRem(indexKey(organizationId, projectId), workerId)
      .exec();
  }
}
