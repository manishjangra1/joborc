/**
 * @jobinn/infra-jobs-postgres — Unit of Work & Outbox Implementation
 * Strictly per /docs/04-backend/queue-service/repositories.md §20 and /docs/04-backend/queue-service/events.md
 */

import { IntegrationEventEnvelope } from '@jobinn/contracts-jobs';
import { UnitOfWork, UnitOfWorkFactory, OutboxWriter } from '@jobinn/application-jobs';

export interface StoredOutboxMessage {
  id: string;
  organizationId: string;
  projectId: string | null;
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  payload: unknown;
  headers: Record<string, unknown>;
  occurredAt: Date;
  createdAt: Date;
  publishedAt: Date | null;
  publishAttempts: number;
  availableAt: Date;
}

export class InMemoryOutboxWriter implements OutboxWriter {
  public messages: StoredOutboxMessage[] = [];

  async append(event: IntegrationEventEnvelope<unknown>): Promise<void> {
    this.messages.push({
      id: event.id,
      organizationId: event.jobinn.organizationId,
      projectId: event.jobinn.projectId ?? null,
      aggregateType: event.source,
      aggregateId: event.subject,
      eventType: event.type,
      payload: event.data,
      headers: {
        traceparent: event.jobinn.traceparent,
        causationId: event.jobinn.causationId,
        correlationId: event.jobinn.correlationId,
      },
      occurredAt: new Date(event.time),
      createdAt: new Date(),
      publishedAt: null,
      publishAttempts: 0,
      availableAt: new Date(),
    });
  }

  async listUnpublished(limit: number): Promise<StoredOutboxMessage[]> {
    const now = Date.now();
    return this.messages
      .filter((m) => m.publishedAt === null && m.availableAt.getTime() <= now)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(0, limit);
  }

  async markPublished(id: string): Promise<void> {
    const msg = this.messages.find((m) => m.id === id);
    if (msg) msg.publishedAt = new Date();
  }
}

export class InMemoryUnitOfWork implements UnitOfWork {
  private active = false;
  private pendingOutbox: IntegrationEventEnvelope<unknown>[] = [];
  public outbox: OutboxWriter;

  constructor(private globalOutbox: InMemoryOutboxWriter) {
    this.outbox = {
      append: async (event: IntegrationEventEnvelope<unknown>) => {
        if (this.active) {
          this.pendingOutbox.push(event);
        } else {
          await this.globalOutbox.append(event);
        }
      },
    };
  }

  async begin(): Promise<void> {
    this.active = true;
    this.pendingOutbox = [];
  }

  async commit(): Promise<void> {
    if (!this.active) return;
    for (const evt of this.pendingOutbox) {
      await this.globalOutbox.append(evt);
    }
    this.pendingOutbox = [];
    this.active = false;
  }

  async rollback(): Promise<void> {
    this.pendingOutbox = [];
    this.active = false;
  }

  getClient(): unknown {
    return this;
  }
}

export class InMemoryUnitOfWorkFactory implements UnitOfWorkFactory {
  public globalOutbox = new InMemoryOutboxWriter();

  async create(): Promise<UnitOfWork> {
    return new InMemoryUnitOfWork(this.globalOutbox);
  }
}
