/**
 * @joborc/infra-jobs-postgres — Postgres Unit of Work & Outbox
 */
import type { Pool, PoolClient } from 'pg';
import { IntegrationEventEnvelope } from '@joborc/contracts-jobs';
import { UnitOfWork, UnitOfWorkFactory, OutboxWriter } from '@joborc/application-jobs';
import { query } from './pg-client.js';
import type { StoredOutboxMessage } from './in-memory/in-memory-unit-of-work.js';

export type { StoredOutboxMessage } from './in-memory/in-memory-unit-of-work.js';
export {
  InMemoryOutboxWriter,
  InMemoryUnitOfWork,
  InMemoryUnitOfWorkFactory,
} from './in-memory/in-memory-unit-of-work.js';

interface OutboxRow {
  id: string;
  organization_id: string;
  project_id: string | null;
  aggregate_type: string;
  aggregate_id: string;
  event_type: string;
  payload: unknown;
  headers: Record<string, unknown>;
  occurred_at: Date;
  created_at: Date;
  published_at: Date | null;
  publish_attempts: number;
  available_at: Date;
}

function mapOutboxRow(row: OutboxRow): StoredOutboxMessage {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    aggregateType: row.aggregate_type,
    aggregateId: row.aggregate_id,
    eventType: row.event_type,
    payload: row.payload,
    headers: row.headers ?? {},
    occurredAt: new Date(row.occurred_at),
    createdAt: new Date(row.created_at),
    publishedAt: row.published_at ? new Date(row.published_at) : null,
    publishAttempts: row.publish_attempts,
    availableAt: new Date(row.available_at),
  };
}

async function insertOutboxMessage(
  client: PoolClient,
  event: IntegrationEventEnvelope<unknown>,
): Promise<void> {
  await query(
    client,
    `
      INSERT INTO jobs.outbox_messages (
        id, organization_id, project_id, aggregate_type, aggregate_id, event_type,
        payload, headers, occurred_at, created_at, published_at, publish_attempts, available_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, now(), NULL, 0, now()
      )
    `,
    [
      event.id,
      event.joborc.organizationId,
      event.joborc.projectId ?? null,
      event.source,
      event.subject,
      event.type,
      JSON.stringify(event.data ?? {}),
      JSON.stringify({
        traceparent: event.joborc.traceparent,
        causationId: event.joborc.causationId,
        correlationId: event.joborc.correlationId,
      }),
      new Date(event.time),
    ],
  );
}

export class PgUnitOfWork implements UnitOfWork {
  private begun = false;
  private released = false;
  public readonly outbox: OutboxWriter;

  constructor(private readonly client: PoolClient) {
    this.outbox = {
      append: async (event: IntegrationEventEnvelope<unknown>) => {
        await insertOutboxMessage(this.client, event);
      },
    };
  }

  private releaseOnce(): void {
    if (this.released) return;
    this.released = true;
    this.client.release();
  }

  async begin(): Promise<void> {
    await this.client.query('BEGIN');
    this.begun = true;
  }

  async commit(): Promise<void> {
    try {
      if (this.begun) {
        await this.client.query('COMMIT');
      }
    } finally {
      this.begun = false;
      this.releaseOnce();
    }
  }

  async rollback(): Promise<void> {
    try {
      if (this.begun) {
        await this.client.query('ROLLBACK');
      }
    } finally {
      this.begun = false;
      this.releaseOnce();
    }
  }

  getClient(): PoolClient {
    return this.client;
  }
}

export class PgUnitOfWorkFactory implements UnitOfWorkFactory {
  constructor(private readonly pool: Pool) { }

  async create(): Promise<UnitOfWork> {
    const client = await this.pool.connect();
    return new PgUnitOfWork(client);
  }
}

export class PgJobsOutboxStore {
  constructor(private readonly pool: Pool) { }

  async listUnpublished(limit: number): Promise<StoredOutboxMessage[]> {
    const result = await query<OutboxRow>(
      this.pool,
      `
        SELECT * FROM jobs.outbox_messages
        WHERE published_at IS NULL
          AND available_at <= now()
        ORDER BY created_at ASC
        LIMIT $1
      `,
      [limit],
    );
    return result.rows.map(mapOutboxRow);
  }

  async markPublished(id: string): Promise<void> {
    await query(
      this.pool,
      `
        UPDATE jobs.outbox_messages
        SET published_at = now()
        WHERE id = $1
      `,
      [id],
    );
  }
}
