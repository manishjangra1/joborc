/**
 * Canonical public / marketing routes.
 * Use these instead of hardcoding paths in components.
 */

export const PUBLIC_ROUTES = {
  home: '/',
  overview: '/#overview',
  product: '/product',
  reliability: '/#reliability',
  docs: '/docs',
  docsQuickstart: '/docs/quickstart',
  docsLocalSetup: '/docs/local-setup',
  docsConcepts: '/docs/concepts',
  docsSdk: '/docs/sdk',
  docsWorkers: '/docs/workers',
  docsCli: '/docs/cli',
  docsApi: '/docs/api',
  docsWebhooks: '/docs/webhooks',
  docsLimits: '/docs/limits',
  docsSupport: '/docs/support',
  pricing: '/pricing',
  status: '/status',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
  login: '/login',
  signup: '/signup',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  magicLink: '/magic-link',
  verifyEmail: '/verify-email',
  invitationsAccept: '/invitations/accept',
  selectWorkspace: '/select-workspace',
} as const;

export type PublicRouteKey = keyof typeof PUBLIC_ROUTES;

/** External links used on public surfaces (only verified destinations). */
export const PUBLIC_EXTERNAL = {
  github: 'https://github.com/joborc/joborc',
  supportEmail: 'mailto:dev.jangramanish@gmail.com',
  supportEmailAddress: 'dev.jangramanish@gmail.com',
} as const;

/** Site origin for SEO / Open Graph (canonical marketing domain). */
export const PUBLIC_SITE = {
  origin: 'https://joborc.dev',
  siteName: 'JobOrc',
} as const;
