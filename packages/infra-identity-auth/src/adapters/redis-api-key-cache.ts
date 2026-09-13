/**
 * Redis-backed API key principal cache for multi-instance revoke propagation.
 */
import { createClient, type RedisClientType } from 'redis';
import { ApiKeyCache } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';

export class RedisApiKeyCache implements ApiKeyCache {
  private client: RedisClientType | null = null;

  constructor(private readonly redisUrl: string) {}

  async connect(): Promise<void> {
    if (this.client?.isOpen) return;
    this.client = createClient({ url: this.redisUrl });
    this.client.on('error', (err: unknown) => console.error('[RedisApiKeyCache]', err));
    await this.client.connect();
  }

  private async redis(): Promise<RedisClientType> {
    if (!this.client?.isOpen) await this.connect();
    return this.client!;
  }

  private key(id: string): string {
    return `joborc:apikey:${id}`;
  }

  async get(keyPrefixOrId: string): Promise<(Principal & { type: 'api_key' }) | null> {
    const raw = await (await this.redis()).get(this.key(keyPrefixOrId));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Principal & { type: 'api_key' };
    } catch {
      return null;
    }
  }

  async set(
    keyPrefixOrId: string,
    principal: Principal & { type: 'api_key' },
    ttlSeconds: number,
  ): Promise<void> {
    await (await this.redis()).setEx(this.key(keyPrefixOrId), ttlSeconds, JSON.stringify(principal));
  }

  async delete(keyPrefixOrId: string): Promise<void> {
    await (await this.redis()).del(this.key(keyPrefixOrId));
  }
}
