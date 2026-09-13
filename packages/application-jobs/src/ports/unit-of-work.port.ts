/**
 * @joborc/application-jobs — Unit of Work Port
 * Strictly per /docs/04-backend/queue-service/repositories.md and /docs/04-backend/queue-service/events.md
 */

import { IntegrationEventEnvelope } from '@joborc/contracts-jobs';

export interface OutboxWriter {
  append(event: IntegrationEventEnvelope<unknown>): Promise<void>;
}

export interface UnitOfWork {
  begin(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  getClient(): unknown; // DB connection / client
  outbox: OutboxWriter;
}

export interface UnitOfWorkFactory {
  create(): Promise<UnitOfWork>;
}
