/**
 * @joborc/application-notifications — Application Ports
 */

import {
  WebhookEndpoint,
  WebhookDelivery,
  NotificationPreference,
} from '@joborc/domain-notifications';

export interface WebhookEndpointRepository {
  findById(organizationId: string, id: string): Promise<WebhookEndpoint | null>;
  listByOrg(
    organizationId: string,
    opts?: { limit?: number; cursor?: string }
  ): Promise<{ endpoints: WebhookEndpoint[]; nextCursor?: string | null }>;
  listMatchingEndpoints(
    organizationId: string,
    eventType: string,
    projectId?: string | null
  ): Promise<WebhookEndpoint[]>;
  save(endpoint: WebhookEndpoint): Promise<void>;
  delete(organizationId: string, id: string): Promise<boolean>;
}

export interface WebhookDeliveryRepository {
  findById(organizationId: string, deliveryId: string): Promise<WebhookDelivery | null>;
  listByEndpoint(
    organizationId: string,
    endpointId: string,
    opts?: { limit?: number; cursor?: string }
  ): Promise<{ deliveries: WebhookDelivery[]; nextCursor?: string | null }>;
  insertIdempotent(delivery: WebhookDelivery): Promise<{ applied: boolean; delivery: WebhookDelivery }>;
  claimDueDeliveries(asOf: Date, batchSize?: number): Promise<WebhookDelivery[]>;
  save(delivery: WebhookDelivery): Promise<void>;
}

export interface NotificationPreferenceRepository {
  findByOrgId(organizationId: string): Promise<NotificationPreference | null>;
  save(preference: NotificationPreference): Promise<void>;
}

export interface SecretResolverPort {
  encrypt(plaintext: string): Promise<string>;
  decrypt(ciphertext: string): Promise<string>;
}

export interface HttpClientPort {
  post(url: string, headers: Record<string, string>, body: string, timeoutMs?: number): Promise<{
    statusCode: number;
    body: string;
  }>;
}

export interface EmailPort {
  send(params: {
    to: string;
    subject: string;
    textBody: string;
    htmlBody?: string;
    attachments?: Array<{
      filename: string;
      content: Buffer | Uint8Array;
      contentType: string;
      cid?: string;
      contentDisposition?: 'inline' | 'attachment';
    }>;
    metadata?: Record<string, unknown>;
  }): Promise<{ messageId: string }>;
}

export interface OutboxPort {
  publish(event: {
    eventType: string;
    organizationId: string;
    data: Record<string, unknown>;
  }): Promise<void>;
}

export interface AuditPort {
  record(audit: {
    action: string;
    organizationId: string;
    actorId?: string;
    details: Record<string, unknown>;
  }): Promise<void>;
}

export interface ClockPort {
  now(): Date;
}
