/**
 * Public user documentation navigation and page metadata.
 * Source of truth for website /docs nav (dashboard marketing pages).
 * Longer markdown mirrors live in /user-docs for GitHub readers.
 */

import { PUBLIC_EXTERNAL, PUBLIC_ROUTES } from './public-routes';

export interface DocsNavItem {
  href: string;
  title: string;
  description: string;
}

export const PUBLIC_DOCS_NAV: DocsNavItem[] = [
  {
    href: PUBLIC_ROUTES.docs,
    title: 'Overview',
    description: 'What JobOrc is and how pieces fit',
  },
  {
    href: PUBLIC_ROUTES.docsQuickstart,
    title: 'Quickstart',
    description: 'Enqueue and process your first job',
  },
  {
    href: PUBLIC_ROUTES.docsLocalSetup,
    title: 'Local setup',
    description: 'Run the full stack with Docker Compose',
  },
  {
    href: PUBLIC_ROUTES.docsConcepts,
    title: 'Concepts',
    description: 'Jobs, queues, leases, retries, DLQ',
  },
  {
    href: PUBLIC_ROUTES.docsSdk,
    title: 'TypeScript SDK',
    description: 'createJobOrc, jobs, workers, errors',
  },
  {
    href: PUBLIC_ROUTES.docsWorkers,
    title: 'Workers',
    description: 'Handlers, heartbeats, graceful shutdown',
  },
  {
    href: PUBLIC_ROUTES.docsCli,
    title: 'CLI',
    description: 'jobs / joborc command reference',
  },
  {
    href: PUBLIC_ROUTES.docsApi,
    title: 'HTTP API',
    description: 'Auth and /v1 resource map',
  },
  {
    href: PUBLIC_ROUTES.docsWebhooks,
    title: 'Webhooks',
    description: 'Signed callbacks and verification',
  },
  {
    href: PUBLIC_ROUTES.docsLimits,
    title: 'Limits',
    description: 'Plans and fair-use expectations',
  },
  {
    href: PUBLIC_ROUTES.docsSupport,
    title: 'Support',
    description: 'How to get help',
  },
];

export const PUBLIC_DOCS_META = {
  brand: 'JobOrc Docs',
  supportEmail: PUBLIC_EXTERNAL.supportEmailAddress,
};
