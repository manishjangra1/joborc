# P7-13 — Rust SDK (`jobinn` crate)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P7-13` |
| **Phase** | 7 — SDK |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX |
| **Last updated** | 2026-09-09 |
| **Package** | `jobinn` on crates.io |
| **Ship priority** | **Later (W3)** — after Node MVP and Python W2 enqueue ([`14-parity-matrix.md`](./14-parity-matrix.md)) |
| **Depends on** | [`README.md`](./README.md), [`01-sdk-architecture.md`](./01-sdk-architecture.md), [`02-interfaces.md`](./02-interfaces.md), [`03-public-api.md`](./03-public-api.md), [`04-error-handling.md`](./04-error-handling.md), [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md), [`06-authentication.md`](./06-authentication.md), [`07-versioning.md`](./07-versioning.md), [`08-examples.md`](./08-examples.md), [`09-testing.md`](./09-testing.md), [`10-node-typescript.md`](./10-node-typescript.md), [`14-parity-matrix.md`](./14-parity-matrix.md), [`../02-architecture/10-sdk-boundary.md`](../02-architecture/10-sdk-boundary.md) (`JOBINN-P2-10`), [`../04-backend/queue-service/api.md`](../04-backend/queue-service/api.md) (`JOBINN-P4-QS-API`), [`../04-backend/worker-runtime/api.md`](../04-backend/worker-runtime/api.md) (`JOBINN-P4-WR-API`), [`../04-backend/api-keys/api.md`](../04-backend/api-keys/api.md) (`JOBINN-P4-KEYS-API`), Phase 0 **PC-01**, [`../01-engineering/06-error-handling-standards.md`](../01-engineering/06-error-handling-standards.md) |
| **Blocks** | Phase 12 Rust SDK prompts |
| **Quality bar** | Stripe Rust patterns · async reqwest · thiserror · feature flags · minimal default deps |
| **Constraint** | **Documentation only** — Rust fences are idiomatic contracts, not shippable source |

---

## 1. Purpose

Specify the **idiomatic Rust** crate so services and CLIs can express Phase 0 **PC-01** with async/await and explicit error handling:

```rust
let job = client
    .jobs()
    .enqueue("email.send", &payload, EnqueueOptions::default())
    .await?;
```

Rust has no exceptions; **`Result<T, JobinnError>`** is the contract. The HTTP mapping remains P4 OpenAPI; semantics remain [`02-interfaces.md`](./02-interfaces.md) ports. This document binds Phase 7 cross-cutting law ([`01`](./01-sdk-architecture.md)–[`09`](./09-testing.md)) to Rust packaging, **tokio** runtime expectations, **reqwest** transport, **thiserror** error types, **Cargo feature flags**, and a pull-**Worker** loop comparable to Node’s `WorkerManager`.

Everything forbidden in [`JOBINN-P2-10`](../02-architecture/10-sdk-boundary.md) applies: no Postgres, no Redis drivers, no server domain crates, no job-retry-engine in the client.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| R-G1 | PC-01 parity in spirit | `jobs().enqueue(...).await?` is hero API |
| R-G2 | Async-first with tokio | Document `tokio` as default runtime; optional sync blocking API Later |
| R-G3 | Typed errors via thiserror | `JobinnError` enum + `is_retryable()` |
| R-G4 | reqwest HTTP with connection pooling | Shared `Client` behind `Arc` |
| R-G5 | Feature flags for lean installs | `default = ["rustls"]`; optional worker, http2 |
| R-G6 | Worker with bounded concurrency | `tokio::Semaphore` + graceful shutdown |
| R-G7 | User-Agent + semver | `jobinn-sdk-rust/x.y.z` per [`07-versioning.md`](./07-versioning.md) |
| R-G8 | `#![forbid(unsafe_code)]` in crate root | Supply chain simplicity |

### 2.1 Non-goals

- `no_std` support in MVP (HTTP requires std).
- WASM/browser client with secret keys (forbidden — P2-10 ADR-SDK-005).
- gRPC transport until server offers it.
- Proc-macro DSL for job handlers in MVP (Growth may add `jobinn-macros`).

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| Crate | `jobinn` on crates.io |
| Client | `JobinnClient::new(Config)` |
| Jobs API | `enqueue`, `get`, `list`, `cancel`, `replay` |
| Queues API | thin CRUD |
| Worker | `Worker` async run loop |
| HTTP | reqwest, retries, idempotency |
| Types | OpenAPI-generated + hand wrappers |
| Errors | `JobinnError` + domain variants |
| Features | `rustls`, `native-tls`, `worker`, `http2` |
| Offline/dev | mock `HttpTransport` trait impl |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Node-first MVP gate | [`10-node-typescript.md`](./10-node-typescript.md) |
| Cross-language matrix detail | [`14-parity-matrix.md`](./14-parity-matrix.md) |
| Schedule/workflow sugar | [`03-public-api.md`](./03-public-api.md) Later |
| CLI | Phase 8 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| R-FR-01 | `jobs().enqueue(job_type, payload, opts).await -> Result<JobHandle>` | P0 |
| R-FR-02 | Auto `Idempotency-Key` unless disabled / provided | P0 |
| R-FR-03 | Map `POST /v1/projects/{project_id}/jobs` 1:1 P4-QS | P0 |
| R-FR-04 | `get` / `list` / `cancel` / `replay` | P0 |
| R-FR-05 | `Worker::run(&self, shutdown: CancellationToken).await` | P0 when crate ships W3 |
| R-FR-06 | Handlers keyed by `job_type`; unknown → fail non-retryable | P0 |
| R-FR-07 | Heartbeat task per claimed job | P0 |
| R-FR-08 | Graceful shutdown: stop claim, drain in-flight | P0 |
| R-FR-09 | Headers: Authorization, User-Agent, X-Request-Id, optional traceparent | P0 |
| R-FR-10 | `JobinnError` carries `code`, `status`, `request_id` | P0 |
| R-FR-11 | `queues()` thin CRUD | P1 |
| R-FR-12 | Env: `JOBINN_API_KEY`, `JOBINN_BASE_URL`, `JOBINN_PROJECT_ID` | P0 |

### 4.2 Non-functional

| ID | Requirement | Priority |
|----|-------------|----------|
| R-NFR-01 | Rust **1.75+** (2024 edition) | P0 |
| R-NFR-02 | MSRV policy documented in crate README | P0 |
| R-NFR-03 | Default features: rustls, no native-tls unless feature enabled | P0 |
| R-NFR-04 | `cargo clippy -- -D warnings` in CI | P1 |
| R-NFR-05 | Never log API key material | P0 |
| R-NFR-06 | docs.rs builds with `--all-features` | P1 |

---

## 5. Architecture

### 5.1 Layering

```mermaid
flowchart TB
  App[Customer Rust binary]
  Pub[jobinn public API]
  Jobs[JobsClient]
  Queues[QueuesClient]
  Worker[Worker]
  HTTP[HttpTransport reqwest]
  Auth[AuthLayer]
  Idem[IdempotencyHelper]
  Err[ProblemJsonMapper]
  Types[OpenAPI types]

  App --> Pub
  Pub --> Jobs
  Pub --> Queues
  Pub --> Worker
  Jobs --> HTTP
  Queues --> HTTP
  Worker --> HTTP
  HTTP --> Auth
  HTTP --> Idem
  HTTP --> Err
  Jobs --> Types
```

### 5.2 Decision: HTTP client — reqwest (ADR-R-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. reqwest** | Async; pooling; rustls; ecosystem standard | Dependency weight | **Select MVP** |
| B. hyper low-level | Control | Reinvent retries/JSON | Reject for MVP |
| C. ureq sync only | Simple | Poor async DX | Reject sole |
| D. awc | Actix coupling | Narrow ecosystem | Reject |

Expose injectable trait for tests:

```rust
// DOCUMENTATION ONLY
#[async_trait::async_trait]
pub trait HttpClient: Send + Sync {
    async fn execute(&self, req: reqwest::Request) -> Result<reqwest::Response, reqwest::Error>;
}
```

Default implementation wraps `reqwest::Client`.

### 5.3 Decision: Async model — tokio (ADR-R-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. tokio async-only public API** | Matches reqwest; Worker natural | Requires runtime | **Select** |
| B. async-std | Alternative runtime | Split ecosystem | Not default |
| C. Blocking sync API | Simple scripts | Duplication | Growth optional feature `blocking` |

Document in README: add `tokio = { features = ["rt-multi-thread", "macros"] }` dependency. Worker uses `tokio::select!` for shutdown + claim.

### 5.4 Decision: Errors — thiserror + Result (ADR-R-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. thiserror enum JobinnError** | Idiomatic; pattern match | Large enum | **Select** |
| B. anyhow only | Ergonomic | Loses typed codes | Reject public API |
| C. error_stack | Rich context | Heavy | Reject MVP |

Map Problem+JSON `code` to enum variants where stable; fallback `JobinnError::Api(ApiErrorDetails)`.

### 5.5 Decision: Feature flags (ADR-R-004)

```toml
# DOCUMENTATION ONLY — Cargo.toml sketch
[features]
default = ["rustls"]
rustls = ["reqwest/rustls-tls"]
native-tls = ["reqwest/native-tls"]
http2 = ["reqwest/http2"]
worker = []   # gates Worker module compile
mock = []     # in-memory transport for tests
```

| Feature | Purpose |
|---------|---------|
| `default` | Production TLS via rustls |
| `worker` | Include Worker; omit for enqueue-only deps |
| `http2` | Optional HTTP/2 |
| `mock` | Dev/test fake transport |

**Rationale:** Enqueue-only microservices avoid pulling Worker code paths when feature disabled (LTO still links — document that `worker` feature primarily gates API surface for compile time and docs).

### 5.6 Decision: Packaging (ADR-R-005)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Single crate `jobinn`** | Simple `cargo add jobinn` | Large crate | **Select** |
| B. `jobinn` + `jobinn-worker` | Split | Version sync pain | Reject MVP |
| C. Workspace only unpublished | — | No crates.io DX | Reject |

Crate name `jobinn` on crates.io per ADR-P7-PKG ([`00-index.md`](./00-index.md)).

### 5.7 Decision: Idempotency default (ADR-R-006)

Align [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) + P2-10 ADR-SDK-003:

- `EnqueueOptions.idempotency_key: Option<String>` — if `None` and not `disable_idempotency_key`, generate UUID v4.
- Omit header only when `disable_idempotency_key(true)` — disables POST transport retry.

---

## 6. Folder Structure

```text
packages/sdk-rust/              # or standalone repo
├── Cargo.toml
├── README.md
├── src/
│   ├── lib.rs                  # pub use; forbid(unsafe_code)
│   ├── client.rs               # JobinnClient
│   ├── config.rs
│   ├── jobs/
│   │   ├── mod.rs
│   │   ├── enqueue.rs
│   │   ├── get.rs
│   │   ├── list.rs
│   │   ├── cancel.rs
│   │   └── replay.rs
│   ├── queues/mod.rs
│   ├── worker/
│   │   ├── mod.rs              # feature = "worker"
│   │   ├── runner.rs
│   │   ├── heartbeat.rs
│   │   └── shutdown.rs
│   ├── http/
│   │   ├── mod.rs
│   │   ├── transport.rs
│   │   ├── retries.rs
│   │   └── idempotency.rs
│   ├── auth.rs
│   ├── error.rs                # thiserror types
│   ├── types/                  # openapi generated
│   └── version.rs
└── tests/
    ├── unit/
    ├── contract/
    └── worker/
```

**Ban:** dependencies on server workspace crates `domain-*`, `application-*`.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  JobinnClient --> jobs_fn[jobs]
  JobinnClient --> queues_fn[queues]
  JobinnClient --> worker_fn[worker]
  jobs_fn --> JobsClient
  queues_fn --> QueuesClient
  worker_fn --> Worker
  JobinnClient --> HttpTransport
  Worker --> HandlerMap
  Worker --> Semaphore
  HttpTransport --> RetryPolicy
  HttpTransport --> ErrorMapper
```

| Component | Responsibility |
|-----------|----------------|
| `JobinnClient` | Holds `Arc<Config>`, shared reqwest client |
| `JobsClient` | PC-01 + admin verbs |
| `HttpTransport` | reqwest, headers, retries |
| `Worker` | Claim loop, handler dispatch |
| `JobinnError` | Typed API failures |

---

## 8. Data Flow

### 8.1 Enqueue (PC-01)

```text
client.jobs().enqueue(type, &payload, opts).await
  → validate options (run_at XOR delay_seconds)
  → ensure Idempotency-Key header
  → POST /v1/projects/{project_id}/jobs (JSON camelCase body)
  → decode JobHandle
  → set idempotency_replayed from response header
```

### 8.2 Worker loop

```text
Worker::run(shutdown_token)
  → loop tokio::select! { shutdown => break, _ => claim }
  → acquire semaphore permit
  → POST claim (long-poll)
  → spawn tokio task per job
       heartbeat interval task
       handler.await
       complete | fail
  → on shutdown: abort claim, wait permits dropped
```

### 8.3 Error path

```text
non-success status
  → read body as Problem+JSON
  → map to JobinnError variant
  → return Err (no panic)
```

---

## 9. Sequence Diagrams

### 9.1 PC-01 enqueue with transport retry

```mermaid
sequenceDiagram
  participant App
  participant SDK as jobinn crate
  participant API as P4 Queue API

  App->>SDK: enqueue(...).await
  SDK->>SDK: Idempotency-Key = uuid
  SDK->>API: POST /jobs
  API--xSDK: timeout
  SDK->>API: POST retry same key
  API-->>SDK: 201 Job
  SDK-->>App: Ok(JobHandle)
```

### 9.2 Worker claim → complete

```mermaid
sequenceDiagram
  participant W as Worker
  participant API as P4 WR
  participant H as Handler

  W->>API: POST claim
  API-->>W: job + lease_token
  W->>H: async handler(ctx)
  loop heartbeat
    W->>API: POST heartbeat
  end
  H-->>W: Ok(())
  W->>API: POST complete
```

### 9.3 Graceful shutdown

```mermaid
sequenceDiagram
  participant Main
  participant W as Worker
  participant API as P4 WR

  Main->>W: CancellationToken.cancel()
  W->>W: stop new claims
  W->>API: complete in-flight
  W-->>Main: run returns Ok(())
```

---

## 10. Mermaid Diagrams

### 10.1 Feature flag dependency graph

```mermaid
flowchart LR
  default[default rustls] --> reqwest
  worker[feature worker] --> WorkerModule
  mock[feature mock] --> MockTransport
  jobinn[jobinn crate] --> default
  jobinn --> worker
```

### 10.2 SDK boundary

```mermaid
flowchart TB
  SDK[jobinn crate] -->|HTTPS| API[/v1/]
  SDK -.->|forbidden| PG[(Postgres)]
  SDK -.->|forbidden| Domain[server domain crates]
```

---

## 11. Database

**N/A.** Client holds no durable store. Mock feature uses `HashMap` in memory for tests only.

---

## 12. Interfaces

```rust
// DOCUMENTATION ONLY

use serde::Serialize;
use std::collections::HashMap;
use std::time::Duration;

pub struct Config {
    pub api_key: String,
    pub project_id: String,
    pub base_url: Option<String>,
    pub timeout: Option<Duration>,
    pub user_agent_suffix: Option<String>,
    pub default_queue: Option<String>,
    pub max_http_retries: Option<u32>,
}

pub struct JobinnClient { /* ... */ }

impl JobinnClient {
    pub fn new(config: Config) -> Result<Self, JobinnError>;
    pub fn from_env() -> Result<Self, JobinnError>;
    pub fn jobs(&self) -> JobsClient<'_>;
    pub fn queues(&self) -> QueuesClient<'_>;
    #[cfg(feature = "worker")]
    pub fn worker(&self, config: WorkerConfig) -> Worker;
}

#[derive(Default, Clone)]
pub struct EnqueueOptions {
    pub queue: Option<String>,
    pub priority: Option<i32>,
    pub run_at: Option<chrono::DateTime<chrono::Utc>>,
    pub delay_seconds: Option<i32>,
    pub max_attempts: Option<i32>,
    pub timeout_seconds: Option<i32>,
    pub idempotency_key: Option<String>,
    pub disable_idempotency_key: bool,
    pub metadata: Option<HashMap<String, String>>,
}

pub struct JobHandle {
    pub id: String,
    pub project_id: String,
    pub queue: String,
    pub job_type: String,
    pub status: JobStatus,
    pub idempotency_replayed: Option<bool>,
    /* ... */
}

pub struct JobsClient<'a> { /* ... */ }

impl JobsClient<'_> {
    pub async fn enqueue<P: Serialize>(
        &self,
        job_type: &str,
        payload: &P,
        options: EnqueueOptions,
    ) -> Result<JobHandle, JobinnError>;

    pub async fn get(&self, job_id: &str) -> Result<Job, JobinnError>;
    pub async fn list(&self, params: ListJobsParams) -> Result<CursorPage<JobSummary>, JobinnError>;
    pub async fn cancel(&self, job_id: &str) -> Result<Job, JobinnError>;
    pub async fn replay(&self, job_id: &str, body: ReplayBody) -> Result<Job, JobinnError>;
}

#[cfg(feature = "worker")]
pub type Handler = Arc<dyn Fn(JobContext, serde_json::Value) -> HandlerFuture + Send + Sync>;
#[cfg(feature = "worker")]
pub type HandlerFuture = Pin<Box<dyn Future<Output = Result<(), JobinnError>> + Send>>;

#[cfg(feature = "worker")]
pub struct WorkerConfig {
    pub queues: Vec<String>,
    pub concurrency: usize,
    pub handlers: HashMap<String, Handler>,
    pub worker_id: Option<String>,
    pub wait_seconds: u32,
    pub heartbeat_interval: Option<Duration>,
}

#[cfg(feature = "worker")]
pub struct Worker { /* ... */ }

#[cfg(feature = "worker")]
impl Worker {
    pub async fn run(self, shutdown: tokio_util::sync::CancellationToken) -> Result<(), JobinnError>;
}
```

### 12.1 Error hierarchy (thiserror)

```rust
// DOCUMENTATION ONLY
use thiserror::Error;

#[derive(Error, Debug)]
pub enum JobinnError {
    #[error("validation: {0}")]
    Validation(String),

    #[error("API error {code}: {message}")]
    Api {
        code: String,
        status: u16,
        request_id: Option<String>,
        retryable: bool,
        message: String,
        details: Option<serde_json::Value>,
    },

    #[error("rate limited")]
    RateLimit {
        retry_after: Option<Duration>,
        #[source]
        source: ApiErrorWrapper,
    },

    #[error("transport: {0}")]
    Transport(#[from] reqwest::Error),

    #[error("JSON: {0}")]
    Json(#[from] serde_json::Error),
}

impl JobinnError {
    pub fn code(&self) -> Option<&str> { /* ... */ }
    pub fn is_retryable(&self) -> bool { /* ... */ }
}
```

Pattern match in application:

```rust
match client.jobs().enqueue("t", &payload, Default::default()).await {
    Err(JobinnError::Api { code, .. }) if code == "JOBINN-CONFLICT-IDEMPOTENCY" => { /* fix key */ }
    Err(e) if e.is_retryable() => { /* backoff */ }
    other => other?,
}
```

---

## 13. API Design (HTTP consumption)

| SDK method | HTTP | Spec |
|------------|------|------|
| `enqueue` | `POST /v1/projects/{projectId}/jobs` | P4-QS |
| `get` | `GET .../jobs/{jobId}` | P4-QS |
| `list` | `GET .../jobs` | P4-QS |
| `cancel` | `POST .../jobs/{jobId}/cancel` | P4-QS |
| `replay` | `POST .../jobs/{jobId}/replay` | P4-QS |
| `queues.*` | `/queues` CRUD | P4-QS |
| worker ops | `/worker/*` | P4-WR |

### 13.1 Headers

Same as Node ([`10-node-typescript.md`](./10-node-typescript.md) §13.2): Authorization Bearer, Idempotency-Key, Content-Type, Accept, User-Agent, X-Request-Id, optional traceparent.

### 13.2 JSON naming

Rust struct fields `snake_case` with `serde(rename_all = "camelCase")` on wire DTOs. Public `EnqueueOptions` uses snake_case — idiomatic Rust.

### 13.3 Client-side validation

| Rule | Action |
|------|--------|
| Empty `job_type` | `Err(Validation(...))` |
| `run_at` and `delay_seconds` both set | Validation error |
| Payload serialize fails | `Json` error before HTTP |

### 13.4 Offline and development mode

Feature `mock` provides `MockTransport`:

```rust
// DOCUMENTATION ONLY
#[cfg(feature = "mock")]
let client = JobinnClient::new_with_transport(MockTransport::new(), config)?;
```

Rules align [`09-testing.md`](./09-testing.md): no prod in unit tests; contract tests use wiremock or httptest equivalent (`wiremock` crate).

### 13.5 Observability

| Signal | MVP | Growth |
|--------|-----|--------|
| User-Agent | Always set | Same |
| X-Request-Id | uuid | Same |
| tracing | Document `tracing` spans behind feature `tracing` | `#[instrument]` on enqueue |
| metrics | None | Optional OpenTelemetry |

Use `tracing::field::display` for job_id — never log api_key.

### 13.6 Failure modes

| Failure | Behavior |
|---------|----------|
| reqwest timeout | Retry if idempotent POST |
| 503 | Backoff retry |
| 401 | Err non-retryable |
| Worker panic in handler | Catch unwind; fail job |
| Lease lost | Cancel handler via CancellationToken child |

### 13.7 Versioning

Crates.io semver per [`07-versioning.md`](./07-versioning.md). MSRV bump → minor or major per policy. Track Node/Python parity in [`14-parity-matrix.md`](./14-parity-matrix.md).

### 13.8 OpenAPI codegen

Use `openapi-generator` Rust client or `progenitor` to generate `src/types/generated.rs`. Hand-write `JobsClient` methods. CI fails on uncommitted diff when OpenAPI changes.

### 13.9 Worker edge cases

| Case | Behavior |
|------|----------|
| Unknown job_type | Fail non-retryable |
| concurrency = 0 | Config error at build |
| Duplicate handlers key | Last wins |
| shutdown during claim | Abort reqwest with cancel token |
| Long handler | Heartbeat child task |

### 13.10 Comparison to Node surface

| Aspect | Node | Rust |
|--------|------|------|
| Enqueue | `await jobs.enqueue(t, p, opts?)` | `.jobs().enqueue(t, &p, opts).await?` |
| Errors | throw | `Result` |
| Worker | `WorkerManager.start()` | `Worker::run(token).await?` |
| Options | object | `EnqueueOptions` struct |
| Generics | TS generics | `Serialize` bound |
| Package split | subpath exports | Cargo features |

Node ships **first**; Rust W3 follows parity matrix.

### 13.11 Full examples

#### PC-01 enqueue

```rust
use jobinn::{Config, EnqueueOptions, JobinnClient};
use serde_json::json;

#[tokio::main]
async fn main() -> Result<(), jobinn::JobinnError> {
    let client = JobinnClient::from_env()?;

    let job = client
        .jobs()
        .enqueue(
            "email.send",
            &json!({ "to": "user@example.com", "template": "welcome" }),
            EnqueueOptions {
                queue: Some("emails".into()),
                delay_seconds: Some(10),
                idempotency_key: Some("welcome-user-42".into()),
                ..Default::default()
            },
        )
        .await?;

    println!("{} {:?}", job.id, job.status);
    Ok(())
}
```

#### List / cancel / replay

```rust
let page = client.jobs().list(ListJobsParams {
    status: Some("failed".into()),
    limit: Some(50),
    ..Default::default()
}).await?;

client.jobs().cancel(&job.id).await?;
client.jobs().replay(&job.id, ReplayBody { reset_attempts: false }).await?;
```

#### Worker (feature `worker`)

```rust
use jobinn::{Handler, WorkerConfig};
use std::sync::Arc;
use tokio_util::sync::CancellationToken;

let mut handlers = HashMap::new();
handlers.insert(
    "email.send".into(),
    Arc::new(|ctx, payload| {
        Box::pin(async move {
            send_email(&payload).await?;
            Ok(())
        })
    }) as Handler,
);

let worker = client.worker(WorkerConfig {
    queues: vec!["emails".into()],
    concurrency: 5,
    handlers,
    ..Default::default()
});

let shutdown = CancellationToken::new();
tokio::spawn({
    let t = shutdown.clone();
    async move {
        tokio::signal::ctrl_c().await.ok();
        t.cancel();
    }
});

worker.run(shutdown).await?;
```

#### Error handling

```rust
use jobinn::JobinnError;

if let Err(e) = client.jobs().enqueue("billing.charge", &payload, Default::default()).await {
    match &e {
        JobinnError::RateLimit { retry_after, .. } => {
            /* sleep */
        }
        JobinnError::Api { code, .. } if code == "JOBINN-CONFLICT-IDEMPOTENCY" => {
            /* fix caller */
        }
        _ if e.is_retryable() => { /* retry enqueue */ }
        _ => return Err(e),
    }
}
```

---

## 14. Events

SDK does not publish platform outbox events. Optional `tracing` spans only. Server remains authoritative for `job.enqueued` events.

---

## 15. Security

| Rule | Detail |
|------|--------|
| Secrets | `from_env()` reads `JOBINN_API_KEY`; never `println!("{:?}", config)` |
| TLS | rustls default; pin certs not in MVP |
| Key separation | Worker key for claim ([`06-authentication.md`](./06-authentication.md), P4-KEYS) |
| Supply chain | `cargo deny` in CI; crates.io 2FA |
| Feature audit | Document transitive deps for `native-tls` vs `rustls` |

---

## 16. Performance

| Topic | Guidance |
|-------|----------|
| Connection pool | Single `reqwest::Client` per process |
| Claim long-poll | Clone client with longer timeout |
| Concurrency | `tokio::Semaphore` |
| Allocations | Reuse `serde_json::Value` carefully; prefer typed structs |
| LTO | Recommend release LTO for binaries |

---

## 17. Testing

Per [`09-testing.md`](./09-testing.md):

| Layer | Tool |
|-------|------|
| Unit | `#[cfg(test)]` + mock transport |
| HTTP | `wiremock` crate |
| Contract | OpenAPI fixtures |
| Worker | Fake server; shutdown token test |
| MSRV | `cargo +1.75.0 check` in CI |

---

## 18. Future Expansion

| Item | Wave |
|------|------|
| `blocking` feature (sync enqueue) | Growth |
| `jobinn-macros` handler derive | Later |
| Schedules namespace | Growth |
| gRPC behind trait | Later |
| WASM target without secrets | Forbidden for keys |

---

## 19. Implementation Order

1. Crate skeleton + Config + `JobinnError`.
2. reqwest transport + Problem+JSON mapper.
3. Transport retries + idempotency ([`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md)).
4. `jobs.enqueue/get/list` (PC-01).
5. cancel/replay/queues.
6. Worker behind `worker` feature.
7. Feature flags + docs.rs.
8. Examples + parity matrix row ([`14-parity-matrix.md`](./14-parity-matrix.md)).

### 17.1 Contract test matrix (Rust)

W3 CI requirements per [`09-testing.md`](./09-testing.md):

| Endpoint | wiremock | cargo test |
|----------|----------|------------|
| POST jobs | required | `#[tokio::test]` |
| GET job | required | same |
| GET jobs cursor | required | pagination edge cases |
| worker paths | feature worker | optional compile |

Run `cargo clippy`, `cargo fmt --check`, `cargo doc --no-deps` on PR.

### 17.2 Dependency policy

| Crate | Role | Optional |
|-------|------|----------|
| reqwest | HTTP | no (default) |
| tokio | runtime | documented dev-dep for examples |
| serde / serde_json | JSON | no |
| thiserror | errors | no |
| uuid | idempotency keys | no |
| chrono | run_at | yes if minimal deps desired |
| tracing | observability | feature |
| wiremock | tests | dev-dep |

Use `cargo deny` for license and advisory checks. Prefer rustls over native-tls default.

### 17.3 Async runtime integration

Document that library is runtime-agnostic if caller provides tokio — examples use `#[tokio::main]`. For embedders using `async-std`, reqwest still works but Jobinn docs only test tokio.

**Cancellation:** Pass `CancellationToken` from `tokio-util` to worker; child tokens per handler for lease loss.

### 17.4 Serialize trait patterns

Enqueue accepts `&P where P: Serialize`. Document patterns:

- Use `serde_json::json!` macro for dynamic payloads.
- Derive `Serialize` on domain structs with camelCase rename if needed for payload body only.
- Do not derive Serialize on secrets.

### 17.5 Feature flag consumer guide

| Use case | Cargo.toml |
|----------|------------|
| Enqueue only | `jobinn = "1"` (default) |
| Worker | `jobinn = { version = "1", features = ["worker"] }` |
| Tests | `features = ["mock"]` dev-dep |
| HTTP/2 | `features = ["http2"]` |

docs.rs builds `--all-features` — ensure doc comments gate worker-only items with `cfg(feature = "worker")`.

### 17.6 Error matching idioms

Document matching on `JobinnError::Api { code, .. }` vs helper methods:

```rust
// DOCUMENTATION ONLY
impl JobinnError {
    pub fn is_rate_limit(&self) -> bool { /* ... */ }
    pub fn is_idempotency_conflict(&self) -> bool { /* ... */ }
}
```

Prefer helpers for stable public API; enum internals may evolve.

### 17.7 Security: zeroize and secrets

Growth consideration: depend on `zeroize` for config drop. MVP: document manual `Drop` avoidance of logging Config. Never implement `Debug` on Config that prints api_key.

### 17.8 Validation rules (detailed)

| Input | Check | Result |
|-------|-------|--------|
| `job_type` | non-empty str | `Validation` error |
| `run_at` + `delay_seconds` | both Some | Validation error |
| `api_key` / `project_id` | non-empty at `new` | Config error |
| `serde` payload | serialize ok | before HTTP |
| `wait_seconds` | clamp to 25 | worker config |

Align messages with [`04-error-handling.md`](./04-error-handling.md) client validation prefix.

### 17.9 Offline mock transport

Feature `mock` implements in-memory store:

```rust
// DOCUMENTATION ONLY
#[cfg(feature = "mock")]
pub struct MockTransport {
    jobs: Arc<Mutex<HashMap<String, JobHandle>>>,
    idempotency: Arc<Mutex<HashMap<String, String>>>,
}
```

Supports duplicate idempotency key returns same job. Used in unit tests only — compile-gated so production binaries exclude unless feature enabled mistakenly (document anti-pattern).

### 17.10 Worker shutdown and edge cases (extended)

| Case | Behavior |
|------|----------|
| `tokio::select!` shutdown vs claim | shutdown branch wins; abort claim |
| Handler panics | catch_unwind → fail job |
| Join handle leak | Worker tracks JoinSet |
| Semaphore closed on shutdown | wait for permits |
| Empty queues filter | claim default queues per server |

Compare Node `WorkerManager.stop({ drainTimeoutMs })` — Rust accepts optional `Duration` on run config Growth; MVP uses cancel token only.

### 17.11 OpenAPI codegen notes

Use `progenitor` or checked-in generated module. CI step:

```bash
# DOCUMENTATION ONLY
openapi-gen --input openapi.yaml --output src/types/generated.rs
git diff --exit-code src/types/generated.rs
```

Hand-written `JobsClient` hides generated `post_job` naming. Re-export only stable domain types: `Job`, `JobStatus`, `Queue`.

### 17.12 Comparison to Node (extended)

Rust W3 follows Node MVP from [`14-parity-matrix.md`](./14-parity-matrix.md). Deltas:

- Errors: Result not throw — callers use `?` or match.
- Worker: feature flag vs subpath import.
- Runtime: tokio required in docs; Node uses libuv via Node runtime.
- Types: Serialize bound vs TS structural typing.

Semantic equivalence verified by shared contract test vectors JSON exported from Node CI (Growth cross-language fixture repo).

---

## 20. Review Checklist

- [x] Purpose cites PC-01, P2-10, P4 QS/WR, Phase 7 docs 01–09
- [x] Goals include tokio/reqwest/thiserror/feature flags
- [x] Scope excludes browser keys and domain imports
- [x] Requirements cover enqueue + Worker P0
- [x] ADR-R-001 reqwest selected with alternatives
- [x] ADR-R-002 tokio async model documented
- [x] ADR-R-003 thiserror Result errors documented
- [x] ADR-R-004 feature flags documented
- [x] ADR-R-005 crate name `jobinn` decided
- [x] ADR-R-006 idempotency default matches P7-05
- [x] Folder structure bans server imports
- [x] Component hierarchy complete
- [x] Data flows for enqueue and worker
- [x] Sequence diagrams present
- [x] Mermaid diagrams present
- [x] Database N/A
- [x] Interfaces specify public Rust surface
- [x] API mapping cites P4
- [x] Examples: enqueue, list, worker, errors
- [x] Events: no SDK outbox
- [x] Security: keys, TLS, supply chain
- [x] Performance guidance
- [x] Testing cites P7-09
- [x] Future expansion listed
- [x] Implementation order sensible
- [x] Documentation only
- [x] Parity matrix Rust column in [`14-parity-matrix.md`](./14-parity-matrix.md)

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-R-001 | reqwest with injectable trait |
| ADR-R-002 | tokio async-first |
| ADR-R-003 | thiserror + Result |
| ADR-R-004 | Feature flags: rustls, worker, mock, http2 |
| ADR-R-005 | Single crate `jobinn` |
| ADR-R-006 | Auto Idempotency-Key default |

---

## 22. Traceability

| Source | Use |
|--------|-----|
| PC-01 | Enqueue hero API |
| P2-10 | Boundary law |
| P4-QS / P4-WR / P4-KEYS | HTTP + auth |
| P7-01…09 | Shared SDK specs |
| P7-10 | Node reference surface |
| P7-14 | MVP vs Later matrix |

**End of JOBINN-P7-13**
