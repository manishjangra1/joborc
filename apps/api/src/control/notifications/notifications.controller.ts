/**
 * NotificationsController — Thin HTTP controller mapping /v1/organizations/{org_id}/webhook-endpoints/* and preferences
 * Contains zero business rules (INV-04).
 * Cited from /docs/04-backend/notifications/api.md.
 */

import { NotificationsUseCases } from '@joborc/application-notifications';
import {
  WebhookEndpointDto,
  CreateWebhookEndpointResponseDto,
  RotateEndpointSecretResponseDto,
  WebhookDeliveryDto,
  NotificationPreferenceDto,
  CreateWebhookEndpointRequestDto,
  UpdateWebhookEndpointRequestDto,
  UpdateNotificationPreferenceRequestDto,
} from '@joborc/contracts-notifications';
import { Principal } from '@joborc/contracts-identity';

export class NotificationsController {
  constructor(private readonly useCases: NotificationsUseCases) { }

  // POST /v1/organizations/{org_id}/webhook-endpoints
  async createEndpoint(
    organizationId: string,
    body: CreateWebhookEndpointRequestDto,
    principal: Principal
  ): Promise<CreateWebhookEndpointResponseDto> {
    this.assertTenantAccess(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.createEndpoint(
      organizationId,
      {
        url: body.url,
        description: body.description,
        eventFilters: body.eventFilters,
        projectId: body.projectId,
      },
      actorId
    );
  }

  // GET /v1/organizations/{org_id}/webhook-endpoints
  async listEndpoints(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<{ endpoints: WebhookEndpointDto[]; nextCursor?: string | null }> {
    this.assertTenantAccess(organizationId, principal);
    const limit = query['limit'] ? parseInt(query['limit'], 10) : undefined;
    return this.useCases.listEndpoints(organizationId, { limit, cursor: query['cursor'] });
  }

  // GET /v1/organizations/{org_id}/webhook-endpoints/{id}
  async getEndpoint(
    organizationId: string,
    endpointId: string,
    principal: Principal
  ): Promise<WebhookEndpointDto> {
    this.assertTenantAccess(organizationId, principal);
    return this.useCases.getEndpoint(organizationId, endpointId);
  }

  // PATCH /v1/organizations/{org_id}/webhook-endpoints/{id}
  async updateEndpoint(
    organizationId: string,
    endpointId: string,
    body: UpdateWebhookEndpointRequestDto,
    principal: Principal
  ): Promise<WebhookEndpointDto> {
    this.assertTenantAccess(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.updateEndpoint(organizationId, endpointId, body, actorId);
  }

  // POST /v1/organizations/{org_id}/webhook-endpoints/{id}/rotate-secret
  async rotateSecret(
    organizationId: string,
    endpointId: string,
    principal: Principal
  ): Promise<RotateEndpointSecretResponseDto> {
    this.assertTenantAccess(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.rotateSecret(organizationId, endpointId, 24, actorId);
  }

  // DELETE /v1/organizations/{org_id}/webhook-endpoints/{id}
  async deleteEndpoint(
    organizationId: string,
    endpointId: string,
    principal: Principal
  ): Promise<void> {
    this.assertTenantAccess(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.deleteEndpoint(organizationId, endpointId, actorId);
  }

  // GET /v1/organizations/{org_id}/webhook-endpoints/{id}/deliveries
  async listDeliveries(
    organizationId: string,
    endpointId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<{ deliveries: WebhookDeliveryDto[]; nextCursor?: string | null }> {
    this.assertTenantAccess(organizationId, principal);
    const limit = query['limit'] ? parseInt(query['limit'], 10) : undefined;
    return this.useCases.listDeliveries(organizationId, endpointId, { limit, cursor: query['cursor'] });
  }

  // POST /v1/organizations/{org_id}/webhook-endpoints/{id}/deliveries/{delivery_id}/replay
  async replayDelivery(
    organizationId: string,
    endpointId: string,
    deliveryId: string,
    principal: Principal
  ): Promise<WebhookDeliveryDto> {
    this.assertTenantAccess(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.replayDelivery(organizationId, deliveryId, actorId);
  }

  // GET /v1/organizations/{org_id}/notification-preferences
  async getPreferences(
    organizationId: string,
    principal: Principal
  ): Promise<NotificationPreferenceDto> {
    this.assertTenantAccess(organizationId, principal);
    return this.useCases.getPreferences(organizationId);
  }

  // PUT /v1/organizations/{org_id}/notification-preferences
  async updatePreferences(
    organizationId: string,
    body: UpdateNotificationPreferenceRequestDto,
    principal: Principal
  ): Promise<NotificationPreferenceDto> {
    this.assertTenantAccess(organizationId, principal);
    return this.useCases.updatePreferences(organizationId, body);
  }

  private assertTenantAccess(organizationId: string, principal: Principal): void {
    if (principal.type === 'api_key' && principal.organizationId !== organizationId) {
      const err = new Error('Cross-tenant access forbidden');
      (err as unknown as { code: string }).code = 'JOBORC-FORBIDDEN';
      throw err;
    }
  }
}
