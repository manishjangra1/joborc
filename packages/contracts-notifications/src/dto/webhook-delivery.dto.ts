/**
 * @joborc/contracts-notifications — Webhook Delivery DTOs
 */

export type WebhookDeliveryStatus = 'pending' | 'in_flight' | 'delivered' | 'failed_permanently';

export interface WebhookDeliveryDto {
  id: string;
  organizationId: string;
  endpointId: string;
  eventId: string;
  eventType: string;
  payload?: Record<string, unknown>;
  attempt: number;
  maxAttempts: number;
  status: WebhookDeliveryStatus;
  httpStatus?: number | null;
  durationMs?: number | null;
  lastError?: string | null;
  nextAttemptAt: string;
  deliveredAt?: string | null;
  createdAt: string;
}

export interface WebhookCustomerPayload<T = unknown> {
  eventId: string;
  eventType: string;
  occurredAt: string;
  organizationId: string;
  projectId?: string | null;
  data: T;
}

export interface WebhookSignatureHeaders {
  'JobOrc-Signature': string;
  'JobOrc-Timestamp': string;
  'JobOrc-Event-Id': string;
  'Content-Type': 'application/json';
}
