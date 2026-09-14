/**
 * Public user documentation navigation and page metadata.
 * Source of truth for website /docs nav (dashboard marketing pages).
 * Longer markdown mirrors live in /user-docs for GitHub readers.
 */

export interface DocsNavItem {
  href: string;
  title: string;
  description: string;
}

export const PUBLIC_DOCS_NAV: DocsNavItem[] = [
  {
    href: '/docs',
    title: 'Overview',
    description: 'What JobOrc is and how pieces fit',
  },
  {
    href: '/docs/quickstart',
    title: 'Quickstart',
    description: 'Enqueue and process your first job',
  },
  {
    href: '/docs/local-setup',
    title: 'Local setup',
    description: 'Run the full stack with Docker Compose',
  },
  {
    href: '/docs/concepts',
    title: 'Concepts',
    description: 'Jobs, queues, leases, retries, DLQ',
  },
  {
    href: '/docs/sdk',
    title: 'TypeScript SDK',
    description: 'createJobOrc, jobs, workers, errors',
  },
  {
    href: '/docs/workers',
    title: 'Workers',
    description: 'Handlers, heartbeats, graceful shutdown',
  },
  {
    href: '/docs/cli',
    title: 'CLI',
    description: 'jobs / joborc command reference',
  },
  {
    href: '/docs/api',
    title: 'HTTP API',
    description: 'Auth and /v1 resource map',
  },
  {
    href: '/docs/webhooks',
    title: 'Webhooks',
    description: 'Signed callbacks and verification',
  },
  {
    href: '/docs/limits',
    title: 'Limits',
    description: 'Plans and fair-use expectations',
  },
  {
    href: '/docs/support',
    title: 'Support',
    description: 'How to get help',
  },
];

export const PUBLIC_DOCS_META = {
  brand: 'JobOrc Docs',
  supportEmail: 'dev.jangramanish@gmail.com',
};
