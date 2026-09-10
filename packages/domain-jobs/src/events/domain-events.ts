/**
 * @jobinn/domain-jobs — Domain Events (In-Process)
 * Strictly per /docs/04-backend/queue-service/events.md §13.1
 */

import { Job } from '../aggregates/job.aggregate.js';

export interface DomainEvent {
  readonly eventName: string;
  readonly occurredAt: Date;
}

export class JobEnqueuedDomainEvent implements DomainEvent {
  readonly eventName = 'JobEnqueued';
  readonly occurredAt: Date;

  constructor(public readonly job: Job, occurredAt = new Date()) {
    this.occurredAt = occurredAt;
  }
}

export class JobStateChangedDomainEvent implements DomainEvent {
  readonly eventName = 'JobStateChanged';
  readonly occurredAt: Date;

  constructor(
    public readonly job: Job,
    public readonly fromState: string,
    public readonly toState: string,
    occurredAt = new Date()
  ) {
    this.occurredAt = occurredAt;
  }
}
