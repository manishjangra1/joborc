/**
 * Redis-backed pending TOTP login challenge store for multi-instance APIs.
 */
import { createClient, type RedisClientType } from 'redis';
import { TotpPendingLoginStore, TotpPendingLoginRecord } from '@joborc/application-identity';

export class RedisTotpPendingLoginStore implements TotpPendingLoginStore {
  private client: RedisClientType | null = null;

  constructor(private readonly redisUrl: string) {}

  async connect(): Promise<void> {
    if (this.client?.isOpen) return;
    this.client = createClient({ url: this.redisUrl });
    this.client.on('error', (err: unknown) => console.error('[RedisTotpPendingLoginStore]', err));
    await this.client.connect();
  }

  private async redis(): Promise<RedisClientType> {
    if (!this.client?.isOpen) await this.connect();
    return this.client!;
  }

  private key(tokenHash: string): string {
    return `joborc:totp-pending:${tokenHash}`;
  }

  async put(tokenHash: string, userId: string, expiresAt: Date): Promise<void> {
    const ttlMs = Math.max(1, expiresAt.getTime() - Date.now());
    const ttlSeconds = Math.max(1, Math.ceil(ttlMs / 1000));
    await (await this.redis()).setEx(
      this.key(tokenHash),
      ttlSeconds,
      JSON.stringify({ userId, expiresAt: expiresAt.toISOString() }),
    );
  }

  async consumeValid(tokenHash: string): Promise<TotpPendingLoginRecord | null> {
    const redis = await this.redis();
    const k = this.key(tokenHash);
    const raw = await redis.get(k);
    if (!raw) return null;
    await redis.del(k);
    try {
      const parsed = JSON.parse(raw) as { userId: string; expiresAt: string };
      const expiresAt = new Date(parsed.expiresAt);
      if (expiresAt.getTime() <= Date.now()) return null;
      return { userId: parsed.userId, expiresAt };
    } catch {
      return null;
    }
  }
}
