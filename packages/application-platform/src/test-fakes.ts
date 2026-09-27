import type {
  AuditEventRecord,
  AuditListFilters,
  AuditListResult,
  AuditRepositoryPort,
  RealtimeHubPort,
  RealtimeReplayResult,
  RealtimeSubscription,
} from './ports.js';
import { rememberRealtimeEvent, replayRealtimeBacklog } from './ports.js';
import type { PlatformEventEnvelope } from '@joborc/contracts-platform';

export class FakeAuditRepository implements AuditRepositoryPort {
  public readonly records: AuditEventRecord[] = [];

  async record(entry: AuditEventRecord): Promise<void> {
    this.records.push({ ...entry });
  }

  async list(organizationId: string, filters: AuditListFilters): Promise<AuditListResult> {
    let rows = this.records.filter((r) => r.organizationId === organizationId);
    if (filters.action) {
      rows = rows.filter((r) => r.action === filters.action);
    }
    if (filters.from) {
      rows = rows.filter((r) => r.occurredAt >= filters.from!);
    }
    if (filters.to) {
      rows = rows.filter((r) => r.occurredAt <= filters.to!);
    }
    rows.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
    const limit = Math.min(filters.limit ?? 50, 200);
    const slice = rows.slice(0, limit);
    return { events: slice, nextCursor: rows.length > limit ? 'more' : null };
  }
}

export class InMemoryRealtimeHub implements RealtimeHubPort {
  private readonly handlers = new Map<string, Set<(event: PlatformEventEnvelope) => void>>();
  private readonly backlog = new Map<string, PlatformEventEnvelope[]>();

  async publish(channel: string, event: PlatformEventEnvelope): Promise<void> {
    rememberRealtimeEvent(this.backlog, channel, event);
    const set = this.handlers.get(channel);
    if (!set) return;
    for (const handler of set) {
      handler(event);
    }
  }

  async replaySince(channel: string, lastEventId: string): Promise<RealtimeReplayResult> {
    return replayRealtimeBacklog(this.backlog, channel, lastEventId);
  }

  subscribe(channel: string, handler: (event: PlatformEventEnvelope) => void): RealtimeSubscription {
    let set = this.handlers.get(channel);
    if (!set) {
      set = new Set();
      this.handlers.set(channel, set);
    }
    set.add(handler);
    return () => {
      set!.delete(handler);
      if (set!.size === 0) {
        this.handlers.delete(channel);
      }
    };
  }
}
