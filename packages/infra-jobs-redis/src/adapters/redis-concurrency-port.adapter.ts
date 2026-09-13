/**
 * Redis concurrency slots for worker claim fairness across API instances.
 * Implements ConcurrencyPort shape from @joborc/application-workers (no package dep to avoid cycles).
 */
import { createClient, type RedisClientType } from 'redis';

export class RedisConcurrencyPort {
  private client: RedisClientType | null = null;
  private readonly limits = new Map<string, number>();

  constructor(private readonly redisUrl: string) {}

  async connect(): Promise<void> {
    if (this.client?.isOpen) return;
    this.client = createClient({ url: this.redisUrl });
    this.client.on('error', (err: unknown) => console.error('[RedisConcurrencyPort]', err));
    await this.client.connect();
  }

  private async redis(): Promise<RedisClientType> {
    if (!this.client?.isOpen) await this.connect();
    return this.client!;
  }

  private counterKey(projectId: string, queueId: string): string {
    return `joborc:concurrency:${projectId}:${queueId}`;
  }

  setQueueLimit(projectId: string, queueId: string, limit: number): void {
    this.limits.set(`${projectId}:${queueId}`, limit);
  }

  async tryAcquire(projectId: string, queueId: string, count: number): Promise<boolean> {
    if (count <= 0) return true;
    const redis = await this.redis();
    const key = this.counterKey(projectId, queueId);
    const limit = this.limits.get(`${projectId}:${queueId}`) ?? Number.MAX_SAFE_INTEGER;
    const next = await redis.incrBy(key, count);
    if (next > limit) {
      await redis.decrBy(key, count);
      return false;
    }
    return true;
  }

  async release(projectId: string, queueId: string, count: number): Promise<void> {
    if (count <= 0) return;
    const redis = await this.redis();
    const key = this.counterKey(projectId, queueId);
    const value = await redis.decrBy(key, count);
    if (value < 0) {
      await redis.set(key, '0');
    }
  }

  async getInFlight(projectId: string, queueId: string): Promise<number> {
    const raw = await (await this.redis()).get(this.counterKey(projectId, queueId));
    return raw ? Number.parseInt(raw, 10) || 0 : 0;
  }
}
