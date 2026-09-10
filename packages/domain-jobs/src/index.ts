/**
 * @jobinn/domain-jobs — Pure domain models, aggregates, and services for Jobs & Queues
 */

export * from './aggregates/job.aggregate.js';
export * from './aggregates/queue.aggregate.js';
export * from './services/retry-policy.service.js';
export * from './errors/job-errors.js';
export * from './events/domain-events.js';

export const DOMAIN_JOBS_PACKAGE = '@jobinn/domain-jobs';
