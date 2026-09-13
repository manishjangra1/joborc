/**
 * @joborc/application-notifications — Application Use-Cases
 */

import {
  WebhookEndpoint,
  WebhookDelivery,
  NotificationPreference,
  HmacSigner,
  WebhookEndpointNotFoundError,
  DeliveryNotFoundError,
  InvalidWebhookEventFilterError,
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
import {
  WebhookEndpointDto,
  WebhookDeliveryDto,
  NotificationPreferenceDto,
  NOTIFICATION_EVENT_TYPES,
  isValidWebhookEventFilter,
} from '@joborc/contracts-notifications';
import {
  renderSpendLimitEmail,
  renderUsageThresholdEmail,
  renderInvoiceFinalizedEmail,
  renderJobFailedEmail,
  type RenderedEmail,
} from '@joborc/email-templates';

export interface NotificationsUseCasesDependencies {
  endpointRepo: WebhookEndpointRepository;
  deliveryRepo: WebhookDeliveryRepository;
  preferenceRepo: NotificationPreferenceRepository;
  secretResolver: SecretResolverPort;
  httpClient?: HttpClientPort;
  emailPort?: EmailPort;
  outbox: OutboxPort;
  audit: AuditPort;
  clock: ClockPort;
  allowHttpForTesting?: boolean;
  /** Dashboard origin for email logos + CTAs (APP_BASE_URL). */
  appBaseUrl?: string;
}

export class NotificationsUseCases {
  constructor(private readonly deps: NotificationsUseCasesDependencies) { }

  // 1. Create Webhook Endpoint
  async createEndpoint(
    organizationId: string,
    params: {
      url: string;
      description?: string;
      eventFilters?: string[];
      projectId?: string | null;
    },
    actorId?: string
  ): Promise<{ endpoint: WebhookEndpointDto; secret: string }> {
    if (params.eventFilters && params.eventFilters.length > 0) {
      const invalid = params.eventFilters.filter((f) => !isValidWebhookEventFilter(f));
      if (invalid.length > 0) {
        throw new InvalidWebhookEventFilterError(invalid);
      }
    }

    const { rawSecret, last4 } = WebhookEndpoint.generateSecret();
    const ciphertext = await this.deps.secretResolver.encrypt(rawSecret);

    const endpoint = WebhookEndpoint.create(organizationId, params.url, ciphertext, last4, {
      projectId: params.projectId ?? null,
      description: params.description ?? null,
      eventFilters: params.eventFilters ?? [],
      allowHttpForTesting: this.deps.allowHttpForTesting,
    });

    await this.deps.endpointRepo.save(endpoint);

    await this.deps.audit.record({
      action: 'notifications.webhook_endpoint_created',
      organizationId,
      actorId,
      details: { endpointId: endpoint.id, url: endpoint.url, eventFilters: endpoint.eventFilters },
    });

    await this.deps.outbox.publish({
      eventType: NOTIFICATION_EVENT_TYPES.ENDPOINT_CREATED,
      organizationId,
      data: {
        organizationId,
        endpointId: endpoint.id,
        url: endpoint.url,
        eventFilters: endpoint.eventFilters,
      },
    });

    return {
      endpoint: this.mapEndpointToDto(endpoint),
      secret: rawSecret, // Returned ONCE
    };
  }

  // 2. List Webhook Endpoints
  async listEndpoints(
    organizationId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ endpoints: WebhookEndpointDto[]; nextCursor?: string | null }> {
    const { endpoints, nextCursor } = await this.deps.endpointRepo.listByOrg(organizationId, opts);
    return {
      endpoints: endpoints.map((ep) => this.mapEndpointToDto(ep)),
      nextCursor,
    };
  }

  // 3. Get Webhook Endpoint
  async getEndpoint(organizationId: string, id: string): Promise<WebhookEndpointDto> {
    const ep = await this.deps.endpointRepo.findById(organizationId, id);
    if (!ep) throw new WebhookEndpointNotFoundError(id);
    return this.mapEndpointToDto(ep);
  }

  // 4. Update Webhook Endpoint
  async updateEndpoint(
    organizationId: string,
    id: string,
    params: {
      url?: string;
      description?: string;
      status?: 'enabled' | 'disabled';
      eventFilters?: string[];
    },
    actorId?: string
  ): Promise<WebhookEndpointDto> {
    if (params.eventFilters && params.eventFilters.length > 0) {
      const invalid = params.eventFilters.filter((f) => !isValidWebhookEventFilter(f));
      if (invalid.length > 0) {
        throw new InvalidWebhookEventFilterError(invalid);
      }
    }

    const ep = await this.deps.endpointRepo.findById(organizationId, id);
    if (!ep) throw new WebhookEndpointNotFoundError(id);

    ep.update({
      ...params,
      allowHttpForTesting: this.deps.allowHttpForTesting,
    });
    await this.deps.endpointRepo.save(ep);

    await this.deps.audit.record({
      action: 'notifications.webhook_endpoint_updated',
      organizationId,
      actorId,
      details: { endpointId: ep.id, status: ep.status, url: ep.url },
    });

    return this.mapEndpointToDto(ep);
  }

  // 5. Rotate Secret
  async rotateSecret(
    organizationId: string,
    id: string,
    gracePeriodHours = 24,
    actorId?: string
  ): Promise<{ endpoint: WebhookEndpointDto; newSecret: string; graceExpiresAt: string }> {
    const ep = await this.deps.endpointRepo.findById(organizationId, id);
    if (!ep) throw new WebhookEndpointNotFoundError(id);

    const { rawSecret, last4 } = WebhookEndpoint.generateSecret();
    const ciphertext = await this.deps.secretResolver.encrypt(rawSecret);

    const { graceExpiresAt } = ep.rotateSecret(ciphertext, last4, gracePeriodHours);
    await this.deps.endpointRepo.save(ep);

    await this.deps.audit.record({
      action: 'notifications.webhook_secret_rotated',
      organizationId,
      actorId,
      details: { endpointId: ep.id, graceExpiresAt: graceExpiresAt.toISOString() },
    });

    return {
      endpoint: this.mapEndpointToDto(ep),
      newSecret: rawSecret,
      graceExpiresAt: graceExpiresAt.toISOString(),
    };
  }

  // 6. Delete Webhook Endpoint
  async deleteEndpoint(organizationId: string, id: string, actorId?: string): Promise<void> {
    const deleted = await this.deps.endpointRepo.delete(organizationId, id);
    if (!deleted) throw new WebhookEndpointNotFoundError(id);

    await this.deps.audit.record({
      action: 'notifications.webhook_endpoint_deleted',
      organizationId,
      actorId,
      details: { endpointId: id },
    });
  }

  // 7. List Deliveries
  async listDeliveries(
    organizationId: string,
    endpointId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ deliveries: WebhookDeliveryDto[]; nextCursor?: string | null }> {
    const { deliveries, nextCursor } = await this.deps.deliveryRepo.listByEndpoint(
      organizationId,
      endpointId,
      opts
    );
    return {
      deliveries: deliveries.map((d) => this.mapDeliveryToDto(d)),
      nextCursor,
    };
  }

  // 8. Replay Delivery
  async replayDelivery(
    organizationId: string,
    deliveryId: string,
    actorId?: string
  ): Promise<WebhookDeliveryDto> {
    const delivery = await this.deps.deliveryRepo.findById(organizationId, deliveryId);
    if (!delivery) throw new DeliveryNotFoundError(deliveryId);

    delivery.resetForReplay();
    await this.deps.deliveryRepo.save(delivery);

    await this.deps.audit.record({
      action: 'notifications.delivery_replayed',
      organizationId,
      actorId,
      details: { deliveryId: delivery.id, endpointId: delivery.endpointId },
    });

    return this.mapDeliveryToDto(delivery);
  }

  // 9. Get Notification Preferences
  async getPreferences(organizationId: string): Promise<NotificationPreferenceDto> {
    let pref = await this.deps.preferenceRepo.findByOrgId(organizationId);
    if (!pref) {
      pref = new NotificationPreference(organizationId);
      await this.deps.preferenceRepo.save(pref);
    }
    return {
      organizationId: pref.organizationId,
      emailSpendLimit: pref.emailSpendLimit,
      emailUsageThreshold: pref.emailUsageThreshold,
      emailInvoiceFinalized: pref.emailInvoiceFinalized,
      emailJobFailed: pref.emailJobFailed,
      updatedAt: pref.updatedAt.toISOString(),
    };
  }

  // 10. Update Notification Preferences
  async updatePreferences(
    organizationId: string,
    params: {
      emailSpendLimit?: boolean;
      emailUsageThreshold?: boolean;
      emailInvoiceFinalized?: boolean;
      emailJobFailed?: boolean;
    }
  ): Promise<NotificationPreferenceDto> {
    let pref = await this.deps.preferenceRepo.findByOrgId(organizationId);
    if (!pref) {
      pref = new NotificationPreference(organizationId);
    }
    pref.update(params);
    await this.deps.preferenceRepo.save(pref);

    return {
      organizationId: pref.organizationId,
      emailSpendLimit: pref.emailSpendLimit,
      emailUsageThreshold: pref.emailUsageThreshold,
      emailInvoiceFinalized: pref.emailInvoiceFinalized,
      emailJobFailed: pref.emailJobFailed,
      updatedAt: pref.updatedAt.toISOString(),
    };
  }

  // 11. Ingress Consumer: Process Outbox Integration Event
  async processIntegrationEvent(event: {
    eventId: string;
    eventType: string;
    organizationId: string;
    projectId?: string | null;
    occurredAt?: Date;
    data: Record<string, unknown>;
  }): Promise<{ scheduledDeliveries: number; sentEmails: number }> {
    let scheduledDeliveries = 0;
    let sentEmails = 0;

    // 1. Webhook fan-out
    const matchingEndpoints = await this.deps.endpointRepo.listMatchingEndpoints(
      event.organizationId,
      event.eventType,
      event.projectId
    );

    for (const ep of matchingEndpoints) {
      const delivery = new WebhookDelivery({
        organizationId: event.organizationId,
        endpointId: ep.id,
        eventId: event.eventId,
        eventType: event.eventType,
        payload: {
          eventId: event.eventId,
          eventType: event.eventType,
          occurredAt: (event.occurredAt ?? this.deps.clock.now()).toISOString(),
          organizationId: event.organizationId,
          projectId: event.projectId ?? null,
          data: event.data,
        },
      });

      const res = await this.deps.deliveryRepo.insertIdempotent(delivery);
      if (res.applied) scheduledDeliveries++;
    }

    // 2. Email alerts based on preferences
    if (this.deps.emailPort) {
      const prefs = await this.getPreferences(event.organizationId);
      const appBaseUrl = (this.deps.appBaseUrl ?? 'http://localhost:3000').replace(/\/$/, '');
      const layoutCtx = { appBaseUrl };
      const dashboardUrl = `${appBaseUrl}/app`;

      let rendered: RenderedEmail | null = null;

      if (event.eventType.includes('spend_limit') && prefs.emailSpendLimit) {
        rendered = renderSpendLimitEmail(layoutCtx, {
          data: event.data,
          dashboardUrl,
        });
      } else if (event.eventType.includes('usage.threshold') && prefs.emailUsageThreshold) {
        rendered = renderUsageThresholdEmail(layoutCtx, {
          data: event.data,
          dashboardUrl,
        });
      } else if (event.eventType.includes('invoice.finalized') && prefs.emailInvoiceFinalized) {
        rendered = renderInvoiceFinalizedEmail(layoutCtx, {
          data: event.data,
          dashboardUrl,
        });
      } else if (event.eventType.includes('job.failed') && prefs.emailJobFailed) {
        rendered = renderJobFailedEmail(layoutCtx, {
          data: event.data,
          dashboardUrl,
        });
      }

      if (rendered) {
        // Send to org admin contact or simulated default email
        await this.deps.emailPort.send({
          to: `billing@org-${event.organizationId.slice(0, 8)}.com`,
          subject: rendered.subject,
          textBody: rendered.text,
          htmlBody: rendered.html,
          attachments: rendered.attachments,
        });
        sentEmails++;
      }
    }

    return { scheduledDeliveries, sentEmails };
  }

  // 12. Deliver Due Webhooks
  async deliverDueWebhooks(batchSize = 50): Promise<{ delivered: number; failed: number }> {
    if (!this.deps.httpClient) return { delivered: 0, failed: 0 };

    const dueDeliveries = await this.deps.deliveryRepo.claimDueDeliveries(
      this.deps.clock.now(),
      batchSize
    );

    let deliveredCount = 0;
    let failedCount = 0;

    for (const d of dueDeliveries) {
      d.markClaimed();
      const endpoint = await this.deps.endpointRepo.findById(d.organizationId, d.endpointId);
      if (!endpoint || endpoint.status === 'disabled') {
        d.recordFailure(410, 'Endpoint is disabled or removed');
        await this.deps.deliveryRepo.save(d);
        failedCount++;
        continue;
      }

      try {
        const rawSecret = await this.deps.secretResolver.decrypt(endpoint.secretCiphertext);
        const timestamp = Math.floor(this.deps.clock.now().getTime() / 1000);
        const rawBody = JSON.stringify(d.payload);

        const activeSignatures = [HmacSigner.sign(rawSecret, timestamp, rawBody)];

        // If grace secret is present and not expired, include dual signature
        if (endpoint.graceSecretCiphertext && endpoint.graceExpiresAt && endpoint.graceExpiresAt > this.deps.clock.now()) {
          const graceRawSecret = await this.deps.secretResolver.decrypt(endpoint.graceSecretCiphertext);
          activeSignatures.push(HmacSigner.sign(graceRawSecret, timestamp, rawBody));
        }

        const headers = {
          'Content-Type': 'application/json',
          'JobOrc-Signature': HmacSigner.formatHeader(activeSignatures),
          'JobOrc-Timestamp': timestamp.toString(),
          'JobOrc-Event-Id': d.eventId,
        };

        const response = await this.deps.httpClient.post(endpoint.url, headers, rawBody, 5000);

        if (response.statusCode >= 200 && response.statusCode < 300) {
          d.recordSuccess(response.statusCode);
          deliveredCount++;
        } else {
          const failure = d.recordFailure(response.statusCode, `HTTP ${response.statusCode}: ${response.body.slice(0, 200)}`);
          if (failure.disableEndpoint) {
            endpoint.status = 'disabled';
            await this.deps.endpointRepo.save(endpoint);
          }
          failedCount++;
        }
      } catch (err) {
        const failure = d.recordFailure(null, (err as Error).message);
        failedCount++;
      }

      await this.deps.deliveryRepo.save(d);
    }

    return { delivered: deliveredCount, failed: failedCount };
  }

  private mapEndpointToDto(ep: WebhookEndpoint): WebhookEndpointDto {
    return {
      id: ep.id,
      organizationId: ep.organizationId,
      projectId: ep.projectId,
      url: ep.url,
      description: ep.description,
      status: ep.status,
      eventFilters: ep.eventFilters,
      secretLast4: ep.secretLast4,
      graceSecretLast4: ep.graceSecretLast4,
      graceExpiresAt: ep.graceExpiresAt?.toISOString(),
      createdAt: ep.createdAt.toISOString(),
      updatedAt: ep.updatedAt.toISOString(),
    };
  }

  private mapDeliveryToDto(d: WebhookDelivery): WebhookDeliveryDto {
    return {
      id: d.id,
      organizationId: d.organizationId,
      endpointId: d.endpointId,
      eventId: d.eventId,
      eventType: d.eventType,
      payload: d.payload,
      attempt: d.attempt,
      maxAttempts: d.maxAttempts,
      status: d.status,
      httpStatus: d.httpStatus,
      lastError: d.lastError,
      nextAttemptAt: d.nextAttemptAt.toISOString(),
      deliveredAt: d.deliveredAt?.toISOString(),
      createdAt: d.createdAt.toISOString(),
    };
  }
}
