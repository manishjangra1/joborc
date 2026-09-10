/**
 * @jobinn/domain-notifications — Webhook Delivery Entity
 */

import { generateUuidV7 } from './uuid.js';

export type WebhookDeliveryStatus = 'pending' | 'in_flight' | 'delivered' | 'failed_permanently';

export interface WebhookDeliveryProps {
  id?: string;
  organizationId: string;
  endpointId: string;
  eventId: string;
  eventType: string;
  payload: Record<string, unknown>;
  attempt?: number;
  maxAttempts?: number;
  status?: WebhookDeliveryStatus;
  httpStatus?: number | null;
  lastError?: string | null;
  nextAttemptAt?: Date;
  deliveredAt?: Date | null;
  createdAt?: Date;
}

export class WebhookDelivery {
  public readonly id: string;
  public readonly organizationId: string;
  public readonly endpointId: string;
  public readonly eventId: string;
  public readonly eventType: string;
  public readonly payload: Record<string, unknown>;
  public attempt: number;
  public maxAttempts: number;
  public status: WebhookDeliveryStatus;
  public httpStatus: number | null;
  public lastError: string | null;
  public nextAttemptAt: Date;
  public deliveredAt: Date | null;
  public readonly createdAt: Date;

  constructor(props: WebhookDeliveryProps) {
    this.id = props.id ?? generateUuidV7();
    this.organizationId = props.organizationId;
    this.endpointId = props.endpointId;
    this.eventId = props.eventId;
    this.eventType = props.eventType;
    this.payload = props.payload;
    this.attempt = props.attempt ?? 0;
    this.maxAttempts = props.maxAttempts ?? 8;
    this.status = props.status ?? 'pending';
    this.httpStatus = props.httpStatus ?? null;
    this.lastError = props.lastError ?? null;
    this.nextAttemptAt = props.nextAttemptAt ?? new Date();
    this.deliveredAt = props.deliveredAt ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }

  markClaimed(): void {
    this.status = 'in_flight';
  }

  recordSuccess(httpStatus: number): void {
    this.attempt += 1;
    this.httpStatus = httpStatus;
    this.status = 'delivered';
    this.deliveredAt = new Date();
    this.lastError = null;
  }

  recordFailure(httpStatus: number | null, errorMessage: string): { disableEndpoint: boolean } {
    this.attempt += 1;
    this.httpStatus = httpStatus;
    this.lastError = errorMessage;

    // 410 Gone means the customer endpoint has permanently moved or closed
    if (httpStatus === 410) {
      this.status = 'failed_permanently';
      return { disableEndpoint: true };
    }

    if (this.attempt >= this.maxAttempts) {
      this.status = 'failed_permanently';
      return { disableEndpoint: false };
    }

    // Exponential backoff: base 5s * 2^attempt + jitter
    const backoffSeconds = Math.min(3600, Math.pow(2, this.attempt) * 5 + Math.floor(Math.random() * 5));
    const nextAttempt = new Date();
    nextAttempt.setSeconds(nextAttempt.getSeconds() + backoffSeconds);

    this.nextAttemptAt = nextAttempt;
    this.status = 'pending';

    return { disableEndpoint: false };
  }

  resetForReplay(): void {
    this.status = 'pending';
    this.nextAttemptAt = new Date();
    this.lastError = null;
  }
}
