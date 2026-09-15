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

export interface LifecycleStepData {
  number: string;
  title: string;
  state: 'QUEUED' | 'SCHEDULED' | 'RUNNING' | 'RETRYING' | 'SUCCEEDED';
  badge: string;
  description: string;
  detail: string;
  telemetry: {
    latency: string;
    node: string;
    guarantee: string;
    action: string;
  };
}

export interface WorkloadItem {
  id: string;
  name: string;
  category: string;
  queue: string;
  pendingCount: number;
  ratePerMin: string;
  activeWorker: string;
  status: 'QUEUED' | 'RUNNING' | 'RETRYING' | 'SCHEDULED' | 'SUCCEEDED';
  p95Duration: string;
  payloadPreview: string;
}

export interface FailureTimelineStep {
  id: string;
  time: string;
  state: 'RUNNING' | 'FAILED' | 'BACKOFF' | 'RETRY' | 'RECOVERY' | 'COMPLETED';
  label: string;
  detail: string;
  error?: string;
  duration?: string;
  badge?: string;
  variant: 'default' | 'running' | 'failed' | 'warning' | 'success';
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

export interface InfrastructurePrimitive {
  name: string;
  diyBurden: string;
  joborcSolution: string;
  iconType: 'storage' | 'lock' | 'retry' | 'schedule' | 'concurrency' | 'observability';
}

export const LANDING_CONFIG = {
  brand: {
    name: 'JobOrc',
    tagline: 'Reliable infrastructure for asynchronous work',
    version: 'v2.4.2',
  },

  nav: {
    links: [
      { label: 'Lifecycle', href: '#lifecycle' },
      { label: 'Workloads', href: '#workloads' },
      { label: 'Developer SDK', href: '#sdk' },
      { label: 'Reliability', href: '#reliability' },
      { label: 'Observability', href: '#observability' },
      { label: 'Docs', href: '/docs' },
      { label: 'Pricing', href: '/pricing' },
    ],
    cta: {
      signIn: { label: 'Sign in', href: '/login' },
      startBuilding: { label: 'Start building', href: '/signup' },
    },
  },

  hero: {
    eyebrow: 'BACKGROUND JOB ORCHESTRATION',
    headline: 'Build background jobs. JobOrc runs the rest.',
    subheading:
      'Reliable execution infrastructure for asynchronous work. Define job logic without managing Redis buffers, worker heartbeats, retry backoff, or distributed cron daemons.',
    primaryCta: { label: 'Start building', href: '/signup' },
    secondaryCta: { label: 'Read the docs', href: '/docs' },
    transitJobs: [
      {
        id: 'job_88a910',
        name: 'send-welcome-email',
        queue: 'notifications-high',
        payload: '{ userId: "usr_9918", template: "onboarding_v2" }',
        worker: 'wrk-07 (us-east-1)',
        duration: '142ms',
        status: 'COMPLETED',
      },
      {
        id: 'job_44b201',
        name: 'process-settlement-invoice',
        queue: 'billing-critical',
        payload: '{ invoiceId: "inv_4920", amountUsd: 4900 }',
        worker: 'wrk-04 (eu-central-1)',
        duration: '842ms',
        status: 'COMPLETED',
      },
      {
        id: 'job_71c508',
        name: 'generate-export-archive',
        queue: 'data-export-async',
        payload: '{ orgId: "org_alpha", format: "parquet" }',
        worker: 'wrk-12 (us-west-2)',
        duration: '3,210ms',
        status: 'COMPLETED',
      },
    ],
    technicalReassurance: [
      { label: 'Type-Safe SDK', desc: 'Zero-config Node & TS' },
      { label: 'Decorrelated Jitter', desc: 'Stops thundering herds' },
      { label: 'Distributed Schedulers', desc: 'Raft consensus locks' },
      { label: 'Worker Fleets', desc: 'Heartbeat liveness & auto-drain' },
    ],
  },

  lifecycleSteps: [
    {
      number: '01',
      title: 'ENQUEUE',
      state: 'QUEUED',
      badge: 'PRODUCER DISPATCH',
      description: 'Your application enqueues durable work via SDK or REST with an idempotency key.',
      detail: 'POST /v1/jobs → 201 Created',
      telemetry: {
        latency: '0.4ms append',
        node: 'Durable queue partition',
        guarantee: 'Zero payload drop guarantee',
        action: 'Persisted to append-only buffer',
      },
    },
    {
      number: '02',
      title: 'SCHEDULE',
      state: 'SCHEDULED',
      badge: 'COORDINATION & CONCURRENCY',
      description: 'Distributed consensus scheduler locks execution slot and evaluates partition rate limits.',
      detail: 'Raft Lease Allocation #49102',
      telemetry: {
        latency: '0.1ms slot claim',
        node: 'Consensus Coordinator Cluster',
        guarantee: 'No duplicate fires across nodes',
        action: 'Concurrency gate checked (16/16)',
      },
    },
    {
      number: '03',
      title: 'EXECUTE',
      state: 'RUNNING',
      badge: 'WORKER HANDLER',
      description: 'An active worker node claims atomic lease, runs your handler, and streams periodic heartbeats.',
      detail: 'wrk-04 (us-east-1) lease claimed',
      telemetry: {
        latency: 'Heartbeat: 200ms',
        node: 'Worker Node: wrk-04',
        guarantee: 'Auto-steal on worker crash',
        action: 'Executing async handler logic',
      },
    },
    {
      number: '04',
      title: 'RETRY',
      state: 'RETRYING',
      badge: 'FAULT TOLERANCE',
      description: 'Transient errors automatically trigger deterministic exponential backoff with full jitter.',
      detail: 'Attempt 1/3 → Backoff 2.0s',
      telemetry: {
        latency: '+340ms decorrelated jitter',
        node: 'Backoff Engine',
        guarantee: 'Protects downstream APIs',
        action: 'Awaiting scheduled retry window',
      },
    },
    {
      number: '05',
      title: 'COMPLETE',
      state: 'SUCCEEDED',
      badge: 'OBSERVABILITY & PERSISTENCE',
      description: 'Execution finishes cleanly; outputs, logs, telemetry, and ACK are durably indexed.',
      detail: 'Duration 842ms • State COMMITTED',
      telemetry: {
        latency: 'Indexed in 0.2ms',
        node: 'Storage & Tracing Engine',
        guarantee: 'Complete per-job audit trail',
        action: 'Lease released and payload archived',
      },
    },
  ] as LifecycleStepData[],

  workloads: [
    {
      id: 'workload-emails',
      name: 'Transactional Emails',
      category: 'COMMUNICATIONS',
      queue: 'notifications-high',
      pendingCount: 14,
      ratePerMin: '4,200/min',
      activeWorker: 'wrk-07 (us-east-1)',
      status: 'RUNNING',
      p95Duration: '124ms',
      payloadPreview: '{ to: "dev@company.com", event: "invite_sent" }',
    },
    {
      id: 'workload-payments',
      name: 'Payment Settlement',
      category: 'FINANCIAL',
      queue: 'billing-critical',
      pendingCount: 0,
      ratePerMin: '1,850/min',
      activeWorker: 'wrk-04 (eu-central-1)',
      status: 'SUCCEEDED',
      p95Duration: '842ms',
      payloadPreview: '{ invoiceId: "inv_9921", amount: 4900, autoPay: true }',
    },
    {
      id: 'workload-reports',
      name: 'Daily Financial Summary',
      category: 'CRON SCHEDULE',
      queue: 'schedules-maintenance',
      pendingCount: 1,
      ratePerMin: 'Once daily (02:00 UTC)',
      activeWorker: 'wrk-sched-leader',
      status: 'SCHEDULED',
      p95Duration: '14,200ms',
      payloadPreview: '{ cron: "0 2 * * *", timezone: "America/New_York" }',
    },
    {
      id: 'workload-webhooks',
      name: 'Partner Webhook Dispatch',
      category: 'OUTBOUND HTTP',
      queue: 'webhooks-dispatch',
      pendingCount: 8,
      ratePerMin: '12,400/min',
      activeWorker: 'wrk-09 (us-west-2)',
      status: 'RETRYING',
      p95Duration: '310ms',
      payloadPreview: '{ targetUrl: "https://partner.api/hooks", eventId: "evt_3910" }',
    },
    {
      id: 'workload-data',
      name: 'Batch Vector Embeddings',
      category: 'AI / PIPELINES',
      queue: 'data-processing',
      pendingCount: 42,
      ratePerMin: '680/min',
      activeWorker: 'wrk-gpu-02',
      status: 'RUNNING',
      p95Duration: '2,890ms',
      payloadPreview: '{ chunkKey: "s3://chunks/991a.bin", dim: 1536 }',
    },
    {
      id: 'workload-notifications',
      name: 'Push Notification Fanout',
      category: 'MOBILE PUSH',
      queue: 'push-fanout',
      pendingCount: 3,
      ratePerMin: '28,000/min',
      activeWorker: 'wrk-11 (ap-south-1)',
      status: 'RUNNING',
      p95Duration: '48ms',
      payloadPreview: '{ deviceTokens: 250, badge: 1, sound: "ping.caf" }',
    },
  ] as WorkloadItem[],

  sdk: {
    headline: 'Write the job. We handle the execution.',
    subheading:
      'Zero infrastructure boilerplate. Submit work in one line and define resilient worker handlers with complete type safety and observability.',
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

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

// Enqueue durable background job with idempotency
const job = await joborc.jobs.enqueue('billing.settle-invoice', {
  invoiceId: 'inv_9981a',
  amountUsd: 4900,
  customerId: 'cus_3301',
}, {
  queue: 'billing',
  priority: 1,
  idempotencyKey: 'inv_9981a:settle',
  delaySeconds: 0,
});

console.log(\`Job \${job.id} enqueued to queue '\${job.queue}'\`);`,
          },
          worker: {
            title: 'Define Worker Handler',
            description: 'Workers poll leases, execute handlers, and auto-report heartbeats.',
            code: `import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_WORKER_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const worker = joborc.worker({
  queues: ['billing', 'notifications'],
  concurrency: 16,
  handlers: {
    'billing.settle-invoice': async (payload, ctx) => {
      console.log(\`Executing job \${ctx.jobId} (attempt #\${ctx.attemptNumber})\`);
      
      const receipt = await stripe.charges.create({
        amount: payload.amountUsd,
        customer: payload.customerId,
        metadata: { invoiceId: payload.invoiceId, jobId: ctx.jobId },
      });

      return { receiptId: receipt.id, status: 'settled' };
    },
  },
});

await worker.start();`,
          },
          workflow: {
            title: 'Multi-Step DAG Pipeline',
            description: 'Chain asynchronous steps with automatic checkpointing and isolated error scopes.',
            code: `import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc();

export const processDocumentPipeline = async (documentKey: string) => {
  // Step 1: Ingest & Parse
  const parseJob = await joborc.jobs.enqueue('doc.parse', { s3Key: documentKey });

  // Step 2 & 3: Run OCR & Vector Embeddings in parallel
  const [ocrJob, embedJob] = await Promise.all([
    joborc.jobs.enqueue('doc.ocr', { fileId: parseJob.id }),
    joborc.jobs.enqueue('doc.embed', { fileId: parseJob.id }),
  ]);

  // Step 4: Index into Vector Search
  return await joborc.jobs.enqueue('doc.index', {
    ocrId: ocrJob.id,
    vectorId: embedJob.id,
  });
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
            description: 'Async or synchronous client with native typing support.',
            code: `from joborc import JobOrcClient

jobs = JobOrcClient(api_key="joborc_live_key", project_id="proj_prod_01")

# Enqueue background task
job = await jobs.enqueue(
    name="billing.settle-invoice",
    payload={"invoice_id": "inv_9981a", "amount_usd": 4900},
    queue="billing",
    idempotency_key="inv_9981a:settle",
)

print(f"Submitted job: {job.id}")`,
          },
          worker: {
            title: 'Python Worker Runtime',
            description: 'Async worker loops with graceful shutdown signals.',
            code: `from joborc import Worker

async def handle_invoice(payload, ctx):
    result = await settle_invoice(payload["invoice_id"], payload["amount_usd"])
    return {"status": "completed", "receipt_id": result.id}

worker = Worker(
    queues=["billing"],
    concurrency=16,
    handlers={"billing.settle-invoice": handle_invoice},
)

if __name__ == "__main__":
    worker.run()`,
          },
          workflow: {
            title: 'Python Pipeline',
            description: 'Multi-step async task coordination.',
            code: `from joborc import JobOrcClient

jobs = JobOrcClient()

async def pipeline(document_key: str):
    parse = await jobs.enqueue("doc.parse", {"key": document_key})
    ocr = await jobs.enqueue("doc.ocr", {"parent_id": parse.id})
    return await jobs.enqueue("doc.index", {"ocr_id": ocr.id})`,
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
		Name:           "billing.settle-invoice",
		Payload:        map[string]any{"invoiceId": "inv_9981a", "amountUsd": 4900},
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
		Queues:      []string{"billing"},
		Concurrency: 16,
		Handler: func(ctx context.Context, job *worker.Job) error {
			return SettleInvoice(job.Payload)
		},
	})

	w.Start(context.Background())
}`,
          },
          workflow: {
            title: 'Go Workflow Pipeline',
            description: 'Type-safe sequential and parallel step execution.',
            code: `package main

import (
	"context"
	"github.com/joborc/joborc-go"
)

func DocumentPipeline(ctx context.Context, client *joborc.Client, key string) error {
	parse, err := client.Enqueue(ctx, joborc.JobOptions{Name: "doc.parse", Payload: map[string]any{"key": key}})
	if err != nil {
		return err
	}
	_, err = client.Enqueue(ctx, joborc.JobOptions{Name: "doc.index", Payload: map[string]any{"parentId": parse.ID}})
	return err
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
            description: 'Direct REST endpoints for any language, worker runtime, or edge function.',
            code: `curl -X POST "https://api.joborc.dev/v1/jobs" \\
  -H "Authorization: Bearer joborc_live_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "queue": "billing",
    "name": "billing.settle-invoice",
    "payload": {
      "invoiceId": "inv_9981a",
      "amountUsd": 4900
    },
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
            title: 'Trigger Pipeline via REST',
            description: 'Instantiate workflows with initial input payload.',
            code: `curl -X POST "https://api.joborc.dev/v1/jobs" \\
  -H "Authorization: Bearer joborc_live_key" \\
  -H "Content-Type: application/json" \\
  -d '{ "name": "doc.pipeline", "payload": { "s3Key": "docs/contract.pdf" } }'`,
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

  failureTimeline: [
    {
      id: 'step-1',
      time: '09:41:02.104',
      state: 'RUNNING',
      label: 'SEND_INVOICE • Attempt 1',
      detail: 'Worker wrk-04 executing payment capture via payment gateway API',
      variant: 'running',
      badge: 'ATTEMPT #1',
    },
    {
      id: 'step-2',
      time: '09:41:04.110',
      state: 'FAILED',
      label: 'TRANSIENT FAILURE',
      error: 'HTTP 504 Gateway Timeout (upstream payment gateway unresponsive after 2000ms)',
      detail: 'Handler rejected with network timeout; captured error stack & payload',
      variant: 'failed',
      badge: 'EXCEPTION CAPTURED',
    },
    {
      id: 'step-3',
      time: '09:41:04.115',
      state: 'BACKOFF',
      label: 'EXPONENTIAL BACKOFF (+ JITTER)',
      detail: 'Calculated backoff delay: 2,000ms base + 340ms decorrelated full jitter',
      variant: 'warning',
      badge: 'DELAY: 2.34s',
    },
    {
      id: 'step-4',
      time: '09:41:06.455',
      state: 'RETRY',
      label: 'AUTOMATIC RETRY #2 DISPATCHED',
      detail: 'Partition buffer re-queues job; claimed by healthy worker wrk-07',
      variant: 'running',
      badge: 'ATTEMPT #2',
    },
    {
      id: 'step-5',
      time: '09:41:07.297',
      state: 'COMPLETED',
      label: 'SUCCESSFUL RECOVERY & ACK',
      detail: 'Payment captured ($49.00 USD), receipt stored, execution state COMMITTED',
      duration: '842ms',
      variant: 'success',
      badge: 'SUCCEEDED',
    },
  ] as FailureTimelineStep[],

  operationalDemoJob: {
    id: 'job_88a910',
    name: 'send-settlement-invoice',
    queue: 'billing-critical',
    status: 'succeeded' as const,
    workerId: 'wrk-07 (us-east-1)',
    duration: '842ms',
    attempts: '2 / 3',
    startedAt: '09:41:02 UTC',
    completedAt: '09:41:07 UTC',
    payload: {
      invoiceId: 'inv_881920',
      customerId: 'cus_99182',
      amountUsd: 1450.0,
      currency: 'USD',
      autoPay: true,
      recipient: 'billing@acme-corp.com',
      idempotencyKey: 'inv_881920:settle',
    },
    logs: [
      { timestamp: '09:41:02.104', level: 'info', message: 'job claimed by worker [wrk-04] on queue [billing-critical]' },
      { timestamp: '09:41:02.320', level: 'info', message: 'payload inv_881920 validated — initiating gateway charge' },
      { timestamp: '09:41:04.110', level: 'error', message: 'upstream payment gateway timed out (HTTP 504 after 2000ms)' },
      { timestamp: '09:41:04.115', level: 'warn', message: 'evaluating retry policy: scheduled backoff interval 2.34s (+340ms jitter)' },
      { timestamp: '09:41:06.455', level: 'info', message: 'retry attempt #2 claimed by worker [wrk-07]' },
      { timestamp: '09:41:07.120', level: 'info', message: 'payment charge captured successfully ($1,450.00 USD)' },
      { timestamp: '09:41:07.297', level: 'ack', message: 'job execution completed successfully in 842ms — lease acknowledged' },
    ] as OperationalExecutionLog[],
  },

  infrastructurePrimitives: [
    {
      name: 'Queue Storage & Buffer',
      diyBurden: 'Manual Redis memory limits, maxclients tuning, split-brain failover, disk persistence bugs',
      joborcSolution: 'Durable partitioned storage with sub-millisecond append & zero payload loss',
      iconType: 'storage',
    },
    {
      name: 'Worker Lease Locks',
      diyBurden: 'Fragile Redis SETNX locks, dangling leases after worker crashes, duplicate executions',
      joborcSolution: 'Raft consensus lease manager with automatic heartbeat expiration & steal',
      iconType: 'lock',
    },
    {
      name: 'Retries & Exponential Backoff',
      diyBurden: 'Ad-hoc setTimeout loops, unjittered retries that create thundering herds on databases',
      joborcSolution: 'Deterministic exponential backoff with full decorrelated jitter & DLQ triage',
      iconType: 'retry',
    },
    {
      name: 'Distributed Schedulers',
      diyBurden: 'Single-node cron daemons without high-availability, duplicate firing across nodes',
      joborcSolution: 'Consensus-backed distributed scheduler with timezone & overlap policies',
      iconType: 'schedule',
    },
    {
      name: 'Concurrency & Rate Limiting',
      diyBurden: 'Complex Lua token-bucket scripts in Redis prone to drift during worker autoscaling',
      joborcSolution: 'Strict tenant and queue partition concurrency throttles enforced at core',
      iconType: 'concurrency',
    },
    {
      name: 'Operational Visibility',
      diyBurden: 'Scattered logs in Datadog/CloudWatch with no trace back to the initiating job payload',
      joborcSolution: 'Unified per-job execution timeline with input payloads, attempts, and live logs',
      iconType: 'observability',
    },
  ] as InfrastructurePrimitive[],

  finalCta: {
    headline: 'Ship the application. Let JobOrc run the work.',
    subheading:
      'Eliminate queue boilerplate, flaky cron daemons, and invisible background failures. Start building on hardened infrastructure in minutes.',
    primaryCta: { label: 'Start building', href: '/signup' },
    secondaryCta: { label: 'Read the docs', href: '/docs' },
    installCommand: 'pnpm add @joborc/sdk',
  },

  footer: {
    columns: [
      {
        title: 'Platform',
        links: [
          { label: 'Follow the Job', href: '/#lifecycle' },
          { label: 'Workloads', href: '/#workloads' },
          { label: 'Developer SDK', href: '/#sdk' },
          { label: 'Reliability', href: '/#reliability' },
          { label: 'Observability', href: '/#observability' },
          { label: 'Pricing', href: '/pricing' },
          { label: 'Status', href: '/status' },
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
