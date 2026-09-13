/**
 * @joborc/contracts-notifications — Webhook Endpoint DTOs
 */

export type WebhookEndpointStatus = 'enabled' | 'disabled';

export interface WebhookEndpointDto {
  id: string;
  organizationId: string;
  projectId?: string | null;
  url: string;
  description?: string | null;
  status: WebhookEndpointStatus;
  eventFilters: string[];
  secretLast4: string;
  graceSecretLast4?: string | null;
  graceExpiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWebhookEndpointRequestDto {
  url: string;
  description?: string;
  eventFilters?: string[];
  projectId?: string | null;
}

export interface CreateWebhookEndpointResponseDto {
  endpoint: WebhookEndpointDto;
  secret: string; // Plaintext secret returned ONCE on creation
}

export interface UpdateWebhookEndpointRequestDto {
  url?: string;
  description?: string;
  status?: WebhookEndpointStatus;
  eventFilters?: string[];
}

export interface RotateEndpointSecretResponseDto {
  endpoint: WebhookEndpointDto;
  newSecret: string; // Plaintext secret returned ONCE on rotation
  graceExpiresAt: string;
}
