/**
 * @jobinn/contracts-notifications — Authoritative Webhook Event Registry
 * Single source of truth for all webhookable integration events in Jobinn.
 */

export interface WebhookEventDefinition {
  id: string;
  name: string;
  category: 'Jobs' | 'Queues' | 'Schedules' | 'Billing' | 'Identity' | 'Notifications';
  description: string;
  enabled: boolean;
}

export const WEBHOOK_EVENT_DEFINITIONS: readonly WebhookEventDefinition[] = [
  // 1. Jobs
  {
    id: 'jobinn.jobs.job.enqueued.v1',
    name: 'Job Enqueued',
    category: 'Jobs',
    description: 'Triggered whenever a new job is accepted into a queue.',
    enabled: true,
  },
  {
    id: 'jobinn.jobs.job.started.v1',
    name: 'Job Started',
    category: 'Jobs',
    description: 'Triggered when a worker claims and begins executing a job.',
    enabled: true,
  },
  {
    id: 'jobinn.jobs.job.succeeded.v1',
    name: 'Job Succeeded',
    category: 'Jobs',
    description: 'Triggered upon successful completion of a job execution.',
    enabled: true,
  },
  {
    id: 'jobinn.jobs.job.failed.v1',
    name: 'Job Failed',
    category: 'Jobs',
    description: 'Triggered when a job attempt fails or is scheduled for retry.',
    enabled: true,
  },
  {
    id: 'jobinn.jobs.job.dead_lettered.v1',
    name: 'Job Dead-Lettered',
    category: 'Jobs',
    description: 'Triggered when a job exhausts all retries and is moved to the dead-letter queue.',
    enabled: true,
  },
  {
    id: 'jobinn.jobs.job.cancelled.v1',
    name: 'Job Cancelled',
    category: 'Jobs',
    description: 'Triggered when a job is manually or programmatically cancelled.',
    enabled: true,
  },
  {
    id: 'jobinn.jobs.job.replayed.v1',
    name: 'Job Replayed',
    category: 'Jobs',
    description: 'Triggered when a dead-lettered job is re-enqueued for execution.',
    enabled: true,
  },

  // 2. Queues
  {
    id: 'jobinn.queues.queue.created.v1',
    name: 'Queue Created',
    category: 'Queues',
    description: 'Triggered when a new message queue is provisioned.',
    enabled: true,
  },
  {
    id: 'jobinn.queues.queue.updated.v1',
    name: 'Queue Updated',
    category: 'Queues',
    description: 'Triggered when concurrency or visibility timeouts are modified.',
    enabled: true,
  },
  {
    id: 'jobinn.queues.queue.paused.v1',
    name: 'Queue Paused / Resumed',
    category: 'Queues',
    description: 'Triggered when processing on a queue is paused or unpaused.',
    enabled: true,
  },

  // 3. Schedules
  {
    id: 'jobinn.schedules.schedule.created.v1',
    name: 'Schedule Created',
    category: 'Schedules',
    description: 'Triggered when a recurring cron schedule is registered.',
    enabled: true,
  },
  {
    id: 'jobinn.schedules.schedule.updated.v1',
    name: 'Schedule Updated',
    category: 'Schedules',
    description: 'Triggered when a schedule expression, target, or timezone is modified.',
    enabled: true,
  },
  {
    id: 'jobinn.schedules.schedule.paused.v1',
    name: 'Schedule Paused',
    category: 'Schedules',
    description: 'Triggered when automatic schedule triggers are temporarily suspended.',
    enabled: true,
  },
  {
    id: 'jobinn.schedules.schedule.resumed.v1',
    name: 'Schedule Resumed',
    category: 'Schedules',
    description: 'Triggered when suspended schedule triggers are resumed.',
    enabled: true,
  },
  {
    id: 'jobinn.schedules.schedule.fired.v1',
    name: 'Schedule Fired',
    category: 'Schedules',
    description: 'Triggered when a cron interval triggers and dispatches its target job.',
    enabled: true,
  },
  {
    id: 'jobinn.schedules.schedule.catch_up.v1',
    name: 'Schedule Catch-Up',
    category: 'Schedules',
    description: 'Triggered when missed schedule executions are backfilled.',
    enabled: true,
  },

  // 4. Billing
  {
    id: 'jobinn.billing.subscription.changed.v1',
    name: 'Subscription Changed',
    category: 'Billing',
    description: 'Triggered when an organization plan tier or quota is updated.',
    enabled: true,
  },
  {
    id: 'jobinn.billing.spend_limit.hit.v1',
    name: 'Spend Limit Hit',
    category: 'Billing',
    description: 'Triggered when spend exceeds configured threshold or hard stop.',
    enabled: true,
  },
  {
    id: 'jobinn.billing.usage.threshold.v1',
    name: 'Usage Threshold Reached',
    category: 'Billing',
    description: 'Triggered when dimension usage reaches 80% or 100% of included quota.',
    enabled: true,
  },
  {
    id: 'jobinn.billing.invoice.finalized.v1',
    name: 'Invoice Finalized',
    category: 'Billing',
    description: 'Triggered when a new monthly invoice is generated.',
    enabled: true,
  },
  {
    id: 'jobinn.billing.invoice.paid.v1',
    name: 'Invoice Paid',
    category: 'Billing',
    description: 'Triggered when an invoice payment succeeds.',
    enabled: true,
  },

  // 5. Identity & Security
  {
    id: 'jobinn.identity.user.created.v1',
    name: 'User Created',
    category: 'Identity',
    description: 'Triggered when a new user account is registered.',
    enabled: true,
  },
  {
    id: 'jobinn.identity.api_key.created.v1',
    name: 'API Key Created',
    category: 'Identity',
    description: 'Triggered when a new developer API key is issued.',
    enabled: true,
  },
  {
    id: 'jobinn.identity.api_key.revoked.v1',
    name: 'API Key Revoked',
    category: 'Identity',
    description: 'Triggered when an API key is revoked and invalidated.',
    enabled: true,
  },
  {
    id: 'jobinn.identity.membership.created.v1',
    name: 'Member Joined Organization',
    category: 'Identity',
    description: 'Triggered when a new member joins an organization.',
    enabled: true,
  },

  // 6. Notifications
  {
    id: 'jobinn.notifications.delivery.failed_permanently.v1',
    name: 'Webhook Delivery Failed Permanently',
    category: 'Notifications',
    description: 'Triggered when a webhook endpoint fails all retry attempts.',
    enabled: true,
  },
] as const;

export const WEBHOOK_CATEGORIES = ['Jobs', 'Queues', 'Schedules', 'Billing', 'Identity', 'Notifications'] as const;
export type WebhookCategory = (typeof WEBHOOK_CATEGORIES)[number];

/**
 * Validates whether an event filter is a known exact event ID or valid wildcard filter.
 * Valid wildcard examples: '*', 'jobinn.jobs.*', 'jobinn.billing.*', 'jobinn.schedules.*', etc.
 */
export function isValidWebhookEventFilter(filter: string): boolean {
  if (!filter || typeof filter !== 'string') return false;
  const trimmed = filter.trim();
  if (trimmed === '*') return true;

  if (trimmed.endsWith('.*')) {
    const prefix = trimmed.slice(0, -2);
    return WEBHOOK_EVENT_DEFINITIONS.some((def) => def.id.startsWith(prefix));
  }

  return WEBHOOK_EVENT_DEFINITIONS.some((def) => def.id === trimmed);
}

/**
 * Retrieves event metadata by exact ID.
 */
export function getWebhookEventById(id: string): WebhookEventDefinition | undefined {
  return WEBHOOK_EVENT_DEFINITIONS.find((def) => def.id === id);
}

/**
 * Formats a short technical identifier for display if needed.
 */
export function formatWebhookEventShort(id: string): string {
  const match = id.match(/^jobinn\.([a-z_]+)\.([a-z_]+)\.([a-z_]+)\.v\d+$/);
  if (match) {
    return `${match[2]}.${match[3]}`;
  }
  return id;
}

/**
 * Groups event definitions by category.
 */
export function getWebhookEventsByCategory(): Record<WebhookCategory, WebhookEventDefinition[]> {
  const grouped: Record<WebhookCategory, WebhookEventDefinition[]> = {
    Jobs: [],
    Queues: [],
    Schedules: [],
    Billing: [],
    Identity: [],
    Notifications: [],
  };

  for (const def of WEBHOOK_EVENT_DEFINITIONS) {
    grouped[def.category].push(def);
  }

  return grouped;
}
