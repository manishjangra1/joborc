# Problem Statement — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P0-02` |
| **Phase** | 0 — Product Vision & Foundation |
| **Status** | Draft complete |
| **Owner** | Product + Principal Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-product-vision.md`](./01-product-vision.md) |
| **Blocks** | Personas, Positioning, Value, Architecture problem framing |

---

## 1. Purpose

This document defines the **problem space** Jobinn exists to solve: the persistent gap between “I need to run work asynchronously” and “I have a reliable, observable, low-ops durable execution substrate.”

It is written for senior PMs and architects. It deliberately goes deep on DIY queue stacks (Bull / BullMQ, Sidekiq, Celery), managed cloud primitives (SQS, Cloud Tasks, Pub/Sub), and modern durable platforms (Trigger.dev, Inngest, Temporal) — not to copy them, but to show **where pain still concentrates** and how Jobinn frames a coherent solution.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| GP-1 | Make the status quo’s failure modes undeniable |
| GP-2 | Separate “queue plumbing problems” from “durable process problems” |
| GP-3 | Quantify cost with explicit assumptions (not fake precision) |
| GP-4 | Map problem classes → Jobinn capability pillars |
| GP-5 | Provide journey-level narratives later phases can test against |

---

## 3. Scope

### 3.1 In scope

- Developer and operator pain with background jobs  
- DIY frameworks and brokers  
- Cloud-managed queue gaps  
- Operational tax and organizational cost  
- Failure modes (technical + human)  
- Competitive problem framing (category, not feature checklist war)  
- Problem → solution mapping for Jobinn  

### 3.2 Out of scope

- Jobinn API schemas  
- Pricing finalization  
- Detailed competitor teardown PRDs (future expansion doc)  

---

## 4. Requirements (Problem Doc Quality)

| ID | Requirement |
|----|-------------|
| PR-01 | Cover DIY, cloud, and durable-platform gaps |
| PR-02 | Include ≥3 developer pain journeys |
| PR-03 | Provide cost model with assumptions table |
| PR-04 | Mermaid problem→solution map |
| PR-05 | Explicit Jobinn problem framing statement |
| PR-06 | Alternatives for “whose problem is this” (app vs platform vs ops) |

---

## 5. Architecture of the Problem Space (Product / System View)

Background work sits in a layered stack. Pain appears when teams own too many layers.

```mermaid
flowchart TB
  subgraph App["Application layer"]
    F[Feature code]
    H[Job handlers]
    I[Idempotency & domain rules]
  end

  subgraph Mid["Async middleware layer"]
    Q[Queues / streams]
    R[Retries / DLQ]
    S[Schedulers]
    W[Workers / autoscaling]
    O[Obs / dashboards]
  end

  subgraph Infra["Infrastructure layer"]
    B[Broker / Redis / SQS]
    C[Compute]
    N[Networking / VPC]
    M[Metrics backends]
  end

  F --> H --> Q
  Q --> R --> W
  S --> Q
  W --> C
  Q --> B
  W --> O --> M
```

**Jobinn’s thesis:** Most product teams should own **Application layer** concerns only. Today they are forced to own Mid + large parts of Infra — repeatedly, poorly, and inconsistently across services.

### 5.1 Decision: problem is “owned surface area,” not “absence of tools”

| Framing | Implication | Decision |
|---------|-------------|----------|
| “No tools exist” | False; Redis/Bull/SQS exist | Reject |
| “Tools are hard to use once” | Incomplete; pain is ongoing ops | Incomplete |
| “Teams are forced to operate a distributed system they didn’t want” | Matches reality | **Select** |

---

## 6. The Status Quo in Depth

### 6.1 DIY queues — Bull / BullMQ (Node), Sidekiq (Ruby), Celery (Python)

These libraries are excellent **when you accept owning Redis/Rabbit/Redis-compat + workers + dashboards + paging**.

| Strength | Corresponding hidden cost |
|----------|---------------------------|
| Familiar in-language APIs | You still run the broker |
| Rich job options | Inconsistent defaults across teams |
| Large communities | Community patterns ≠ production standards |
| Fast to “hello world” | Slow to “hello reliable production” |

#### Typical DIY architecture

```mermaid
flowchart LR
  API[API servers] --> Redis[(Redis)]
  Worker[Worker processes] --> Redis
  Cron[node-cron / sidekiq-cron] --> Redis
  Redis --> Worker
  Worker --> DB[(App DB)]
  Worker --> 3P[Third-party APIs]
  Prom[Prometheus] --> Grafana
  Worker --> Prom
```

#### What breaks in DIY (ranked by frequency × severity)

| Failure mode | Example | Why teams miss it |
|--------------|---------|-------------------|
| Redis as SPOF | Failover misconfigured; split brain | “Managed Redis” checkbox ≠ job semantics tested |
| Memory pressure | Large payloads / boom of retries | Payload discipline not enforced |
| Duplicate processing | At-least-once + non-idempotent handler | Idempotency treated as optional |
| Stuck jobs | Worker crash mid-lease without recovery | Visibility timeouts misunderstood |
| Retry storms | Synchronized retries after outage | No jitter / global rate limit |
| Poison messages | Permanent errors retry forever | Error classification absent |
| Deploy races | Old workers + new payload schemas | Versioning ignored |
| Cron duplication | Multi-instance schedulers double-fire | Leader election bolted on late |
| Observability gaps | “Job failed” with no correlated logs | Job ID not in structured logs |
| Security drift | Redis open to VPC peers | Queue ACLs afterthought |
| Cost surprise | Redis vertical scale + always-on workers | No unit economics per feature |
| Knowledge concentration | One engineer “owns jobs” | Bus factor = 1 |

### 6.2 Cloud primitives — SQS, Cloud Tasks, Pub/Sub, EventBridge, Service Bus

Cloud queues solve **broker operations** better than self-hosted Redis. They do **not** fully solve developer job platforms.

| Gap | Detail |
|-----|--------|
| DX fragmentation | IAM, JSON envelopes, SDK verbosity, console archaeology |
| Handler hosting still yours | Lambda/ECS/Cloud Run wiring is a second product |
| Cross-cutting features incomplete | Unified dashboard for job business state rarely exists |
| Workflows are another service | Step Functions / Workflows = new mental model + pricing |
| Local fidelity poor | Emulators diverge; “works in cloud” debugging |
| Multi-cloud / hybrid pain | Lock-in or dual stacks |
| Org UX | Fine for infra teams; hostile for product engineers |

**Decision insight:** Competing with SQS on raw durability price is a losing strategy. Competing on **productized job lifecycle + DX** is viable.

### 6.3 Modern durable / jobs platforms — Trigger.dev, Inngest, Temporal, etc.

These prove the category: developers will pay for managed async with better abstractions.

| Residual gap / opportunity | Notes for Jobinn |
|----------------------------|------------------|
| Category education still early | Many teams still default to Bull |
| Positioning confusion | Jobs vs functions vs workflows vs agents |
| Enterprise checklist uneven across vendors | Room for trust posture |
| DIY inertia | “We already have Redis” is powerful status quo bias |
| DX consistency | Opportunity to make `enqueue` the sharpest possible wedge |

Jobinn does **not** claim “no competitors.” It claims **the easiest path from zero to reliable jobs**, with a durable execution arc that does not abandon simplicity.

---

## 7. Operational Tax (The Real Enemy)

Operational tax is the recurring human + reliability cost of owning Mid + Infra layers.

| Tax category | Manifestation | Who pays |
|--------------|---------------|----------|
| Build tax | Boilerplate workers, retry wrappers, metrics | Eng time |
| Run tax | On-call, scaling, Redis upgrades | Eng + DevOps |
| Failure tax | Customer-visible incidents from stuck/dupe jobs | Support + brand |
| Coordination tax | Every squad reinvents patterns | Platform eng |
| Compliance tax | Audit “who replayed what” | Security |
| Opportunity tax | Features delayed while infra is built | Product |

```mermaid
flowchart LR
  subgraph Tax["Operational tax compounds"]
    B[Build] --> R[Run]
    R --> F[Fail]
    F --> C[Coordinate patchwork]
    C --> B
  end
  Tax --> Opp[Missed product roadmap]
```

---

## 8. Developer Pain Journeys

### Journey A — Indie hacker ships billing webhooks

| Stage | Experience | Emotion |
|-------|------------|---------|
| Day 0 | Needs async PDF invoice generation | Optimism |
| Day 0.5 | Adds BullMQ + Redis on Railway/Fly | Mild friction |
| Week 2 | Retries email provider; duplicates invoices | Anxiety |
| Month 2 | Redis OOM at launch spike | Panic |
| Month 3 | Considers rewriting; ships less product | Resignation |

**Jobinn intervention:** Enqueue + automatic retry classification + dashboard replay + no Redis ownership.

### Journey B — Startup backend engineer owns “jobs” for three squads

| Stage | Experience | Emotion |
|-------|------------|---------|
| Hire | Inherited undocumented Sidekiq/Bull mashup | Confusion |
| Sprint 1 | Standardizes queues; writes runbook | Heroics |
| Quarter 1 | On-call for worker memory leaks | Fatigue |
| Quarter 2 | Asks for platform eng; told “later” | Frustration |
| Decision | Evaluates managed job platforms | Openness |

**Jobinn intervention:** Shared org, env isolation, metrics, sane defaults → reduce heroics.

### Journey C — Staff / platform engineer consolidating chaos

| Stage | Experience | Emotion |
|-------|------------|---------|
| Audit | 4 queue systems, 3 cron boxes, 0 SLOs | Alarm |
| Proposal | Build internal job platform | Ambition |
| Estimate | 2–3 engineers × 2 quarters | Sticker shock |
| Buy vs build | Evaluates Temporal/Trigger/Inngest/Jobinn | Analytical |
| Risk | Fear of migrating existing jobs | Caution |

**Jobinn intervention:** Migration story + progressive adoption (new jobs first) + enterprise path.

### Journey D — DevOps/SRE incident loop

```mermaid
sequenceDiagram
  participant User
  participant App
  participant Queue
  participant Worker
  participant Oncall

  User->>App: Peak traffic
  App->>Queue: Enqueue storm
  Queue->>Worker: Backlog grows
  Worker-->>Worker: Retry thundering herd
  Worker->>App: Downstream DB saturated
  Oncall->>Oncall: Page: latency + errors
  Oncall->>Queue: Pause? Purge? Scale?
  Note over Oncall: No single pane for job health
```

**Jobinn intervention:** Rate limits, concurrency caps, queue pause, correlated metrics, runbooks as product features.

---

## 9. Failure Mode Catalog (Expandable)

| ID | Failure mode | Layer | Severity | DIY likelihood | Cloud queue likelihood | Jobinn target mitigation |
|----|--------------|-------|----------|----------------|------------------------|--------------------------|
| FM-01 | Lost jobs on process crash | Mid | High | High | Low–Med | Durable lease + recover |
| FM-02 | Duplicate side effects | App/Mid | High | High | High | Idempotency keys + docs |
| FM-03 | Infinite poison retries | Mid | Med | High | Med | Error classes + DLQ |
| FM-04 | Silent cron double-run | Mid | High | High | Med | Leader-safe scheduler |
| FM-05 | Schema drift on deploy | App | Med | High | High | Versioned job names/payloads |
| FM-06 | Cross-tenant leak | Security | Critical | Med (shared Redis) | Low | Hard tenancy |
| FM-07 | Unbounded payload size | Mid | Med | High | Med | Limits + guidance |
| FM-08 | No audit of replay | Gov | Med–High | High | High | Audit events |
| FM-09 | Alert fatigue / no signal | Obs | Med | High | Med | Curated job SLOs |
| FM-10 | Worker autoscaling lag | Infra | Med | High | Med | Platform scaling policies |
| FM-11 | Secret in job payload | Sec | High | High | High | Secret injection patterns |
| FM-12 | Partial workflow without durability | App | High | High | High* | Workflow pillar |

\*Cloud step functions reduce this but introduce new DX tax.

---

## 10. Quantified Cost of the Status Quo

Numbers are **planning models**, not audited benchmarks. Always show assumptions.

### 10.1 Assumptions table

| Assumption | Value | Notes |
|------------|-------|-------|
| Fully loaded eng cost | $180k / year | US blended; adjust by region |
| Eng hourly | $90 / hour | Derived |
| DIY initial build (minimal reliable) | 80–160 eng hours | Retries, metrics, deploy, basic UI |
| DIY annual keep-the-lights-on | 4–12 eng hours / week | On-call + changes |
| Incident rate attributable to jobs | 2–6 Sev2/year | Team-dependent |
| Incident cost (eng + support + churn risk) | $5k–$40k each | Wide band |
| Managed Redis | $50–$400 / month | Size-dependent |
| Always-on workers | $40–$600 / month | Size-dependent |
| Opportunity cost per delayed feature week | $2k–$20k | Startup context |

### 10.2 Example annual TCO — “Startup, 8 engineers, BullMQ”

| Cost element | Low | High | Calc basis |
|--------------|-----|------|------------|
| Initial build amortized (year 1) | $7,200 | $14,400 | 80–160h × $90 |
| Ongoing ops (6h/week) | $28,080 | $28,080 | 6×52×$90 |
| Infra (Redis + workers) | $1,080 | $12,000 | monthly × 12 |
| Incidents (3 × mid) | $15,000 | $60,000 | band |
| **Year-1 total (order of magnitude)** | **~$51k** | **~$114k** | Excludes opportunity cost |

### 10.3 Internal platform build alternative

| Cost element | Estimate |
|--------------|----------|
| 2 engineers × 1 quarter | ~$90k loaded |
| Ongoing ownership 0.5 FTE | ~$90k / year |
| **2-year cost** | **~$270k+** before feature parity with vendors |

**Implication:** Jobinn pricing can be economically obvious long before it is “cheaper than Redis.” The product sells **reclaimed eng weeks + incident reduction + faster features**.

### 10.4 Cost model mermaid

```mermaid
flowchart TB
  DIY[DIY queue stack] --> C1[Eng build]
  DIY --> C2[Eng run]
  DIY --> C3[Incidents]
  DIY --> C4[Infra]
  DIY --> C5[Opportunity delay]
  C1 --> TCO[High TCO + fragile reliability]
  C2 --> TCO
  C3 --> TCO
  C4 --> TCO
  C5 --> TCO
  TCO --> Switch[Buy Jobinn-class platform]
```

---

## 11. Jobinn Problem Framing

### 11.1 Formal problem statement

> Product engineering teams need to run asynchronous and long-running work reliably, but existing options force an unacceptable tradeoff: **DIY stacks** impose continuous operational and reliability tax; **cloud queues** remove some broker ops yet leave DX, worker lifecycle, and job observability fragmented; **durable platforms** improve abstractions but the market still lacks a default-easy, enqueue-first experience that progresses to durable workflows without making simple jobs feel like distributed systems PhD work.  
>  
> **Jobinn exists to collapse that tradeoff:** developers express intent with `await jobs.enqueue(...)`; the platform owns durability, scheduling, retries, workers, governance, and observability — deepening into workflows and enterprise controls without abandoning the simple verb.

### 11.2 Problem hypotheses (to be tested)

| ID | Hypothesis | Falsification |
|----|------------|---------------|
| H1 | TTFRJ under 15 minutes beats DIY activation | Usability study fails |
| H2 | Teams will pay more than Redis if incidents drop | No conversion at clear ROI |
| H3 | Enqueue-first onboarding converts better than workflow-first | A/B onboarding |
| H4 | Platform eng buyers need audit + SSO within 12–18 months of SMB traction | Enterprise deals stall |

---

## 12. Problem → Solution Mapping

```mermaid
flowchart LR
  subgraph Problems
    P1[Own Redis/workers]
    P2[Retry/DLQ amateur hour]
    P3[Blind debugging]
    P4[Cron dual-fire]
    P5[No tenant/gov story]
    P6[Workflows bolted on]
    P7[Ops heroics]
  end

  subgraph Jobinn
    S1[Managed execution]
    S2[Retry engine]
    S3[Metrics/logs/UI]
    S4[Scheduler]
    S5[Orgs/keys/RBAC]
    S6[Durable workflows]
    S7[Rate limits/priority]
  end

  P1 --> S1
  P2 --> S2
  P3 --> S3
  P4 --> S4
  P5 --> S5
  P6 --> S6
  P7 --> S7
```

| Problem class | Jobinn pillar | Success condition |
|---------------|---------------|-------------------|
| Broker/worker ownership | Workers + Queues | Customer does not SSH to Redis for job health |
| Retry complexity | Retry Engine | Defaults correct for 80% cases |
| Observability void | Metrics/Logs/Dashboard | Failed job root cause without grep archaeology |
| Scheduling correctness | Scheduler | Single-fire guarantees under HA |
| Team/enterprise governance | Auth/Orgs/Enterprise | Envs, roles, audit |
| Long-running processes | Workflows | Steps resume after crash |
| Overload / fairness | Rate limit / Priority | Downstream protected |

---

## 13. Data Flow — How Pain Becomes a Buying Trigger

```mermaid
sequenceDiagram
  participant Eng as Developer
  participant Sys as DIY Jobs
  participant Cust as End Customer
  participant Lead as Eng Lead
  participant Vendor as Jobinn

  Eng->>Sys: Ship feature on Bull
  Sys-->>Cust: Duplicate charge / delayed email
  Cust->>Lead: Support escalation
  Lead->>Eng: Postmortem
  Eng->>Lead: “We need real job infra”
  Lead->>Vendor: Evaluate managed platform
  Vendor-->>Lead: DX demo + ROI model
  Lead->>Vendor: Pilot new jobs on Jobinn
```

---

## 14. Interfaces (Problem-Space Contracts for Later Docs)

| Interface | Description | Consumer |
|-----------|-------------|----------|
| Pain taxonomy IDs (FM-*) | Stable failure mode IDs | Testing, Security, Architecture |
| Journey IDs (A–D) | Narrative test cases | UX research, onboarding |
| Cost model assumptions | ROI calculator inputs | Value prop, Billing, Sales |
| Problem hypotheses H1–H4 | Validation backlog | Product discovery |

---

## 15. Security Implications of the Problem

DIY and naïve cloud usage create security problems that are **product opportunities**:

| Problem | Risk | Jobinn framing |
|---------|------|----------------|
| Shared Redis without ACL | Cross-app job read/write | Tenant isolation as default |
| Payloads with tokens | Secret sprawl | Secrets pillar + guidance |
| Anyone with Redis access replays jobs | Fraud / abuse | Authz on replay + audit |
| No retention policy | GDPR pain | Retention controls roadmap |

---

## 16. Performance Implications of the Problem

| Status quo issue | User-visible effect | Platform responsibility |
|------------------|---------------------|-------------------------|
| Redis single thread hot keys | Latency spikes | Sharding / fair queues |
| Unbounded concurrency | Downstream meltdown | Concurrency caps |
| Giant payloads inline | Broker meltdown | Size limits + external refs |
| Retry herds | Cascading failure | Jitter + global governors |

---

## 17. Testing (Validating the Problem Framing)

| Method | Purpose |
|--------|---------|
| Customer interviews (n≥15 target) | Confirm FM frequency ranking |
| Diary study of on-call | Validate operational tax |
| Competitive teardown | Ensure gaps are real, not marketing |
| Win/loss analysis | Refine H1–H4 |
| Soft-launch activation metrics | TTFRJ vs DIY baseline |

---

## 18. Future Expansion

| Topic | Doc candidate |
|-------|---------------|
| Per-competitor deep dives | `08-competitive-deep-dives.md` |
| Regulated industry pain | Healthcare/fintech addenda |
| Agent/LLM job patterns | New failure modes (tool spam, cost blowups) |
| Migration playbooks | Phase 7/11 adjacent |

---

## 19. Implementation Order (Doc Sequencing)

1. Vision locked (what we aspire to)  
2. **This problem doc** (why aspiration matters)  
3. Personas (who feels which FM)  
4. Positioning (how we speak about the gap)  
5. Value (how we price the relief)  
6. Architecture uses FM-* as non-functional drivers  

---

## 20. Alternatives: “Whose problem is this?”

| Owner model | Pros | Cons | Jobinn stance |
|-------------|------|------|---------------|
| Every app team | Autonomy | Chaos, duplicated tax | Reject as default |
| Internal platform team | Consistency | Expensive; slow | Viable for huge cos; Jobinn still replaces build |
| Managed Jobinn | Speed + expertise | Vendor trust | **Selected default** |
| Only cloud raw queues | Cheap durability | Weak DX | Insufficient |

---

## 21. Review Checklist

- [x] Purpose / Goals / Scope / Requirements  
- [x] DIY, cloud, durable platform gaps covered  
- [x] Operational tax explained  
- [x] ≥3 pain journeys (+ incident sequence)  
- [x] Failure mode catalog with IDs  
- [x] Quantified cost model + assumptions  
- [x] Formal problem framing + hypotheses  
- [x] Problem→solution Mermaid + table  
- [x] Security / Performance / Testing / Future / Order  
- [x] Alternatives and tradeoffs  
- [ ] Interview evidence attached (post-discovery)  
- [ ] Sign-off Product + Architecture  

---

## 22. Related Documents

- [`01-product-vision.md`](./01-product-vision.md)  
- [`03-customer-personas.md`](./03-customer-personas.md)  
- [`04-product-positioning.md`](./04-product-positioning.md)  
- [`05-value-proposition.md`](./05-value-proposition.md)  
