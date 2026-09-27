import type { OutboxPort } from '@joborc/application-identity';
import type { IntegrationEventEnvelope } from '@joborc/contracts-identity';
import {
  auditActionForIntegrationEvent,
  auditActorFromMetadata,
  auditResourceFromEvent,
  safeAuditMetadata,
  type AuditUseCases,
} from '@joborc/application-platform';

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : {};
}

/**
 * Forwards identity outbox events and records the security-sensitive subset
 * through the existing AuditUseCases. This is not a second audit pipeline.
 */
export class AuditingOutbox implements OutboxPort {
  constructor(
    private readonly inner: OutboxPort,
    private readonly audit: AuditUseCases,
  ) {}

  async append(event: IntegrationEventEnvelope): Promise<void> {
    await this.inner.append(event);
    const data = asRecord(event.data);
    const action = auditActionForIntegrationEvent(event.type, data);
    const organizationId = event.joborc?.organizationId;
    if (!action || !organizationId) return;

    await this.audit.record({
      id: event.id,
      eventType: event.type,
      occurredAt: event.time ? new Date(event.time) : new Date(),
      organizationId,
      projectId: event.joborc?.projectId ?? null,
      actor: auditActorFromMetadata(data),
      action,
      resource: auditResourceFromEvent(event.type, event.subject, data),
      metadata: safeAuditMetadata(data),
    });
  }
}
