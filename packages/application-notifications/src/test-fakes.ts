/**
 * @joborc/application-notifications — Test Fakes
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
  SecretResolverPort,
  HttpClientPort,
  EmailPort,
  OutboxPort,
  AuditPort,
  ClockPort,
} from './ports.js';

export class FakeWebhookEndpointRepository implements WebhookEndpointRepository {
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

export class FakeWebhookDeliveryRepository implements WebhookDeliveryRepository {
  private deliveries: Map<string, WebhookDelivery> = new Map(); // id -> delivery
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

export class FakeNotificationPreferenceRepository implements NotificationPreferenceRepository {
  private prefs: Map<string, NotificationPreference> = new Map();

  async findByOrgId(organizationId: string): Promise<NotificationPreference | null> {
    return this.prefs.get(organizationId) ?? null;
  }

  async save(preference: NotificationPreference): Promise<void> {
    this.prefs.set(preference.organizationId, preference);
  }
}

export class FakeSecretResolver implements SecretResolverPort {
  async encrypt(plaintext: string): Promise<string> {
    return `enc_${Buffer.from(plaintext).toString('base64')}`;
  }

  async decrypt(ciphertext: string): Promise<string> {
    if (ciphertext.startsWith('enc_')) {
      return Buffer.from(ciphertext.slice(4), 'base64').toString('utf8');
    }
    return ciphertext;
  }
}

export class FakeHttpClient implements HttpClientPort {
  public requests: Array<{ url: string; headers: Record<string, string>; body: string }> = [];
  public mockResponseStatus = 200;
  public mockResponseBody = '{"ok":true}';

  async post(
    url: string,
    headers: Record<string, string>,
    body: string
  ): Promise<{ statusCode: number; body: string }> {
    this.requests.push({ url, headers, body });
    return {
      statusCode: this.mockResponseStatus,
      body: this.mockResponseBody,
    };
  }
}

export class FakeEmailPort implements EmailPort {
  public sentEmails: Array<{
    to: string;
    subject: string;
    textBody: string;
    htmlBody?: string;
  }> = [];

  async send(params: {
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
  }): Promise<{ messageId: string }> {
    this.sentEmails.push({
      to: params.to,
      subject: params.subject,
      textBody: params.textBody,
      htmlBody: params.htmlBody,
    });
    return { messageId: `msg_${Date.now()}` };
  }
}
