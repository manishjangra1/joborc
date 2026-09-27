/**
 * NotificationsController — Thin HTTP controller. AuthZ via AuthorizePort.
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
import type { AuthorizePort } from '@joborc/application-identity';
import { requireOrgPermission } from '../require-permission.js';

export class NotificationsController {
  constructor(
    private readonly useCases: NotificationsUseCases,
    private readonly authz?: AuthorizePort,
  ) { }

  private async requireRead(organizationId: string, principal: Principal): Promise<void> {
    if (!this.authz) {
      const err = new Error('Authorization service not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    await requireOrgPermission(this.authz, principal, 'notifications:read', organizationId);
  }

  private async requireManage(organizationId: string, principal: Principal): Promise<void> {
    if (!this.authz) {
      const err = new Error('Authorization service not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    await requireOrgPermission(this.authz, principal, 'notifications:manage', organizationId);
  }

  async createEndpoint(
    organizationId: string,
    body: CreateWebhookEndpointRequestDto,
    principal: Principal
  ): Promise<CreateWebhookEndpointResponseDto> {
    await this.requireManage(organizationId, principal);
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

  async listEndpoints(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<{ endpoints: WebhookEndpointDto[]; nextCursor?: string | null }> {
    await this.requireRead(organizationId, principal);
    const limit = query['limit'] ? parseInt(query['limit'], 10) : undefined;
    return this.useCases.listEndpoints(organizationId, { limit, cursor: query['cursor'] });
  }

  async getEndpoint(
    organizationId: string,
    endpointId: string,
    principal: Principal
  ): Promise<WebhookEndpointDto> {
    await this.requireRead(organizationId, principal);
    return this.useCases.getEndpoint(organizationId, endpointId);
  }

  async updateEndpoint(
    organizationId: string,
    endpointId: string,
    body: UpdateWebhookEndpointRequestDto,
    principal: Principal
  ): Promise<WebhookEndpointDto> {
    await this.requireManage(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.updateEndpoint(organizationId, endpointId, body, actorId);
  }

  async rotateSecret(
    organizationId: string,
    endpointId: string,
    principal: Principal
  ): Promise<RotateEndpointSecretResponseDto> {
    await this.requireManage(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.rotateSecret(organizationId, endpointId, 24, actorId);
  }

  async deleteEndpoint(
    organizationId: string,
    endpointId: string,
    principal: Principal
  ): Promise<void> {
    await this.requireManage(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.deleteEndpoint(organizationId, endpointId, actorId);
  }

  async listDeliveries(
    organizationId: string,
    endpointId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<{ deliveries: WebhookDeliveryDto[]; nextCursor?: string | null }> {
    await this.requireRead(organizationId, principal);
    const limit = query['limit'] ? parseInt(query['limit'], 10) : undefined;
    return this.useCases.listDeliveries(organizationId, endpointId, { limit, cursor: query['cursor'] });
  }

  async replayDelivery(
    organizationId: string,
    endpointId: string,
    deliveryId: string,
    principal: Principal
  ): Promise<WebhookDeliveryDto> {
    await this.requireManage(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.replayDelivery(organizationId, deliveryId, actorId);
  }

  async getPreferences(
    organizationId: string,
    principal: Principal
  ): Promise<NotificationPreferenceDto> {
    await this.requireRead(organizationId, principal);
    return this.useCases.getPreferences(organizationId);
  }

  async updatePreferences(
    organizationId: string,
    body: UpdateNotificationPreferenceRequestDto,
    principal: Principal
  ): Promise<NotificationPreferenceDto> {
    await this.requireManage(organizationId, principal);
    return this.useCases.updatePreferences(organizationId, body);
  }
}
