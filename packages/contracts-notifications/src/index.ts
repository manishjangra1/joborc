/**
 * @jobinn/contracts-notifications — Public DTOs and Event Contracts for Notifications & Webhooks
 */

export * from './dto/webhook-endpoint.dto.js';
export * from './dto/webhook-delivery.dto.js';
export * from './dto/notification-preference.dto.js';
export * from './events/notification-events.js';
export * from './registry/webhook-events.registry.js';

export const CONTRACTS_NOTIFICATIONS_VERSION = '0.1.0';
