/**
 * Product page content — how JobOrc works.
 * Capabilities listed here must match shipped product surfaces.
 */

import { PUBLIC_ROUTES } from './public-routes';

export const PRODUCT_CONFIG = {
  meta: {
    title: 'Product — JobOrc',
    description:
      'How JobOrc runs background jobs: enqueue, queue, workers, retries, schedules, and observability.',
  },
  hero: {
    eyebrow: 'Product',
    headline: 'How JobOrc runs your work.',
    subheading:
      'Your application enqueues jobs. JobOrc owns the queue, execution, retries, and the console you use to observe them.',
  },
  flow: {
    eyebrow: 'Architecture',
    headline: 'From enqueue to completion.',
    steps: [
      {
        id: 'app',
        title: 'Application',
        detail: 'SDK or HTTP call from your service.',
      },
      {
        id: 'api',
        title: 'JobOrc API',
        detail: 'Authenticated enqueue on /v1.',
      },
      {
        id: 'queue',
        title: 'Queue',
        detail: 'Durable storage with concurrency limits.',
      },
      {
        id: 'workers',
        title: 'Workers',
        detail: 'Claim, heartbeat, complete or fail.',
      },
      {
        id: 'execution',
        title: 'Execution',
        detail: 'Your handler runs with a lease.',
      },
      {
        id: 'observe',
        title: 'Observe',
        detail: 'Timeline, retries, DLQ, webhooks.',
      },
    ],
  },
  capabilities: {
    eyebrow: 'Capabilities',
    headline: 'What you get out of the box.',
    items: [
      {
        id: 'jobs',
        title: 'Background jobs',
        detail: 'Enqueue typed work with a payload. Jobs survive process crashes.',
      },
      {
        id: 'queues',
        title: 'Queues',
        detail: 'Isolate workloads with concurrency and rate limits per queue.',
      },
      {
        id: 'workers',
        title: 'Workers',
        detail: 'Claim leases, heartbeat while running, complete or fail from your process.',
      },
      {
        id: 'retries',
        title: 'Retries',
        detail: 'Server-owned retry policy with backoff. Failures do not disappear.',
      },
      {
        id: 'delayed',
        title: 'Delayed jobs',
        detail: 'Run later without building a delay queue yourself.',
      },
      {
        id: 'schedules',
        title: 'Scheduled jobs',
        detail: 'Cron-style schedules that enqueue into your queues.',
      },
      {
        id: 'dlq',
        title: 'Dead-letter handling',
        detail: 'Inspect exhausted jobs and replay when ready.',
      },
      {
        id: 'observability',
        title: 'Observability',
        detail: 'Job timelines, attempts, workers, and console metrics.',
      },
      {
        id: 'webhooks',
        title: 'Webhooks',
        detail: 'HMAC-signed callbacks when job state changes.',
      },
      {
        id: 'realtime',
        title: 'Realtime console',
        detail: 'Live job state in the dashboard as work progresses.',
      },
      {
        id: 'workflows',
        title: 'Workflows',
        detail: 'Multi-step orchestration where your plan includes it.',
      },
      {
        id: 'alerts',
        title: 'Alerts',
        detail: 'Notify when failure rates or queues need attention.',
      },
    ],
  },
  cta: {
    headlineLine1: 'See it in the console.',
    headlineLine2: 'Or start from the docs.',
    primaryCta: { label: 'Start building', href: PUBLIC_ROUTES.signup },
    secondaryCta: { label: 'Read the docs', href: PUBLIC_ROUTES.docs },
  },
} as const;
