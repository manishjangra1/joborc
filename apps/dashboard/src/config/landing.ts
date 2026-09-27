import { PUBLIC_EXTERNAL, PUBLIC_ROUTES } from './public-routes';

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
      { label: 'Overview', href: PUBLIC_ROUTES.overview },
      { label: 'Product', href: PUBLIC_ROUTES.product },
      { label: 'Docs', href: PUBLIC_ROUTES.docs },
      { label: 'Pricing', href: PUBLIC_ROUTES.pricing },
    ],
    cta: {
      signIn: { label: 'Sign in', href: PUBLIC_ROUTES.login },
      startBuilding: { label: 'Start building', href: PUBLIC_ROUTES.signup },
    },
  },

  hero: {
    eyebrow: 'Background job infrastructure',
    headlineLine1: 'Background jobs,',
    headlineLine2: 'without the infrastructure.',
    subheading:
      'Enqueue work from your app. JobOrc runs it on workers, retries failures, and shows you every attempt.',
    primaryCta: { label: 'Start building', href: PUBLIC_ROUTES.signup },
    secondaryCta: { label: 'Read the docs', href: PUBLIC_ROUTES.docs },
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
    eyebrow: '01',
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
      title: 'Reliable',
      tagline: 'Retries and recovery are built in. Jobs keep running.',
    },
    {
      id: 'flexible',
      title: 'Flexible',
      tagline: 'Immediate, delayed, or on a schedule — same queue model.',
    },
    {
      id: 'observable',
      title: 'Observable',
      tagline: 'Timeline, worker, duration, and failure detail per attempt.',
    },
  ] as PillarItem[],

  productPreview: {
    eyebrow: 'Execution',
    headlineLine1: 'See every attempt.',
    headlineLine2: 'Know what happened.',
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
    eyebrow: 'Failure handling',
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
    eyebrow: 'SDK',
    headline: 'Three lines of code.',
    fileName: 'enqueue.ts',
    language: 'TypeScript',
    copyLabel: 'Copy',
    copiedLabel: 'Copied',
    copyErrorLabel: 'Copy failed',
    copyFeedbackDurationMs: 2000,
    lifecycleAriaLabel: 'Enqueued job lifecycle',
    snippet: `await joborc.jobs.enqueue(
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
    primaryCta: { label: 'Start building', href: PUBLIC_ROUTES.signup },
    secondaryCta: { label: 'Read the docs', href: PUBLIC_ROUTES.docs },
  },

  footer: {
    tagline: 'Background jobs, without the infrastructure.',
    columns: [
      {
        title: 'Product',
        links: [
          { label: 'Overview', href: PUBLIC_ROUTES.overview },
          { label: 'Product', href: PUBLIC_ROUTES.product },
          { label: 'Pricing', href: PUBLIC_ROUTES.pricing },
          { label: 'Status', href: PUBLIC_ROUTES.status },
        ],
      },
      {
        title: 'Resources',
        links: [
          { label: 'Documentation', href: PUBLIC_ROUTES.docs },
          { label: 'Quickstart', href: PUBLIC_ROUTES.docsQuickstart },
          { label: 'TypeScript SDK', href: PUBLIC_ROUTES.docsSdk },
          { label: 'HTTP API', href: PUBLIC_ROUTES.docsApi },
          { label: 'GitHub', href: PUBLIC_EXTERNAL.github },
        ],
      },
      {
        title: 'Company',
        links: [
          { label: 'About', href: PUBLIC_ROUTES.about },
          { label: 'Contact', href: PUBLIC_ROUTES.contact },
        ],
      },
      {
        title: 'Legal',
        links: [
          { label: 'Privacy', href: PUBLIC_ROUTES.privacy },
          { label: 'Terms', href: PUBLIC_ROUTES.terms },
        ],
      },
    ],
  },
};
