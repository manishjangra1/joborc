/**
 * @joborc/infra-notifications-postgres — Notifications Repositories
 * Strictly per /docs/04-backend/notifications/README.md
 */

import type { Pool } from 'pg';
import {
  WebhookEndpoint,
  WebhookDelivery,
  NotificationPreference,
  type WebhookDeliveryStatus,
} from '@joborc/domain-notifications';
import {
  WebhookEndpointRepository,
  WebhookDeliveryRepository,
  NotificationPreferenceRepository,
} from '@joborc/application-notifications';

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string');
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

type EndpointRow = {
  id: string;
  organization_id: string;
  project_id: string | null;
  url: string;
  description: string | null;
  status: 'enabled' | 'disabled';
  event_filters: unknown;
  secret_ciphertext: string;
  secret_last4: string;
  grace_secret_ciphertext: string | null;
  grace_secret_last4: string | null;
  grace_expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

function mapEndpoint(row: EndpointRow): WebhookEndpoint {
  return new WebhookEndpoint({
    id: String(row.id),
    organizationId: String(row.organization_id),
    projectId: row.project_id == null ? null : String(row.project_id),
    url: row.url,
    description: row.description,
    status: row.status,
    eventFilters: asStringArray(row.event_filters),
    secretCiphertext: row.secret_ciphertext,
    secretLast4: row.secret_last4,
    graceSecretCiphertext: row.grace_secret_ciphertext,
    graceSecretLast4: row.grace_secret_last4,
    graceExpiresAt: row.grace_expires_at ? new Date(row.grace_expires_at) : null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

type DeliveryRow = {
  id: string;
  organization_id: string;
  endpoint_id: string;
  event_id: string;
  event_type: string;
  payload: unknown;
  attempt: number;
  max_attempts: number;
  status: WebhookDeliveryStatus;
  http_status: number | null;
  last_error: string | null;
  next_attempt_at: Date;
  delivered_at: Date | null;
  created_at: Date;
};

function mapDelivery(row: DeliveryRow): WebhookDelivery {
  return new WebhookDelivery({
    id: String(row.id),
    organizationId: String(row.organization_id),
    endpointId: String(row.endpoint_id),
    eventId: row.event_id,
    eventType: row.event_type,
    payload: asRecord(row.payload),
    attempt: Number(row.attempt),
    maxAttempts: Number(row.max_attempts),
    status: row.status,
    httpStatus: row.http_status == null ? null : Number(row.http_status),
    lastError: row.last_error,
    nextAttemptAt: new Date(row.next_attempt_at),
    deliveredAt: row.delivered_at ? new Date(row.delivered_at) : null,
    createdAt: new Date(row.created_at),
  });
}

export class PgWebhookEndpointRepository implements WebhookEndpointRepository {
  constructor(private readonly pool: Pool) {}

  async findById(organizationId: string, id: string): Promise<WebhookEndpoint | null> {
    const { rows } = await this.pool.query<EndpointRow>(
      `SELECT id, organization_id, project_id, url, description, status, event_filters,
              secret_ciphertext, secret_last4, grace_secret_ciphertext, grace_secret_last4,
              grace_expires_at, created_at, updated_at
       FROM notifications.webhook_endpoints
       WHERE organization_id = $1 AND id = $2`,
      [organizationId, id]
    );
    return rows.length === 0 ? null : mapEndpoint(rows[0]!);
  }

  async listByOrg(
    organizationId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ endpoints: WebhookEndpoint[]; nextCursor?: string | null }> {
    const limit = opts.limit ?? 25;
    const params: unknown[] = [organizationId, limit + 1];
    let cursorClause = '';
    if (opts.cursor) {
      cursorClause = `AND (created_at, id) < (
        SELECT created_at, id FROM notifications.webhook_endpoints
        WHERE id = $3 AND organization_id = $1
      )`;
      params.push(opts.cursor);
    }

    const { rows } = await this.pool.query<EndpointRow>(
      `SELECT id, organization_id, project_id, url, description, status, event_filters,
              secret_ciphertext, secret_last4, grace_secret_ciphertext, grace_secret_last4,
              grace_expires_at, created_at, updated_at
       FROM notifications.webhook_endpoints
       WHERE organization_id = $1
       ${cursorClause}
       ORDER BY created_at DESC, id DESC
       LIMIT $2`,
      params
    );

    const page = rows.slice(0, limit).map(mapEndpoint);
    const nextCursor = rows.length > limit ? page[page.length - 1]!.id : null;
    return { endpoints: page, nextCursor };
  }

  async listMatchingEndpoints(
    organizationId: string,
    eventType: string,
    projectId?: string | null
  ): Promise<WebhookEndpoint[]> {
    const { rows } = await this.pool.query<EndpointRow>(
      `SELECT id, organization_id, project_id, url, description, status, event_filters,
              secret_ciphertext, secret_last4, grace_secret_ciphertext, grace_secret_last4,
              grace_expires_at, created_at, updated_at
       FROM notifications.webhook_endpoints
       WHERE organization_id = $1
         AND status = 'enabled'`,
      [organizationId]
    );

    return rows
      .map(mapEndpoint)
      .filter((ep) => ep.matchesEvent(eventType, projectId));
  }

  async save(endpoint: WebhookEndpoint): Promise<void> {
    await this.pool.query(
      `INSERT INTO notifications.webhook_endpoints (
         id, organization_id, project_id, url, description, status, event_filters,
         secret_ciphertext, secret_last4, grace_secret_ciphertext, grace_secret_last4,
         grace_expires_at, created_at, updated_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $14
       )
       ON CONFLICT (id) DO UPDATE SET
         project_id = EXCLUDED.project_id,
         url = EXCLUDED.url,
         description = EXCLUDED.description,
         status = EXCLUDED.status,
         event_filters = EXCLUDED.event_filters,
         secret_ciphertext = EXCLUDED.secret_ciphertext,
         secret_last4 = EXCLUDED.secret_last4,
         grace_secret_ciphertext = EXCLUDED.grace_secret_ciphertext,
         grace_secret_last4 = EXCLUDED.grace_secret_last4,
         grace_expires_at = EXCLUDED.grace_expires_at,
         updated_at = EXCLUDED.updated_at`,
      [
        endpoint.id,
        endpoint.organizationId,
        endpoint.projectId,
        endpoint.url,
        endpoint.description,
        endpoint.status,
        JSON.stringify(endpoint.eventFilters ?? []),
        endpoint.secretCiphertext,
        endpoint.secretLast4,
        endpoint.graceSecretCiphertext,
        endpoint.graceSecretLast4,
        endpoint.graceExpiresAt,
        endpoint.createdAt,
        endpoint.updatedAt,
      ]
    );
  }

  async delete(organizationId: string, id: string): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM notifications.webhook_endpoints
       WHERE organization_id = $1 AND id = $2`,
      [organizationId, id]
    );
    return (result.rowCount ?? 0) > 0;
  }
}

export class PgWebhookDeliveryRepository implements WebhookDeliveryRepository {
  constructor(private readonly pool: Pool) {}

  async findById(organizationId: string, deliveryId: string): Promise<WebhookDelivery | null> {
    const { rows } = await this.pool.query<DeliveryRow>(
      `SELECT id, organization_id, endpoint_id, event_id, event_type, payload,
              attempt, max_attempts, status, http_status, last_error,
              next_attempt_at, delivered_at, created_at
       FROM notifications.webhook_deliveries
       WHERE organization_id = $1 AND id = $2`,
      [organizationId, deliveryId]
    );
    return rows.length === 0 ? null : mapDelivery(rows[0]!);
  }

  async listByEndpoint(
    organizationId: string,
    endpointId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ deliveries: WebhookDelivery[]; nextCursor?: string | null }> {
    const limit = opts.limit ?? 25;
    const params: unknown[] = [organizationId, endpointId, limit + 1];
    let cursorClause = '';
    if (opts.cursor) {
      cursorClause = `AND (created_at, id) < (
        SELECT created_at, id FROM notifications.webhook_deliveries
        WHERE id = $4 AND organization_id = $1
      )`;
      params.push(opts.cursor);
    }

    const { rows } = await this.pool.query<DeliveryRow>(
      `SELECT id, organization_id, endpoint_id, event_id, event_type, payload,
              attempt, max_attempts, status, http_status, last_error,
              next_attempt_at, delivered_at, created_at
       FROM notifications.webhook_deliveries
       WHERE organization_id = $1 AND endpoint_id = $2
       ${cursorClause}
       ORDER BY created_at DESC, id DESC
       LIMIT $3`,
      params
    );

    const page = rows.slice(0, limit).map(mapDelivery);
    const nextCursor = rows.length > limit ? page[page.length - 1]!.id : null;
    return { deliveries: page, nextCursor };
  }

  async insertIdempotent(
    delivery: WebhookDelivery
  ): Promise<{ applied: boolean; delivery: WebhookDelivery }> {
    const insertRes = await this.pool.query<DeliveryRow>(
      `INSERT INTO notifications.webhook_deliveries (
         id, organization_id, endpoint_id, event_id, event_type, payload,
         attempt, max_attempts, status, http_status, last_error,
         next_attempt_at, delivered_at, created_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13, $14
       )
       ON CONFLICT (endpoint_id, event_id) DO NOTHING
       RETURNING id, organization_id, endpoint_id, event_id, event_type, payload,
                 attempt, max_attempts, status, http_status, last_error,
                 next_attempt_at, delivered_at, created_at`,
      [
        delivery.id,
        delivery.organizationId,
        delivery.endpointId,
        delivery.eventId,
        delivery.eventType,
        JSON.stringify(delivery.payload ?? {}),
        delivery.attempt,
        delivery.maxAttempts,
        delivery.status,
        delivery.httpStatus,
        delivery.lastError,
        delivery.nextAttemptAt,
        delivery.deliveredAt,
        delivery.createdAt,
      ]
    );

    if ((insertRes.rowCount ?? 0) > 0) {
      return { applied: true, delivery: mapDelivery(insertRes.rows[0]!) };
    }

    const existing = await this.pool.query<DeliveryRow>(
      `SELECT id, organization_id, endpoint_id, event_id, event_type, payload,
              attempt, max_attempts, status, http_status, last_error,
              next_attempt_at, delivered_at, created_at
       FROM notifications.webhook_deliveries
       WHERE endpoint_id = $1 AND event_id = $2`,
      [delivery.endpointId, delivery.eventId]
    );
    return { applied: false, delivery: mapDelivery(existing.rows[0]!) };
  }

  async claimDueDeliveries(asOf: Date, batchSize = 50): Promise<WebhookDelivery[]> {
    const { rows } = await this.pool.query<DeliveryRow>(
      `WITH due AS (
         SELECT id
         FROM notifications.webhook_deliveries
         WHERE status = 'pending'
           AND next_attempt_at <= $1
         ORDER BY next_attempt_at ASC, id ASC
         LIMIT $2
         FOR UPDATE SKIP LOCKED
       )
       UPDATE notifications.webhook_deliveries d
       SET status = 'in_flight'
       FROM due
       WHERE d.id = due.id
       RETURNING d.id, d.organization_id, d.endpoint_id, d.event_id, d.event_type, d.payload,
                 d.attempt, d.max_attempts, d.status, d.http_status, d.last_error,
                 d.next_attempt_at, d.delivered_at, d.created_at`,
      [asOf, batchSize]
    );
    return rows.map(mapDelivery);
  }

  async save(delivery: WebhookDelivery): Promise<void> {
    await this.pool.query(
      `INSERT INTO notifications.webhook_deliveries (
         id, organization_id, endpoint_id, event_id, event_type, payload,
         attempt, max_attempts, status, http_status, last_error,
         next_attempt_at, delivered_at, created_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13, $14
       )
       ON CONFLICT (id) DO UPDATE SET
         attempt = EXCLUDED.attempt,
         max_attempts = EXCLUDED.max_attempts,
         status = EXCLUDED.status,
         http_status = EXCLUDED.http_status,
         last_error = EXCLUDED.last_error,
         next_attempt_at = EXCLUDED.next_attempt_at,
         delivered_at = EXCLUDED.delivered_at`,
      [
        delivery.id,
        delivery.organizationId,
        delivery.endpointId,
        delivery.eventId,
        delivery.eventType,
        JSON.stringify(delivery.payload ?? {}),
        delivery.attempt,
        delivery.maxAttempts,
        delivery.status,
        delivery.httpStatus,
        delivery.lastError,
        delivery.nextAttemptAt,
        delivery.deliveredAt,
        delivery.createdAt,
      ]
    );
  }
}

export class PgNotificationPreferenceRepository implements NotificationPreferenceRepository {
  constructor(private readonly pool: Pool) {}

  async findByOrgId(organizationId: string): Promise<NotificationPreference | null> {
    const { rows } = await this.pool.query<{
      organization_id: string;
      email_spend_limit: boolean;
      email_usage_threshold: boolean;
      email_invoice_finalized: boolean;
      email_job_failed: boolean;
      updated_at: Date;
    }>(
      `SELECT organization_id, email_spend_limit, email_usage_threshold,
              email_invoice_finalized, email_job_failed, updated_at
       FROM notifications.notification_preferences
       WHERE organization_id = $1`,
      [organizationId]
    );
    if (rows.length === 0) return null;
    const row = rows[0]!;
    return new NotificationPreference(
      String(row.organization_id),
      row.email_spend_limit,
      row.email_usage_threshold,
      row.email_invoice_finalized,
      row.email_job_failed,
      new Date(row.updated_at)
    );
  }

  async save(preference: NotificationPreference): Promise<void> {
    await this.pool.query(
      `INSERT INTO notifications.notification_preferences (
         organization_id, email_spend_limit, email_usage_threshold,
         email_invoice_finalized, email_job_failed, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (organization_id) DO UPDATE SET
         email_spend_limit = EXCLUDED.email_spend_limit,
         email_usage_threshold = EXCLUDED.email_usage_threshold,
         email_invoice_finalized = EXCLUDED.email_invoice_finalized,
         email_job_failed = EXCLUDED.email_job_failed,
         updated_at = EXCLUDED.updated_at`,
      [
        preference.organizationId,
        preference.emailSpendLimit,
        preference.emailUsageThreshold,
        preference.emailInvoiceFinalized,
        preference.emailJobFailed,
        preference.updatedAt,
      ]
    );
  }
}
