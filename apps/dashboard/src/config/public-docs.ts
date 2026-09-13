/**
 * Public user documentation navigation and page metadata.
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
    description: 'What JobOrc is and who it is for',
  },
  {
    href: '/docs/quickstart',
    title: 'Quickstart',
    description: 'Signup → API key → enqueue → complete',
  },
  {
    href: '/docs/concepts',
    title: 'Concepts',
    description: 'Jobs, queues, leases, retries, DLQ',
  },
  {
    href: '/docs/sdk',
    title: 'TypeScript SDK',
    description: 'Install and minimal code samples',
  },
  {
    href: '/docs/cli',
    title: 'CLI',
    description: 'Essential command-line workflows',
  },
  {
    href: '/docs/webhooks',
    title: 'Webhooks',
    description: 'Customer webhooks and billing notes',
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
