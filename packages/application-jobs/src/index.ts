/**
 * @joborc/application-jobs — Application Ports, Commands, and Queries for Jobs & Queues
 */

// Ports
export * from './ports/job-repository.port.js';
export * from './ports/queue-repository.port.js';
export * from './ports/idempotency-repository.port.js';
export * from './ports/attempt-repository.port.js';
export * from './ports/dead-letter-repository.port.js';
export * from './ports/queue-port.js';
export * from './ports/unit-of-work.port.js';
export * from './ports/clock.port.js';
export * from './ports/id-generator.port.js';
export * from './ports/job-lifecycle-observer.port.js';

// Commands
export * from './commands/enqueue-job.command.js';
export * from './commands/cancel-job.command.js';
export * from './commands/replay-job.command.js';
export * from './commands/complete-job.command.js';
export * from './commands/fail-job.command.js';
export * from './commands/extend-lease.command.js';
export * from './commands/create-queue.command.js';
export * from './commands/update-queue.command.js';

// Queries
export * from './queries/get-job.query.js';
export * from './queries/list-jobs.query.js';
export * from './queries/get-queue.query.js';
export * from './queries/list-queues.query.js';
export * from './queries/list-dead-letters.query.js';

// Fakes
export * from './fakes/in-memory-fakes.js';
export * from './relay/jobs-outbox-relay.js';

export const APPLICATION_JOBS_PACKAGE = '@joborc/application-jobs';
