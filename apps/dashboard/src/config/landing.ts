export interface SdkSnippet {
  title: string;
  description: string;
  code: string;
}

export interface SdkLanguage {
  id: string;
  name: string;
  extension: string;
  snippets: {
    enqueue: SdkSnippet;
    worker: SdkSnippet;
    workflow: SdkSnippet;
    schedule: SdkSnippet;
  };
}

export interface WorkflowStep {
  number: string;
  title: string;
  description: string;
  detail: string;
  badge?: string;
}

export interface JobStateDefinition {
  state: 'SCHEDULED' | 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'RETRYING' | 'CANCELLED';
  description: string;
  badgeVariant: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

export interface OperationalExecutionLog {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'ack';
  message: string;
}

export interface OperationalJobDemo {
  id: string;
  name: string;
  queue: string;
  status: 'succeeded' | 'running' | 'retrying' | 'failed';
  workerId: string;
  duration: string;
  attempts: string;
  startedAt: string;
  completedAt: string;
  payload: Record<string, unknown>;
  logs: OperationalExecutionLog[];
}

export interface ReliabilityRetryStep {
  attempt: number;
  status: 'FAILED' | 'SUCCESS';
  reason: string;
  duration: string;
  nextDelay?: string;
}

export interface InfrastructureComparisonItem {
  primitive: string;
  legacyStitchedStack: string;
  joborcEngine: string;
}

export const LANDING_CONFIG = {
  brand: {
    name: 'JobOrc',
    tagline: 'Reliable infrastructure for asynchronous work',
    version: 'v2.4.2',
  },

  nav: {
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'Pricing', href: '/pricing' },
    ],
    cta: {
      signIn: { label: 'Sign in', href: '/login' },
      startBuilding: { label: 'Get started', href: '/signup' },
    },
  },

  hero: {
    eyebrow: 'BACKGROUND JOB INFRASTRUCTURE',
    headline: 'Build background jobs. JobOrc runs the rest.',
    subheading:
      'Build, schedule, execute, retry, and monitor background jobs without building the infrastructure around them.',
    primaryCta: { label: 'Get started', href: '/signup' },
    secondaryCta: { label: 'Read the docs', href: '/docs' },
    technicalReassurance: [
      { label: 'TypeScript SDK', desc: 'Type-safe contracts' },
      { label: 'Retries & Backoff', desc: 'With jitter' },
      { label: 'Scheduling', desc: 'Raft consensus locks' },
      { label: 'Worker Orchestration', desc: 'Heartbeat liveness' },
    ],
  },

  lifecycleSteps: [
    {
      number: '01',
      title: 'Enqueue',
      description: 'Your application creates a durable job with an idempotency key.',
      detail: 'POST /api/v1/jobs',
      badge: 'PRODUCER',
    },
    {
      number: '02',
      title: 'Schedule',
      description: 'The platform determines exact execution time and allocates queue slots.',
      detail: 'Lease allocation & concurrency check',
      badge: 'COORDINATION',
    },
    {
      number: '03',
      title: 'Execute',
      description: 'A connected worker claims the atomic lease and executes the handler.',
      detail: 'wrk-04 claimed lease #48102',
      badge: 'WORKER',
    },
    {
      number: '04',
      title: 'Retry',
      description: 'Transient failures trigger jittered exponential backoff policies.',
      detail: '1s → 5s → 25s → 2m',
      badge: 'FAULT TOLERANCE',
    },
    {
      number: '05',
      title: 'Complete',
      description: 'The execution is persisted with final status, telemetry, and logs.',
      detail: 'Duration 842ms • ACK',
      badge: 'OBSERVABILITY',
    },
  ] as WorkflowStep[],

  jobStates: [
    { state: 'SCHEDULED', description: 'Awaiting scheduled timestamp or ISO cron trigger', badgeVariant: 'info' },
    { state: 'QUEUED', description: 'Placed on priority partition buffer, waiting for worker lease', badgeVariant: 'default' },
    { state: 'RUNNING', description: 'Claimed by active worker with live heartbeat lease', badgeVariant: 'info' },
    { state: 'SUCCEEDED', description: 'Execution completed and acknowledged with zero errors', badgeVariant: 'success' },
    { state: 'FAILED', description: 'Handler exited with exception; awaiting retry or DLQ', badgeVariant: 'danger' },
    { state: 'RETRYING', description: 'Backoff timer active before next execution attempt', badgeVariant: 'warning' },
    { state: 'CANCELLED', description: 'Explicitly aborted via console or REST API call', badgeVariant: 'default' },
  ] as JobStateDefinition[],

  sdk: {
    headline: 'Write the job. We handle the execution.',
    subheading:
      'Idiomatic type-safe clients for your production stack. Submit work in one line and define resilient worker handlers with complete observability.',
    languages: [
      {
        id: 'typescript',
        name: 'TypeScript',
        extension: 'ts',
        snippets: {
          enqueue: {
            title: 'Enqueue Background Job',
            description: 'Enqueue durable work with idempotency, priority, and backoff policy.',
            code: `import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({ apiKey: process.env.JOBORC_API_KEY });

// Enqueue durable background job with idempotency
const job = await joborc.jobs.enqueue('process-invoice', {
  invoiceId: 'inv_9981a',
  amountUsd: 4900,
  customerId: 'cus_3301',
}, {
  queue: 'billing',
  priority: 'high',
  maxRetries: 3,
  backoff: { type: 'exponential', initialMs: 1000, maxMs: 30000 },
  idempotencyKey: 'inv_9981a:settle',
});

console.log(\`Job \${job.id} enqueued to queue '\${job.queue}'\`);`,
          },
          worker: {
            title: 'Define Worker Handler',
            description: 'Workers poll or listen for leases, execute handlers, and auto-report heartbeats.',
            code: `import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({ apiKey: process.env.JOBORC_API_KEY });

const worker = joborc.worker({
  queue: 'billing',
  concurrency: 16,
  handler: async (job) => {
    const { invoiceId, amountUsd, customerId } = job.payload;
    
    // Execute payment settlement
    const receipt = await stripe.charges.create({
      amount: amountUsd,
      customer: customerId,
      metadata: { invoiceId, jobId: job.id },
    });

    return { receiptId: receipt.id, status: 'settled' };
  },
});

await worker.start();`,
          },
          workflow: {
            title: 'DAG Workflow Orchestration',
            description: 'Chain multi-step pipelines with step-level checkpointing and error isolation.',
            code: `import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc();

export const documentPipeline = async (payload: { s3Key: string }) => {
  // Step 1: Download and parse document
  const parsed = await joborc.jobs.enqueue('parse-pdf', { s3Key: payload.s3Key });

  // Step 2 & 3: Run OCR and embeddings in parallel
  const [ocr, embeddings] = await Promise.all([
    joborc.jobs.enqueue('ocr-extract', { bufferKey: parsed.id }),
    joborc.jobs.enqueue('generate-embeddings', { bufferKey: parsed.id }),
  ]);

  // Step 4: Persist indexed records
  return await joborc.jobs.enqueue('index-search', { ocrId: ocr.id, embId: embeddings.id });
};`,
          },
          schedule: {
            title: 'Distributed Cron Schedules',
            description: 'Register recurring jobs with timezone awareness and consensus lease locking.',
            code: `import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc();

// Register distributed cron schedule
await joborc.schedules.create({
  name: 'daily-reconciliation',
  cronExpr: '0 2 * * *',
  timezone: 'America/New_York',
  queue: 'maintenance',
  payload: { runType: 'automated-nightly' },
});`,
          },
        },
      },
      {
        id: 'python',
        name: 'Python',
        extension: 'py',
        snippets: {
          enqueue: {
            title: 'Enqueue in Python',
            description: 'Async or synchronous client with native dataclass and typing support.',
            code: `from joborc import JobOrcClient, BackoffPolicy

jobs = JobOrcClient(api_key="joborc_live_key")

# Enqueue background task
job = await jobs.enqueue(
    queue="billing",
    name="process-invoice",
    payload={"invoice_id": "inv_9981a", "amount_usd": 4900},
    max_retries=3,
    backoff=BackoffPolicy.exponential(initial_ms=1000, max_ms=30000),
    idempotency_key="inv_9981a:settle",
)

print(f"Submitted job: {job.id}")`,
          },
          worker: {
            title: 'Python Worker Fleet',
            description: 'Lightweight async worker loops with graceful shutdown signals.',
            code: `from joborc import Worker

async def handle_invoice(job):
    data = job.payload
    result = await settle_invoice(data["invoice_id"], data["amount_usd"])
    return {"status": "completed", "ref": result.id}

worker = Worker(
    queue="billing",
    concurrency=10,
    handler=handle_invoice,
)

if __name__ == "__main__":
    worker.run()`,
          },
          workflow: {
            title: 'Python Workflow Pipeline',
            description: 'Decorate multi-step pipelines with automated step resumption.',
            code: `from joborc import workflow, StepContext

@workflow("document-processing")
async def process_document(ctx: StepContext, payload: dict):
    raw_doc = await ctx.step("fetch-doc", lambda: download_s3(payload["uri"]))
    ocr_data, vectors = await ctx.gather(
        ctx.step("ocr", lambda: run_ocr(raw_doc)),
        ctx.step("embeddings", lambda: compute_embeddings(raw_doc)),
    )
    return await ctx.step("save", lambda: db.insert(ocr_data, vectors))`,
          },
          schedule: {
            title: 'Python Cron Schedules',
            description: 'Distributed schedule registration.',
            code: `from joborc import JobOrcClient

jobs = JobOrcClient()

jobs.schedules.create(
    name="nightly-cleanup",
    cron="0 3 * * *",
    queue="maintenance",
    payload={"retention_days": 30},
)`,
          },
        },
      },
      {
        id: 'go',
        name: 'Go',
        extension: 'go',
        snippets: {
          enqueue: {
            title: 'High-Throughput Enqueue in Go',
            description: 'Zero-allocation Go client with connection pooling.',
            code: `package main

import (
	"context"
	"github.com/joborc/joborc-go"
)

func main() {
	client := joborc.NewClient(joborc.WithAPIKey("joborc_live_key"))

	job, err := client.Enqueue(context.Background(), joborc.JobOptions{
		Queue:          "billing",
		Name:           "process-invoice",
		Payload:        map[string]any{"invoiceId": "inv_9981a", "amountUsd": 4900},
		MaxRetries:     3,
		IdempotencyKey: "inv_9981a:settle",
	})
	if err != nil {
		panic(err)
	}
	_ = job
}`,
          },
          worker: {
            title: 'Go Worker Pool',
            description: 'Goroutine worker pool with automatic lease management.',
            code: `package main

import (
	"context"
	"github.com/joborc/joborc-go/worker"
)

func main() {
	w := worker.New(worker.Config{
		Queue:       "billing",
		Concurrency: 32,
		Handler: func(ctx context.Context, job *worker.Job) error {
			return SettleInvoice(job.Payload)
		},
	})

	w.Start(context.Background())
}`,
          },
          workflow: {
            title: 'Go Workflow Engine',
            description: 'Type-safe sequential and parallel step execution.',
            code: `package main

import "github.com/joborc/joborc-go/workflow"

func DocumentPipeline(ctx *workflow.Context, payload DocPayload) error {
	var parsed ParsedDoc
	if err := ctx.Step("parse-pdf", func() error {
		return ParsePDF(payload.Key, &parsed)
	}); err != nil {
		return err
	}

	return ctx.Step("save-index", func() error {
		return SaveIndex(parsed)
	})
}`,
          },
          schedule: {
            title: 'Go Schedules',
            description: 'Distributed cron specifications.',
            code: `client.Schedules.Create(ctx, joborc.ScheduleSpec{
	Name:     "daily-reconciliation",
	CronExpr: "0 2 * * *",
	Queue:    "maintenance",
})`,
          },
        },
      },
      {
        id: 'rest',
        name: 'cURL / REST',
        extension: 'sh',
        snippets: {
          enqueue: {
            title: 'Submit via HTTP REST API',
            description: 'Direct REST endpoints for any language or edge function.',
            code: `curl -X POST "https://api.joborc.dev/v1/jobs" \\
  -H "Authorization: Bearer joborc_live_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "queue": "billing",
    "name": "process-invoice",
    "payload": {
      "invoiceId": "inv_9981a",
      "amountUsd": 4900
    },
    "maxRetries": 3,
    "idempotencyKey": "inv_9981a:settle"
  }'`,
          },
          worker: {
            title: 'Claim Lease via REST API',
            description: 'Lease polling for edge or serverless runtimes.',
            code: `curl -X POST "https://api.joborc.dev/v1/queues/billing/claim" \\
  -H "Authorization: Bearer joborc_live_key" \\
  -H "Content-Type: application/json" \\
  -d '{ "workerId": "worker-edge-01", "leaseDurationMs": 30000 }'`,
          },
          workflow: {
            title: 'Trigger Workflow via REST API',
            description: 'Instantiate DAG workflows with initial input payload.',
            code: `curl -X POST "https://api.joborc.dev/v1/workflows/document-processing/run" \\
  -H "Authorization: Bearer joborc_live_key" \\
  -H "Content-Type: application/json" \\
  -d '{ "payload": { "s3Key": "docs/2026/contract.pdf" } }'`,
          },
          schedule: {
            title: 'Create Cron Schedule via REST',
            description: 'Programmatic schedule definitions via HTTP.',
            code: `curl -X POST "https://api.joborc.dev/v1/schedules" \\
  -H "Authorization: Bearer joborc_live_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "nightly-cleanup",
    "cron": "0 3 * * *",
    "queue": "maintenance"
  }'`,
          },
        },
      },
    ] as SdkLanguage[],
  },

  operationalDemoJob: {
    id: 'job_88a910',
    name: 'send-invoice',
    queue: 'billing-critical',
    status: 'succeeded' as const,
    workerId: 'worker-07',
    duration: '842ms',
    attempts: '1 / 3',
    startedAt: '10:42:18.112 UTC',
    completedAt: '10:42:18.954 UTC',
    payload: {
      invoiceId: 'inv_881920',
      customerId: 'cus_99182',
      amountUsd: 1450.0,
      currency: 'USD',
      autoPay: true,
      recipient: 'billing@acme-corp.com',
    },
    logs: [
      { timestamp: '10:42:18.112', level: 'info', message: 'job received on queue [billing-critical]' },
      { timestamp: '10:42:18.114', level: 'info', message: 'atomic lease claimed by worker [worker-07]' },
      { timestamp: '10:42:18.240', level: 'info', message: 'invoice payload inv_881920 validated and locked' },
      { timestamp: '10:42:18.680', level: 'info', message: 'payment charge captured via payment gateway ($1,450.00)' },
      { timestamp: '10:42:18.890', level: 'info', message: 'invoice receipt PDF rendered and dispatched to billing@acme-corp.com' },
      { timestamp: '10:42:18.954', level: 'ack', message: 'job execution completed successfully in 842ms — lease acknowledged' },
    ] as OperationalExecutionLog[],
  },

  retryLifecycleData: [
    {
      attempt: 1,
      status: 'FAILED',
      reason: 'HTTP 504 Gateway Timeout (payment provider unresponsive after 2000ms)',
      duration: '2,004ms',
      nextDelay: 'Backoff interval 1.0s (+ 120ms jitter)',
    },
    {
      attempt: 2,
      status: 'FAILED',
      reason: 'Connection reset by peer (socket hang up)',
      duration: '840ms',
      nextDelay: 'Backoff interval 5.0s (+ 340ms jitter)',
    },
    {
      attempt: 3,
      status: 'SUCCESS',
      reason: 'HTTP 200 OK — charge captured and receipt committed',
      duration: '842ms',
    },
  ] as ReliabilityRetryStep[],

  infrastructureScope: [
    {
      primitive: 'Queue Storage & Buffer',
      legacyStitchedStack: 'Manual Redis memory config, maxclients limits, persistent disk sync',
      joborcEngine: 'Durable partitioned storage with sub-millisecond append & zero-drop guarantee',
    },
    {
      primitive: 'Worker Lease Coordination',
      legacyStitchedStack: 'Custom Redis SETNX locks, split-brain race conditions, dangling locks',
      joborcEngine: 'Raft consensus lease manager with automatic heartbeat expiration & steal',
    },
    {
      primitive: 'Retries & Exponential Backoff',
      legacyStitchedStack: 'Ad-hoc setTimeout, unjittered retries that stampede downstream databases',
      joborcEngine: 'Deterministic exponential backoff with full jitter & isolated dead-letter triage',
    },
    {
      primitive: 'Distributed Cron Scheduling',
      legacyStitchedStack: 'Single-node cron daemons without high availability or duplicate prevention',
      joborcEngine: 'Consensus-backed distributed scheduler with timezone & overlap policies',
    },
    {
      primitive: 'Operational Visibility',
      legacyStitchedStack: 'Scattered logs in Datadog/CloudWatch with no trace back to the job payload',
      joborcEngine: 'Unified per-job execution timeline with input payloads, attempts, and live logs',
    },
    {
      primitive: 'Concurrency & Rate Limiting',
      legacyStitchedStack: 'Complex token-bucket scripts in Redis prone to drift under worker scaling',
      joborcEngine: 'Strict tenant and queue partition concurrency throttles enforced at engine core',
    },
  ] as InfrastructureComparisonItem[],

  finalCta: {
    headline: 'Ready to move asynchronous work out of your application?',
    subheading:
      'Eliminate queue boilerplate, flaky cron daemons, and invisible background failures. Start building on hardened infrastructure in minutes.',
    primaryCta: { label: 'Get started free', href: '/signup' },
    secondaryCta: { label: 'Explore live console', href: '/app' },
    installCommand: 'pnpm add @joborc/sdk',
  },

  footer: {
    columns: [
      {
        title: 'Platform',
        links: [
          { label: 'How it works', href: '/#lifecycle' },
          { label: 'Capabilities', href: '/#capabilities' },
          { label: 'Pricing', href: '/pricing' },
          { label: 'Status', href: '/status' },
          { label: 'About', href: '/about' },
        ],
      },
      {
        title: 'Developers',
        links: [
          { label: 'Documentation', href: '/docs' },
          { label: 'Quickstart', href: '/docs/quickstart' },
          { label: 'Local setup', href: '/docs/local-setup' },
          { label: 'TypeScript SDK', href: '/docs/sdk' },
          { label: 'Workers', href: '/docs/workers' },
          { label: 'HTTP API', href: '/docs/api' },
          { label: 'CLI', href: '/docs/cli' },
        ],
      },
      {
        title: 'Resources',
        links: [
          { label: 'Live Console', href: '/app' },
          { label: 'Contact', href: '/contact' },
          { label: 'Support', href: '/docs/support' },
          { label: 'GitHub', href: 'https://github.com/joborc/joborc' },
        ],
      },
      {
        title: 'Legal',
        links: [
          { label: 'Terms of Service', href: '/terms' },
          { label: 'Privacy Policy', href: '/privacy' },
          { label: 'Console Login', href: '/login' },
          { label: 'Create Account', href: '/signup' },
        ],
      },
    ],
  },
};
