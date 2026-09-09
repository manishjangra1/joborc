import { OutboxPort } from '@jobinn/application-identity';
import { IntegrationEventEnvelope } from '@jobinn/contracts-identity';

/**
 * In-memory / PostgreSQL adapter for OutboxPort
 * Stores transactional outbox facts in identity.outbox_messages format.
 * Cited from /docs/04-backend/00-index.md §5.3 and /docs/03-database/03-identity-organizations-schema.md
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
