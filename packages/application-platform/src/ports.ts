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

export interface RealtimeHubPort {
  publish(channel: string, event: PlatformEventEnvelope): Promise<void>;
  subscribe(
    channel: string,
    handler: (event: PlatformEventEnvelope) => void,
  ): RealtimeSubscription;
}

export function orgRealtimeChannel(organizationId: string): string {
  return `joborc:rt:org:${organizationId}`;
}
