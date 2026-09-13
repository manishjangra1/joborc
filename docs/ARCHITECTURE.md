# JobOrc — Complete System Architecture & Engineering Guide

> **Platform Overview**: JobOrc is a modern, developer-first background job orchestration platform and distributed task execution engine. Built with **Hexagonal Architecture (Ports & Adapters)** and **Domain-Driven Design (DDD)** in a Turborepo monorepo, JobOrc provides sub-millisecond task dispatching, atomic lease-based execution, guaranteed at-least-once delivery, automatic server-side retries, and a dead-letter redrive control plane.

---

## Table of Contents

1. [High-Level Architecture Overview](#1-high-level-architecture-overview)
2. [C4 Context & Container Model](#2-c4-context--container-model)
3. [Monorepo Package & Dependency Hierarchy](#3-monorepo-package--dependency-hierarchy)
4. [Complete Component & Dependency Graph](#4-complete-component--dependency-graph)
5. [End-to-End Lifecycle & Sequence Flows](#5-end-to-end-lifecycle--sequence-flows)
   - [5.1 Ingestion & Payload Routing (`jobs.enqueue`)](#51-ingestion--payload-routing-jobsenqueue)
   - [5.2 Worker Polling, Atomic Leasing & Heartbeats](#52-worker-polling-atomic-leasing--heartbeats)
   - [5.3 Job Execution, Failure & Retry State Machine](#53-job-execution-failure--retry-state-machine)
   - [5.4 Worker Crash Recovery (Lease Reclaiming)](#54-worker-crash-recovery-lease-reclaiming)
   - [5.5 Cron Scheduling & Delayed Job Promotion](#55-cron-scheduling--delayed-job-promotion)
   - [5.6 Transactional Outbox & Webhook Delivery](#56-transactional-outbox--webhook-delivery)
6. [Data Storage & Multi-Tier Persistence Strategy](#6-data-storage--multi-tier-persistence-strategy)
7. [Control Plane & Developer Interfaces](#7-control-plane--developer-interfaces)
8. [Summary of Architectural Guarantees](#8-summary-of-architectural-guarantees)

---

## 1. High-Level Architecture Overview

JobOrc is organized into two distinct operational planes:

- **Control Plane**: Handles identity, team RBAC, tenant organization/project boundaries, salted HMAC-SHA256 API keys, Stripe subscription tiers, metrics rollups, webhook management, and web dashboard administration (`apps/dashboard`).
- **Data Plane**: Handles high-throughput job ingestion, atomic queue leasing, real-time worker execution, automatic heartbeat lease renewals, delayed job promotion, retry policy evaluation, and Dead-Letter Queue (DLQ) operations.

```mermaid
flowchart TB
    subgraph Clients["Developers & Client Applications"]
        SDK["Node.js / TypeScript SDK<br/>(@joborc/sdk)"]
        CLI["Developer CLI Tool<br/>(apps/cli)"]
        DashUI["Dashboard Control Plane<br/>(apps/dashboard - Next.js)"]
    end

    subgraph EdgePlane["Ingestion & API Gateway"]
        Gateway["REST API Gateway /v1<br/>(apps/api)"]
    end

    subgraph CoreServices["Background Services & Engine"]
        WorkerFleet["Worker Runtime Fleet<br/>(apps/worker & SDK Workers)"]
        OutboxRunner["Transactional Outbox Relay & Webhook Dispatcher"]
        SchedLeader["Scheduler Leader & Delayed Promoter"]
        LeaseReclaimer["Lease Reclaimer & Storage GC"]
    end

    subgraph DataStorage["Persistence Layer"]
        PG[("PostgreSQL 16+<br/>(System of Record / OLTP)")]
        Redis[("Redis 7+<br/>(Hot Path Queues & Locks)")]
        BlobStore[("S3 / MinIO<br/>(Payloads >64KB & Logs)")]
    end

    subgraph External["External Ecosystem"]
        Stripe["Stripe (Subscriptions & Usage Metering)"]
        Email["SMTP / Email Provider (Magic Links & Alerts)"]
        Webhooks["Customer Webhook Endpoints"]
    end

    SDK -->|HTTPS /v1| Gateway
    CLI -->|HTTPS /v1| Gateway
    DashUI -->|HTTPS /v1 & Server Actions| Gateway

    Gateway --> PG
    Gateway --> Redis
    Gateway --> BlobStore

    WorkerFleet <-->|Claim, Heartbeat, Complete| Gateway
    WorkerFleet --> PG
    WorkerFleet --> Redis
    WorkerFleet --> BlobStore

    SchedLeader --> PG
    SchedLeader --> Redis
    OutboxRunner --> PG
    OutboxRunner --> Webhooks
    LeaseReclaimer --> PG
    LeaseReclaimer --> BlobStore

    Gateway <--> Stripe
    Gateway --> Email
```

---

## 2. C4 Context & Container Model

```mermaid
C4Container
    title JobOrc — Container Architecture

    Person(developer, "Developer", "Uses SDK: await jobs.enqueue(...)")
    Person(admin, "Org Admin / Operator", "Manages Orgs, Projects, Billing, DLQ")

    System_Boundary(joborc, "JobOrc Platform") {
        Container(dash, "Dashboard", "Next.js (React / Tailwind)", "Web UI for queue inspection, logs, metrics, DLQ redrive, settings")
        Container(api, "API Service", "Node.js / TypeScript (apps/api)", "REST API (/v1), Auth, Idempotency, Payload Router, OpenAPI")
        Container(worker, "Worker Runner", "Node.js / TypeScript (apps/worker)", "Worker execution engine, lease reclaimer, cron leader, outbox relay")
        Container(cli, "CLI Tool", "Node.js (apps/cli)", "Command-line administrative and developer workflows")
        
        ContainerDb(pg, "PostgreSQL", "Relational DB", "Durable System of Record for jobs, orgs, projects, API keys, outbox")
        ContainerDb(redis, "Redis", "In-Memory Store", "Hot path queue buffers, fast lease tokens, sliding rate limiters")
        ContainerDb(s3, "S3 / MinIO", "Object Storage", "Offloaded large payloads (>64KB), run logs, telemetry blobs")
    }

    System_Ext(stripe, "Stripe", "Payment processing, customer billing subscriptions")
    System_Ext(smtp, "Email Service", "Magic link authentication and DLQ critical alerts")
    System_Ext(dest, "Customer Endpoints", "Receives HMAC-signed webhook delivery events")

    Rel(developer, api, "HTTPS /v1 REST (via SDK)")
    Rel(admin, dash, "HTTPS Web UI")
    Rel(dash, api, "HTTPS /v1 & Internal Server Actions")
    Rel(cli, api, "HTTPS /v1 REST")
    
    Rel(api, pg, "Read/Write Relational State")
    Rel(api, redis, "Push to hot queues / Rate check")
    Rel(api, s3, "Externalize large payloads")

    Rel(worker, pg, "Lease claim (SKIP LOCKED), complete, retry")
    Rel(worker, redis, "Claim fast jobs")
    Rel(worker, s3, "Hydrate payloads & write logs")

    Rel(api, stripe, "Sync plans, checkout sessions, webhooks")
    Rel(worker, dest, "POST signed webhook payloads")
    Rel(api, smtp, "Send transactional emails")
```

---

## 3. Monorepo Package & Dependency Hierarchy

The codebase adheres strictly to Hexagonal / Clean Architecture:
**`domain-*` (Pure Rules) $\leftarrow$ `application-*` (Use Cases) $\leftarrow$ `infra-*` (Adapters) $\leftarrow$ `apps/*` (Entrypoints)**

```text
JobOrc Monorepo Root
├── apps/
│   ├── api/                    # HTTP REST Server (/v1 API, OpenAPI, Router, DI Root)
│   ├── worker/                 # Worker engine, lease reclaimer runner, cron scheduler
│   ├── dashboard/              # Next.js 14+ Control Plane (Tailwind, Radix, Lucide)
│   └── cli/                    # CLI tool for queue inspection and key rotation
├── packages/
│   ├── sdk/                    # Public Node.js/TypeScript SDK (@joborc/sdk)
│   ├── db-migrations/          # PostgreSQL database schema migrations (node-pg-migrate)
│   ├── tokens/                 # Design system tokens (colors, typography, spacing)
│   ├── ui/                     # Reusable React UI component library
│   ├── domain-*/               # Pure business domain entities & state machines
│   │   ├── domain-jobs/        # Job, Attempt, DeadLetter, RetryPolicy state machines
│   │   ├── domain-identity/    # User, Org, Project, ApiKey, Session, Roles (RBAC)
│   │   ├── domain-queues/      # Queue configuration, concurrency limits, pause states
│   │   ├── domain-schedules/   # Cron expressions, next run calculations, leader election
│   │   ├── domain-workers/     # Worker sessions, heartbeats, lease expiration rules
│   │   ├── domain-storage/     # Payload routing rules (inline <=64KB vs external S3)
│   │   ├── domain-billing/     # Subscription tiers, quota checks, feature gates
│   │   ├── domain-notifications/# Webhook endpoints, HMAC signatures, delivery logs
│   │   └── domain-metrics/     # Time-series metrics, latency percentiles, rollups
│   ├── application-*/          # Application use-cases, command/query handlers, ports
│   │   ├── application-jobs/   # EnqueueJob, CompleteJob, FailJob, ReplayJob use cases
│   │   ├── application-identity/# Auth commands, ApiKey verification, Org invitations
│   │   ├── application-schedules/# FireDueSchedules, RegisterSchedule use cases
│   │   ├── application-workers/# ReclaimStalledLeases, ExtendLease use cases
│   │   ├── application-storage/# PayloadRouterService, HydratePayload, OrphanGC
│   │   ├── application-billing/# SyncStripeSubscription, EnforceQuota use cases
│   │   ├── application-notifications/# DeliverWebhook, DispatchNotification use cases
│   │   └── application-metrics/# AggregateMetricsRollup, QueryTimeline use cases
│   ├── contracts-*/            # Schema definitions & DTOs (Zod / JSON Schema)
│   └── infra-*/                # Concrete infrastructure adapters
│       ├── infra-jobs-postgres/        # PostgreSQL repositories & transactional outbox
│       ├── infra-jobs-redis/           # Redis queue buffers, fast locks, channels
│       ├── infra-identity-auth/        # Argon2id hashing, HMAC-SHA256, session stores
│       ├── infra-schedules-postgres/   # Advisory lock leader election & schedule storage
│       ├── infra-storage-s3/           # AWS S3 blob storage adapter
│       ├── infra-storage-minio/        # MinIO blob storage adapter
│       ├── infra-billing-stripe/       # Stripe SDK client & webhook event handling
│       ├── infra-notifications-http/   # HTTP webhook sender with exponential backoff
│       ├── infra-notifications-email/  # SMTP transactional email sender
│       └── infra-metrics-postgres/     # PostgreSQL time-series rollup storage
```

---

## 4. Complete Component & Dependency Graph

```mermaid
graph TD
    %% Styling Classes
    classDef appClass fill:#2563eb,stroke:#1d4ed8,stroke-width:2px,color:#ffffff;
    classDef domainClass fill:#7c3aed,stroke:#6d28d9,stroke-width:2px,color:#ffffff;
    classDef appLayerClass fill:#059669,stroke:#047857,stroke-width:2px,color:#ffffff;
    classDef infraClass fill:#d97706,stroke:#b45309,stroke-width:2px,color:#ffffff;
    classDef dbClass fill:#dc2626,stroke:#b91c1c,stroke-width:2px,color:#ffffff;
    classDef extClass fill:#475569,stroke:#334155,stroke-width:2px,color:#ffffff;

    %% 1. Applications & Public Entrypoints
    subgraph APPS ["Applications & Entrypoints (apps/* & packages/sdk)"]
        SDK["@joborc/sdk<br/>(Client SDK & Worker Runtime)"]:::appClass
        CLI["apps/cli<br/>(Dev CLI Tool)"]:::appClass
        DASH["apps/dashboard<br/>(Next.js Control Plane UI)"]:::appClass
        API["apps/api<br/>(Fastify/Express REST Gateway /v1)"]:::appClass
        WORKER_APP["apps/worker<br/>(Fleet Engine, Scheduler & Relays)"]:::appClass
    end

    %% 2. Application Layer (Use Cases & Orchestration)
    subgraph APPLICATION_LAYER ["Application Use Cases & Ports (packages/application-*)"]
        APP_JOBS["application-jobs<br/>• EnqueueJobUseCase<br/>• Complete/FailJob<br/>• OutboxRelay"]:::appLayerClass
        APP_IDENTITY["application-identity<br/>• Auth & RBAC Engine<br/>• ApiKey Management<br/>• Org/Project Hierarchy"]:::appLayerClass
        APP_SCHED["application-schedules<br/>• FireDueSchedulesUseCase<br/>• Cron Tick Evaluator"]:::appLayerClass
        APP_WORKERS["application-workers<br/>• ReclaimStalledLeases<br/>• Heartbeat Manager"]:::appLayerClass
        APP_STORAGE["application-storage<br/>• PayloadRouterService<br/>• HydratePayload<br/>• OrphanGcUseCase"]:::appLayerClass
        APP_BILLING["application-billing<br/>• Stripe Subscriptions<br/>• Usage Metering & Limits"]:::appLayerClass
        APP_NOTIF["application-notifications<br/>• Webhook Delivery<br/>• Email Dispatch"]:::appLayerClass
        APP_METRICS["application-metrics<br/>• Metrics Compactor<br/>• Rollup Aggregation"]:::appLayerClass
    end

    %% 3. Domain Layer (Pure Business Rules)
    subgraph DOMAIN_LAYER ["Domain Entities & State Machines (packages/domain-*)"]
        DOM_JOBS["domain-jobs<br/>(Job, Attempt, DLQ, RetryPolicy)"]:::domainClass
        DOM_IDENTITY["domain-identity<br/>(User, Org, Project, ApiKey, Session)"]:::domainClass
        DOM_SCHED["domain-schedules<br/>(Schedule, CronExpression, RunHistory)"]:::domainClass
        DOM_WORKERS["domain-workers<br/>(WorkerSession, Lease, ConcurrencySlot)"]:::domainClass
        DOM_STORAGE["domain-storage<br/>(BlobReference, StoragePolicy, Sha256)"]:::domainClass
        DOM_BILLING["domain-billing<br/>(PlanTier, SubscriptionStatus, Quota)"]:::domainClass
        DOM_NOTIF["domain-notifications<br/>(WebhookEndpoint, DeliveryLog, Secret)"]:::domainClass
        DOM_METRICS["domain-metrics<br/>(MetricRollup, LatencyHistogram, Timeline)"]:::domainClass
    end

    %% 4. Infrastructure Adapters
    subgraph INFRA_LAYER ["Infrastructure Adapters (packages/infra-*)"]
        INFRA_PG_JOBS["infra-jobs-postgres<br/>(PgJobRepo, PgOutboxStore)"]:::infraClass
        INFRA_REDIS_JOBS["infra-jobs-redis<br/>(RedisQueuePort, FastLocks)"]:::infraClass
        INFRA_AUTH["infra-identity-auth<br/>(Argon2id, HMAC, PostgresAuth)"]:::infraClass
        INFRA_SCHED_PG["infra-schedules-postgres<br/>(PgScheduleRepo, LeaderLock)"]:::infraClass
        INFRA_S3["infra-storage-s3<br/>(S3BlobStore, PresignedURLs)"]:::infraClass
        INFRA_MINIO["infra-storage-minio<br/>(Local MinIO Client)"]:::infraClass
        INFRA_STRIPE["infra-billing-stripe<br/>(Stripe Webhook/API Client)"]:::infraClass
        INFRA_NOTIF_HTTP["infra-notifications-http<br/>(HMAC Webhook Sender)"]:::infraClass
        INFRA_NOTIF_EMAIL["infra-notifications-email<br/>(SMTP / Transactional Email)"]:::infraClass
        INFRA_METRICS_PG["infra-metrics-postgres<br/>(PgRollupRepo, TimelineStore)"]:::infraClass
    end

    %% 5. Data Stores
    subgraph DATA_STORES ["Data Stores & Persistence"]
        POSTGRES[("PostgreSQL 16+<br/>(System of Record / OLTP)")]:::dbClass
        REDIS[("Redis 7+<br/>(Queues, Leases & Rate-Limits)")]:::dbClass
        BLOB_STORE[("S3 / MinIO Object Storage<br/>(Payloads >64KB & Logs)")]:::dbClass
    end

    %% 6. External Platforms
    subgraph EXTERNAL_PLATFORMS ["External Platform Services"]
        EXT_STRIPE["Stripe Billing API"]:::extClass
        EXT_WEBHOOKS["Customer Webhook Targets"]:::extClass
        EXT_SMTP["SMTP / Email Provider"]:::extClass
    end

    %% Wiring Apps -> Application Layer
    SDK -->|REST API Calls| API
    CLI -->|REST API Calls| API
    DASH -->|REST / Server Actions| API
    
    API --> APP_IDENTITY
    API --> APP_JOBS
    API --> APP_STORAGE
    API --> APP_BILLING
    API --> APP_METRICS

    WORKER_APP --> APP_WORKERS
    WORKER_APP --> APP_JOBS
    WORKER_APP --> APP_SCHED
    WORKER_APP --> APP_NOTIF
    WORKER_APP --> APP_STORAGE
    WORKER_APP --> APP_METRICS

    %% Wiring Application Layer -> Domain Layer
    APP_JOBS --> DOM_JOBS
    APP_IDENTITY --> DOM_IDENTITY
    APP_SCHED --> DOM_SCHED
    APP_WORKERS --> DOM_WORKERS
    APP_STORAGE --> DOM_STORAGE
    APP_BILLING --> DOM_BILLING
    APP_NOTIF --> DOM_NOTIF
    APP_METRICS --> DOM_METRICS

    %% Wiring Application Layer -> Infra Adapters
    APP_JOBS -.->|Implements Ports| INFRA_PG_JOBS
    APP_JOBS -.->|Implements Ports| INFRA_REDIS_JOBS
    APP_IDENTITY -.->|Implements Ports| INFRA_AUTH
    APP_SCHED -.->|Implements Ports| INFRA_SCHED_PG
    APP_STORAGE -.->|Implements Ports| INFRA_S3
    APP_STORAGE -.->|Implements Ports| INFRA_MINIO
    APP_BILLING -.->|Implements Ports| INFRA_STRIPE
    APP_NOTIF -.->|Implements Ports| INFRA_NOTIF_HTTP
    APP_NOTIF -.->|Implements Ports| INFRA_NOTIF_EMAIL
    APP_METRICS -.->|Implements Ports| INFRA_METRICS_PG

    %% Wiring Infra -> Data Stores & External Platforms
    INFRA_PG_JOBS --> POSTGRES
    INFRA_AUTH --> POSTGRES
    INFRA_SCHED_PG --> POSTGRES
    INFRA_METRICS_PG --> POSTGRES

    INFRA_REDIS_JOBS --> REDIS

    INFRA_S3 --> BLOB_STORE
    INFRA_MINIO --> BLOB_STORE

    INFRA_STRIPE --> EXT_STRIPE
    INFRA_NOTIF_HTTP --> EXT_WEBHOOKS
    INFRA_NOTIF_EMAIL --> EXT_SMTP
```

---

## 5. End-to-End Lifecycle & Sequence Flows

### 5.1 Ingestion & Payload Routing (`jobs.enqueue`)

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client App (SDK / CLI)
    participant API as API Service (apps/api)
    participant Auth as Auth & Rate Limiter
    participant Idem as Idempotency Store
    participant Blob as S3 / MinIO BlobStore
    participant DB as PostgreSQL (Jobs + Outbox)
    participant Redis as Redis Hot Queue

    Client->>API: POST /v1/projects/:projectId/jobs (with API Key & Idempotency-Key)
    API->>Auth: Validate API Key HMAC & Check Rate Limits
    Auth-->>API: Validated & Tenant Scoped

    API->>Idem: Check Idempotency Key
    alt Idempotency Key Hit (Duplicate Request)
        Idem-->>API: Return Cached Job Record
        API-->>Client: 200 OK (Existing Job)
    else New Job Enqueue
        alt Payload Size > 64KB
            API->>Blob: PUT payload blob (s3://bucket/payloads/job-id.json)
            Blob-->>API: Blob URI & Sha256 Hash
            Note over API: Externalize Payload Reference
        else Payload Size <= 64KB
            Note over API: Keep Payload Inline JSON
        end

        API->>DB: BEGIN TRANSACTION
        DB->>DB: INSERT into jobs (state='PENDING', payload_ref, run_at, max_retries)
        DB->>DB: INSERT into outbox_events (event_type='job.enqueued')
        DB->>DB: INSERT into idempotency_keys
        API->>DB: COMMIT TRANSACTION

        opt Immediate Execution (delay = 0)
            API->>Redis: LPUSH / PUBLISH to Queue Channel
        end

        API-->>Client: 201 Created { jobId, status: "pending" }
    end
```

---

### 5.2 Worker Polling, Atomic Leasing & Heartbeats

```mermaid
sequenceDiagram
    autonumber
    participant Worker as Worker Runtime (@joborc/sdk)
    participant API as API Service (apps/api)
    participant DB as PostgreSQL
    participant Blob as S3 / MinIO
    participant Handler as User Handler Function

    loop Long Poll / Interval Claim
        Worker->>API: POST /v1/projects/:projectId/jobs/claim { queues: ["emails"], concurrency: 5 }
        API->>DB: SELECT * FROM jobs WHERE status='PENDING' AND queue='emails' FOR UPDATE SKIP LOCKED LIMIT 1
        alt Job Found
            DB->>DB: UPDATE jobs SET status='RUNNING', lease_token=uuid(), lease_expires_at=now()+30s
            DB-->>API: Return Claimed Job
            API-->>Worker: 200 OK { job, leaseToken, leaseExpiresAt }

            opt Payload is Externalized
                Worker->>Blob: GET payload from S3/MinIO
                Blob-->>Worker: Hydrated JSON Payload
            end

            par Execute Handler Function
                Worker->>Handler: invoke(payload, context)
            and Automated Heartbeat Loop (every 10s)
                loop Until Job Finishes
                    Worker->>API: POST /v1/.../jobs/:id/heartbeat { leaseToken }
                    API->>DB: UPDATE jobs SET lease_expires_at = now() + 30s WHERE id=:id AND lease_token=:token
                    API-->>Worker: 200 OK (Lease Extended)
                end
            end

            Handler-->>Worker: Execution Success
            Worker->>API: POST /v1/.../jobs/:id/complete { leaseToken, output }
            API->>DB: UPDATE jobs SET status='COMPLETED', lease_token=NULL
            API-->>Worker: 200 OK
        else No Jobs Pending
            DB-->>API: Empty Set
            API-->>Worker: 204 No Content
        end
    end
```

---

### 5.3 Job Execution, Failure & Retry State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING: Enqueued (delay = 0)
    [*] --> SCHEDULED: Enqueued with delay > 0 or Cron
    SCHEDULED --> PENDING: Delayed Promoter (run_at <= now())
    PENDING --> RUNNING: Worker Claims (Atomic Lease Granted)
    
    RUNNING --> COMPLETED: Handler Success (POST /complete)
    RUNNING --> RETRYING: Handler Throws (attempts < max_retries)
    RETRYING --> PENDING: Exponential Backoff Elapsed
    
    RUNNING --> DEAD_LETTER: Handler Throws (attempts >= max_retries)
    RUNNING --> PENDING: Worker Crashes & Lease Expires (Auto-Recovery)
    
    DEAD_LETTER --> PENDING: Manual Redrive (Dashboard / CLI)
    COMPLETED --> [*]
```

---

### 5.4 Worker Crash Recovery (Lease Reclaiming)

```mermaid
sequenceDiagram
    autonumber
    participant DeadWorker as Crashed Worker Instance
    participant Reclaimer as LeaseReclaimerRunner (apps/worker)
    participant DB as PostgreSQL
    participant NewWorker as Healthy Worker Instance

    DeadWorker->>DB: Job status='RUNNING' (lease_expires_at = T)
    Note over DeadWorker: Worker crashes (OOM, SIGKILL, Network Loss)
    Note over DeadWorker: Heartbeats halt. lease_expires_at expires at T.

    loop Lease Reclaimer Tick (every 5-10s)
        Reclaimer->>DB: SELECT * FROM jobs WHERE status='RUNNING' AND lease_expires_at < now()
        DB-->>Reclaimer: List of Stalled Jobs
        Reclaimer->>DB: BEGIN TRANSACTION
        Reclaimer->>DB: INSERT into job_attempts (status='STALLED_TIMEOUT', error='Lease heartbeat expired')
        Reclaimer->>DB: UPDATE jobs SET status='PENDING', lease_token=NULL, attempts = attempts + 1
        Reclaimer->>DB: COMMIT TRANSACTION
    end

    NewWorker->>DB: Polling & Claims Recovered Job
    Note over NewWorker: Job execution resumes safely with zero data loss
```

---

### 5.5 Cron Scheduling & Delayed Job Promotion

```mermaid
sequenceDiagram
    autonumber
    participant Sched as SchedulerTickLoop (apps/worker)
    participant Leader as Advisory Leader Lock
    participant DB as PostgreSQL
    participant Redis as Redis Queue

    loop Every Minute
        Sched->>Leader: Try acquire PostgreSQL advisory lock
        alt Is Elected Leader
            Leader-->>Sched: Lock Acquired
            Sched->>DB: SELECT * FROM schedules WHERE is_active=true AND next_run_at <= now()
            loop For Each Due Schedule
                DB->>DB: INSERT into jobs (queue, name, payload, status='PENDING')
                DB->>DB: UPDATE schedules SET last_run_at=now(), next_run_at=calculate_next(cron_expr)
                opt Hot-path enqueue
                    Sched->>Redis: Notify Queue
                end
            end
        else Follower Instance
            Leader-->>Sched: Lock Busy (Standby)
        end
    end
```

---

### 5.6 Transactional Outbox & Webhook Delivery

```mermaid
sequenceDiagram
    autonumber
    participant Relay as JobsOutboxRelay (apps/worker)
    participant DB as PostgreSQL (outbox_events)
    participant Customer as Customer Webhook Endpoint

    loop Outbox Polling Loop (every 1s)
        Relay->>DB: SELECT * FROM outbox_events WHERE status='PENDING' LIMIT 50 FOR UPDATE SKIP LOCKED
        DB-->>Relay: Batch of Events (e.g. job.completed, job.dead_lettered)

        loop For each event
            Relay->>Customer: POST webhook with Signature header: X-JobOrc-Signature (HMAC-SHA256)
            alt HTTP 200-299 Success
                Customer-->>Relay: 200 OK
                Relay->>DB: UPDATE outbox_events SET status='DELIVERED', delivered_at=now()
            else 5xx Error or Timeout
                Customer-->>Relay: 500 Error
                Relay->>DB: UPDATE outbox_events SET status='RETRYING', next_retry_at=now()+backoff
            end
        end
    end
```

---

## 6. Data Storage & Multi-Tier Persistence Strategy

| Storage Engine | Primary Roles & Stored Data | Concurrency & Durability Mechanism |
| :--- | :--- | :--- |
| **PostgreSQL 16+** | • System of Record (SoR) for Organizations, Projects, Users, API Keys<br/>• Jobs, Execution Attempts, Schedules, Dead Letters<br/>• Transactional Outbox Events & Rollup Metrics | • ACID transactions<br/>• `SELECT ... FOR UPDATE SKIP LOCKED` for non-blocking worker queue claiming<br/>• PostgreSQL Advisory Locks for single-leader cron orchestration |
| **Redis 7+** | • Hot-path queue buffers for sub-millisecond job claiming<br/>• Sliding-window API rate-limiting tokens<br/>• Fast lease token ownership cache | • Atomic Lua scripts for conditional pop and lock acquisition<br/>• In-memory TTL keys for rapid rate limiting |
| **Object Storage (S3 / MinIO)** | • Externalized large job payloads (>64 KB)<br/>• Execution output blobs & worker stdout/stderr logs<br/>• Exported analytics & metric CSV blobs | • Content-addressable SHA-256 keys (`/projects/{id}/blobs/{sha256}`)<br/>• Reference counting via `OrphanGcUseCase` to purge unreferenced data |

---

## 7. Control Plane & Developer Interfaces

### Next.js Dashboard (`apps/dashboard`)
1. **Overview Dashboard**: High-level telemetry, success rates, throughput graphs, active concurrency, and p50/p95/p99 latency gauges.
2. **Realtime Queues**: Queue pause/resume controls, concurrency throttle limits, and queue depth metrics.
3. **Active Workers**: Live worker fleet monitoring, heartbeat statuses, and active execution slots.
4. **Dead-Letter Queue (DLQ)**: Search failed jobs, inspect stack traces/payloads, and execute 1-click single or bulk job redrives.
5. **Cron Schedules**: Visual cron expression builder, next-fire preview, and manual run triggers.
6. **API Keys & Webhooks**: Create and revoke project API keys, configure HMAC webhook endpoints, and inspect delivery logs.
7. **Team RBAC & Stripe Billing**: Organization member management (Owner, Admin, Member) and Stripe self-serve subscription upgrades.

---

## 8. Summary of Architectural Guarantees

| Property | Implementation Mechanism | Guarantee |
| :--- | :--- | :--- |
| **Delivery Semantics** | Transactional Outbox + Atomic Leases | **At-least-once delivery**; zero job loss on server restarts. |
| **Idempotency** | Hash-checked `Idempotency-Key` table in PostgreSQL | Prevents duplicate processing on transient network retries. |
| **Failover Safety** | Leases with 10s automated heartbeats + `LeaseReclaimerRunner` | Stalled jobs from crashed workers are recovered within 30 seconds. |
| **Tenant Isolation** | All queries scoped by `project_id` & `organization_id` | Strict multi-tenant isolation across all data access layers. |
| **Zero Bloat Scaling** | Hybrid storage (`PayloadRouterService`) | Fast indexed queries in PostgreSQL with unlimited scale in S3/MinIO. |
