import type { PlatformEventEnvelope } from '@joborc/contracts-platform';

export interface AuditEventRecord {
  id: string;
  eventType: string;
  occurredAt: Date;
  organizationId: string;
  projectId?: string | null;
  actorType: string;
  actorId: string;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  result?: string;
  requestId?: string | null;
  correlationId?: string | null;
  metadata?: Record<string, unknown>;
}

export interface AuditListFilters {
  limit?: number;
  cursor?: string;
  action?: string;
  from?: Date;
  to?: Date;
}

export interface AuditListResult {
  events: AuditEventRecord[];
  nextCursor?: string | null;
}

export interface AuditRepositoryPort {
  record(entry: AuditEventRecord): Promise<void>;
  list(organizationId: string, filters: AuditListFilters): Promise<AuditListResult>;
}

export type RealtimeSubscription = () => void;

/** Bounded reconnect backlog. Older ids are reported as a gap so clients refetch. */
export const REALTIME_BACKLOG_LIMIT = 64;

export interface RealtimeReplayResult {
  events: PlatformEventEnvelope[];
  gap: boolean;
}

export interface RealtimeHubPort {
  publish(channel: string, event: PlatformEventEnvelope): Promise<void>;
  subscribe(
    channel: string,
    handler: (event: PlatformEventEnvelope) => void,
  ): RealtimeSubscription;
  replaySince(channel: string, lastEventId: string): Promise<RealtimeReplayResult>;
}

export function rememberRealtimeEvent(
  backlog: Map<string, PlatformEventEnvelope[]>,
  channel: string,
  event: PlatformEventEnvelope,
  limit = REALTIME_BACKLOG_LIMIT,
): void {
  const list = backlog.get(channel) ?? [];
  list.push(event);
  if (list.length > limit) {
    list.splice(0, list.length - limit);
  }
  backlog.set(channel, list);
}

export function replayRealtimeBacklog(
  backlog: Map<string, PlatformEventEnvelope[]>,
  channel: string,
  lastEventId: string,
): RealtimeReplayResult {
  const list = backlog.get(channel) ?? [];
  const index = list.findIndex((event) => event.eventId === lastEventId);
  if (index === -1) {
    return { events: [], gap: true };
  }
  return { events: list.slice(index + 1), gap: false };
}

export function orgRealtimeChannel(organizationId: string): string {
  return `joborc:rt:org:${organizationId}`;
}
