/**
 * Redis entitlement snapshot cache for billing authorization.
 */
import { createClient, type RedisClientType } from 'redis';
import { EntitlementSnapshot } from '@joborc/domain-billing';
import { EntitlementCachePort } from '@joborc/application-billing';

export class RedisEntitlementCache implements EntitlementCachePort {
  private client: RedisClientType | null = null;

  constructor(private readonly redisUrl: string) {}

  async connect(): Promise<void> {
    if (this.client?.isOpen) return;
    this.client = createClient({ url: this.redisUrl });
    this.client.on('error', (err: unknown) => console.error('[RedisEntitlementCache]', err));
    await this.client.connect();
  }

  private async redis(): Promise<RedisClientType> {
    if (!this.client?.isOpen) await this.connect();
    return this.client!;
  }

  private key(organizationId: string): string {
    return `joborc:entitlement:${organizationId}`;
  }

  async get(organizationId: string): Promise<EntitlementSnapshot | null> {
    const raw = await (await this.redis()).get(this.key(organizationId));
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as EntitlementSnapshot & {
        periodStart: string | Date;
        periodEnd: string | Date;
      };
      return {
        ...parsed,
        periodStart: new Date(parsed.periodStart),
        periodEnd: new Date(parsed.periodEnd),
      };
    } catch {
      return null;
    }
  }

  async set(
    organizationId: string,
    snapshot: EntitlementSnapshot,
    ttlSeconds = 60,
  ): Promise<void> {
    await (await this.redis()).setEx(
      this.key(organizationId),
      ttlSeconds,
      JSON.stringify(snapshot),
    );
  }

  async invalidate(organizationId: string): Promise<void> {
    await (await this.redis()).del(this.key(organizationId));
  }
}
