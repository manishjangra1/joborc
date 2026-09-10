/**
 * @jobinn/contracts-notifications — Notification Events
 */

export const NOTIFICATION_EVENT_TYPES = {
  ENDPOINT_CREATED: 'jobinn.notifications.webhook_endpoint.created.v1',
  ENDPOINT_UPDATED: 'jobinn.notifications.webhook_endpoint.updated.v1',
  ENDPOINT_DELETED: 'jobinn.notifications.webhook_endpoint.deleted.v1',
  DELIVERY_FAILED_PERMANENTLY: 'jobinn.notifications.delivery.failed_permanently.v1',
  EMAIL_SENT: 'jobinn.notifications.email.sent.v1',
} as const;

export interface WebhookEndpointCreatedEventData {
  organizationId: string;
  endpointId: string;
  url: string;
  eventFilters: string[];
}

export interface DeliveryFailedPermanentlyEventData {
  organizationId: string;
  endpointId: string;
  deliveryId: string;
  eventId: string;
  eventType: string;
  lastError: string;
  attempts: number;
}
