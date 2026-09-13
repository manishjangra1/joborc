/**
 * @joborc/domain-workers — Domain models and value objects for Workers and claim leases.
 * Pure domain model: Zero framework, DB, or HTTP imports.
 * See Phase 12 Pack 07 (07-worker-runtime.md) and /docs/04-backend/worker-runtime/
 */

export * from './errors.js';
export * from './worker-identity.js';
export * from './lease-token.js';
export * from './in-flight-slot.js';
export * from './worker-presence.js';

export const DOMAIN_WORKERS_PACKAGE = '@joborc/domain-workers';
