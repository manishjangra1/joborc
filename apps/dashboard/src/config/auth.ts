export interface AuthProviderConfig {
  id: 'github' | 'google' | 'microsoft';
  name: string;
  icon: 'github' | 'google' | 'microsoft';
  authUrl?: string;
}

export interface TrustBadgeConfig {
  id: string;
  label: string;
  icon: 'shield' | 'lock' | 'activity' | 'key';
}

export interface TelemetryMetricConfig {
  id: string;
  label: string;
  value: string;
  numericBase: number;
  unit: string;
  tone?: 'default' | 'success' | 'warning' | 'info';
  rateText?: string;
}

export interface TelemetryLogEntry {
  timestamp: string;
  worker: string;
  action: string;
  latency: string;
  status: 'success' | 'info' | 'warn';
}

export interface QueueTelemetryItem {
  name: string;
  active: number;
  delayed: number;
  rate: string;
  utilization: number;
  status: 'healthy' | 'warning';
}

export interface WorkerTelemetryItem {
  id: string;
  region: string;
  concurrency: string;
  load: string;
  status: 'ready' | 'busy';
}

export interface AuthConfig {
  brand: {
    name: string;
    tagline: string;
    homeUrl: string;
  };
  login: {
    eyebrow: string;
    title: string;
    description: string;
    submitButton: string;
    submittingButton: string;
    successMessage: string;
    switchPrompt: string;
    switchAction: string;
    switchHref: string;
  };
  signup: {
    eyebrow: string;
    title: string;
    description: string;
    submitButton: string;
    submittingButton: string;
    successMessage: string;
    switchPrompt: string;
    switchAction: string;
    switchHref: string;
  };
  socialProviders: AuthProviderConfig[];
  dividerText: string;
  trustBadges: TrustBadgeConfig[];
  productShowcase: {
    badge: string;
    browserUrl: string;
    statement: string;
    features: Array<{
      title: string;
      description?: string;
    }>;
    telemetryMetrics: TelemetryMetricConfig[];
    queues: QueueTelemetryItem[];
    workers: WorkerTelemetryItem[];
    recentLogs: TelemetryLogEntry[];
  };
  legal: {
    termsUrl: string;
    privacyUrl: string;
    termsLabel: string;
    privacyLabel: string;
    disclaimer: string;
  };
}

export const AUTH_CONFIG: AuthConfig = {
  brand: {
    name: 'Jobinn',
    tagline: 'The operating system for asynchronous work.',
    homeUrl: '/',
  },
  login: {
    eyebrow: 'WELCOME TO JOBINN',
    title: 'Welcome back',
    description: 'Access your infrastructure dashboard.',
    submitButton: 'Sign in',
    submittingButton: 'Authenticating…',
    successMessage: 'Authenticated. Launching console…',
    switchPrompt: 'Don’t have an account?',
    switchAction: 'Create one',
    switchHref: '/signup',
  },
  signup: {
    eyebrow: 'WELCOME TO JOBINN',
    title: 'Create your account',
    description: 'Start running resilient background jobs today.',
    submitButton: 'Create account',
    submittingButton: 'Creating workspace…',
    successMessage: 'Workspace initialized. Redirecting…',
    switchPrompt: 'Already have an account?',
    switchAction: 'Sign in',
    switchHref: '/login',
  },
  socialProviders: [
    { id: 'github', name: 'Continue with GitHub', icon: 'github' },
    { id: 'google', name: 'Continue with Google', icon: 'google' },
    { id: 'microsoft', name: 'Continue with Microsoft', icon: 'microsoft' },
  ],
  dividerText: 'OR CONTINUE WITH EMAIL',
  trustBadges: [
    { id: 'soc2', label: 'SOC 2 Type II', icon: 'shield' },
    { id: 'gdpr', label: 'GDPR Compliant', icon: 'lock' },
    { id: 'uptime', label: '99.99% Uptime', icon: 'activity' },
    { id: 'encrypted', label: 'End-to-End Encrypted', icon: 'key' },
  ],
  productShowcase: {
    badge: 'LIVE INFRASTRUCTURE TELEMETRY',
    browserUrl: 'console.jobinn.dev/queues/critical-billing',
    statement: 'The operating system for asynchronous work.',
    features: [
      { title: 'Durable queues' },
      { title: 'Visual workflows' },
      { title: 'Enterprise reliability' },
    ],
    telemetryMetrics: [
      {
        id: 'jobs-sec',
        label: 'Jobs / sec',
        value: '4,820',
        numericBase: 4820,
        unit: '/s',
        tone: 'default',
      },
      {
        id: 'queue-depth',
        label: 'Queue Depth',
        value: '142',
        numericBase: 142,
        unit: 'jobs',
        tone: 'default',
      },
      {
        id: 'success-rate',
        label: 'Success Rate',
        value: '99.99%',
        numericBase: 99.99,
        unit: '',
        tone: 'success',
      },
      {
        id: 'worker-health',
        label: 'Worker Health',
        value: '100%',
        numericBase: 100,
        unit: 'nominal',
        tone: 'success',
      },
      {
        id: 'retries-today',
        label: 'Retries Today',
        value: '18',
        numericBase: 18,
        unit: 'auto-resolved',
        tone: 'info',
      },
    ],
    queues: [
      {
        name: 'critical-billing',
        active: 14,
        delayed: 0,
        rate: '2,400/m',
        utilization: 88,
        status: 'healthy',
      },
      {
        name: 'ai-embeddings-v2',
        active: 128,
        delayed: 3,
        rate: '8,920/m',
        utilization: 94,
        status: 'healthy',
      },
      {
        name: 'webhooks-outbound',
        active: 42,
        delayed: 6,
        rate: '1,840/m',
        utilization: 62,
        status: 'healthy',
      },
      {
        name: 'data-sync-nightly',
        active: 4,
        delayed: 0,
        rate: '120/m',
        utilization: 24,
        status: 'healthy',
      },
    ],
    workers: [
      { id: 'worker-us-east-1a', region: 'us-east-1', concurrency: '32/32', load: '41%', status: 'ready' },
      { id: 'worker-us-east-1b', region: 'us-east-1', concurrency: '30/32', load: '38%', status: 'ready' },
      { id: 'worker-eu-west-1', region: 'eu-west-1', concurrency: '28/32', load: '29%', status: 'ready' },
      { id: 'worker-gpu-pool-0', region: 'us-west-2', concurrency: '8/8', load: '89%', status: 'busy' },
    ],
    recentLogs: [
      {
        timestamp: '14:28:02.190',
        worker: 'worker-us-east-1a',
        action: 'ACK job_89412 -> billing.stripe_sync',
        latency: '11.4ms',
        status: 'success',
      },
      {
        timestamp: '14:28:02.245',
        worker: 'consensus-engine',
        action: 'Raft commit quorum verified (3/3 nodes)',
        latency: '1.2ms',
        status: 'info',
      },
      {
        timestamp: '14:28:02.390',
        worker: 'worker-gpu-pool-0',
        action: 'Vectorize batch embeddings (dim=1536)',
        latency: '34.8ms',
        status: 'success',
      },
      {
        timestamp: '14:28:02.482',
        worker: 'worker-eu-west-1',
        action: 'Dispatch webhook payload -> api.acme.co',
        latency: '19.1ms',
        status: 'success',
      },
    ],
  },
  legal: {
    termsUrl: '#terms',
    privacyUrl: '#privacy',
    termsLabel: 'Terms of Service',
    privacyLabel: 'Privacy Policy',
    disclaimer: 'By continuing, you agree to Jobinn’s Terms of Service and Privacy Policy.',
  },
};
