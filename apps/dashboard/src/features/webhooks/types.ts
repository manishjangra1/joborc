/**
 * Webhook Feature Domain Types & View Models
 */

import type { WebhookEventDefinition } from '@jobinn/contracts-notifications';

export interface WebhookEndpoint {
  id: string;
  organizationId: string;
  projectId?: string | null;
  url: string;
  description?: string | null;
  status: 'enabled' | 'disabled';
  eventFilters: string[];
  secretLast4: string;
  graceSecretLast4?: string | null;
  graceExpiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookDelivery {
  id: string;
  organizationId: string;
  endpointId: string;
  eventId: string;
  eventType: string;
  payload?: Record<string, unknown>;
  attempt: number;
  maxAttempts: number;
  status: 'pending' | 'in_flight' | 'delivered' | 'failed_permanently';
  httpStatus?: number | null;
  durationMs?: number | null;
  lastError?: string | null;
  nextAttemptAt: string;
  deliveredAt?: string | null;
  createdAt: string;
}

export interface NotificationPreferences {
  organizationId?: string;
  emailSpendLimit?: boolean;
  emailUsageThreshold?: boolean;
  emailInvoiceFinalized?: boolean;
  emailJobFailed?: boolean;
  updatedAt?: string;
}

export interface WebhookOperationalStats {
  totalEndpoints: number;
  enabledEndpoints: number;
  distinctSubscribedEvents: number;
  deliveries24h: number;
  failed24h: number;
  successRate: number | null;
}
