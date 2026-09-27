import type {
  AuditEventRecord,
  AuditListFilters,
  AuditListResult,
  AuditRepositoryPort,
  RealtimeHubPort,
} from './ports.js';
import { orgRealtimeChannel } from './ports.js';
import type { PlatformEventEnvelope } from '@joborc/contracts-platform';

export interface RecordAuditInput {
  id?: string;
  eventType?: string;
  occurredAt?: Date;
  organizationId: string;
  projectId?: string | null;
  actor?: { type: string; id: string };
  action: string;
  resource?: { type: string; id: string };
  result?: string;
  requestId?: string | null;
  correlationId?: string | null;
  metadata?: Record<string, unknown>;
}

export class AuditUseCases {
  constructor(private readonly repository: AuditRepositoryPort) {}

  async record(input: RecordAuditInput): Promise<void> {
    const actor = input.actor ?? { type: 'system', id: 'platform' };
    const entry: AuditEventRecord = {
      id: input.id ?? crypto.randomUUID(),
      eventType: input.eventType ?? 'joborc.audit.action.v1',
      occurredAt: input.occurredAt ?? new Date(),
      organizationId: input.organizationId,
      projectId: input.projectId ?? null,
      actorType: actor.type,
      actorId: actor.id,
      action: input.action,
      resourceType: input.resource?.type ?? null,
      resourceId: input.resource?.id ?? null,
      result: input.result ?? 'success',
      requestId: input.requestId ?? null,
      correlationId: input.correlationId ?? null,
      metadata: input.metadata ?? {},
    };
    await this.repository.record(entry);
  }

  async list(organizationId: string, filters: AuditListFilters): Promise<AuditListResult> {
    return this.repository.list(organizationId, filters);
  }

  /**
   * Batch-delete audit rows older than retention. Safe for large tables:
   * each call deletes at most `batchSize` rows. Returns total deleted.
   */
  async purgeOlderThan(input: {
    retentionDays: number;
    batchSize: number;
    maxBatches?: number;
  }): Promise<{ deleted: number; batches: number }> {
    const before = new Date(Date.now() - input.retentionDays * 24 * 60 * 60 * 1000);
    const maxBatches = input.maxBatches ?? 20;
    let deleted = 0;
    let batches = 0;
    for (let i = 0; i < maxBatches; i += 1) {
      const n = await this.repository.deleteOlderThan(before, input.batchSize);
      batches += 1;
      deleted += n;
      if (n === 0) break;
    }
    return { deleted, batches };
  }
}

export class RealtimePublishUseCase {
  constructor(private readonly hub: RealtimeHubPort) {}

  async publishToOrg(organizationId: string, event: PlatformEventEnvelope): Promise<void> {
    await this.hub.publish(orgRealtimeChannel(organizationId), event);
  }
}
