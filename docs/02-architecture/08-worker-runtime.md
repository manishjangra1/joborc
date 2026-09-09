# P2-08 — Worker Runtime Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-08` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft for Principal Architect / Staff Backend sign-off |
| **Owner** | Principal Software Architect / Staff Backend |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`06-queue-layer.md`](./06-queue-layer.md), [`../01-engineering/04-architecture-rules.md`](../01-engineering/04-architecture-rules.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-01, PC-02, PC-07** |
| **Blocks** | Phase 4 worker services, Phase 7 worker SDK APIs, managed runners (Growth) |
| **Related** | P2-07 Scheduler, P2-10 SDK Boundary, P2-14 Deployment |
| **Quality bar** | Lease safety · graceful shutdown · at-least-once honesty · Trigger/Bull mental models without copying IP |

---

## 1. Purpose

This document specifies Jobinn’s **worker runtime**: how execution fleets register, claim work from the queue layer, heartbeat, respect concurrency slots, invoke handlers, report success/failure, shut down gracefully, and handle poison messages.

It decides the **phased execution hosting model**:

- **MVP:** Customer-hosted **pull workers** (SDK/CLI poll Jobinn claim APIs) + optional **HTTP delivery** (Jobinn pushes to customer webhook).  
- **Later:** Jobinn-managed runners / sandboxes (Theme T7 Platform Hosting).

Retry policy **engine placement** and poison handling are fixed here so Jobs, Queues, and Workers do not fight over authority.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| WR-G1 | Complete claim → execute → complete/fail loop | North-star journey works |
| WR-G2 | Lease + heartbeat prevent silent stalls | Stalled jobs reclaimed (feature matrix) |
| WR-G3 | Concurrency limits enforced | Per-queue / per-worker / plan entitlements |
| WR-G4 | Graceful shutdown drains in-flight safely | No ack loss on SIGTERM |
| WR-G5 | Clear hosting phases | MVP BYO workers; managed later without rewrite |
| WR-G6 | PC-01 coherence | Workers execute what enqueue created; no second job model |

---

## 3. Scope

### 3.1 In scope

Worker manager, registration, heartbeats, concurrency slots, pull protocol, HTTP delivery option, handler invocation model, graceful shutdown, retry engine placement, poison message handling, sandbox notes (future), metrics.

### 3.2 Out of scope

- Exact SDK handler decorator syntax (Phase 7)  
- Full sandbox isolation implementation (Growth/Ent)  
- Autoscaling algorithms for managed runners (P2-14)  
- Physical schema (Phase 3)  

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| WR-FR-01 | Workers authenticate with project-scoped credentials | P0 |
| WR-FR-02 | Pull API: claim ≤ N jobs with lease tokens | P0 |
| WR-FR-03 | Heartbeat / extend visibility while running | P0 |
| WR-FR-04 | Complete / fail APIs bound to lease token | P0 |
| WR-FR-05 | Configurable concurrency slots per worker process | P0 |
| WR-FR-06 | Platform enforces per-queue / plan concurrency | P0 |
| WR-FR-07 | Graceful shutdown: stop claims, finish or nack | P0 |
| WR-FR-08 | HTTP delivery mode: POST job to customer URL with sig | P1 MVP optional |
| WR-FR-09 | Retry decisions produced by Jobs policy engine | P0 |
| WR-FR-10 | Poison → DLQ via QueuePort | P0 |
| WR-FR-11 | Worker presence visible (heartbeat) for dashboard | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| WR-NFR-01 | Claim freshness | Per MVP NFR-04 |
| WR-NFR-02 | Heartbeat interval | Default 10s; VT ≥ 3× heartbeat |
| WR-NFR-03 | Shutdown budget | Configurable drain timeout (e.g. 30–120s) |
| WR-NFR-04 | At-least-once | Duplicate delivery possible after reclaim |
| WR-NFR-05 | Tenant isolation | Worker key cannot claim other projects |

---

## 5. Architecture

### 5.1 Decision: Hosting model phases (ADR-WR-001)

| Phase | Model | Who runs code | How work arrives |
|-------|-------|---------------|------------------|
| **MVP** | Customer-hosted pull workers | Customer Node process using `@jobinn/sdk` worker | Long-poll / short-poll claim API |
| **MVP optional** | HTTP delivery | Customer HTTP endpoint | Jobinn delivery worker POSTs payload |
| **Growth** | Managed runners | Jobinn k8s/Nomad/Fly-like fleet | Pull internal + customer image/bundle |
| **Ent** | Private runners / VPC | Customer or dedicated | Same protocol |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Managed runners only day 1 | “Zero ops” marketing | Sandbox/security/COGS delay MVP | Reject |
| Pull-only forever | Simple | Some serverless users hate polling | Reject long-term |
| **Pull MVP + HTTP delivery option** | Ships fast; covers webhooks | Two paths to test | **Select** |
| Embed customer code in Jobinn VPC day 1 | Control | Trust/legal nightmare | Reject until sandbox |

```mermaid
flowchart LR
  subgraph MVP["MVP"]
    CW[Customer Worker Process]
    API[Jobinn Claim API]
    CW -->|pull lease| API
    HW[HTTP Delivery Worker]
    CB[Customer Webhook]
    HW -->|POST signed| CB
  end
  subgraph Later["Growth+"]
    MR[Managed Runner]
    MR --> API
  end
```

### 5.2 Component overview

```mermaid
flowchart TB
  subgraph Customer["Customer environment"]
    WM[Worker Manager]
    Slots[Concurrency Slots]
    Handlers[Job Handlers]
    WM --> Slot
    Slots --> Handlers
  end

  subgraph Jobinn["Jobinn platform"]
    Claim[Claim / Complete APIs]
    Q[QueuePort]
    Jobs[Jobs UC + Retry Policy Engine]
    Reg[Worker Registry]
    Deliv[HTTP Delivery Dispatcher]
  end

  WM -->|claim/heartbeat/complete| Claim
  Claim --> Q
  Claim --> Jobs
  WM --> Reg
  Deliv --> Q
  Deliv -->|HTTP| Handlers
```

### 5.3 Worker Manager (customer SDK side)

Responsibilities:

1. Load config (queues, concurrency, credentials).  
2. Maintain **slot semaphore**.  
3. Loop: if slot free → `claim`.  
4. For each leased message → invoke handler with context.  
5. Heartbeat loop per in-flight job (extend VT).  
6. On success → `complete`; on throw → `fail` with error classification hints.  
7. On SIGTERM/SIGINT → **graceful shutdown**.

Platform `apps/worker` also runs **Jobinn-internal** managers: projector, VT sweeper, HTTP delivery dispatcher, scheduler leader — not customer handlers.

### 5.4 Heartbeats & leases

Aligned with P2-06:

- Claim returns `leaseToken` + `visibilityDeadline`.  
- Heartbeat calls `extendVisibility` (or dedicated `/heartbeat`) before deadline.  
- Missed heartbeats → VT expiry → reclaim → **at-least-once redelivery**.  
- Complete/fail requires matching token (fencing against stale workers).

**Decision: ADR-WR-002 — VT + heartbeat; not infinite lease.**

### 5.5 Concurrency slots

| Layer | Limit |
|-------|-------|
| Process | `worker.concurrency` (SDK config) |
| Queue | `QueueDefinition.concurrency` |
| Project/plan | Billing entitlements |
| Org | Optional ceiling |

Claim API pre-checks project budget; may return fewer than requested. Fairness across queues per P2-06.

### 5.6 Handler invocation model

**Pull worker (MVP primary):**

```text
ctx = { jobId, attempt, queue, payload, attemptId, traceparent }
await handler(payload, ctx)
→ success: complete
→ throw: fail(error)
```

**HTTP delivery (MVP optional):**

```text
POST customerUrl
Headers: X-Jobinn-Signature, X-Jobinn-Timestamp, X-Jobinn-Job-Id, Idempotency-Key
Body: { jobId, attempt, type, payload }
2xx → ack
4xx/5xx → nack per retry policy (5xx retryable; 410 poison?)
```

**Decision: ADR-WR-003 — Handlers are customer code; Jobinn does not eval user JS in MVP.**

### 5.7 Retry policy engine placement (ADR-WR-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Retry in customer worker only | Simple | Inconsistent; lost if worker buggy | Reject |
| Retry in queue infra only | Fast | Duplicates product policy; Jobs aggregate bypassed | Reject |
| **Retry in Jobs application policy** | Single SoR; dashboard truth | Extra hop | **Select** |
| Dual (worker hint + Jobs decide) | Flexible | Confusion | Reject as authority; hints OK |

**Flow:** Worker calls `fail` with error → Jobs `RetryPolicyEngine` computes disposition (`requeue`+`availableAt` | `deadLetter` | `cancel`) → QueuePort.nack → Attempt recorded.

Manual retry from dashboard = new command into same engine.

### 5.8 Poison message handling

Poison = repeatedly fails non-retryable, exceeds max attempts, or fails payload deserialization / handler-not-found.

| Step | Action |
|------|--------|
| 1 | Classify error (`retryable` \| `non_retryable` \| `poison`) |
| 2 | Jobs policy → DLQ if terminal |
| 3 | QueuePort deadLetter |
| 4 | Event `message.dead_lettered` |
| 5 | Dashboard DLQ + redrive |

HTTP mode: signature failures do not DLQ customer job; delivery worker retries separately.

### 5.9 Graceful shutdown

```mermaid
stateDiagram-v2
  [*] --> Running
  Running --> Draining: SIGTERM
  Draining --> StoppingClaims: stop poll
  StoppingClaims --> WaitingInflight: wait slots empty or timeout
  WaitingInflight --> ExitClean: all completed
  WaitingInflight --> ExitForced: timeout → nack remaining
  ExitClean --> [*]
  ExitForced --> [*]
```

Rules:

- Stop new claims immediately.  
- Continue heartbeats until complete/nack.  
- Prefer complete if handler finishes; else `nack(requeue)` **not** silent drop.  
- K8s `terminationGracePeriodSeconds` > worker drain timeout.

### 5.10 Sandbox notes (future)

Managed runners will need:

- Isolate customer code (containers gVisor/Firecracker — ADR later).  
- Resource limits CPU/mem/time.  
- No access to Jobinn control-plane credentials beyond job tokens.  
- Network egress policy.  
- Image supply-chain scanning.

**MVP explicitly does not sandbox customer pull workers** (they run in customer env).

---

## 6. Folder Structure

```text
packages/
├── domain-workers/
│   └── src/
│       ├── worker.ts
│       ├── worker-id.ts
│       ├── lease.ts
│       └── heartbeat.ts
├── application-workers/
│   └── src/
│       ├── ports/
│       │   ├── worker-registry-port.ts
│       │   └── claim-port.ts
│       ├── commands/
│       │   ├── register-worker-handler.ts
│       │   ├── claim-jobs-handler.ts
│       │   ├── heartbeat-handler.ts
│       │   ├── complete-job-handler.ts
│       │   └── fail-job-handler.ts
│       └── policies/
│           └── concurrency-budget.ts
├── application-jobs/
│   └── src/policies/retry-policy-engine.ts    # authority
├── sdk/   # @jobinn/sdk worker manager (Phase 7 detail)
apps/
├── api/           # claim/complete HTTP
└── worker/        # platform: delivery dispatcher, sweepers
```

Customer app (outside monorepo or examples/):

```text
my-app/
  workers/
    index.ts      # jobs.worker({ concurrency, queues, handlers })
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  SDKWM[SDK WorkerManager]
  SDKWM --> Poller
  SDKWM --> SlotSem[SlotSemaphore]
  SDKWM --> Invoker[HandlerInvoker]
  SDKWM --> HB[HeartbeatSupervisor]
  SDKWM --> SH[ShutdownHook]

  API[Claim APIs] --> ClaimUC
  ClaimUC --> QPort[QueuePort]
  ClaimUC --> Budget[ConcurrencyBudget]
  FailUC[FailJob] --> RetryEng[RetryPolicyEngine]
  RetryEng --> QPort
```

---

## 8. Data Flow

### 8.1 Pull execute success

```mermaid
sequenceDiagram
  participant WM as WorkerManager
  participant API as Jobinn API
  participant Q as QueuePort
  participant H as Handler
  participant Jobs as Jobs UC

  WM->>API: POST /v1/jobs/claim
  API->>Q: lease
  Q-->>API: leased[]
  API-->>WM: jobs + tokens
  WM->>H: invoke
  H-->>WM: ok
  WM->>API: POST /v1/jobs/{id}/complete
  API->>Jobs: completeAttempt
  Jobs->>Q: ack
```

### 8.2 Fail → retry

```mermaid
sequenceDiagram
  participant WM
  participant API
  participant Jobs as RetryPolicyEngine
  participant Q as QueuePort

  WM->>API: fail(jobId, token, error)
  API->>Jobs: decide(attempt, error, policySnapshot)
  Jobs->>Q: nack(requeue, availableAt)
  Jobs-->>API: nextAttempt scheduled
```

### 8.3 HTTP delivery

```mermaid
sequenceDiagram
  participant Disp as Delivery Dispatcher
  participant Q as QueuePort
  participant Cust as Customer HTTPS

  Disp->>Q: lease(queue=http-delivery or job queue)
  Disp->>Cust: POST signed payload
  alt 2xx
    Disp->>Q: ack via Jobs complete
  else 5xx / timeout
    Disp->>Q: nack retry via Jobs
  end
```

---

## 9. Sequence Diagrams

### 9.1 Stale worker fencing

```mermaid
sequenceDiagram
  participant W1 as Worker stale
  participant W2 as Worker new
  participant API

  Note over W1: VT expired; job reclaimed
  W2->>API: claim → same job new token
  W1->>API: complete(old token)
  API-->>W1: 409 conflict LEASE_MISMATCH
  W2->>API: complete(new token)
  API-->>W2: 200
```

### 9.2 Poison to DLQ

```mermaid
sequenceDiagram
  participant WM
  participant Jobs
  participant Q

  WM->>Jobs: fail(non_retryable, attempt=max)
  Jobs->>Q: nack(deadLetter)
  Jobs-->>WM: terminal failed
```

---

## 10. Mermaid — Runtime processes

```mermaid
flowchart TB
  subgraph CustomerVPC["Customer"]
    CW1[Worker process]
    CW2[Worker process]
    Hook[HTTPS endpoint]
  end

  subgraph JobinnCloud["Jobinn"]
    API[API]
    PW[Platform worker]
    PG[(Postgres)]
    RD[(Redis)]
  end

  CW1 --> API
  CW2 --> API
  PW -->|HTTP delivery| Hook
  API --> PG
  API --> RD
  PW --> PG
  PW --> RD
```

---

## 11. Database (Logical Stores)

| Store | Engine | Contents |
|-------|--------|----------|
| `workers` | Postgres | workerId, project, version, lastHeartbeatAt, labels |
| `attempts` | Postgres (Jobs) | attempt lifecycle, workerId, errors |
| `leases` | Redis + PG snapshot | hot lease meta (P2-06) |
| Delivery destinations | Postgres | webhook URLs, secrets refs, queues |

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
export interface ClaimJobsCommand {
  scope: { organizationId: string; projectId: string };
  workerId: string;
  queues: string[];
  maxJobs: number;
  visibilityTimeoutSeconds?: number;
}

export interface CompleteJobCommand {
  scope: Scope;
  jobId: string;
  leaseToken: string;
  result?: unknown;
}

export interface FailJobCommand {
  scope: Scope;
  jobId: string;
  leaseToken: string;
  error: {
    type: string;
    message: string;
    retryable?: boolean;
    poison?: boolean;
    stack?: string; // truncated/redacted
  };
}

export interface RetryPolicyEngine {
  decide(input: {
    job: JobSnapshot;
    attempt: number;
    error: ClassifiedError;
  }): {
    disposition: "requeue" | "deadLetter" | "abandon";
    availableAt?: Date;
    reasonCode: string;
  };
}

/** SDK-side */
export interface WorkerManager {
  start(): Promise<void>;
  stop(opts?: { drainTimeoutMs?: number }): Promise<void>;
}
```

---

## 13. API Design

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/v1/workers/register` | Announce worker (optional if claim auto-registers) |
| `POST` | `/v1/workers/heartbeat` | Process-level liveness |
| `POST` | `/v1/jobs/claim` | Lease batch |
| `POST` | `/v1/jobs/{id}/heartbeat` | Extend VT |
| `POST` | `/v1/jobs/{id}/complete` | Ack success |
| `POST` | `/v1/jobs/{id}/fail` | Fail + retry engine |
| `GET` | `/v1/workers` | Dashboard list |

Auth: worker API keys preferred separate from enqueue keys (rotation blast radius).

---

## 14. Events

| Event | Notes |
|-------|-------|
| `jobinn.workers.worker.connected.v1` | Registry |
| `jobinn.workers.worker.disconnected.v1` | Missed process heartbeat |
| `jobinn.jobs.job.claimed.v1` | Obs |
| `jobinn.jobs.job.completed.v1` | |
| `jobinn.jobs.job.failed.v1` | Includes next disposition |
| `jobinn.queues.message.dead_lettered.v1` | Poison/terminal |

---

## 15. Security

| Topic | Control |
|-------|---------|
| Worker credentials | Hashed at rest; scoped project; least privilege claim/complete only |
| Lease tokens | High entropy; single flight |
| HTTP delivery | HMAC signature (Stripe-like); timestamp skew window; rotate secrets |
| Error payloads | Redact secrets; size cap stacks |
| SSRF (delivery) | Block link-local/metadata IPs; allowlist optional Ent |
| PC-07 | Tenant scope on every command |

---

## 16. Performance

- Long-poll claim (e.g. wait up to 25s) to reduce empty chatter — Growth; MVP short-poll OK.  
- Batch claim size small (1–10).  
- Heartbeat coalescing per process.  
- Delivery dispatcher concurrency limited; backoff per endpoint.  
- Avoid holding PG transactions during customer handler execution (never).

---

## 17. Testing

| Test | Assert |
|------|--------|
| Unit | Slot semaphore; shutdown state machine |
| Unit | RetryPolicyEngine matrix |
| Integration | Double complete with stale token → 409 |
| Integration | Kill worker; VT reclaim; second execution |
| Integration | HTTP delivery 500 → retry; 2xx → ack |
| Chaos | SIGTERM mid-handler → nack or complete, never drop |
| Multi-tenant | Worker key A cannot claim project B |

---

## 18. Future Expansion

- Managed runners + sandbox ADR.  
- Local `jobs dev` tunnel for delivery (CLI).  
- Streaming logs from workers.  
- Cooperative cancel API.  
- gRPC claim stream for high QPS.  
- Sidecar worker for polyglot.

---

## 19. Implementation Order

1. Claim/complete/fail APIs + lease token checks.  
2. RetryPolicyEngine in Jobs + QueuePort nack.  
3. Worker registry heartbeats.  
4. `@jobinn/sdk` WorkerManager pull loop.  
5. Graceful shutdown.  
6. HTTP delivery dispatcher (optional flag).  
7. Poison/DLQ UX.  
8. Managed runner spike (Growth).  

---

## 20. Review Checklist

- [x] ADR-WR-001 MVP pull + optional HTTP; managed later  
- [x] ADR-WR-002 VT + heartbeat model  
- [x] ADR-WR-003 no user code eval in Jobinn MVP  
- [x] ADR-WR-004 RetryPolicyEngine in Jobs application  
- [x] Concurrency layers defined  
- [x] Graceful shutdown nacks on timeout  
- [x] Poison → DLQ path via QueuePort  
- [x] Sandbox future notes present without blocking MVP  
- [x] APIs versioned under `/v1`  
- [x] PC-01/PC-07 cited  
- [x] Mermaid diagrams complete  
- [x] No application code  

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-WR-001 | Customer pull workers MVP + HTTP delivery option |
| ADR-WR-002 | Visibility timeout + heartbeats |
| ADR-WR-003 | Handlers run customer-side in MVP |
| ADR-WR-004 | Retry authority in Jobs `RetryPolicyEngine` |
| ADR-WR-005 | Prefer separate worker API keys |

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Workers execute enqueued jobs |
| Phase 0 MVP | Claim, heartbeat, complete/fail, retries, DLQ |
| P2-06 | Lease/ack/nack/VT |
| Phase 1 | Workers context; Partnership with Jobs |
| Roadmap T7 | Managed runners later |
