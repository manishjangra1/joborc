# Product Vision — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P0-01` |
| **Phase** | 0 — Product Vision & Foundation |
| **Status** | Draft complete |
| **Owner** | Product + Principal Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`../README.md`](../README.md) |
| **Blocks** | All Phase 0+ docs that define capabilities, DX, or roadmap |

---

## 1. Purpose

This document defines **what JobOrc is**, **what it must become**, and **what it refuses to be**. It is the north-star reference for every subsequent engineering, design, GTM, and enterprise document.

If Phase 2 architecture and Phase 7 SDK disagree, this document wins until an RFC updates it.

**Canonical one-liner:**

> JobOrc makes durable background work as easy as a function call: developers enqueue; the platform schedules, retries, observes, and scales.

**Canonical DX:**

```text
await jobs.enqueue(...)
```

Everything after that call — persistence, delivery, retries, backoff, concurrency, observability, multi-tenant isolation, and eventually durable workflows — is JobOrc’s job, not the developer’s.

---

## 2. Goals

| Goal ID | Goal | Horizon |
|---------|------|---------|
| GV-1 | Be the easiest background job platform for developers | Day 1 positioning |
| GV-2 | Make `enqueue` the complete mental model for the happy path | SDK v1 |
| GV-3 | Own the operational layer developers hate building (retry, schedule, observe, scale) | Platform v1 |
| GV-4 | Evolve into a durable execution platform without abandoning queue simplicity | Years 2–5 |
| GV-5 | Earn enterprise trust (security, tenancy, audit, multi-region) without losing indie DX | Years 3–7 |
| GV-6 | Become infrastructure developers default to the way they default to Stripe for payments | 10-year arc |

---

## 3. Scope

### 3.1 In scope (vision commitments)

| Domain | Commitment |
|--------|------------|
| Product category | Background job platform with durable execution depth |
| Primary user | Application developers shipping product features that need async work |
| Primary buyer | Eng lead / CTO / platform eng (see Personas) |
| Delivery model | Cloud-hosted multi-tenant SaaS first; self-host / enterprise later as expansion |
| Surface area | API + SDK + CLI + Dashboard + Docs |
| Runtime model | Customer code runs in JobOrc-managed workers and/or customer-hosted workers (phased) |

### 3.2 Out of scope for this document

Detailed schemas, service topology, pricing numbers, exact SLO tables, and UI wireframes. Those cite this vision; they do not redefine it.

---

## 4. Requirements (Vision-Level Product Requirements)

### 4.1 Must-have product truths (P0)

| ID | Requirement | Rationale |
|----|-------------|-----------|
| VR-01 | Enqueue is the primary verb | Matches developer intuition; minimizes ceremony |
| VR-02 | Jobs are durable by default | Ephemeral in-memory queues are not a product |
| VR-03 | Retries are automatic with safe defaults | DIY retry is a top failure mode (see Problem) |
| VR-04 | Observability is built-in (status, logs, metrics) | “Black box queue” is unacceptable |
| VR-05 | Multi-tenant isolation is non-negotiable | Security = product |
| VR-06 | Organizations, API keys, RBAC path to enterprise | Growth from indie → org |
| VR-07 | Scheduling and cron-like triggers are first-class | Not a bolt-on |
| VR-08 | Workflows / multi-step durable execution are on the roadmap as core, not a side product | Category depth |
| VR-09 | SDK-first DX with TypeScript/Node as initial beachhead; other languages follow | Where modern app backends concentrate |
| VR-10 | Dashboard exists for humans; API exists for machines | Both must be excellent |

### 4.2 Should-have (P1)

| ID | Requirement |
|----|-------------|
| VR-11 | Priority queues and fair scheduling |
| VR-12 | Rate limiting / concurrency controls per queue / tenant |
| VR-13 | Billing aligned to usage with predictable envelopes |
| VR-14 | Local/dev experience that mirrors production semantics |
| VR-15 | OpenTelemetry-native observability exports |

### 4.3 Could-have (P2 / later)

| ID | Requirement |
|----|-------------|
| VR-16 | Multi-region active routing |
| VR-17 | Customer-hosted worker bridges |
| VR-18 | Marketplace of job templates / integrations |
| VR-19 | AI-assisted failure diagnosis in dashboard |
| VR-20 | Formal exactly-once delivery where storage semantics allow |

---

## 5. Architecture (Product / System View)

### 5.1 Product architecture pillars

JobOrc is organized as **eight product pillars**. Engineering may map pillars to multiple services; product must not fragment into eight separate brands.

```mermaid
mindmap
  root((JobOrc))
    Enqueue DX
      SDK
      CLI
      API
    Execution Core
      Queues
      Workers
      Scheduler
      Retry Engine
    Durability Depth
      Workflows
      Steps
      State
      Idempotency
    Control Plane
      Orgs
      Auth
      Keys
      RBAC
    Observability
      Metrics
      Logs
      Traces
      Alerts
    Governance
      Rate limits
      Priority
      Quotas
      Audit
    Commercial
      Billing
      Plans
      Entitlements
    Enterprise Reach
      SSO
      Multi-region
      Compliance
      Support
```

### 5.2 Capability map (launch → durable platform)

```mermaid
flowchart TB
  subgraph L1["Layer 1 — Developer Intent"]
    A["await jobs.enqueue(name, payload, opts)"]
    B["jobs.schedule / cron"]
    C["jobs.workflow / steps"]
  end

  subgraph L2["Layer 2 — Platform Guarantees"]
    D[Persist]
    E[Dispatch]
    F[Execute]
    G[Retry / DLQ]
    H[Observe]
  end

  subgraph L3["Layer 3 — Organizational Surfaces"]
    I[Dashboard]
    J[CLI]
    K[Billing]
    L[Enterprise controls]
  end

  A --> D
  B --> D
  C --> D
  D --> E --> F --> G
  F --> H
  G --> H
  H --> I
  A --> J
  I --> K
  I --> L
```

### 5.3 Decision: one product, deepening capabilities (not product sprawl)

| Alternative | Description | Pros | Cons | Decision |
|-------------|-------------|------|------|----------|
| A. Separate “Jobs” and “Workflows” products | Two SKUs early | Clear upmarket path | Confuses DX; dilutes brand | Reject for v1–v3 |
| B. Jobs-only forever | Never do workflows | Simple | Loses to Inngest/Trigger durable narrative | Reject |
| C. One JobOrc; capabilities unlock by maturity | Single DX surface | Coherent story; Stripe-like deepening | Roadmap discipline required | **Select** |

**Tradeoff accepted:** Messaging complexity increases over time (“queue platform” → “durable background platform”). We manage it with progressive disclosure in docs, not separate products.

### 5.4 Decision: SaaS-first

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Self-host first | Enterprise comfort | Slow DX; ops burden on us *and* customer | Reject for beachhead |
| SaaS first, self-host later | Fast TTFHW; learning loop | Some regulated buyers delayed | **Select** |
| Hybrid day one | Broad TAM claim | Engineering explosion | Reject until demand proven |

---

## 6. North Star

### 6.1 North-star metric (product)

**Time-to-first-reliable-job (TTFRJ):** minutes from signup to a job that has been enqueued, executed, retried on forced failure, and inspected in the dashboard.

| Stage | Target experience |
|-------|-------------------|
| Signup | Minutes, not days |
| First enqueue | Copy-paste from docs works |
| First failure | Visible, retryable, explainable |
| First “aha” | “I will never maintain Redis + Bull again” |

Secondary metrics (instrumented later): activation rate, jobs successfully completed / enqueued, paid conversion, NPS among developers who enqueue weekly.

### 6.2 North-star experience narrative

A developer building a SaaS feature (invoice PDF, webhook fan-out, ML scoring, email drip) should:

1. Install SDK  
2. Configure one API key  
3. Call `await jobs.enqueue(...)`  
4. Deploy app as usual  
5. Never provision a queue broker, worker fleet, or retry library  

If any step requires reading Redis docs, the vision has failed.

---

## 7. Product Principles

Principles are **decision filters**. When two designs conflict, the higher principle wins unless an RFC demotes it.

| # | Principle | Means | Does not mean |
|---|-----------|-------|---------------|
| P1 | **DX is the product** | API/SDK shape, error messages, docs, local parity | Fancy UI without API excellence |
| P2 | **Durable by default** | Persist before ack; survive process death | Claiming exactly-once without design |
| P3 | **Safe defaults, power escapes** | Sensible retry/backoff out of box | Hiding necessary controls |
| P4 | **Observable or it didn’t happen** | Every job has inspectable lifecycle | Dumping raw logs without structure |
| P5 | **Tenant walls are sacred** | Isolation bugs are SEVs | “We’ll add tenancy later” |
| P6 | **Automate the operational tax** | Platform owns scale, retries, schedules | Removing all customer responsibility for idempotency |
| P7 | **Progressive sophistication** | Simple jobs → scheduled → workflows | Forcing workflow graphs for email sends |
| P8 | **Configurability without ceremony** | Limits, concurrency, regions via config/API | Hardcoded magic numbers in product behavior |
| P9 | **Earn trust in public** | Status page honesty, clear SLAs later | Silent failures |
| P10 | **Don’t make customers rewrite their app for us** | Fit Node/TS backends first; adapters later | Requiring proprietary DSL day one |

### 7.1 Principle conflict examples

| Conflict | Resolution |
|----------|------------|
| Maximum throughput vs. strict per-job audit detail | Default: durable + audited metadata; optional high-volume modes with documented tradeoffs |
| Instant DX vs. enterprise SSO | Ship passwordless/API-key path first; SSO as enterprise unlock without blocking indie activation |
| Customer-hosted code flexibility vs. platform security | Sandbox + permission model; never execute untrusted code without isolation story |

---

## 8. Non-Goals (v1–v3 Horizon)

Non-goals prevent roadmap cancer.

| Non-goal | Why excluded | Revisit when |
|----------|--------------|--------------|
| Replacing general message buses (Kafka as product) | Different category; ops-heavy | Never as core; maybe connector |
| Being a full observability vendor | Compete with Datadog poorly | Export-only forever for deep APM |
| Being a CI/CD or deploy platform | Dilutes focus | Never |
| Guaranteeing business-level exactly-once without idempotency keys | Physically/semantically hard | Educate + tools, not false promises |
| Supporting every language on day one | Focus | After Node/TS excellence |
| Visual BPMN enterprise workflow designer as launch wedge | Wrong persona for beachhead | Enterprise expansion if demanded |
| Building a general database | Not our category | Never |
| Competing as a Redis host | Commodity trap | Never |
| Auto-writing customer business logic with AI as core | Distraction | Assistive features only |

---

## 9. Ten-Year Arc

```mermaid
timeline
  title JobOrc 10-year product arc
  section Years 0–1
    Beachhead : Node/TS SDK
             : Enqueue + retry + schedule
             : Dashboard + basic orgs
  section Years 1–3
    Depth : Workflows / durable steps
         : Priority + rate limits
         : Billing maturity
         : Strong observability
  section Years 3–5
    Trust : Enterprise SSO / SCIM
         : Multi-region
         : Compliance packs
         : Customer worker options
  section Years 5–10
    Default infra : Category leadership
                  : Template ecosystem
                  : Language expansion
                  : AI ops assistance
```

| Era | Product identity | Competitive posture |
|-----|------------------|---------------------|
| 0–1 | Easiest managed jobs | Win DIY refugees + DX seekers |
| 1–3 | Durable background platform | Parity+ vs Trigger/Inngest on selected axes; crush DIY TCO |
| 3–5 | Trusted enterprise job fabric | Win platform eng / architect RFPs |
| 5–10 | Default async substrate | Invisible infrastructure brand (Stripe-like) |

**Strategic bet:** The market consolidates toward **managed durable execution with excellent DX**, not toward more Redis tutorials. JobOrc rides that consolidation by starting simple (enqueue) and deepening (workflows, regions, governance) without renaming the product every two years.

---

## 10. Platform Pillars (Detailed)

### 10.1 Job Queues

Purpose: reliable buffering of work units between producers and consumers.

| Aspect | Vision |
|--------|--------|
| Semantics | Durable queue; at-least-once delivery with idempotency guidance |
| Isolation | Per-tenant / per-environment queues |
| Controls | Concurrency, pause, drain, priority (phased) |

**Alternative considered:** Expose raw broker (SQS/Rabbit) to customers. **Rejected** — leaks abstraction and operational complexity.

### 10.2 Background Workers

Purpose: execute job handlers reliably.

| Aspect | Vision |
|--------|--------|
| v1 | Platform-managed workers for supported runtimes |
| Later | Bridge to customer VPC / self-hosted runners |
| Safety | Timeouts, cancellation, memory/CPU guards, secret injection |

### 10.3 Scheduling

Purpose: run work at times / cadences.

| Aspect | Vision |
|--------|--------|
| One-shot delay | `runAt` / delay options on enqueue |
| Cron | First-class schedules with timezone awareness |
| Catch-up policy | Explicit product policies (skip vs catch-up) documented |

### 10.4 Retry Engine

Purpose: turn transient failure into eventual success without custom glue.

| Aspect | Vision |
|--------|--------|
| Defaults | Exponential backoff + jitter |
| Limits | Max attempts; DLQ / failed terminal state |
| Classification | Retryable vs permanent errors as SDK contract |

### 10.5 Workflows (Durable Execution Vision)

Purpose: multi-step, long-running, resumable processes.

| Aspect | Vision |
|--------|--------|
| Mental model | Steps with durable state; waits; fan-out/fan-in |
| Continuity | Survive deploys and crashes mid-workflow |
| Relation to jobs | Workflows compose jobs/steps; not a separate product name |

**Decision vs pure DAG engines:** Prefer code-first durable functions (Inngest/Trigger-like) over heavy visual BPM for beachhead; visual tools may appear later for enterprise ops personas.

### 10.6 Priority Queues & Rate Limiting

Purpose: protect systems and encode business urgency.

| Control | Product intent |
|---------|----------------|
| Priority | Urgent user-visible work precedes batch |
| Rate limit | Protect downstream APIs and fair-use tenants |
| Concurrency caps | Prevent stampeding workers |

### 10.7 Metrics, Logs, Dashboard

Purpose: make async work as debuggable as sync HTTP.

| Surface | Intent |
|---------|--------|
| Metrics | Throughput, latency, failure rates, queue depth |
| Logs | Per-attempt structured logs correlated to job ID |
| Dashboard | Search, filter, replay/retry actions, org admin |

Quality bar: Stripe Dashboard clarity + Linear speed feel (see Frontend principles in Master Prompt).

### 10.8 SDK & CLI

| Surface | Intent |
|---------|--------|
| SDK | Primary: `enqueue`, schedule, define handlers, workflow steps |
| CLI | Login, whoami, tail jobs, trigger, local dev helpers |

### 10.9 Auth, Organizations, Billing, Enterprise, Multi-Region

These are **platform pillars**, not “business afterthoughts”:

| Pillar | Vision role |
|--------|-------------|
| Auth | Identity for humans and machines |
| Organizations | Team tenancy boundary |
| Billing | Align cost with value; prevent abuse |
| Enterprise | SSO, audit, contracts, support tiers |
| Multi-region | Latency + residency + resilience |

---

## 11. Durable Execution Vision (Deep Dive)

### 11.1 Definition (JobOrc product language)

**Durable execution** means: the platform remembers where work left off, resumes after failure or delay, and preserves correctness across process boundaries — so developers write business steps, not checkpointing infrastructure.

### 11.2 Why it belongs in JobOrc

DIY queues solve “run this function later.” Modern products need “run this *process* over hours/days with waits, human delays, and external webhooks.” If JobOrc stops at single-shot jobs, category leaders with durable narratives will own the upmarket.

### 11.3 Progressive disclosure model

```mermaid
flowchart LR
  J1["Single job<br/>enqueue"] --> J2["Scheduled job"]
  J2 --> J3["Job with retries + DLQ"]
  J3 --> J4["Workflow with steps"]
  J4 --> J5["Workflow with waits / signals"]
  J5 --> J6["Multi-region durable process"]
```

Developers should not need J4 concepts to succeed at J1.

### 11.4 Alternatives and tradeoffs

| Approach | Pros | Cons | JobOrc stance |
|----------|------|------|---------------|
| Queue-only | Simple | Ceiling on product value | Insufficient alone |
| Full workflow engine day one | Strong story | Slow beachhead; steep DX | Too heavy for launch |
| Progressive durable depth | Best of both | Requires roadmap discipline | **Selected** |

---

## 12. Data Flow (Product Lifecycle of a Job — Conceptual)

```mermaid
sequenceDiagram
  participant App as Customer App
  participant SDK as JobOrc SDK
  participant API as JobOrc API
  participant Q as Queue / Scheduler
  participant W as Worker Runtime
  participant O as Observability
  participant UI as Dashboard

  App->>SDK: await jobs.enqueue(name, payload)
  SDK->>API: Authenticated enqueue request
  API->>API: Validate tenant, quota, schema
  API->>Q: Persist job durable record
  API-->>SDK: jobId + accepted
  Q->>W: Lease / dispatch attempt
  W->>W: Execute handler
  alt Success
    W->>Q: Complete
    W->>O: Metrics + logs
  else Retryable failure
    W->>Q: Schedule retry
    W->>O: Failure event
  else Terminal failure
    W->>Q: Mark failed / DLQ
    W->>O: Alertable event
  end
  UI->>O: Query job timeline
  UI-->>App: Human debugging
```

This is a **product contract flow**. Service names and protocols are Phase 2–4 decisions.

---

## 13. Interfaces (Product Contracts)

### 13.1 Developer-facing conceptual interface

| Concept | Description | Invariants |
|---------|-------------|------------|
| Job | Unit of durable work | Has ID, tenant, state machine, payload ref |
| Queue / stream | Logical grouping | Isolation + concurrency policy |
| Attempt | One execution try | Logged; countable toward retry budget |
| Schedule | Time-based producer | Deterministic policy on misses |
| Workflow | Durable multi-step process | State recoverable |
| Organization | Billing + access boundary | Hard tenant wall |
| API key | Machine credential | Scoped, rotatable |

### 13.2 State machine (product-level)

```mermaid
stateDiagram-v2
  [*] --> queued: enqueue accepted
  queued --> leased: worker lease
  leased --> running: handler start
  running --> succeeded: ok
  running --> retry_scheduled: retryable error
  running --> failed: terminal error / max attempts
  retry_scheduled --> queued: backoff elapsed
  queued --> canceled: user/API cancel
  leased --> canceled: cancel while leased
  failed --> queued: manual replay
  succeeded --> [*]
  failed --> [*]
  canceled --> [*]
```

Exact state names may be refined in architecture docs but must remain mappable to this product machine.

### 13.3 Error model (product)

| Class | User expectation |
|-------|------------------|
| Validation error | Sync failure at enqueue; actionable message |
| Auth error | Sync failure; no job created |
| Quota / rate limit | Sync failure or delayed accept per policy; clear code |
| Transient execution error | Async retry |
| Permanent execution error | Terminal failed + visible reason |
| Platform outage | Status + retries; no silent drop |

---

## 14. Security (Vision)

| Principle | Product implication |
|-----------|---------------------|
| Defense in depth | Isolation at API, data, and runtime layers |
| Least privilege | Fine-grained keys and RBAC path |
| Secrets hygiene | Secret store integration; payload scanning guidance |
| Abuse prevention | Quotas, rate limits, anomaly detection roadmap |
| Privacy | Payload retention controls; redaction tools later |
| Transparency | Audit logs for enterprise-sensitive actions |

Security is part of **trust brand**, comparable to Stripe’s posture — not a compliance checkbox PDF alone.

---

## 15. Performance (Vision)

| Dimension | Product stance |
|-----------|----------------|
| Enqueue path | Feels synchronous and fast in DX |
| Execution path | Scales horizontally; customer should not shard manually |
| Hot queues | Platform provides fairness / isolation tools |
| Large payloads | Explicit limits + object storage pattern guidance |
| Fan-out | First-class patterns later; avoid naïve N×enqueue traps in docs |

Numeric SLOs are owned by Architecture/DevOps phases; vision forbids marketing numbers that engineering cannot bind.

---

## 16. Testing (Validating Vision Claims)

| Vision claim | How we validate (product/eng tests later) |
|--------------|-------------------------------------------|
| Easiest DX | Timed usability tests: Bull DIY vs JobOrc path |
| Durable by default | Chaos: kill workers mid-job; job must recover |
| Retries automatic | Inject 500s; observe backoff without custom code |
| Observable | Blind debugging drill: find failed job cause in <5 min |
| Tenant isolation | Adversarial cross-tenant access tests |
| Progressive workflows | Same user completes job then workflow tutorial without relearning platform |

---

## 17. Future Expansion

| Expansion | Fits vision if… |
|-----------|-----------------|
| Additional languages | Preserve enqueue metaphor |
| Edge enqueue | Same API semantics |
| AI failure insights | Assist; don’t obscure raw truth |
| Templates marketplace | Accelerate TTFHW |
| Private link / VPC | Enterprise residency without forking product |

---

## 18. Implementation Order (Doc / Product Sequencing)

1. Freeze principles + non-goals (this doc)  
2. Problem statement quantifies pain this vision addresses  
3. Personas attach humans to principles  
4. Positioning turns vision into category language  
5. Value props monetize vision  
6. Phase 1 standards encode engineering implications of principles  
7. Phase 2 architecture maps pillars → services  
8. Phase 7 SDK encodes `enqueue` as law  

---

## 19. Alternatives Considered at Vision Level

| Vision fork | Why rejected |
|-------------|--------------|
| “Open-source Bull with hosting” | Commodity; weak moat; ops-only story |
| “Only workflows, no simple jobs” | Excludes largest entry wedge |
| “Only observability for queues” | Not enough ownership of execution |
| “AI agent platform” | Different category; hype risk |

---

## 20. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] North star + principles + non-goals
- [x] 10-year arc
- [x] Platform pillars detailed
- [x] Durable execution vision with progressive disclosure
- [x] Mermaid capability / lifecycle / state diagrams
- [x] Interfaces and product state machine
- [x] Security / Performance / Testing sections
- [x] Future expansion + implementation order
- [x] Alternatives and tradeoffs documented
- [ ] Sign-off: Product
- [ ] Sign-off: Principal Architect
- [ ] Cross-check vs Positioning & Value after those land

---

## 21. Related Documents

- [`00-index.md`](./00-index.md)  
- [`02-problem-statement.md`](./02-problem-statement.md)  
- [`03-customer-personas.md`](./03-customer-personas.md)  
- [`04-product-positioning.md`](./04-product-positioning.md)  
- [`05-value-proposition.md`](./05-value-proposition.md)  
