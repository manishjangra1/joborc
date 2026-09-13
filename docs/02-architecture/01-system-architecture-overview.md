# System Architecture Overview — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P2-01` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft complete — awaiting architecture review greens |
| **Owner** | Principal Software Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), Phase 0 **PC-01…PC-07**, Phase 1 (`JOBORC-P1-03` folders, `JOBORC-P1-04` architecture, `JOBORC-P1-09` API) |
| **Blocks** | Control/data plane depth docs; Phase 3 store modeling |
| **Quality bar** | Stripe multi-service clarity · Temporal execution rigor · Cloudflare edge · Vercel DX empathy |

---

## 1. Purpose

This document defines the **entire JobOrc system** at C4 Context and Container levels: who interacts with the platform, which runtime containers exist, how control plane and data plane separate, how the north-star path `await jobs.enqueue(...)` (PC-01) flows end-to-end through persist → schedule/dispatch → worker → retry → observe, how monorepo apps map to deployables, and which failure domains operators must reason about.

It is the **map** that later Phase 2 docs zoom into. Phase 3 must not invent a topology that contradicts this overview.

**Documentation-only:** interfaces and Mermaid are contracts. No application code.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SA-G1 | One C4 context diagram every stakeholder can share | Sales eng, backend, and SRE cite the same boxes |
| SA-G2 | Container list stable for MVP | `gateway`, `api`, `worker`, `dashboard`, stores named |
| SA-G3 | Control vs data plane split unambiguous | Route/event ownership table complete |
| SA-G4 | E2E lifecycle sequenced with failure modes | Enqueue ACK durability visible |
| SA-G5 | Deployable ↔ monorepo app mapping locked | pnpm+Turborepo apps own composition roots |
| SA-G6 | Failure domains named for blast-radius thinking | Incidents map to domains, not “the app” |

---

## 3. Scope

### 3.1 In scope

- C4 Context and Container (not Component code trees — those live in package docs)
- Control plane vs data plane responsibilities
- End-to-end job lifecycle across containers
- External systems (Stripe, IdP optional, object storage, observability backends)
- Deployable mapping to `apps/*`
- Failure domains, trust boundaries, scaling axes
- High-level store roles (not schemas)

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Deep Identity/Billing internals | P2-02 |
| Lease algorithms, DLQ policy depth | P2-03, P2-06, P2-08 |
| Bus ADR detail | P2-04 |
| Edge product selection depth | P2-05 |
| Physical schema | Phase 3 |
| Multi-region active-active | P2-15 (design); MVP single-region (PC-05 / MVP) |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| SA-R01 | System supports PC-01 enqueue via SDK over `/v1` REST | P0 |
| SA-R02 | Accepted enqueue is durably persisted before ACK (≥99.9% product claim) | P0 |
| SA-R03 | Worker can claim, heartbeat, complete, fail with at-least-once semantics | P0 |
| SA-R04 | Retry + terminal failed/DLQ states are first-class | P0 |
| SA-R05 | Dashboard observes job lifecycle without writing job aggregates directly | P0 |
| SA-R06 | Control plane configures data plane via ports/events — not shared tables | P0 |
| SA-R07 | All public HTTP is OpenAPI-described `/v1` with `JOBORC-*` errors | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| SA-NFR01 | Stateless API/worker processes | Horizontal scale |
| SA-NFR02 | Cloud-native single region MVP | One primary region |
| SA-NFR03 | Observability | OTel traces/metrics/logs correlation |
| SA-NFR04 | Tenant isolation | PC-07 on every tenant-owned path |
| SA-NFR05 | Replaceable adapters | DI ports for Postgres, Redis, Stripe, bus |

---

## 5. Architecture

### 5.1 C4 Context

```mermaid
C4Context
  title JobOrc — System Context
  Person(developer, "Developer", "Integrates SDK: await jobs.enqueue(...)")
  Person(admin, "Org Admin", "Manages org, projects, API keys, billing")
  Person(sre, "JobOrc SRE", "Operates platform reliability")

  System(joborc, "JobOrc Platform", "Easiest background job platform")

  System_Ext(stripe, "Stripe", "Subscriptions, invoices, webhooks")
  System_Ext(email, "Email Provider", "Magic links, alerts")
  System_Ext(otel_backend, "OTel Backend", "Traces, metrics, logs")
  System_Ext(objstore, "Object Storage", "Optional large payloads")
  System_Ext(idp, "External IdP", "OAuth / future SSO")

  Rel(developer, joborc, "HTTPS /v1 + SDK")
  Rel(admin, joborc, "HTTPS Dashboard")
  Rel(sre, joborc, "Ops APIs, metrics, runbooks")
  Rel(joborc, stripe, "Billing webhooks & API")
  Rel(joborc, email, "Transactional email")
  Rel(joborc, otel_backend, "Export telemetry")
  Rel(joborc, objstore, "Payload refs")
  Rel(joborc, idp, "Federated auth (later)")
```

### 5.2 C4 Containers

```mermaid
C4Container
  title JobOrc — Containers (MVP)
  Person(developer, "Developer")
  Person(admin, "Org Admin")

  System_Boundary(joborc, "JobOrc") {
    Container(edge, "API Gateway / Edge", "Cloud LB + WAF + thin gateway", "TLS, auth hint, rate limit, route")
    Container(api, "API Service", "Node/TS apps/api", "Control + data plane HTTP composition")
    Container(worker, "Worker Fleet", "Node/TS apps/worker", "Claim, execute, outbox relay, scheduler tick")
    Container(dash, "Dashboard", "React apps/dashboard", "Admin & observe UI")
    ContainerDb(pg, "Postgres", "OLTP", "Control + jobs durability + outbox")
    ContainerDb(redis, "Redis", "Hot path", "Leases, queue signals, rate counters")
    Container(cli, "CLI", "apps/cli", "Dev tooling over /v1")
  }

  System_Ext(stripe, "Stripe")
  System_Ext(otel, "OTel Backend")

  Rel(developer, edge, "HTTPS /v1")
  Rel(admin, dash, "HTTPS")
  Rel(dash, edge, "Browser / BFF calls /v1")
  Rel(cli, edge, "HTTPS /v1")
  Rel(edge, api, "mTLS or private HTTP")
  Rel(api, pg, "SQL")
  Rel(api, redis, "Queue/lease/rate")
  Rel(worker, pg, "SQL")
  Rel(worker, redis, "Claim/lease")
  Rel(api, stripe, "HTTPS")
  Rel(api, otel, "OTLP")
  Rel(worker, otel, "OTLP")
```

### 5.3 Control plane vs data plane

| Dimension | Control plane | Data plane |
|-----------|---------------|------------|
| **Mission** | Who may use JobOrc and under what entitlements | Accept, store, dispatch, execute, retry jobs |
| **Primary users** | Humans (dashboard), billing webhooks | Machines (SDK, workers) |
| **Latency sensitivity** | Human-scale OK | Enqueue & claim are hot |
| **Consistency** | Strong on identity/keys | Strong on job durability; eventual on projections |
| **Scale axis** | Orgs, keys, seats | Jobs/sec, workers, queues |
| **Failure preference** | Fail closed on authz | Fail closed on validation; degrade with backpressure on overload |
| **Contexts** | Identity, Billing, Project config, Feature flags | Jobs, Queues, Workers, Schedules (thin), Observability product views |

**Decision — Modular dual-plane inside few deployables (not microservices per context day 1)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Microservice per bounded context | Isolation | Distributed monolith; slow MVP | Reject |
| B. Single ball-of-mud process | Fast | Boundary rot; no scale split | Reject |
| C. Two primary runtimes (`api`, `worker`) hosting modular packages; logical planes | Speed + clear mental model + scale split | Discipline required (ESLint boundaries) | **Select** |
| D. Serverless-only functions as architecture | Scale story | Aggregates/outbox awkward | Reject as primary |

**Rationale:** Matches `JOBORC-P1-04` modular monolith deployables; Phase 2 may later split API hosts by plane without rewriting domain packages.

### 5.4 End-to-end mental model

```text
Developer → SDK → Gateway → API (authz + entitlements + EnqueueJob)
  → Postgres TX (Job + Outbox + Idempotency)
  → ACK jobId
  → Outbox relay / Redis signal → Worker claim (lease)
  → Execute handler → Complete/Fail
  → Retry engine or DLQ
  → Observability + Dashboard queries
```

---

## 6. Folder Structure (deployable mapping)

Inherited from `JOBORC-P1-03`; Phase 2 assigns **runtime roles**:

```text
apps/
  api/                 # HTTP composition root — control + data plane adapters
    src/
      main.ts          # DI composition
      control/         # Identity, billing, projects routes (thin adapters)
      data/            # Jobs, queues, workers HTTP adapters
      gateway-hooks/   # Optional in-process middleware shared with edge contract
  worker/
    src/
      main.ts
      runners/          # Execution loop
      relays/           # Outbox publisher
      ticks/            # Scheduler tick (optional role)
  dashboard/           # SPA; calls /v1 (BFF optional later)
  cli/                 # Thin /v1 client
packages/
  domain-{identity,billing,jobs,queues,workers,observability,...}/
  application-*/
  infra-*-{postgres,redis,stripe,otel}/
  contracts-*/
  sdk/                 # PC-01 surface
```

**Rule:** Controllers in `apps/api` contain **zero business logic** (`JOBORC-P1-01` / MASTER_PROMPT).

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  subgraph Edge["Edge / Gateway"]
    TLS[TLS Termination]
    WAF[WAF / Bot]
    RL[Edge Rate Limit]
    ROUTE[Route by path]
  end

  subgraph API["apps/api"]
    AUTH[AuthN Middleware]
    VAL[Fail-closed Validation]
    CP[Control Use Cases]
    DP[Data Use Cases]
  end

  subgraph Worker["apps/worker"]
    CLAIM[Claim / Lease]
    EXEC[Execute]
    RELAY[Outbox Relay]
    TICK[Scheduler Tick]
  end

  subgraph Stores["Stores"]
    PG[(Postgres)]
    RD[(Redis)]
  end

  TLS --> WAF --> RL --> ROUTE --> AUTH --> VAL
  VAL --> CP
  VAL --> DP
  CP --> PG
  DP --> PG
  DP --> RD
  CLAIM --> RD
  CLAIM --> PG
  EXEC --> PG
  RELAY --> PG
  RELAY --> RD
```

| Layer | Components | Notes |
|-------|------------|-------|
| Edge | TLS, WAF, coarse RL, request ID | P2-05 |
| Interface adapters | HTTP controllers, worker runners | No domain logic |
| Application | Command/query handlers | Selective CQRS |
| Domain | Aggregates per context | DDD |
| Infrastructure | Postgres/Redis/Stripe/OTel adapters | DI-replaceable |

---

## 8. Data Flow

### 8.1 Plane-separated data ownership

```mermaid
flowchart LR
  subgraph ControlStore["Control OLTP (logical)"]
    Org[Organizations]
    Proj[Projects]
    Keys[API Keys]
    Ent[Entitlements]
  end

  subgraph DataStore["Jobs OLTP (logical)"]
    Jobs[Jobs]
    Attempts[Attempts]
    Outbox[Outbox]
    Idem[Idempotency]
  end

  subgraph Hot["Redis Hot Path"]
    Lease[Leases]
    QSig[Queue Signals]
    RL[Rate Counters]
  end

  Ent -.ports/events.-> Jobs
  Keys -.auth principal.-> Jobs
  Jobs --> Outbox
  Outbox --> QSig
  QSig --> Lease
```

**Invariant:** No foreign-key joins from Jobs tables into Billing tables inside the same transaction. Entitlement checks use a **port** (sync read of projected entitlement or cached token claims).

---

## 9. Sequence Diagrams

### 9.1 Enqueue → persist → ACK (happy path)

```mermaid
sequenceDiagram
  participant Dev as Developer SDK
  participant GW as Gateway
  participant API as apps/api
  participant Id as Identity UC
  participant Bill as Billing Port
  participant EJ as EnqueueJobHandler
  participant PG as Postgres
  participant OB as Outbox

  Dev->>GW: POST /v1/projects/{id}/jobs<br/>Bearer + Idempotency-Key
  GW->>API: forward + X-Request-Id
  API->>Id: authenticate API key → principal
  Id-->>API: org/project scopes
  API->>EJ: EnqueueJobCommand
  EJ->>Bill: assertEntitlement(enqueue)
  Bill-->>EJ: allow + quota token
  EJ->>PG: BEGIN
  EJ->>PG: upsert idempotency / insert Job
  EJ->>OB: insert integration event same TX
  EJ->>PG: COMMIT
  EJ-->>API: jobId
  API-->>Dev: 201 Job
  Note over Dev,OB: Persist-before-ACK; dispatch is async
```

### 9.2 Dispatch → worker → complete / retry

```mermaid
sequenceDiagram
  participant Rel as Outbox Relay
  participant RD as Redis
  participant W as Worker
  participant PG as Postgres
  participant RE as Retry Engine

  Rel->>PG: claim outbox batch
  Rel->>RD: signal queue / enqueue ready set
  Rel->>PG: mark published
  W->>RD: claim next job lease (visibility)
  W->>PG: mark running + attempt
  W->>W: execute handler
  alt success
    W->>PG: complete job
    W->>RD: release / ack
  else failure retryable
    W->>RE: compute next_run_at
    RE->>PG: schedule retry status
    RE->>RD: delayed signal
  else terminal
    W->>PG: failed / DLQ state
  end
```

### 9.3 Observe (dashboard)

```mermaid
sequenceDiagram
  participant UI as Dashboard
  participant GW as Gateway
  participant API as Query Handlers
  participant PG as Postgres Read

  UI->>GW: GET /v1/projects/{id}/jobs?cursor=
  GW->>API: session/JWT auth
  API->>PG: query model (CQRS read)
  API-->>UI: collection + next_cursor
```

---

## 10. Mermaid Diagrams (additional)

### 10.1 Trust boundaries

```mermaid
flowchart TB
  subgraph Public["Public Internet"]
    Dev[SDK / CLI]
    Browser[Dashboard Browser]
  end

  subgraph EdgeZone["Edge Trust Zone"]
    GW[Gateway]
  end

  subgraph Private["Private Service Network"]
    API[api]
    WRK[worker]
  end

  subgraph DataZone["Data Trust Zone"]
    PG[(Postgres)]
    RD[(Redis)]
  end

  Dev --> GW
  Browser --> GW
  GW --> API
  API --> PG
  API --> RD
  WRK --> PG
  WRK --> RD
```

### 10.2 Scaling axes

```mermaid
flowchart LR
  Enq[Enqueue RPS] --> API_H[Scale api replicas]
  Claim[Claim RPS] --> WRK_H[Scale worker replicas]
  Dash[Dashboard QPS] --> API_R[Read replicas / CQRS]
  Keys[Auth QPS] --> Cache[Key verification cache]
```

---

## 11. Database (high-level stores)

| Store | Role | Consistency | MVP tech | Replaceability |
|-------|------|-------------|----------|----------------|
| Postgres | System of record for control + jobs + outbox | Strong TX | Managed Postgres (e.g. RDS/Cloud SQL/Neon-class) | `JobRepository`, `OrgRepository` ports |
| Redis | Leases, queue readiness, rate counters | EPHEMERAL + rebuilt from PG if needed | Managed Redis | `QueuePort`, `LeasePort` |
| Object storage | Optional large payload blobs | Durable object | S3-compatible | `PayloadStore` port |
| OTel backend | Telemetry | Best-effort | Vendor OTLP | Exporter config |

**Phase 3 owns** schemas, indexes, partitioning, RLS/tenancy columns. This doc forbids inventing table lists beyond role names.

**Disaster rule:** Redis loss must not lose **accepted** jobs (Postgres is SoR). Redis loss may delay dispatch until rebuild/replay from outbox/job ready set.

---

## 12. Interfaces

### 12.1 External

| Interface | Protocol | Auth |
|-----------|----------|------|
| Public REST `/v1` | HTTPS JSON | Bearer API key or session |
| Stripe webhooks | HTTPS | Signature verification |
| OTLP export | gRPC/HTTP | Vendor creds |
| Email provider | HTTPS | API key |

### 12.2 Internal ports (pseudocode contracts)

```ts
// contracts — not implementation
interface EnqueueJobPort {
  execute(cmd: EnqueueJobCommand): Promise<JobHandle>;
}

interface LeasePort {
  claim(queue: QueueRef, opts: ClaimOpts): Promise<Lease | null>;
  heartbeat(leaseId: LeaseId): Promise<void>;
  release(leaseId: LeaseId, outcome: LeaseOutcome): Promise<void>;
}

interface EntitlementPort {
  assert(action: 'enqueue' | 'worker.run', principal: Principal): Promise<EntitlementDecision>;
}

interface OutboxRelayPort {
  publishBatch(limit: number): Promise<number>;
}
```

---

## 13. API Design (boundary)

| Family | Plane | Examples | Notes |
|--------|-------|----------|-------|
| Identity / keys / orgs | Control | `/v1/orgs`, `/v1/projects/{id}/api-keys` | Session + RBAC |
| Billing hooks | Control | internal webhook routes | Not public SDK |
| Jobs | Data | `POST/GET /v1/projects/{id}/jobs` | Idempotency-Key on create |
| Queues | Data | `/v1/projects/{id}/queues` | Config + stats |
| Workers protocol | Data | claim/heartbeat/complete | May be same host different route group |
| Metrics lite | Obs | dashboard aggregates | Query side |

Versioning, cursor pagination, Problem+JSON, OpenAPI SoT: **`JOBORC-P1-09`**. Gateway must not invent a second contract.

---

## 14. Events

| Event | When | Consumers |
|-------|------|-----------|
| `joborc.jobs.job.enqueued.v1` | After durable enqueue | Dispatch signal, metrics, billing usage |
| `joborc.jobs.job.completed.v1` | Success | Metrics, usage |
| `joborc.jobs.job.failed.v1` | Terminal fail | Alerts, DLQ UI |
| `joborc.jobs.job.retry_scheduled.v1` | Retry | Scheduler/delay path |
| `joborc.identity.api_key.revoked.v1` | Key revoke | Auth cache invalidation |
| `joborc.billing.entitlements.changed.v1` | Plan change | Entitlement cache |

Publication: **transactional outbox** for critical facts (`JOBORC-P1-04`).

---

## 15. Security

| Control | Implementation stance |
|---------|----------------------|
| Tenant isolation | Every query/command carries `organizationId`/`projectId`; PC-07 |
| AuthN | API keys for machines; session/JWT for dashboard |
| AuthZ | RBAC skeleton (Owner/Member MVP) in control plane |
| Secrets | KMS-backed secrets manager; never in repo |
| Payload safety | Size limits; content-type allowlists; PII redaction in logs/OTel |
| Supply chain | Locked deps via pnpm; CI audit later Phase 8 |

Fail closed on validation and authz. Prefer degrade (429/503 + Retry-After) over silent drop on overload.

---

## 16. Performance

| Path | MVP target (order-of-magnitude) | Notes |
|------|----------------------------------|-------|
| Enqueue p50 | tens of ms in-region | Dominated by Postgres TX + auth |
| Enqueue p99 | low hundreds ms | Tail from lock/idempotency |
| Claim loop | low ms Redis + occasional PG | Hot path away from dashboard queries |
| Dashboard list | <300ms p95 interactive | CQRS / indexes Phase 3 |

**Decision — Split hot path (Redis) from SoR (Postgres)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Postgres-only queues | Simple ops | Claim contention under load | Reject as sole hot path |
| B. Redis-only durability | Fast | Risk losing accepted jobs | Reject |
| C. Postgres SoR + Redis lease/signal | Durable + fast claim | Dual system complexity | **Select** |
| D. Kafka as queue day 1 | Scale narrative | Ops/cost heavy for MVP | Defer |

---

## 17. Testing

| Level | What |
|-------|------|
| Architecture review | This checklist |
| Domain unit | Job state machine without Docker |
| Application | Enqueue idempotency, entitlement deny |
| Integration | Postgres TX + outbox; Redis lease |
| Contract | OpenAPI for `/v1` jobs |
| E2E staging | PC-01 journey: enqueue → worker → dashboard |

Chaos: kill worker mid-lease → visibility timeout reclaim; kill API mid-TX → no ACK without durable row.

---

## 18. Future Expansion

| Expansion | Architecture hook |
|-----------|-------------------|
| Separate `control-api` / `data-api` hosts | Same packages; split composition roots |
| Workflows | New context; still enqueue steps via Jobs (PC-01) |
| Multi-region | P2-15; avoid global Redis assumption |
| Bring-your-own worker in VPC | Agent mode later; protocol stable |
| Kafka/NATS | Swap bus adapter; keep outbox |

---

## 19. Implementation Order

1. Freeze this overview + plane split.
2. Detail control plane (P2-02) and data plane (P2-03).
3. Lock communication ADR (P2-04) and gateway ADR (P2-05).
4. Phase 3 models stores per roles here.
5. Phase 4 implements adapters against ports.
6. Do not implement code until documentation gates pass.

---

## 20. Failure Domains

| Domain | Includes | Blast radius if down | Mitigation |
|--------|----------|----------------------|------------|
| Edge | Gateway, DNS, certs | All external traffic | Multi-AZ LB; status page |
| Control API | Auth, keys, billing webhooks | New sessions/keys; enqueue auth may fail | Cache key verify short TTL carefully |
| Data API | Enqueue/query HTTP | Enqueue/query unavailable | Scale replicas; shed load |
| Worker fleet | Execution | Backlog grows; no loss of accepted jobs | Autoscale; pause noncritical queues |
| Postgres | SoR | Hard outage | HA primary/standby; backups |
| Redis | Hot path | Delayed dispatch; rebuild from PG | Redis HA; replay |
| Stripe | Billing | Entitlement lag | Fail-open vs closed policy per tier — **MVP fail-closed on hard quota** |
| OTel backend | Telemetry | Blind ops | Local buffer; never block enqueue on export |

---

## 21. Review Checklist

- [x] C4 Context diagram complete and accurate
- [x] C4 Container diagram maps to monorepo apps
- [x] Control vs data plane table unambiguous
- [x] Modular dual-plane decision recorded with alternatives
- [x] E2E enqueue → worker → observe sequences present
- [x] Folder structure maps deployables
- [x] Component hierarchy shows Clean Architecture layers
- [x] Data ownership forbids cross-context shared writes
- [x] Store roles listed without physical schema
- [x] Interfaces/ports sketched for DI
- [x] API families assigned to planes
- [x] Events list includes outbox-worthy facts
- [x] Security cites PC-07 and fail-closed
- [x] Performance ADR for Postgres+Redis recorded
- [x] Testing levels include lease timeout chaos
- [x] Failure domains named with mitigations
- [x] Future expansion preserves PC-01/PC-05
- [x] Implementation order blocks code until gates
- [x] Citations to Phase 0/1 present
- [x] Parent can green checklist items independently

---

## 22. Deep Dive — Why Temporal/Stripe-class separation matters

Stripe separates **money movement** concerns from **dashboard UX** even when early deployables were coarser. Temporal separates **control** (workflows visibility) from **task queues/workers**. JobOrc’s analog:

- **Control plane** answers: Is this principal allowed? What plan? Which project config?
- **Data plane** answers: Is this job durable? Who leases it? When does it retry?

Collapsing them into one “god service” without package boundaries creates the classic failure mode: a billing migration locks tables that stall enqueue, destroying PC-01 trust. Logical planes + ESLint boundaries (`JOBORC-P1-05`) are the MVP-compatible form of that separation.

### 22.1 Deployable count decision detail

| Deployable | Why exists in MVP | Can merge? |
|------------|-------------------|------------|
| Gateway/edge | TLS, WAF, global RL | Not into app (wrong trust zone) |
| `apps/api` | Synchronous customer HTTP | Could split later by plane |
| `apps/worker` | Different scale/CPU profile | Keep separate from day 1 |
| `apps/dashboard` | Browser asset + UX | Separate |
| `apps/cli` | Local DX | Separate package/app |

**Decision — Worker separate from API day 1**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Same process API+worker | Fewer deployables | Noisy neighbor; scale coupled | Reject |
| B. Separate worker deployable | Independent HPA; blast isolation | Two pipelines | **Select** |
| C. Customer-hosted workers only | Less JobOrc compute | Breaks “easiest” MVP hosting story | Reject as sole mode |

### 22.2 At-least-once and PC-01 honesty

Public docs and SDK must not claim exactly-once execution (MVP WON'T). Architecture therefore:

1. Persist job before ACK.
2. Deliver to workers at-least-once.
3. Encourage idempotent handlers; support `Idempotency-Key` on enqueue.
4. Surface attempt history in dashboard (trust).

This matches Trigger/Inngest-class honesty with Stripe-class API discipline.

### 22.3 Observability as a plane adjunct

Observability is not a third customer-facing plane in MVP; it is a **cross-cutting export** plus a thin productized query surface for dashboard. Raw customer log platforms are out of scope (MVP). OTel is mandatory internally so SRE can prove enqueue latency and worker saturation — evidence for PC-06 later.

### 22.4 Configuration & feature flags

All limits (payload size, RPS, max attempts default) are configuration-driven. Feature flags live in control plane and are consumed by data plane via port (`FeatureFlagPort`) — never hardcoded booleans in domain packages.

### 22.5 Compliance posture (architecture-ready)

MVP is not SOC2 report delivery, but architecture avoids choices that block it: audit-friendly outbox, secret managers, tenant predicates, structured logs with redaction. Dedicated compliance pack is Phase 10–11.

---

## 23. Appendix — Route ownership matrix (seed)

| Method + path pattern | Plane | App |
|-----------------------|-------|-----|
| `POST /v1/projects/{project_id}/jobs` | Data | api |
| `GET /v1/projects/{project_id}/jobs` | Data (query) | api |
| `POST /v1/projects/{project_id}/api-keys` | Control | api |
| `GET /v1/orgs/{org_id}` | Control | api |
| Worker claim routes | Data | api or worker-local protocol |
| Stripe webhook | Control | api |
| Dashboard static | N/A | dashboard CDN |

Exact OpenAPI freeze: Phase 4.

---



---

## 24. Capacity Planning Sketch (order-of-magnitude)

Not contractual SLOs — planning envelopes for Phase 8:

| Dimension | Early beta | Notes |
|-----------|------------|-------|
| Enqueue RPS sustained | tens–low hundreds | Scale api+PG |
| Active workers | tens–low hundreds | Separate HPA |
| Job payload p50 | <32 KiB | Inline |
| Retention | days–weeks | Product tiers |

Horizontal scale first; vertical only for PG primary until read replicas.

---

## 25. Environment Topology

| Env | Purpose |
|-----|---------|
| `local` | docker compose PG+Redis |
| `ci` | ephemeral |
| `staging` | prod-like single region |
| `prod` | single region MVP |

Config via env/feature flags — no hardcoded URLs (`JOBORC-P1-01`).

---

## 26. Dependency Direction Across Planes

```mermaid
flowchart TB
  Edge --> API
  API --> ControlPkgs
  API --> DataPkgs
  Worker --> DataPkgs
  DataPkgs -->|ports only| ControlContracts
  ControlPkgs -->|events| DataConsumers
```

Data packages depend on **control contract ports**, never infra-billing.

---

## 27. Extended Review Checklist

- [x] Capacity sketch not mistaken for customer SLO
- [x] Env topology agreed
- [x] Cross-plane dependency diagram approved
- [x] Staging required before prod beta

**End of JOBORC-P2-01**
