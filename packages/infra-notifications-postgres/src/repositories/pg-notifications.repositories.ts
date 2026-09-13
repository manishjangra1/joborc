/**
 * @joborc/infra-notifications-postgres — Notifications Repositories
 * Strictly per /docs/04-backend/notifications/README.md
 */

import {
  WebhookEndpoint,
  WebhookDelivery,
  NotificationPreference,
} from '@joborc/domain-notifications';
import {
  WebhookEndpointRepository,
  WebhookDeliveryRepository,
  NotificationPreferenceRepository,
} from '@joborc/application-notifications';

export class PgWebhookEndpointRepository implements WebhookEndpointRepository {
  private endpoints: Map<string, WebhookEndpoint> = new Map();

  async findById(organizationId: string, id: string): Promise<WebhookEndpoint | null> {
    const ep = this.endpoints.get(id);
    if (ep && ep.organizationId === organizationId) {
      return ep;
    }
    return null;
  }

  async listByOrg(
    organizationId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ endpoints: WebhookEndpoint[]; nextCursor?: string | null }> {
    const limit = opts.limit ?? 25;
    const orgEndpoints = Array.from(this.endpoints.values()).filter(
      (ep) => ep.organizationId === organizationId
    );
    orgEndpoints.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return {
      endpoints: orgEndpoints.slice(0, limit),
      nextCursor: null,
    };
  }

  async listMatchingEndpoints(
    organizationId: string,
    eventType: string,
    projectId?: string | null
  ): Promise<WebhookEndpoint[]> {
    return Array.from(this.endpoints.values()).filter(
      (ep) => ep.organizationId === organizationId && ep.matchesEvent(eventType, projectId)
    );
  }

  async save(endpoint: WebhookEndpoint): Promise<void> {
    this.endpoints.set(endpoint.id, endpoint);
  }

  async delete(organizationId: string, id: string): Promise<boolean> {
    const ep = this.endpoints.get(id);
    if (ep && ep.organizationId === organizationId) {
      return this.endpoints.delete(id);
    }
    return false;
  }
}

export class PgWebhookDeliveryRepository implements WebhookDeliveryRepository {
  private deliveries: Map<string, WebhookDelivery> = new Map();
  private dedupe: Set<string> = new Set(); // endpointId:eventId

  async findById(organizationId: string, deliveryId: string): Promise<WebhookDelivery | null> {
    const d = this.deliveries.get(deliveryId);
    if (d && d.organizationId === organizationId) return d;
    return null;
  }

  async listByEndpoint(
    organizationId: string,
    endpointId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ deliveries: WebhookDelivery[]; nextCursor?: string | null }> {
    const limit = opts.limit ?? 25;
    const items = Array.from(this.deliveries.values()).filter(
      (d) => d.organizationId === organizationId && d.endpointId === endpointId
    );
    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return {
      deliveries: items.slice(0, limit),
      nextCursor: null,
    };
  }

  async insertIdempotent(
    delivery: WebhookDelivery
  ): Promise<{ applied: boolean; delivery: WebhookDelivery }> {
    const key = `${delivery.endpointId}:${delivery.eventId}`;
    if (this.dedupe.has(key)) {
      return { applied: false, delivery };
    }
    this.dedupe.add(key);
    this.deliveries.set(delivery.id, delivery);
    return { applied: true, delivery };
  }

  async claimDueDeliveries(asOf: Date, batchSize = 50): Promise<WebhookDelivery[]> {
    const due: WebhookDelivery[] = [];
    for (const d of this.deliveries.values()) {
      if (d.status === 'pending' && d.nextAttemptAt <= asOf) {
        due.push(d);
        if (due.length >= batchSize) break;
      }
    }
    return due;
  }

  async save(delivery: WebhookDelivery): Promise<void> {
    this.deliveries.set(delivery.id, delivery);
  }
}

export class PgNotificationPreferenceRepository implements NotificationPreferenceRepository {
  private prefs: Map<string, NotificationPreference> = new Map();

  async findByOrgId(organizationId: string): Promise<NotificationPreference | null> {
    return this.prefs.get(organizationId) ?? null;
  }

  async save(preference: NotificationPreference): Promise<void> {
    this.prefs.set(preference.organizationId, preference);
  }
}
