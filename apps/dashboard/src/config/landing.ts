export interface PillarItem {
  id: string;
  title: string;
  tagline: string;
}

export const LANDING_CONFIG = {
  brand: {
    name: 'JobOrc',
    tagline: 'Background jobs, without the infrastructure',
  },

  nav: {
    links: [
      { label: 'Overview', href: '#overview' },
      { label: 'Product', href: '#product' },
      { label: 'Docs', href: '/docs' },
      { label: 'Pricing', href: '/pricing' },
    ],
    cta: {
      signIn: { label: 'Sign in', href: '/login' },
      startBuilding: { label: 'Start building', href: '/signup' },
    },
  },

  hero: {
    headlineLine1: 'Background jobs,',
    headlineLine2: 'without the infrastructure.',
    subheading: 'JobOrc runs your asynchronous work reliably.',
    primaryCta: { label: 'Start building', href: '/signup' },
    secondaryCta: { label: 'Read docs', href: '/docs' },
    sampleJobs: [
      {
        jobType: 'send-welcome-email',
        id: 'job_88a910',
        queue: 'notifications',
        duration: '142ms',
      },
      {
        jobType: 'process-settlement',
        id: 'job_44b201',
        queue: 'billing',
        duration: '842ms',
      },
      {
        jobType: 'dispatch-webhook',
        id: 'job_99d312',
        queue: 'integrations',
        duration: '210ms',
      },
    ],
  },

  concept: {
    headline: 'You write the job. JobOrc executes it.',
    steps: [
      { id: 'app', title: 'Your Application', action: 'enqueue' },
      { id: 'joborc', title: 'JobOrc', action: 'execute' },
      { id: 'work', title: 'Background Work', action: null },
    ],
  },

  pillars: [
    {
      id: 'reliable',
      title: 'RELIABLE',
      tagline: 'Jobs keep running.',
    },
    {
      id: 'flexible',
      title: 'FLEXIBLE',
      tagline: 'Now, later, or on a schedule.',
    },
    {
      id: 'observable',
      title: 'OBSERVABLE',
      tagline: 'Know what happened when it matters.',
    },
  ] as PillarItem[],

  productPreview: {
    eyebrow: 'Live execution',
    headlineLine1: 'Everything you need to see.',
    headlineLine2: "Nothing you don't.",
    stageTimings: [1400, 1600, 2200],
    lifecycle: [
      {
        status: 'queued' as const,
        label: 'Queued',
        occurredAt: '14:29:01.004',
        duration: '—',
      },
      {
        status: 'running' as const,
        label: 'Started',
        occurredAt: '14:29:01.018',
        duration: '86ms',
      },
      {
        status: 'succeeded' as const,
        label: 'Completed',
        occurredAt: '14:29:01.186',
        duration: '168ms',
      },
    ],
    job: {
      id: 'job_88a910',
      jobType: 'send-welcome-email',
      queue: 'notifications',
      workerId: 'wrk_04a1c2',
      attempts: 1,
      maxAttempts: 3,
      payload: {
        userId: 'usr_99182',
        template: 'welcome_onboarding',
      },
    },
  },

  failureRecovery: {
    headlineLine1: 'When things fail,',
    headlineLine2: 'JobOrc keeps going.',
    job: {
      id: 'delivery_8f21',
      jobType: 'dispatch-webhook',
      attempt: 2,
      maxAttempts: 3,
      recoveryMode: 'Automatic recovery',
    },
    stageTimings: [1400, 1200, 1600, 2200],
    pauseAfterStage: { stage: 1, durationMs: 800 },
    stages: [
      {
        status: 'running' as const,
        label: 'Attempt started',
        occurredAt: '14:29:02.104',
      },
      {
        status: 'failed' as const,
        label: 'Worker returned 503',
        occurredAt: '+96ms',
      },
      {
        status: 'retrying' as const,
        label: 'Retry scheduled',
        occurredAt: '+1.0s',
      },
      {
        status: 'succeeded' as const,
        label: 'Delivery recovered',
        occurredAt: '+1.2s',
      },
    ],
  },

  simpleCode: {
    headline: 'Three lines of code.',
    fileName: 'enqueue.ts',
    copyLabel: 'Copy',
    copiedLabel: 'Copied',
    copyErrorLabel: 'Copy failed',
    copyFeedbackDurationMs: 2000,
    lifecycleAriaLabel: 'Enqueued job lifecycle',
    snippet: `await joborc.enqueue(
  "send-email",
  { userId }
)`,
    stageTimings: [900, 1200, 1800],
    lifecycle: [
      {
        status: 'queued' as const,
        label: 'Queued',
        result: 'Job accepted',
      },
      {
        status: 'running' as const,
        label: 'Running',
        result: 'Worker executing',
      },
      {
        status: 'succeeded' as const,
        label: 'Succeeded',
        result: 'Completed in 168ms',
      },
    ],
  },

  finalCta: {
    headlineLine1: 'You build the application.',
    headlineLine2: 'JobOrc runs the work.',
    primaryCta: { label: 'Start building', href: '/signup' },
    secondaryCta: { label: 'Read the docs', href: '/docs' },
  },

  footer: {
    columns: [
      {
        title: 'Product',
        links: [
          { label: 'Overview', href: '#overview' },
          { label: 'Product', href: '#product' },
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
