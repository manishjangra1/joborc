# Architecture Rules — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P1-04` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft complete |
| **Owner** | Principal Software Architect / Staff Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`02-naming-conventions.md`](./02-naming-conventions.md), [`03-folder-structures.md`](./03-folder-structures.md), Phase 0 **PC-01, PC-02, PC-05, PC-07** |
| **Blocks** | Phase 2 system architecture; Phase 3 modeling; Phase 4 services |

---

## 1. Purpose

This document defines **binding architecture rules** for JobOrc: Clean Architecture layers, DDD bounded contexts, when to use CQRS, event-driven rules, transactional outbox, aggregate boundaries, domain vs integration events, anti-corruption layers, and domain model versioning.

It translates Phase 0 product truth — especially **PC-01** `await jobs.enqueue(...)` and **PC-02** capability pillars — into engineering law so Phase 2 does not invent a competing ontology.

Quality bar: Stripe-like domain clarity, GitHub-like service boundaries, Supabase-like modularity, Vercel-like DX empathy at the edge.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| AR-G1 | Every feature maps to a bounded context | No orphan “utils domain” |
| AR-G2 | Layers enforce SOLID & testability | Domain unit-tested without Docker |
| AR-G3 | Events & outbox prevent dual-write bugs | No fire-and-forget cross-context writes |
| AR-G4 | CQRS used where read/write asymmetry warrants | Not cargo-culted everywhere |
| AR-G5 | Context map stable for Phase 2 topology | Mermaid map approved |

---

## 3. Scope

### 3.1 In scope

Clean Architecture; DDD contexts for Jobs, Queues, Workers, Schedules, Workflows, Identity, Billing, Observability; CQRS; EDA; Outbox; aggregates; domain vs integration events; ACLs; model versioning.

### 3.2 Out of scope

- Concrete service count / k8s topology (Phase 2)  
- Physical schema (Phase 3)  
- Exact broker product (Phase 2/4) — ports only here  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| AR-R01 | Domain independent of frameworks, UI, DB, brokers | P0 |
| AR-R02 | Dependencies point inward (see `05`) | P0 |
| AR-R03 | Aggregates enforce invariants transactionally | P0 |
| AR-R04 | Cross-context collaboration via application orchestration or integration events — not shared DB tables | P0 |
| AR-R05 | Critical state + event publication uses Outbox (or equivalent atomic pattern) | P0 |
| AR-R06 | Tenant isolation invariants in Identity + every tenant-owned aggregate | P0 (PC-07) |
| AR-R07 | Public DX remains enqueue-centric (PC-01) even as workflows deepen | P0 |
| AR-R08 | Domain model versions compatible with stored jobs/workflows | P0 |

---

## 5. Architecture (Clean Architecture for JobOrc)

```mermaid
flowchart TB
  subgraph Interface["Interface Adapters"]
    HTTP[HTTP Controllers]
    SDKAptr[SDK / CLI adapters]
    WAdapt[Worker runners]
    UI[Dashboard via API]
  end

  subgraph App["Application / Use Cases"]
    CMD[Command handlers]
    QRY[Query handlers]
    POL[Policies: retry, idempotency, entitlements checks via ports]
  end

  subgraph Dom["Enterprise Business Rules — Domain"]
    AGG[Aggregates]
    VO[Value Objects]
    DE[Domain Events]
    DS[Domain Services]
  end

  subgraph Infra["Infrastructure"]
    PG[(Postgres)]
    BR[(Broker)]
    OTEL[OTEL]
    STRIPE[Stripe]
  end

  HTTP --> CMD
  SDKAptr --> CMD
  WAdapt --> CMD
  CMD --> AGG
  QRY --> PORTS[Read ports]
  CMD --> PORTS2[Write ports]
  PORTS2 --> Infra
  PORTS --> Infra
```

### 5.1 Layer rules

| Layer | Responsibility | May know |
|-------|----------------|----------|
| Domain | Invariants, ubiquitous language | Nothing outward |
| Application | Use-case orchestration, transactions, ports | Domain |
| Interface adapters | Transport mapping | Application DTOs/commands |
| Infrastructure | Technical implementation of ports | Application ports + domain types as needed |

### 5.2 Decision: Clean Architecture + modular monolith deployables first

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Microservices day 1 per context | Isolation | Distributed monolith risk; slow MVP | Reject |
| B. Classic layered monolith without packages | Fast | Boundary rot | Reject |
| C. Modular packages (contexts) in few deployables (`api`, `worker`) | Speed + boundaries | Requires discipline | **Select** |
| D. Serverless-only functions as architecture | Scale story | Hard aggregates/outbox | Reject as primary |

Phase 2 may split workers/API further; **package boundaries remain**.

---

## 6. Folder Structure

Per-context packages as in `03-folder-structures.md`. Architecture rule: **one bounded context ↛ one database forever**, but **one context ↛ leak tables into another context’s writes**.

---

## 7. Component Hierarchy (DDD building blocks)

```mermaid
flowchart TB
  BC[Bounded Context]
  BC --> AGG[Aggregate Root]
  AGG --> ENT[Entities]
  AGG --> VO[Value Objects]
  BC --> DomSvc[Domain Services]
  BC --> DomEvt[Domain Events]
  BC --> Repo[Repository Ports]
  AppSvc[Application Handlers] --> AGG
  AppSvc --> Repo
```

| Block | JobOrc example | Rule |
|-------|----------------|------|
| Aggregate | `Job` | Commands mutate one aggregate per transaction preferred |
| Entity | `Attempt` inside Job | Identity local to aggregate |
| VO | `JobType`, `PayloadRef`, `RetryPolicy` | Equality by value; immutable |
| Domain service | Cross-entity policy inside context | Rare; prefer aggregate methods |
| Repository | `JobRepository` | Aggregate-oriented, not table-oriented |
| Factory | `Job.enqueue(...)` | Enforces creation invariants |

---

## 8. Bounded Contexts (JobOrc)

Aligned to PC-02 pillars and naming `02`:

| Context | Core responsibility | Key aggregates / concepts | MVP priority |
|---------|---------------------|---------------------------|--------------|
| **Jobs** | Durable job lifecycle | Job, Attempt, Payload metadata | P0 |
| **Queues** | Topology, concurrency, priority | QueueDefinition, Fairness policy | P0 |
| **Workers** | Execution fleet | Worker, Lease, Heartbeat | P0 |
| **Schedules** | Time triggers → jobs | Schedule, ScheduleRun | P1 (MVP basic per Phase 0) |
| **Workflows** | Multi-step durable execution | WorkflowDefinition, WorkflowRun, Step | Later deepen |
| **Identity** | Orgs, projects, keys, RBAC | Organization, Project, ApiKey, Role | P0 |
| **Billing** | Plans, usage, entitlements | Customer, Subscription, UsageRecord | P0 thin |
| **Observability** | Productized telemetry contracts | Ingestion views, alert hooks (not raw OTEL server) | P0 thin |

### 8.1 Decision: Queues and Jobs as separate contexts

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Merge Jobs+Queues | Fewer packages | Queue policies clutter job aggregate | Reject |
| B. Separate contexts | Clear ownership; scale policies independently | Cross-context enqueue needs orchestration | **Select** |
| C. Queues as infra-only | Simple | Loses product language for priority/fairness | Reject |

**Enqueue flow:** Identity authorizes → Billing entitlements (port) → Jobs creates Job → Queues provides routing attributes → Workers claim later.

---

## 9. Context Map (Mermaid)

```mermaid
flowchart LR
  Identity((Identity))
  Billing((Billing))
  Jobs((Jobs))
  Queues((Queues))
  Workers((Workers))
  Schedules((Schedules))
  Workflows((Workflows))
  Obs((Observability))

  Identity -->|Customer/Supplier authn context| Jobs
  Identity -->|Customer/Supplier| Queues
  Identity -->|Customer/Supplier| Workers
  Billing -->|OHS entitlements| Jobs
  Jobs -->|OHS job facts| Obs
  Queues -->|Partnership routing| Jobs
  Workers -->|Partnership leases| Jobs
  Schedules -->|ACL creates jobs via app| Jobs
  Workflows -->|ACL steps enqueue/manage jobs| Jobs
  Workers -->|telemetry| Obs
  Billing -->|usage events ACL| Obs
```

### 9.1 Relationship legend (DDD)

| Pattern | Meaning in JobOrc |
|---------|-------------------|
| Customer/Supplier | Upstream Identity supplies tenant principal; downstream must not invent users |
| OHS (Open Host Service) | Jobs publishes well-documented integration events |
| Partnership | Jobs ↔ Queues ↔ Workers closely aligned; shared contracts packages OK |
| ACL | Schedules/Workflows/Billing adapters translate foreign models into Jobs commands |

---

## 10. Data Flow — Enqueue (happy path)

```mermaid
sequenceDiagram
  participant Dev as Developer SDK
  participant API as API Adapter
  participant Auth as Identity
  participant Bill as Billing Port
  participant EJ as EnqueueJobHandler
  participant Job as Job Aggregate
  participant Q as Queue Port
  participant OB as Outbox
  participant DB as Postgres

  Dev->>API: await jobs.enqueue(type, payload, opts)
  API->>Auth: resolve principal / tenant
  API->>EJ: EnqueueJobCommand
  EJ->>Bill: assert entitlement
  EJ->>Q: resolve queue routing
  EJ->>Job: Job.enqueue(...)
  Job-->>EJ: Job + JobEnqueued
  EJ->>DB: transaction
  EJ->>OB: write integration event same TX
  EJ-->>API: jobId
  API-->>Dev: handle
```

---

## 11. CQRS Rules

### 11.1 When CQRS is useful

| Situation | Guidance |
|-----------|----------|
| Write model rich (Job invariants) but reads need denormalized lists/dashboard | **Use** separate query models / read ports |
| Simple get-by-id after write | Same store OK; dedicated query handler still fine |
| Cross-context dashboards | Read models via projections from events |
| Ultra-low latency worker claim path | Specialized read/write stores OK behind ports |

### 11.2 Decision: CQRS **selectively**, not globally

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Full CQRS + ES everywhere | Audit nirvana | Cost/complexity kills MVP | Reject |
| B. CRUD services only | Fast | Dashboard & worker contention; anemic domain | Reject |
| C. Commands + queries separate; single DB early; projections later | Pragmatic | Dual models eventual | **Select** |

**Rule:** Command handlers never return fat dashboard DTOs. Query handlers never mutate aggregates.

---

## 12. Event-Driven Architecture (EDA) Rules

| Rule | Detail |
|------|--------|
| Prefer events for **facts that other contexts must react to** | e.g. `JobFailed`, `UsageRecorded` |
| Prefer commands for **in-context user intent** | `EnqueueJob` |
| At-least-once delivery assumed | Consumers idempotent |
| Ordering not global | Per aggregate stream / partition key `jobId` or `organizationId` |
| No shared mutable tables across contexts | |
| Chatty sync RPC chains discouraged across contexts | Use async where latency allows |

### 12.1 Domain Events vs Integration Events

| Aspect | Domain Event | Integration Event |
|--------|--------------|-------------------|
| Audience | Same context internals | Other contexts / external |
| Shape | Ubiquitous language, rich | Stable, versioned, minimal |
| Storage | Raised in aggregate; may not persist forever | Outbox / bus durable |
| Naming | `JobEnqueued` class | `joborc.jobs.job.enqueued.v1` |
| Coupling | Can evolve with aggregate | Requires compatibility policy |

**Mapping:** Application layer translates domain → integration inside the transaction+outbox write.

---

## 13. Outbox Pattern

### 13.1 Why mandatory for critical paths

Dual-write (DB then `broker.publish`) fails when process crashes between operations — catastrophic for billing usage and job dispatch signals.

### 13.2 Decision: Transactional Outbox for Jobs + Billing critical events

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Dual write ignore risk | Simple | Lost events | Reject |
| B. Listen-to-table CDC only | No app outbox | Ops heavy early | Defer |
| C. App transactional outbox table | Reliable; fits modular monolith | Poller/relay needed | **Select** |
| D. Event sourcing as store | Strong audit | Steep MVP cost | Defer |

**Relay:** Worker or dedicated publisher drains outbox → broker/HTTP. Idempotent insert (`idempotency_key`).

```mermaid
sequenceDiagram
  participant UC as Use Case
  participant TX as DB Transaction
  participant OB as outbox_messages
  participant Rel as Outbox Relay
  participant Bus as Broker

  UC->>TX: save aggregate
  UC->>TX: insert outbox row
  TX-->>UC: commit
  Rel->>OB: claim batch
  Rel->>Bus: publish
  Rel->>OB: mark published
```

---

## 14. Aggregate Boundaries

### 14.1 Jobs context

| Aggregate | Boundary includes | Does **not** include |
|-----------|-------------------|----------------------|
| `Job` | Status, attempts summary, payload ref, retry policy snapshot, queue id, tenant ids | Worker heartbeats, org billing plan, raw log blobs |
| Attempt (entity) | Start/finish, error code, worker id | Full stdout (Observability) |

**Invariant examples:** cannot complete from `cancelled`; attempt count ≤ max; tenant ids immutable after create.

### 14.2 Transaction rule

One aggregate root per transaction **by default**. Multi-aggregate updates in one TX only within same context when strongly consistent and documented (rare).

Cross-context: **choreography via events** or **orchestration in application** calling ports sequentially with idempotency — never distributed 2PC.

---

## 15. Anti-Corruption Layers (ACL)

| Foreign model | ACL location | Translates to |
|---------------|--------------|---------------|
| Stripe webhooks | `infra-billing-stripe` | Billing domain commands/events |
| SSO / OIDC claims | `infra-identity-auth` | Identity principal |
| Customer worker protocol | Worker adapters | Attempt lifecycle commands |
| Legacy BullMQ import tool | Separate importer ACL | `EnqueueJobCommand` |
| Workflow engine internals | Workflows context | Jobs commands via application API |

**Rule:** Domain never imports Stripe/OIDC/Bull types.

---

## 16. Domain Model Versioning

| Concern | Rule |
|---------|------|
| Job payload schemas | Version field `payloadSchemaVersion`; handlers tolerant |
| Workflow definitions | Explicit `definitionVersion`; runs pin version |
| Integration events | `.vN` suffix; additive changes preferred |
| Aggregate snapshot (if any) | Version + upcasters |
| Breaking domain rename | Compatibility aliases window |

### 16.1 Decision: additive-first wire compatibility

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Break freely pre-GA | Speed | Burns early adopters | Reject after public beta |
| B. Additive + explicit major | Trust | Slower | **Select** |
| C. Parallel channels forever | Safe | Cost | Only for one deprecation window |

---

## 17. Database

**N/A for physical ERD.** Logical rule: each context owns its tables; **no cross-context FK** that bypasses ACL. Shared Identity IDs appear as values, not FK into identity schema from other DBs if split later.

---

## 18. Interfaces (normative sketches)

```ts
// DOCUMENTATION ONLY
export interface EnqueueJobHandler {
  execute(cmd: EnqueueJobCommand): Promise<EnqueueJobResult>;
}

export interface Job {
  readonly id: JobId;
  readonly organizationId: OrganizationId;
  enqueue(): void; // factory preferred over public ctor
  markRunning(attempt: Attempt): void;
  markCompleted(): void;
  markFailed(reason: FailureReason): void;
}
```

Ports listed in `03` replaceability catalog apply.

---

## 19. API Design

**N/A** (Wave B). Architectural constraint: API is an **adapter**, not the domain. Versioned HTTP must not force anemic domain.

---

## 20. Events (catalog starter)

| Integration type | Producer | Consumers |
|------------------|----------|-----------|
| `joborc.jobs.job.enqueued.v1` | Jobs | Workers, Observability, Billing usage |
| `joborc.jobs.job.completed.v1` | Jobs | Observability, Billing, Workflows |
| `joborc.jobs.job.failed.v1` | Jobs | Observability, Alerts, Workflows |
| `joborc.schedules.schedule.fired.v1` | Schedules | Jobs (enqueue) |
| `joborc.identity.api_key.revoked.v1` | Identity | API gateway cache |
| `joborc.billing.entitlement.changed.v1` | Billing | Jobs/API gate |

Full catalog expands in Phase 2/4.

---

## 21. Security

| Rule | Architecture implication |
|------|--------------------------|
| Tenant isolation | Every Jobs/Queues command carries verified `organizationId` |
| Least privilege keys | Identity scopes checked before commands |
| Audit | Prefer events for security-relevant facts |
| Payload secrets | Domain discourages secret-in-payload; docs + validation later |
| Confused deputy | Workers authenticate to claim jobs; cannot escalate tenant |

---

## 22. Performance

| Rule | Detail |
|------|--------|
| Keep aggregates small | Payload blobs via reference if large |
| Worker hot path minimal domain | Claim → load → execute → complete |
| Projections async for dashboard | Don’t block enqueue on analytics |
| Avoid sync Billing roundtrips where possible | Cache entitlements with invalidation events |

---

## 23. Testing

| Layer | Test type |
|-------|-----------|
| Domain invariants | Unit |
| Handlers + fakes | Unit/component |
| Outbox relay | Integration |
| Context map changes | Architecture review + dependency-cruiser |
| PC-01 journey | Contract/e2e staging |

---

## 24. Future Expansion

| Expansion | Architectural note |
|-----------|---------------------|
| Durable execution depth | Workflows context grows; Jobs remains primitive |
| Multi-region | Contexts stay; data residency as Identity/Billing + routing infra |
| Event sourcing Jobs | Optional later behind same ports |
| Marketplace | New context + ACL into Jobs |

---

## 25. Implementation Order

1. Approve context map (this doc).  
2. Phase 2 assigns deployables & brokers.  
3. Implement Jobs + Identity + Queues + Workers packages first.  
4. Outbox relay before multi-service consumers.  
5. Schedules basic → Workflows.  
6. Projections for dashboard reads.  
7. Versioning discipline from first public event.

---

## 26. Review Checklist

- [x] Feature placed in correct bounded context  
- [x] No framework types in domain  
- [x] Aggregate invariants explicit  
- [x] Cross-context via events/ports not shared tables  
- [x] Outbox for critical publications  
- [x] Domain vs integration events distinguished  
- [x] ACL for external models  
- [x] CQRS justified if split  
- [x] PC-01 / PC-02 / PC-07 respected  
- [x] Versioning considered for stored/wired shapes  

---

## 27. Change Control

Context map changes and new contexts require Principal Architect RFC. Layer rule exceptions forbidden without Staff Eng + Architect. Event breaking changes follow versioning policy.


---

## 28. Worked Example — Cancel Job Across Layers

```mermaid
sequenceDiagram
  participant UI as Dashboard
  participant API as API
  participant H as CancelJobHandler
  participant J as Job Aggregate
  participant OB as Outbox
  participant W as Worker

  UI->>API: POST /v1/jobs/{id}/cancel
  API->>H: CancelJobCommand
  H->>J: cancel(reason)
  alt already terminal
    J-->>H: domain error
  else cancellable
    J-->>H: JobCancelled event
    H->>OB: integration event same TX
    H-->>API: ok
    W->>W: observe cancel; abort attempt if leased
  end
```

**Rules illustrated:** aggregate decides cancellability; worker reacts to fact; API does not set status columns directly.

---

## 29. Consistency Patterns Catalog

| Pattern | Use when | Avoid when |
|---------|----------|------------|
| Transactional outbox | State + event must not diverge | Non-critical telemetry only |
| Idempotency keys | Client retries enqueue | Internal pure reads |
| Optimistic concurrency | Concurrent job updates | Single-writer lease paths (use lease instead) |
| Lease / lock | Worker claim | Long UI transactions |
| Saga/orchestration | Workflows multi-step | Simple single job |
| Choreography | Loosely coupled notifications | Need immediate user response spanning contexts |

### 29.1 Decision: leases for workers, optimistic versioning for control-plane updates

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. DB row locks only | Simple | Scalability limits | Reject alone |
| B. Lease tokens on Job/Attempt | Explicit claim semantics | More states | **Select** for execution |
| C. Pure event sourcing concurrency | Strong | MVP cost | Defer |

---

## 30. Read Model Strategy

Dashboard lists (jobs by status, latency heatmaps) MUST NOT traverse aggregates inefficiently.

| Phase | Approach |
|-------|----------|
| MVP | SQL queries via read ports on same DB; still separate query handlers |
| Growth | Projections table updated by outbox consumers |
| Scale | Dedicated read store / search index behind port |

**Rule:** Enqueue p99 must not wait on analytics projection.

---

## 31. Error Mapping Boundary (preview of Wave B)

Architecture rule only: domain throws/returns domain errors → application maps to application errors → adapters map to HTTP/SDK errors. Controllers never invent retry policy from string matching SQL errors.

---

## 32. Multi-Tenancy Architecture Rule

| Layer | Obligation |
|-------|------------|
| Identity | Authenticates principal; emits tenant context |
| Application | Requires `organizationId` on tenant commands |
| Domain | Invariants include tenant immutability |
| Infra | Every query includes tenant predicate; tests try cross-tenant reads |
| Events | Carry tenant id for consumers |

Violation of tenant predicate is a **P0 security defect** (PC-07), not a style nit.

---

## 33. Workflows vs Jobs Deepening Path

Aligned to Phase 0 “one product, deepening capabilities”:

```mermaid
flowchart LR
  J[Job primitive] --> S[Schedules create jobs]
  J --> W[Workflows orchestrate jobs/steps]
  W --> J
```

| Rule | Detail |
|------|--------|
| Workflow run is not a Job | Separate aggregate |
| Steps may enqueue Jobs | ACL/application call |
| SDK may later add `jobs.workflow` | Must not replace `enqueue` as north-star |

---

## 34. Anti-Corruption Example — Stripe Invoice Paid

1. Stripe webhook hits `apps/api` adapter.  
2. ACL verifies signature (infra).  
3. Maps to `RecordPaymentCommand` / `GrantEntitlementCommand`.  
4. Billing domain updates subscription.  
5. Outbox emits `joborc.billing.entitlement.changed.v1`.  
6. Jobs API entitlement cache invalidates.

No Stripe objects enter Jobs domain.

---

## 35. Model Versioning Worked Example

Job type `email.send` payload v1: `{ to, subject }`.  
v2 adds `templateId`, deprecates `subject`.

| Store | Strategy |
|-------|----------|
| New enqueues | `payloadSchemaVersion: 2` |
| Old jobs in flight | Worker selects handler by version |
| Integration events | Additive fields; consumers ignore unknown |

---

## 36. Architecture Decision Log (embedded)

| ADR-ish ID | Decision | Status |
|------------|----------|--------|
| AR-D1 | Modular packages + few deployables | Accepted |
| AR-D2 | Separate Queues vs Jobs contexts | Accepted |
| AR-D3 | Selective CQRS | Accepted |
| AR-D4 | Transactional outbox | Accepted |
| AR-D5 | Ports default in application packages | Accepted (see `05`) |
| AR-D6 | Additive wire versioning | Accepted |

---

## 37. Extended Review Scenarios

- [x] New feature: named context owner exists  
- [x] New event: domain vs integration split done  
- [x] New external vendor: ACL package planned  
- [x] New read API: query handler not command side-effect  
- [x] New worker behavior: lease rules respected  
- [x] Tenant tests planned


---

## 38. Command vs Event Decision Tree

```mermaid
flowchart TD
  A[Need cross-component interaction?] -->|No| Local[Local method / in-process]
  A -->|Yes| B{Same bounded context?}
  B -->|Yes| C{User/system intent?}
  C -->|Yes| CMD[Application Command]
  C -->|No| DE[Domain Event internal]
  B -->|No| D{Need immediate response?}
  D -->|Yes| ORCH[Application orchestration via ports]
  D -->|No| IE[Integration Event + Outbox]
```

---

## 39. Aggregate Design Checklist

- [x] Clear root entity name in glossary  
- [x] Invariants listed in domain doc comments  
- [x] No references to other aggregates as mutable objects (IDs only)  
- [x] Domain events listed for state transitions  
- [x] Size bounded (payload by reference if needed)  
- [x] Tenant fields immutable  

---

## 40. Observability Context Boundaries

Observability context owns **productized** views and alert contracts, not the OTEL collector itself.

| Concern | Owner |
|---------|-------|
| Emitting spans/metrics from api/worker | Infra otel adapters |
| Job timeline UX API | Observability application + read models |
| Log retention product settings | Observability + Billing entitlements |

This prevents “everyone dumps into a utils logger domain.”

