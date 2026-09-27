import type { PlatformEventEnvelope } from '@joborc/contracts-platform';
import {
  REALTIME_BACKLOG_LIMIT,
  type RealtimeHubPort,
  type RealtimeReplayResult,
  type RealtimeSubscription,
} from '@joborc/application-platform';
import { createClient, type RedisClientType } from 'redis';

export class RedisRealtimeHub implements RealtimeHubPort {
  private publisher: RedisClientType | null = null;
  private subscriber: RedisClientType | null = null;
  private readonly channelHandlers = new Map<
    string,
    Set<(event: PlatformEventEnvelope) => void>
  >();
  private readonly subscribedChannels = new Set<string>();
  private connectPromise: Promise<void> | null = null;

  constructor(private readonly redisUrl: string) {}

  private async ensureClients(): Promise<void> {
    if (this.connectPromise) {
      await this.connectPromise;
      return;
    }
    this.connectPromise = (async () => {
      if (!this.publisher) {
        this.publisher = createClient({ url: this.redisUrl });
        this.publisher.on('error', (err: unknown) => {
          console.error('[RedisRealtimeHub:publisher]', err);
        });
        await this.publisher.connect();
      }
      if (!this.subscriber) {
        this.subscriber = createClient({ url: this.redisUrl });
        this.subscriber.on('error', (err: unknown) => {
          console.error('[RedisRealtimeHub:subscriber]', err);
        });
        await this.subscriber.connect();
      }
    })();
    await this.connectPromise;
  }

  async connect(): Promise<void> {
    await this.ensureClients();
  }

  async disconnect(): Promise<void> {
    if (this.publisher?.isOpen) await this.publisher.quit();
    if (this.subscriber?.isOpen) await this.subscriber.quit();
    this.publisher = null;
    this.subscriber = null;
    this.connectPromise = null;
    this.subscribedChannels.clear();
    this.channelHandlers.clear();
  }

  private async ensureChannelSubscribed(channel: string): Promise<void> {
    await this.ensureClients();
    if (this.subscribedChannels.has(channel) || !this.subscriber) return;
    this.subscribedChannels.add(channel);
    await this.subscriber.subscribe(channel, (message) => {
      const handlers = this.channelHandlers.get(channel);
      if (!handlers?.size) return;
      try {
        const event = JSON.parse(message) as PlatformEventEnvelope;
        for (const handler of handlers) {
          handler(event);
        }
      } catch (err) {
        console.error('[RedisRealtimeHub] failed to parse message', err);
      }
    });
  }

  async publish(channel: string, event: PlatformEventEnvelope): Promise<void> {
    await this.ensureClients();
    const body = JSON.stringify(event);
    await this.publisher!.publish(channel, body);
    const logKey = `${channel}:backlog`;
    await this.publisher!.rPush(logKey, body);
    await this.publisher!.lTrim(logKey, -REALTIME_BACKLOG_LIMIT, -1);
  }

  async replaySince(channel: string, lastEventId: string): Promise<RealtimeReplayResult> {
    await this.ensureClients();
    const raw = await this.publisher!.lRange(`${channel}:backlog`, 0, -1);
    const events: PlatformEventEnvelope[] = [];
    for (const item of raw) {
      try {
        events.push(JSON.parse(item) as PlatformEventEnvelope);
      } catch {
        // skip corrupt backlog entries
      }
    }
    const index = events.findIndex((event) => event.eventId === lastEventId);
    if (index === -1) return { events: [], gap: true };
    return { events: events.slice(index + 1), gap: false };
  }

  subscribe(channel: string, handler: (event: PlatformEventEnvelope) => void): RealtimeSubscription {
    let set = this.channelHandlers.get(channel);
    if (!set) {
      set = new Set();
      this.channelHandlers.set(channel, set);
    }
    set.add(handler);
    void this.ensureChannelSubscribed(channel);
    return () => {
      const current = this.channelHandlers.get(channel);
      current?.delete(handler);
      if (current && current.size === 0) {
        this.channelHandlers.delete(channel);
      }
    };
  }
}
