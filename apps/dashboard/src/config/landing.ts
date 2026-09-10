export interface LandingFeature {
  id: string;
  title: string;
  description: string;
  tag: string;
  highlight: string;
}

export interface WorkflowStep {
  id: string;
  name: string;
  handler: string;
  duration: string;
  status: 'completed' | 'running' | 'idle';
  retries: string;
  input: string;
  output: string;
}

export interface SdkSnippet {
  title: string;
  description: string;
  code: string;
}

export interface SdkLanguage {
  id: string;
  name: string;
  extension: string;
  snippets: Record<string, SdkSnippet>;
}

export interface PricingPlan {
  id: string;
  name: string;
  tagline: string;
  priceMonthly: number;
  priceAnnual: number;
  periodLabel: string;
  isPopular?: boolean;
  cta: { label: string; href: string };
  features: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: 'general' | 'architecture' | 'performance' | 'enterprise';
}

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string;
  companyCategory: string;
  metrics: string;
}

export interface IntegrationItem {
  name: string;
  category: 'compute' | 'database' | 'devops' | 'alerting';
  description: string;
  badge: string;
}

export interface ReliabilityMetric {
  stat: string;
  label: string;
  detail: string;
}

export const LANDING_CONFIG = {
  brand: {
    name: 'Jobinn',
    tagline: 'The Operating System for Asynchronous Work',
    badge: 'JOBINN v2.4 • DISTRIBUTED QUEUE & WORKFLOW ENGINE',
  },
  nav: {
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Workflows', href: '#workflows' },
      { label: 'SDK', href: '#sdk' },
      { label: 'Architecture', href: '#architecture' },
      { label: 'Integrations', href: '#integrations' },
      { label: 'Reliability', href: '#reliability' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'FAQ', href: '#faq' },
    ],
    cta: {
      signIn: { label: 'Sign in', href: '/login' },
      startBuilding: { label: 'Start building', href: '/signup' },
    },
  },
  hero: {
    eyebrow: 'DEVELOPER INFRASTRUCTURE',
    headline: 'The Operating System for Asynchronous Work',
    subheading:
      'Queue background jobs, orchestrate resilient workflows, inspect distributed execution in real time, and replay failed attempts with zero infrastructure friction.',
    primaryCta: { label: 'Start building for free', href: '/signup' },
    secondaryCta: { label: 'Explore live console', href: '/app' },
    docsCta: { label: 'Read documentation', href: '/app/docs' },
    sdkBadges: [
      { name: 'TypeScript / Node', version: 'v2.4.1' },
      { name: 'Python', version: 'v2.4.0' },
      { name: 'Go', version: 'v1.18.2' },
      { name: 'Rust', version: 'v0.9.4' },
    ],
  },
  trust: {
    headline: 'Trusted for mission-critical asynchronous workloads',
    categories: [
      { name: 'AI & LLM Pipelines', description: 'Batch inference, embeddings & agent chaining' },
      { name: 'High-Scale SaaS', description: 'Webhooks, data export & tenant background tasks' },
      { name: 'Fintech & Payments', description: 'Idempotent settlements, payouts & reconciliations' },
      { name: 'Healthcare Systems', description: 'HIPAA-compliant document & ingestion pipelines' },
      { name: 'Developer Tools', description: 'Build runners, test fleets & CI/CD triggers' },
      { name: 'Infrastructure Ops', description: 'Snapshotting, metric rollups & database backups' },
    ],
  },
  problemVsSolution: {
    headline: 'Stop stitching fragile async plumbing',
    subheading: 'Comparing legacy async queue setups with Jobinn unified developer runtime',
    oldWay: {
      title: 'Legacy Fragmented Stack',
      badge: 'HIGH FRICTION',
      items: [
        { title: 'Redis / RabbitMQ', desc: 'Manual connection pooling, memory limits, and failover tuning.' },
        { title: 'Separate Cron Daemons', desc: 'Single point of failure with zero distributed lease coordination.' },
        { title: 'Custom Dead Letter Queues', desc: 'Buried JSON payloads requiring custom scripts to safely retry.' },
        { title: 'Scattered APM & Logs', desc: 'No unified trace linking queue submission to final worker exit code.' },
        { title: 'Bespoke Worker Autoscalers', desc: 'Slow scaling based on CPU heuristics instead of queue backlog lag.' },
      ],
      verdict: 'Result: Silent drops, operational debt, complex debugging.',
    },
    newWay: {
      title: 'Jobinn Unified OS',
      badge: 'DETERMINISTIC',
      items: [
        { title: 'Single SDK Entrypoint', desc: 'Enqueue jobs, schedule crons, and chain workflows with one client.' },
        { title: 'Built-in State Machine', desc: 'Strict idempotency, backoff with jitter, and guaranteed at-least-once delivery.' },
        { title: '1-Click Console Replay', desc: 'Inspect exact stack traces and trigger idempotent replays from the UI.' },
        { title: 'Deep Live Observability', desc: 'Realtime per-job attempt timelines, worker heartbeats, and p99 latency.' },
        { title: 'Backlog-Aware Concurrency', desc: 'Fair queue scheduling with automatic backpressure and rate limiting.' },
      ],
      verdict: 'Result: High reliability, instant observability, minutes to production.',
    },
  },
  features: [
    {
      id: 'queue-engine',
      title: 'Distributed Queue Engine',
      description: 'Fair scheduling across tenants, priority queues, and concurrency limits per worker or queue.',
      tag: 'CORE ENGINE',
      highlight: 'Sub-millisecond enqueue latency',
    },
    {
      id: 'retries',
      title: 'Smart Retries & Dead Letter',
      description: 'Exponential backoff with full jitter, configurable max attempts, and safe 1-click UI replays.',
      tag: 'FAULT TOLERANCE',
      highlight: 'Zero lost jobs guarantee',
    },
    {
      id: 'scheduler',
      title: 'Distributed Scheduler',
      description: 'Microsecond-precision cron schedules and ISO intervals with distributed lease locking.',
      tag: 'SCHEDULING',
      highlight: 'Zero duplicate cron runs',
    },
    {
      id: 'workflows',
      title: 'DAG Workflow Orchestration',
      description: 'Chain multi-step jobs with conditional branching, step-level retries, and shared state.',
      tag: 'ORCHESTRATION',
      highlight: 'Declarative async graphs',
    },
    {
      id: 'workers',
      title: 'Worker Fleet Management',
      description: 'Automatic worker discovery, heartbeat liveness, graceful drain timeouts, and auto-balancing.',
      tag: 'EXECUTION',
      highlight: 'Active health heartbeats',
    },
    {
      id: 'metrics',
      title: 'Deep Execution Metrics',
      description: 'P50/P95/P99 execution latency, queue depth, throughput per minute, and failure rate tracking.',
      tag: 'OBSERVABILITY',
      highlight: 'Real-time telemetry stream',
    },
    {
      id: 'logs',
      title: 'Structured Per-Job Logs',
      description: 'Contextual stdout/stderr streams tagged by jobId, queue, attempt count, and worker instance.',
      tag: 'DIAGNOSTICS',
      highlight: 'Live structured stream',
    },
    {
      id: 'alerts',
      title: 'Proactive Alert Rules',
      description: 'Instant notifications to Slack, PagerDuty, Discord, or Webhooks when SLOs or queue depths breach.',
      tag: 'MONITORING',
      highlight: 'Configurable error budgets',
    },
    {
      id: 'integrations',
      title: 'Native Cloud Integrations',
      description: 'Deploy workers seamlessly on AWS, Kubernetes, Docker, Vercel, Supabase, and Railway.',
      tag: 'ECOSYSTEM',
      highlight: 'Drop-in runtime support',
    },
  ] as LandingFeature[],
  workflowBuilder: {
    headline: 'Orchestrate multi-step pipelines as code',
    subheading: 'Visual DAG editor reflecting declarative code definitions with step-by-step state inspection.',
    steps: [
      {
        id: 'step-1',
        name: 'Document Ingestion',
        handler: 'ingestDocument()',
        duration: '142ms',
        status: 'completed',
        retries: '0 / 3',
        input: '{ fileId: "doc_99a81b", sizeBytes: 4291002, format: "pdf" }',
        output: '{ pages: 18, hash: "sha256:d8a7...", s3Uri: "s3://raw/doc.pdf" }',
      },
      {
        id: 'step-2',
        name: 'OCR & Text Extraction',
        handler: 'extractOcrPayload()',
        duration: '620ms',
        status: 'completed',
        retries: '1 / 3',
        input: '{ s3Uri: "s3://raw/doc.pdf", model: "vision-ocr-v2" }',
        output: '{ tokens: 14200, confidence: 0.994, entitiesDetected: 34 }',
      },
      {
        id: 'step-3',
        name: 'Image Preprocessing',
        handler: 'generateThumbnails()',
        duration: '210ms',
        status: 'completed',
        retries: '0 / 3',
        input: '{ pages: 18, resolutions: [128, 512, 1024] }',
        output: '{ assetsGenerated: 54, totalBytes: 1204890 }',
      },
      {
        id: 'step-4',
        name: 'Vector Embeddings',
        handler: 'generateEmbeddings()',
        duration: '480ms',
        status: 'running',
        retries: '0 / 3',
        input: '{ tokens: 14200, vectorDim: 1536 }',
        output: 'Streaming vector partitions...',
      },
      {
        id: 'step-5',
        name: 'Dispatch Webhook',
        handler: 'notifyCustomerWebhook()',
        duration: 'Pending',
        status: 'idle',
        retries: '0 / 3',
        input: '{ targetUrl: "https://api.acme.com/v1/jobs/callback" }',
        output: 'Awaiting upstream completion',
      },
    ] as WorkflowStep[],
  },
  sdk: {
    headline: 'One idiomatic SDK. Zero boilerplate.',
    subheading: 'Type-safe client libraries with native async/await, automatic connection recovery, and telemetry.',
    languages: [
      {
        id: 'typescript',
        name: 'TypeScript',
        extension: 'ts',
        snippets: {
          enqueue: {
            title: 'Enqueue a background job',
            description: 'Send payloads with priority, timeout, and custom idempotency key.',
            code: `import { JobinnClient } from '@jobinn/sdk';

const jobs = new JobinnClient({ apiKey: process.env.JOBINN_API_KEY });

// Enqueue with strict idempotency and backoff
const job = await jobs.enqueue('transcode-video', {
  videoId: 'vid_9941a8',
  resolutions: ['1080p', '4k'],
  audioBitrate: 320,
}, {
  priority: 'high',
  maxRetries: 5,
  backoff: { type: 'exponential', initialMs: 1000, maxMs: 60000 },
  idempotencyKey: 'vid_9941a8:transcode',
});

console.log(\`Job submitted: \${job.id} on queue \${job.queue}\`);`,
          },
          workflow: {
            title: 'Define a resilient multi-step DAG',
            description: 'Chain dependent tasks with step-level checkpointing and retry policies.',
            code: `import { defineWorkflow } from '@jobinn/sdk';

export const videoPipeline = defineWorkflow('video-processing', async ({ step, payload }) => {
  // Step 1: Extract audio track
  const audio = await step.run('extract-audio', async () => {
    return await extractAudioTrack(payload.videoUrl);
  });

  // Step 2 & 3: Run speech transcription & visual encoding in parallel
  const [transcript, renders] = await Promise.all([
    step.run('transcribe-speech', () => transcribeAudio(audio.uri)),
    step.run('render-thumbnails', () => createThumbnails(payload.videoUrl)),
  ]);

  // Step 4: Index into search vector database
  await step.run('vector-index', () => indexVideo({ transcript, renders }));
});`,
          },
          schedule: {
            title: 'Register recurring distributed schedules',
            description: 'Run recurring jobs with timezone awareness and distributed single-execution locks.',
            code: `import { JobinnClient } from '@jobinn/sdk';

const jobs = new JobinnClient();

// High-precision cron schedule with timezone
await jobs.schedule('daily-billing-reconciliation', {
  cron: '0 2 * * *',
  timezone: 'America/New_York',
  queue: 'finance-critical',
  payload: { auditRunType: 'automated-nightly' },
  overlapPolicy: 'skip',
});`,
          },
          delay: {
            title: 'Delayed and scheduled job execution',
            description: 'Defer job execution until a future ISO timestamp or relative duration.',
            code: `import { JobinnClient } from '@jobinn/sdk';

const jobs = new JobinnClient();

// Defer execution by 3 hours
await jobs.enqueue('send-trial-expiry-reminder', {
  userId: 'usr_8812',
  plan: 'pro-trial',
}, {
  delay: '3h', // Or pass ISO Date: new Date(Date.now() + 10800000)
  queue: 'notifications',
});`,
          },
          retry: {
            title: 'Programmatic retry and replay',
            description: 'Query failed jobs and trigger targeted replays programmatically.',
            code: `import { JobinnClient } from '@jobinn/sdk';

const jobs = new JobinnClient();

// Fetch dead-letter items and replay with modified payload
const failedJobs = await jobs.list({ status: 'failed', queue: 'payments' });

for (const job of failedJobs) {
  if (job.lastError?.includes('RATE_LIMIT_EXCEEDED')) {
    await jobs.replay(job.id, { resetAttempts: true });
    console.log(\`Replayed job \${job.id}\`);
  }
}`,
          },
        },
      },
      {
        id: 'python',
        name: 'Python',
        extension: 'py',
        snippets: {
          enqueue: {
            title: 'Enqueue a background job in Python',
            description: 'Type-safe asynchronous and synchronous job submission.',
            code: `from jobinn import JobinnClient, BackoffConfig

client = JobinnClient()

# Enqueue background task with exponential jitter
job = client.enqueue(
    queue="ai-inference",
    name="generate-embeddings",
    payload={"doc_id": "doc_9918", "model": "text-embedding-3-large"},
    max_retries=4,
    backoff=BackoffConfig(type="exponential", initial_ms=500, max_ms=30000),
    idempotency_key="doc_9918_embed",
)

print(f"Enqueued job: {job.id} [status={job.status}]")`,
          },
          workflow: {
            title: 'Multi-step Python workflow definition',
            description: 'Decorate Python async functions with workflow step runners.',
            code: `from jobinn import workflow, StepContext

@workflow("document-enrichment")
async def document_pipeline(ctx: StepContext, payload: dict):
    # Step 1
    raw_text = await ctx.step("download-doc", lambda: fetch_document(payload["url"]))
    
    # Step 2: Parallel execution
    entities, summary = await ctx.gather(
        ctx.step("extract-entities", lambda: parse_entities(raw_text)),
        ctx.step("generate-summary", lambda: summarize_llm(raw_text)),
    )
    
    # Final step
    return await ctx.step("save-results", lambda: db.store(entities, summary))`,
          },
          schedule: {
            title: 'Cron scheduling in Python',
            description: 'Distributed cron definition.',
            code: `from jobinn import JobinnClient

client = JobinnClient()

client.schedules.create(
    name="cleanup-temp-artifacts",
    cron="*/30 * * * *",
    queue="maintenance",
    payload={"older_than_hours": 24},
)`,
          },
          delay: {
            title: 'Delayed tasks in Python',
            description: 'Relative delay or datetime scheduled tasks.',
            code: `from datetime import timedelta
from jobinn import JobinnClient

client = JobinnClient()

client.enqueue(
    queue="marketing-drip",
    payload={"user_id": "u_9921", "step": 2},
    delay=timedelta(days=2),
)`,
          },
          retry: {
            title: 'Replay failed jobs in Python',
            description: 'Dead letter queue triage.',
            code: `from jobinn import JobinnClient

client = JobinnClient()

# Batch replay failed webhooks
failed = client.jobs.list(status="failed", queue="webhooks")
for job in failed:
    client.jobs.replay(job.id)`,
          },
        },
      },
      {
        id: 'go',
        name: 'Go',
        extension: 'go',
        snippets: {
          enqueue: {
            title: 'Enqueue high-throughput jobs in Go',
            description: 'High-performance gRPC / HTTP client with zero allocations.',
            code: `package main

import (
	"context"
	"log"
	"github.com/jobinn/jobinn-go"
)

func main() {
	client, err := jobinn.NewClient(jobinn.WithAPIKey("jobinn_live_key"))
	if err != nil {
		log.Fatal(err)
	}

	job, err := client.Enqueue(context.Background(), jobinn.JobOptions{
		Queue:   "order-settlement",
		Name:    "process-settlement",
		Payload: map[string]interface{}{"orderId": "ord_8819"},
		Retries: 3,
	})

	log.Printf("Submitted job ID: %s", job.ID)
}`,
          },
          workflow: {
            title: 'Workflow DAG in Go',
            description: 'Type-safe Go workflow engine.',
            code: `package main

import "github.com/jobinn/jobinn-go/workflow"

func SettlementWorkflow(ctx *workflow.Context, payload OrderPayload) error {
	var hold FundHold
	if err := ctx.Step("reserve-funds", func() error {
		return ReserveFunds(payload.UserID, payload.Amount, &hold)
	}); err != nil {
		return err
	}

	return ctx.Step("capture-payment", func() error {
		return CaptureHold(hold.ID)
	})
}`,
          },
          schedule: {
            title: 'Cron schedules in Go',
            description: 'Register cron specs.',
            code: `client.Schedules.Create(ctx, jobinn.ScheduleSpec{
	Name:     "nightly-sync",
	CronExpr: "0 4 * * *",
	Queue:    "sync-jobs",
})`,
          },
          delay: {
            title: 'Delayed tasks in Go',
            description: 'Duration-based delays.',
            code: `client.Enqueue(ctx, jobinn.JobOptions{
	Queue: "reminders",
	Delay: 48 * time.Hour,
})`,
          },
          retry: {
            title: 'Replay in Go',
            description: 'Instant replay execution.',
            code: `client.Jobs.Replay(ctx, "job_99182", jobinn.ReplayOptions{
	ResetAttempts: true,
})`,
          },
        },
      },
      {
        id: 'rust',
        name: 'Rust',
        extension: 'rs',
        snippets: {
          enqueue: {
            title: 'Async Rust worker & client',
            description: 'Blazing-fast Tokio runtime client with strong typing.',
            code: `use jobinn::{Client, JobOptions, Backoff};
use serde_json::json;

#[tokio::main]
async fn main() -> Result<(), jobinn::Error> {
    let client = Client::from_env()?;

    let job = client.enqueue(
        "image-resizing",
        json!({ "image_id": "img_4410", "dimensions": [800, 600] }),
        JobOptions::builder()
            .priority(10)
            .max_retries(4)
            .backoff(Backoff::exponential(1000, 30000))
            .build(),
    ).await?;

    println!("Job spawned: {}", job.id);
    Ok(())
}`,
          },
          workflow: {
            title: 'Rust Workflow Engine',
            description: 'Deterministic async state machines in Rust.',
            code: `use jobinn::workflow::{Workflow, Step};

async fn data_sync_pipeline(wf: &mut Workflow, id: String) -> Result<(), Error> {
    let raw_data = wf.step("fetch_data", || fetch_remote_records(&id)).await?;
    let sanitized = wf.step("sanitize", || clean_records(raw_data)).await?;
    wf.step("insert_db", || database::batch_insert(sanitized)).await?;
    Ok(())
}`,
          },
          schedule: {
            title: 'Rust Scheduled Tasks',
            description: 'Distributed cron registrations.',
            code: `client.create_schedule("daily-rollup", "0 0 * * *", "metrics").await?;`,
          },
          delay: {
            title: 'Rust Delayed Jobs',
            description: 'Duration delayed jobs.',
            code: `client.enqueue_delayed("re-index", payload, Duration::from_secs(7200)).await?;`,
          },
          retry: {
            title: 'Rust Replay',
            description: 'Programmatic failure replay.',
            code: `client.replay_job("job_failed_id").await?;`,
          },
        },
      },
    ] as SdkLanguage[],
  },
  dashboardShowcase: {
    headline: 'Total operational clarity over your async fleet',
    subheading: 'Eliminate guesswork with live attempt traces, memory profiling, queue latency heatmaps, and zero-downtime worker drains.',
    tabs: [
      {
        id: 'queues',
        label: 'Queue Health & Depth',
        title: 'Realtime Backlog & Latency Inspection',
        description: 'Observe active, pending, delayed, and dead-letter counts per queue with sub-second polling and rate-limit controls.',
        stats: [
          { label: 'Active Queues', value: '14' },
          { label: 'Total Depth', value: '84,912' },
          { label: 'Avg Wait Latency', value: '4.2ms' },
          { label: 'Throughput', value: '12,400 / min' },
        ],
      },
      {
        id: 'workers',
        label: 'Worker Fleet Telemetry',
        title: 'Heartbeats, Concurrency & Graceful Drains',
        description: 'Track connected worker nodes, dynamic thread utilization, heartbeat health status, and trigger graceful drains during deployments.',
        stats: [
          { label: 'Workers Online', value: '128' },
          { label: 'Active Threads', value: '1,024' },
          { label: 'Fleet Memory Util', value: '42%' },
          { label: 'Heartbeat Health', value: '100% OK' },
        ],
      },
      {
        id: 'failures',
        label: 'Failure Diagnosis & Replay',
        title: 'Deep Stack Traces & 1-Click Idempotent Replays',
        description: 'When jobs fail, view full runtime exceptions, input payloads, retry histories, and trigger immediate or scheduled replays directly from the console.',
        stats: [
          { label: 'Error Rate', value: '0.008%' },
          { label: 'DLQ Items', value: '12' },
          { label: 'Auto-Recovered', value: '99.4%' },
          { label: 'Mean Time to Replay', value: '< 2s' },
        ],
      },
      {
        id: 'timeline',
        label: 'Live Attempt Timeline',
        title: 'Microsecond Execution Lifecycles',
        description: 'Inspect exact transitions from scheduled -> queued -> picked up -> executing -> completed with step-level performance profiling.',
        stats: [
          { label: 'Queue Time', value: '1.2ms' },
          { label: 'Execution Time', value: '88ms' },
          { label: 'ACK Latency', value: '0.4ms' },
          { label: 'Payload Overhead', value: 'Zero-Copy' },
        ],
      },
    ],
  },
  architecture: {
    headline: 'Engineered for extreme reliability at scale',
    subheading: 'High-availability distributed architecture with consensus-backed state replication and zero single point of failure.',
    nodes: [
      {
        id: 'app',
        title: 'Your Application',
        subtitle: 'Node, Python, Go, Rust',
        desc: 'Enqueues jobs and registers workflow definitions via gRPC or HTTP.',
        type: 'source',
      },
      {
        id: 'sdk',
        title: 'Jobinn Client SDK',
        subtitle: 'Smart Connection Pool',
        desc: 'Automatic batching, compression, connection failover, and client-side validation.',
        type: 'client',
      },
      {
        id: 'core',
        title: 'Jobinn Core Engine',
        subtitle: 'Distributed State Machine',
        desc: 'Raft consensus, partitioned queue indexes, fair scheduling, and lease coordination.',
        type: 'engine',
      },
      {
        id: 'workers',
        title: 'Distributed Worker Fleet',
        subtitle: 'Auto-scaling Compute',
        desc: 'Stateless workers pulling tasks, executing logic, sending heartbeat leases, and reporting results.',
        type: 'execution',
      },
      {
        id: 'obs',
        title: 'Telemetry & Storage',
        subtitle: 'Logs, Metrics, Alerts',
        desc: 'High-density time-series metrics, structured event streams, and real-time SSE push.',
        type: 'sink',
      },
    ],
  },
  integrations: {
    headline: 'Integrates natively with your existing stack',
    subheading: 'Drop Jobinn into your cloud infrastructure, deployment pipelines, and alerting tools in under 5 minutes.',
    items: [
      { name: 'GitHub Actions', category: 'devops', description: 'Trigger CI/CD workflows and automated worker deployments.', badge: 'CI / CD' },
      { name: 'Docker', category: 'compute', description: 'Run containerized workers with pre-built official images.', badge: 'Runtime' },
      { name: 'AWS (ECS & Lambda)', category: 'compute', description: 'Scale worker tasks on Fargate, EKS, or serverless functions.', badge: 'Cloud' },
      { name: 'Kubernetes', category: 'compute', description: 'Native K8s operator for automatic HPA scaling based on queue lag.', badge: 'K8s Operator' },
      { name: 'Cloudflare Workers', category: 'compute', description: 'Enqueue background jobs directly from edge workers with sub-ms overhead.', badge: 'Edge' },
      { name: 'Supabase', category: 'database', description: 'Trigger async jobs automatically from Postgres CDC and Database Webhooks.', badge: 'Database' },
      { name: 'Railway', category: 'compute', description: '1-click worker template deployments with environment sync.', badge: 'PaaS' },
      { name: 'Vercel', category: 'compute', description: 'Bypass serverless function execution timeouts with async background queues.', badge: 'Serverless' },
      { name: 'Neon Postgres', category: 'database', description: 'Serverless database branches integration for background migration tasks.', badge: 'Serverless DB' },
      { name: 'Slack', category: 'alerting', description: 'Instant failure notifications with 1-click retry buttons in channels.', badge: 'Alerts' },
      { name: 'Discord', category: 'alerting', description: 'Rich webhook embeds for build alerts and queue SLO breaches.', badge: 'Alerts' },
      { name: 'GitLab', category: 'devops', description: 'Native pipeline integration for test fleets and distributed build runners.', badge: 'CI / CD' },
    ] as IntegrationItem[],
  },
  reliability: {
    headline: 'Engineered for zero-loss, high-durability workloads',
    subheading: 'Enterprise-grade guarantees so you never drop a transaction, webhook, or invoice.',
    metrics: [
      { stat: '99.99%', label: 'Engine Availability SLA', detail: 'Multi-AZ active clustering with automated failover in < 250ms.' },
      { stat: 'Exactly-Once', label: 'Idempotency Guarantees', detail: 'Distributed idempotency keys prevent duplicate executions during network retries.' },
      { stat: 'Sub-5ms', label: 'Enqueue & Dispatch Latency', detail: 'Optimized memory-mapped ring buffers for high-frequency micro-tasks.' },
      { stat: 'Zero-Loss', label: 'Dead Letter Queue Retention', detail: 'Failed items persist safely for up to 90 days with full payload integrity.' },
      { stat: 'Auto-Drain', label: 'Graceful Worker Recovery', detail: 'In-flight jobs are automatically re-assigned if a worker crashes or disconnects.' },
      { stat: 'Multi-Region', label: 'Geo-Replication', detail: 'Cross-region state replication for disaster recovery and regional low latency.' },
      { stat: 'AES-256', label: 'End-to-End Payload Encryption', detail: 'Payloads encrypted in transit (TLS 1.3) and at rest with customer-managed keys.' },
      { stat: 'Immutable', label: 'Audit Log Trail', detail: 'Complete cryptographic event log of every manual replay, config edit, and token generation.' },
    ] as ReliabilityMetric[],
  },
  enterprise: {
    headline: 'Security, compliance, and control for global teams',
    subheading: 'Built to meet the stringent security and governance requirements of modern enterprises.',
    items: [
      { title: 'SAML 2.0 & OIDC SSO', desc: 'Authenticate via Okta, Google Workspace, Azure Active Directory, or OneLogin with SCIM provisioning.' },
      { title: 'Granular RBAC & Custom Roles', desc: 'Define precise permissions for operators, developers, auditors, and billing managers.' },
      { title: 'Dedicated Isolated Clusters', desc: 'Run on dedicated multi-tenant or single-tenant infrastructure with custom SLA guarantees.' },
      { title: 'Bring Your Own Cloud (BYOC)', desc: 'Deploy Jobinn core engines and worker fleets inside your private AWS, GCP, or Azure VPC.' },
      { title: 'PrivateLink & VPC Peering', desc: 'Route SDK and worker traffic over private cloud backbones without public internet traversal.' },
      { title: 'SOC 2 Type II & HIPAA Ready', desc: 'Comprehensive compliance certifications, signed BAAs, and annual third-party penetration audits.' },
      { title: 'Custom Data Retention Policies', desc: 'Configure automatic purging of job payloads and execution logs to satisfy GDPR and CCPA rules.' },
      { title: '24/7 Dedicated SRE Support', desc: 'Guaranteed 15-minute response times for critical incidents with named technical account managers.' },
    ],
  },
  pricing: {
    headline: 'Transparent, predictable developer pricing',
    subheading: 'Start free on the developer tier and scale seamlessly to hundreds of millions of monthly jobs.',
    discountBadge: 'Save 20% with annual billing',
    plans: [
      {
        id: 'free',
        name: 'Developer',
        tagline: 'Everything you need to build and ship async jobs for prototypes and indie apps.',
        priceMonthly: 0,
        priceAnnual: 0,
        periodLabel: 'forever free',
        cta: { label: 'Start building free', href: '/signup' },
        features: [
          'Up to 100,000 jobs / month',
          '3 concurrent queues',
          '5 connected workers',
          '7-day log & payload retention',
          'Standard retry engine & backoff',
          'Community Discord support',
        ],
      },
      {
        id: 'pro',
        name: 'Pro',
        tagline: 'For fast-growing products requiring high throughput, workflows, and instant alerts.',
        priceMonthly: 49,
        priceAnnual: 39,
        periodLabel: 'per project / month',
        isPopular: true,
        cta: { label: 'Start 14-day trial', href: '/signup?plan=pro' },
        features: [
          'Up to 5,000,000 jobs / month',
          'Unlimited queues & priority routing',
          '50 connected workers',
          '30-day log & payload retention',
          'DAG Workflow Orchestration',
          'Slack & PagerDuty alert integrations',
          '1-click Dead Letter Queue replay',
          'Priority email & ticket support',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        tagline: 'Custom scale, dedicated clusters, BYOC deployment, and 99.99% uptime SLAs.',
        priceMonthly: 499,
        priceAnnual: 399,
        periodLabel: 'starting / month',
        cta: { label: 'Contact solutions team', href: '/signup?plan=enterprise' },
        features: [
          'Unlimited monthly jobs & throughput',
          'Dedicated or BYOC VPC deployment',
          'Unlimited workers & queues',
          '90-day retention or custom S3 sink',
          'SAML 2.0 SSO & SCIM provisioning',
          'Custom RBAC & audit log exports',
          '99.99% SLA with 15-min SRE support',
          'Signed BAA & SOC 2 reports',
        ],
      },
    ] as PricingPlan[],
  },
  testimonials: {
    headline: 'Engineered for teams who demand zero async downtime',
    items: [
      {
        quote:
          'Migrating our AI document indexing pipeline to Jobinn cut our failed job recovery time from 45 minutes to a single button click. The visibility into queue latency is unrivaled.',
        author: 'Staff Backend Architect',
        role: 'Leading AI Document Platform',
        companyCategory: 'AI & Machine Learning Infrastructure',
        metrics: '12M+ monthly jobs • 99.99% reliability',
      },
      {
        quote:
          'We replaced our fragile Celery and Redis setup with Jobinn. We no longer worry about memory limits or silent drops during sudden invoice generation traffic spikes.',
        author: 'VP of Engineering',
        role: 'Global SaaS Billing System',
        companyCategory: 'High-Scale Fintech',
        metrics: '400k peak jobs/hour • 0 lost payloads',
      },
      {
        quote:
          'The developer experience is extraordinary. We went from reading the SDK docs to running multi-step DAG workflows in production in under an afternoon.',
        author: 'Head of Infrastructure',
        role: 'Developer Platform & Cloud Tooling',
        companyCategory: 'Developer Infrastructure',
        metrics: '35+ microservices integrated',
      },
    ] as TestimonialItem[],
  },
  faq: {
    headline: 'Frequently asked questions',
    subheading: 'Technical answers about Jobinn architecture, throughput, idempotency, and security.',
    items: [
      {
        id: 'faq-1',
        category: 'general',
        question: 'How is Jobinn different from traditional queues like Redis/BullMQ or Celery?',
        answer:
          'Traditional queues require you to manage Redis instances, handle memory exhaustion, build custom dead-letter retry UIs, configure separate cron daemons, and stitch together disjointed APM tools. Jobinn is a complete operating system: you get distributed queues, cron scheduling, DAG workflows, smart exponential backoff, real-time attempt tracing, and 1-click replay in one unified, type-safe platform.',
      },
      {
        id: 'faq-2',
        category: 'performance',
        question: 'What is the enqueue and dispatch latency overhead?',
        answer:
          'Jobinn is optimized for low-latency workloads. Enqueueing via our lightweight SDK takes less than 3ms over HTTP/2 or sub-millisecond over gRPC with persistent connections. Dispatch to listening workers occurs in under 5ms under standard network conditions.',
      },
      {
        id: 'faq-3',
        category: 'architecture',
        question: 'How does Jobinn ensure jobs are not executed multiple times?',
        answer:
          'Jobinn supports strict distributed idempotency keys. When you submit a job with an idempotency key (e.g. `order_8819:charge`), repeated enqueue calls within the deduplication window return the existing job reference without spawning duplicate executions. Workers also maintain lease locks with heartbeat checks to prevent split-brain processing.',
      },
      {
        id: 'faq-4',
        category: 'enterprise',
        question: 'Can we run worker processes inside our own private cloud or VPC?',
        answer:
          'Yes. Jobinn workers are stateless compute nodes that can run anywhere: AWS ECS/EKS, Google Cloud Run, Kubernetes, bare-metal servers, or local developer machines. Workers poll Jobinn securely over outbound TLS connections, meaning you never need to open inbound firewall ports into your private network.',
      },
      {
        id: 'faq-5',
        category: 'architecture',
        question: 'What happens when a worker crashes mid-execution?',
        answer:
          'Jobinn workers send periodic heartbeats (default every 5 seconds). If a worker crashes or drops off the network without acknowledging or completing a job, Jobinn detects the lease timeout, increments the attempt counter, logs the crash event, and seamlessly re-queues the job to an available healthy worker following your backoff rules.',
      },
      {
        id: 'faq-6',
        category: 'general',
        question: 'Is there a self-hosted or open-source edition?',
        answer:
          'The Jobinn Client SDKs, CLI tools, and local development emulator are completely open source. For production workloads, we offer Jobinn Cloud (multi-tenant managed), Jobinn Dedicated Clusters, and Bring Your Own Cloud (BYOC) deployment packages for enterprise teams.',
      },
    ] as FaqItem[],
  },
  cta: {
    badge: 'ZERO INFRASTRUCTURE HEADACHES',
    headline: 'Ready to eliminate async infrastructure debt?',
    subheading:
      'Join thousands of developers shipping resilient background jobs and workflows in minutes. No credit card required.',
    primaryCta: { label: 'Start building free', href: '/signup' },
    secondaryCta: { label: 'Explore documentation', href: '/app/docs' },
    terminalCommand: 'npm install @jobinn/sdk',
  },
  footer: {
    columns: [
      {
        title: 'Product',
        links: [
          { label: 'Queue Engine', href: '#features' },
          { label: 'Workflows', href: '#workflows' },
          { label: 'Scheduler', href: '#features' },
          { label: 'Live Console', href: '/app' },
          { label: 'Integrations', href: '#integrations' },
          { label: 'Pricing', href: '#pricing' },
        ],
      },
      {
        title: 'Resources',
        links: [
          { label: 'Documentation', href: '/app/docs' },
          { label: 'SDK Reference', href: '#sdk' },
          { label: 'Architecture Guide', href: '#architecture' },
          { label: 'API Reference', href: '/app/settings/api-keys' },
          { label: 'Changelog', href: '/app' },
          { label: 'System Status', href: 'https://status.jobinn.dev' },
        ],
      },
      {
        title: 'Ecosystem',
        links: [
          { label: 'GitHub', href: 'https://github.com/jobinn/jobinn' },
          { label: 'Discord Community', href: 'https://discord.gg/jobinn' },
          { label: 'Node.js SDK', href: 'https://npmjs.com/package/@jobinn/sdk' },
          { label: 'Python SDK', href: 'https://pypi.org/project/jobinn' },
          { label: 'Go SDK', href: 'https://github.com/jobinn/jobinn-go' },
        ],
      },
      {
        title: 'Company & Legal',
        links: [
          { label: 'About', href: '#' },
          { label: 'Security & Compliance', href: '#enterprise' },
          { label: 'Privacy Policy', href: '#' },
          { label: 'Terms of Service', href: '#' },
          { label: 'SOC 2 Report', href: '#enterprise' },
          { label: 'Contact Support', href: 'mailto:support@jobinn.dev' },
        ],
      },
    ],
    status: {
      statusText: 'All systems operational',
      pingMs: '99.99% uptime',
    },
  },
};
