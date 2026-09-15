export interface PillarItem {
  id: string;
  number: string;
  title: string;
  tagline: string;
  description: string;
}

export const LANDING_CONFIG = {
  brand: {
    name: 'JobOrc',
    tagline: 'Background jobs, without the infrastructure',
    version: 'v2.4.2',
  },

  nav: {
    links: [
      { label: 'Overview', href: '#overview' },
      { label: 'Product', href: '#product' },
      { label: 'Reliability', href: '#reliability' },
      { label: 'Docs', href: '/docs' },
      { label: 'Pricing', href: '/pricing' },
    ],
    cta: {
      signIn: { label: 'Sign in', href: '/login' },
      startBuilding: { label: 'Start building', href: '/signup' },
    },
  },

  hero: {
    eyebrow: 'DEVELOPER INFRASTRUCTURE',
    headline: 'Background jobs, without the infrastructure.',
    subheading: 'JobOrc runs your asynchronous work reliably.',
    primaryCta: { label: 'Start building', href: '/signup' },
    secondaryCta: { label: 'Read docs', href: '/docs' },
    sampleJob: {
      name: 'send-welcome-email',
      id: 'job_88a910',
    },
  },

  concept: {
    eyebrow: 'HOW IT WORKS',
    headline: 'You write the job. JobOrc executes it.',
    steps: [
      {
        step: '01',
        title: 'Your Application',
        detail: 'Dispatches durable background work via simple API call.',
      },
      {
        step: '02',
        title: 'JobOrc',
        detail: 'Handles queueing, worker leasing, retries, and scheduling.',
      },
      {
        step: '03',
        title: 'Background Work',
        detail: 'Executes reliably to completion with full observability.',
      },
    ],
  },

  pillars: [
    {
      id: 'reliable',
      number: '01',
      title: 'RELIABLE',
      tagline: 'Jobs keep running.',
      description:
        'Automatic exponential backoff, jittered retries, and atomic worker leases guarantee zero lost tasks even when downstream services fail.',
    },
    {
      id: 'flexible',
      number: '02',
      title: 'FLEXIBLE',
      tagline: 'Now, later, or on a schedule.',
      description:
        'Run immediate async jobs, delay execution by seconds or days, or schedule recurring cron tasks without managing cron daemons.',
    },
    {
      id: 'observable',
      number: '03',
      title: 'OBSERVABLE',
      tagline: 'Know what happened when it matters.',
      description:
        'Every execution records attempts, duration, payload snapshots, and live logs for instant, single-click debugging.',
    },
  ] as PillarItem[],

  productPreview: {
    eyebrow: 'THE PRODUCT',
    headline: 'Everything you need to see. Nothing you don’t.',
    job: {
      id: 'job_88a910',
      name: 'send-welcome-email',
      queue: 'notifications',
      worker: 'wrk-04',
      duration: '142ms',
      status: 'SUCCEEDED',
      attempt: '1 of 1',
      startedAt: 'Just now',
      payload: {
        userId: 'usr_99182',
        template: 'welcome_onboarding',
        recipient: 'alex@company.com',
      },
    },
  },

  failureRecovery: {
    eyebrow: 'RESILIENCE',
    headline: 'When things fail, JobOrc keeps going.',
    subheading: 'Transient network errors and timeouts are handled automatically.',
    steps: [
      { state: 'RUNNING', label: 'Running', time: '09:41:02', desc: 'Attempt 1 executing' },
      { state: 'FAILED', label: 'Failed', time: '09:41:04', desc: 'Gateway timeout (504)' },
      { state: 'RETRYING', label: 'Backoff & Retry', time: '09:41:06', desc: 'Delay 2.0s (+jitter)' },
      { state: 'SUCCEEDED', label: 'Completed', time: '09:41:08', desc: 'Execution ACK (842ms)' },
    ],
  },

  simpleCode: {
    eyebrow: 'DEVELOPER EXPERIENCE',
    headline: 'Three lines of code.',
    snippet: `await joborc.enqueue('send-email', {
  userId: 'usr_9918',
});`,
    punchline: "That's it.",
  },

  finalCta: {
    headline: 'You build the application. JobOrc runs the work.',
    subheading: 'Get started in minutes with our lightweight TypeScript, Python, or Go SDKs.',
    primaryCta: { label: 'Start building', href: '/signup' },
    secondaryCta: { label: 'Read the docs', href: '/docs' },
  },

  footer: {
    columns: [
      {
        title: 'Product',
        links: [
          { label: 'Overview', href: '#overview' },
          { label: 'Product Console', href: '#product' },
          { label: 'Reliability', href: '#reliability' },
          { label: 'Pricing', href: '/pricing' },
          { label: 'Status', href: '/status' },
        ],
      },
      {
        title: 'Resources',
        links: [
          { label: 'Documentation', href: '/docs' },
          { label: 'Quickstart', href: '/docs/quickstart' },
          { label: 'TypeScript SDK', href: '/docs/sdk' },
          { label: 'HTTP API', href: '/docs/api' },
          { label: 'GitHub', href: 'https://github.com/joborc/joborc' },
        ],
      },
      {
        title: 'Company',
        links: [
          { label: 'About', href: '/about' },
          { label: 'Contact', href: '/contact' },
          { label: 'Privacy Policy', href: '/privacy' },
          { label: 'Terms of Service', href: '/terms' },
        ],
      },
    ],
  },
};
