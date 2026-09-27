/**
 * Canonical authenticated app routes — single source for nav, links, and deep links.
 * Do not hardcode `/app/...` paths in feature JSX.
 */

export const ROUTES = {
  app: '/app',
  jobs: '/app/jobs',
  queues: '/app/queues',
  workers: '/app/workers',
  deadLetter: '/app/dead-letter',
  metrics: '/app/metrics',
  schedules: '/app/schedules',
  webhooks: '/app/webhooks',
  apiKeys: '/app/settings/api-keys',
  organizations: '/app/organizations',
  billing: '/app/billing',
  settingsBilling: '/app/settings/billing',
  settings: '/app/settings',
  audit: '/app/audit',
  workflows: '/app/workflows',
  alerts: '/app/alerts',
  logs: '/app/logs',
  roles: '/app/settings?section=roles',
  operator: '/operator',
  selectWorkspace: '/select-workspace',
  login: '/login',
  signup: '/signup',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  magicLink: '/magic-link',
  verifyEmail: '/verify-email',
  invitationsAccept: '/invitations/accept',
  pricing: '/pricing',
  product: '/product',
  docs: '/docs',
  status: '/status',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
} as const;

export type AppRouteKey = keyof typeof ROUTES;
