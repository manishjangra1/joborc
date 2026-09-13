import type { Pool } from 'pg';
import { OutboxPort } from '@joborc/application-identity';
import { IntegrationEventEnvelope } from '@joborc/contracts-identity';

/**
 * PostgreSQL adapter for OutboxPort
 * Table: identity.outbox_messages
 */
export class PostgresOutboxRepository implements OutboxPort {
  constructor(private readonly pool: Pool) { }

  async append(event: IntegrationEventEnvelope): Promise<void> {
    const meta = (event as IntegrationEventEnvelope & {
      joborc?: { organizationId?: string; projectId?: string | null };
    }).joborc;
    const orgId = meta?.organizationId || '00000000-0000-0000-0000-000000000000';
    const projId = meta?.projectId ?? null;
    const aggregateType = event.type.split('.')[1] || 'identity';
    const aggregateId = event.subject || event.id;
    const occurredAt = event.time ? new Date(event.time) : new Date();

    const query = `
      INSERT INTO identity.outbox_messages (
        id, organization_id, project_id, aggregate_type, aggregate_id, event_type,
        payload, headers, occurred_at, created_at, published_at, publish_attempts, available_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NULL, 0, NOW());
    `;
    await this.pool.query(query, [
      event.id,
      orgId,
      projId,
      aggregateType,
      aggregateId,
      event.type,
      JSON.stringify(event.data ?? {}),
      JSON.stringify(meta ?? {}),
      occurredAt,
    ]);
  }
}

/**
 * In-memory fallback adapter for tests
 */
export class InMemoryOutboxRepository implements OutboxPort {
  private messages: IntegrationEventEnvelope[] = [];

  async append(event: IntegrationEventEnvelope): Promise<void> {
    this.messages.push({ ...event });
  }

  getMessages(): readonly IntegrationEventEnvelope[] {
    return [...this.messages];
  }

  clear(): void {
    this.messages = [];
  }
}
