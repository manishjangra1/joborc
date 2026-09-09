# Jobinn Feature Matrix

**Document ID:** `00-product/09-feature-matrix`  
**Product:** Jobinn — the easiest background job platform for developers  
**North-star DX:** `await jobs.enqueue(...)`  
**Status:** Draft for Phase 0 product sign-off  
**Audience:** Product, engineering, design, sales (scope control)  
**Related docs:** [`06-business-model.md`](./06-business-model.md), [`07-pricing-strategy.md`](./07-pricing-strategy.md), [`08-competitor-analysis.md`](./08-competitor-analysis.md), [`docs/README.md`](../README.md)

---

## 1. Purpose

This document is the **exhaustive capability matrix** for Jobinn across delivery stages (**MVP**, **Growth**, **Enterprise**) and a comparison against key competitors.

It exists to:

- Prevent scope creep and silent scope drops.
- Make MoSCoW decisions explicit (Must / Should / Could / Won’t).
- Show dependency ordering between capabilities.
- Align packaging ([`07-pricing-strategy.md`](./07-pricing-strategy.md)) with roadmap reality.
- Give engineering a single source of “what exists when.”
- Support honest competitive claims ([`08-competitor-analysis.md`](./08-competitor-analysis.md)).

**North-star test:** If a capability does not make `await jobs.enqueue(...)` more trustworthy, observable, or scalable—or unblock monetization/enterprise adoption—it must justify its row.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| F1 | Enumerate capabilities across platform surfaces (runtime, DX, dashboard, commercial, enterprise) |
| F2 | Assign Jobinn stage: MVP / Growth / Enterprise (or Won’t) |
| F3 | Compare competitors at a capability level (best-effort, qualitative) |
| F4 | Document dependencies and anti-dependency traps |
| F5 | Provide review checklist for roadmap freezes |

---

## 3. Scope

### In scope

- Legend and scoring rules.
- Full matrix tables (core runtime, workflows, observability, DX, tenancy, commercial, enterprise, ops).
- Dependency notes and mermaid dependency graph.
- MoSCoW mapping to stages.
- Gaps vs competitors → roadmap implications.
- Interfaces for feature flags / entitlements linkage.
- Testing strategy for entitlement ↔ feature parity.
- Future expansion and implementation order.

### Out of scope

- Pixel-level UI specs (Phase 5–6).
- Exact API schemas (Phase 4/7).
- Implementation code.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | Every public marketing claim maps to a matrix row | Must |
| FR-02 | MVP set is shippable without Growth features | Must |
| FR-03 | Enterprise features do not block MVP architecture extensibility | Must |
| FR-04 | Competitor cells are tagged with confidence | Should |
| FR-05 | Matrix reviewed at each phase gate | Must |
| FR-06 | Won’t list prevents zombie backlog | Must |

### Decision: stage definitions

| Stage | Definition |
|-------|------------|
| **MVP** | First publicly usable cloud that fulfills north-star enqueue DX with retries, schedules (basic), dashboard, auth, billing for Pro |
| **Growth** | Team collaboration, richer workflows, metrics depth, multi-env, higher scale knobs, sales-assist ready |
| **Enterprise** | SSO/SCIM, multi-region, advanced compliance, contractual SLAs, private networking options |
| **Won’t (near-term)** | Explicitly deferred ≥ 18 months or never without new thesis |

---

## 5. Architecture (Capability Architecture)

```mermaid
flowchart TB
  subgraph DX["DX Surface"]
    SDK[SDK]
    CLI[CLI]
    DOC[Docs]
  end

  subgraph Control["Control Plane"]
    API[API]
    SCH[Scheduler]
    ORCH[Orchestrator]
    ENT[Entitlements]
  end

  subgraph DataPlane["Data Plane"]
    Q[Queues]
    W[Workers]
    RETRY[Retry Engine]
    RL[Rate Limits]
  end

  subgraph Observe["Observability"]
    LOG[Logs]
    MET[Metrics]
    TRACE[Traces]
    UI[Dashboard]
  end

  subgraph Tenancy["Tenancy & Commercial"]
    AUTH[Auth]
    ORG[Orgs/RBAC]
    BILL[Billing]
  end

  SDK --> API
  CLI --> API
  API --> Q
  SCH --> Q
  ORCH --> Q
  Q --> W
  W --> RETRY
  W --> LOG
  W --> MET
  ENT --> API
  AUTH --> API
  ORG --> ENT
  BILL --> ENT
  LOG --> UI
  MET --> UI
```

---

## 6. Folder Structure

```text
/docs/00-product/09-feature-matrix.md     # This document
/docs/00-product/07-pricing-strategy.md   # Entitlement packaging
/docs/00-product/08-competitor-analysis.md
/docs/04-backend/**                       # Service ownership later
/docs/06-sdk/                             # SDK capability binding later
/docs/07-cli/
/docs/11-enterprise/
```

---

## 7. Component Hierarchy (Capability Domains)

```text
Capabilities
├── A. Queue & execution primitives
├── B. Scheduling
├── C. Retries & error handling
├── D. Workflows & durable execution
├── E. Traffic shaping (priority, rate limits, concurrency)
├── F. Observability (metrics, logs, traces)
├── G. Dashboard & UX
├── H. SDK languages & DX
├── I. CLI
├── J. AuthN / AuthZ / orgs
├── K. Billing & plans
├── L. Enterprise & compliance
├── M. Multi-region & networking
├── N. Security platform
├── O. Developer operations (environments, fixtures)
└── P. Ecosystem (templates, marketplace)
```

---

## 8. Data Flow (Feature → Entitlement → Runtime)

```mermaid
sequenceDiagram
  participant Dev
  participant SDK
  participant API
  participant Ent as Entitlements
  participant Q as Queue Fabric

  Dev->>SDK: jobs.enqueue(...)
  SDK->>API: CreateJob
  API->>Ent: check(feature, quotas)
  alt Allowed
    Ent-->>API: ok
    API->>Q: enqueue
    API-->>SDK: job_id
  else Not entitled / capped
    Ent-->>API: deny
    API-->>SDK: error + upgrade_hint
  end
```

---

## 9. Sequence Diagrams

### 9.1 Capability unlock on upgrade

```mermaid
sequenceDiagram
  participant User
  participant Billing
  participant Ent
  participant Dash

  User->>Billing: Upgrade to Team
  Billing->>Ent: apply plan_team entitlements
  Ent->>Dash: feature flags refresh
  Dash-->>User: RBAC + retention 30d available
```

---

## 10. Mermaid — MoSCoW & Dependencies

### 10.1 MVP Must spine

```mermaid
flowchart LR
  AUTH2[Auth] --> ENQ2[Enqueue API]
  ENQ2 --> Q2[Queue]
  Q2 --> W2[Worker]
  W2 --> R2[Retries]
  W2 --> L2[Logs]
  ENQ2 --> D2[Dashboard runs]
  AUTH2 --> B2[Billing Pro]
  SCH2[Basic schedules] --> Q2
```

### 10.2 Dependency overview

```mermaid
flowchart TB
  MVP_CORE[MVP core jobs]
  MVP_CORE --> WF_BASIC[Basic workflows]
  MVP_CORE --> OBS_DEEP[Deeper metrics]
  WF_BASIC --> DURABLE[Durable execution primitives]
  MVP_CORE --> TEAM[Team RBAC]
  TEAM --> SSO[SAML SSO]
  OBS_DEEP --> SIEM[SIEM export]
  MVP_CORE --> MULTIENV[Multi-env]
  MULTIENV --> MULTIREG[Multi-region]
  SSO --> SCIM[SCIM]
  DURABLE --> ENT_SLA[Enterprise SLA tiering]
```

---

## 11. Database

Capability catalog concepts:

| Entity | Purpose |
|--------|---------|
| Capability | Row id, domain, description |
| StageTarget | MVP/Growth/Enterprise/Won’t |
| MoSCoW | Must/Should/Could/Won’t |
| EntitlementKey | Links to pricing |
| DependencyEdge | prerequisite capability |
| CompetitorSupport | qualitative support level |

---

## 12. Interfaces

```text
CapabilityRegistry.list(stage) -> Capability[]
Entitlements.map(planId) -> Set<EntitlementKey>
FeatureFlag.evaluate(orgId, key) -> boolean
MatrixExport.toMarkdown() -> doc sync helper (later tooling)
```

### Validation

- No Enterprise-only capability required to complete an MVP user journey.
- Every `Must` MVP row has a test plan reference (Phase 10).
- Competitor `Full` claims require citation note / last-verified date (ops process).

---

## 13. API Design

Matrix itself is not an API. Binding rules:

| Capability domain | Typical API surface |
|-------------------|---------------------|
| Enqueue / jobs | `/v1/jobs` |
| Schedules | `/v1/schedules` |
| Workflows | `/v1/workflows` |
| Observability | `/v1/runs`, `/v1/logs`, metrics backends |
| Orgs | `/v1/orgs`, `/v1/members` |
| Billing | `/v1/billing/*` |

---

## 14. Events

| Capability event | Notes |
|------------------|-------|
| `feature.ga_launched` | Marketing + docs |
| `feature.entitlement_changed` | Plan mapping |
| `feature.deprecated` | Grandfathering |

---

## 15. Security

- Matrix must not expose unpublished enterprise-only vulnerabilities as marketing.
- Capability “public logs share links” needs authz design before Growth.
- Impersonation / break-glass = Enterprise ops only.

---

## 16. Performance

| Capability | Perf implication |
|------------|------------------|
| Deep log retention | Storage COGS |
| Multi-region | RPO/RTT tradeoffs |
| Exactly-once illusions | Prefer idempotency keys |
| High concurrency | Fair scheduling |

---

## 17. Testing

| Matrix rule | Test approach |
|-------------|---------------|
| MVP Must | E2E happy path + failure path |
| Entitlement gating | Plan matrix automated tests |
| Competitor parity claims | Manual mystery shop quarterly |
| Dependencies | Cannot enable B without A in staging config |

---

## 18. Legend

### 18.1 Jobinn stage cells

| Symbol | Meaning |
|--------|---------|
| **M** | MVP target |
| **G** | Growth target |
| **E** | Enterprise target |
| **P** | Partial in that stage (subset / manual / limited) |
| **—** | Not planned in that stage |
| **W** | Won’t (near-term) |

### 18.2 MoSCoW

| Tag | Meaning |
|-----|---------|
| **Must** | Non-negotiable for the named stage to ship |
| **Should** | Important; cut only with explicit tradeoff log |
| **Could** | Desirable if capacity remains |
| **Won’t** | Out of scope for the planning horizon |

### 18.3 Competitor support (qualitative)

| Symbol | Meaning |
|--------|---------|
| ●●● | Strong / first-class |
| ●● | Supported with limitations |
| ● | Primitive / DIY / partial |
| ○ | Absent or not applicable |
| ? | Unknown / varies / verify |

**Confidence:** Competitor columns are strategic estimates for planning, not lab certifications. Re-verify before public comparison pages.

### 18.4 Competitor column keys

| Key | Competitor |
|-----|------------|
| Trig | Trigger.dev |
| Inng | Inngest |
| Temp | Temporal Cloud |
| AWS | SQS + Lambda + Step Functions (composed) |
| GCT | Google Cloud Tasks |
| Az | Azure Functions / Durable / Queues (composed) |
| CF | Cloudflare Queues / Workers |
| Bull | BullMQ + Bull Board DIY |
| Side | Sidekiq |
| Cel | Celery + Flower |
| QSt | QStash |
| Cron | Render Cron / Railway cron-style |

---

## 19. Master Feature Matrix

> Jobinn columns show **target stage**. Competitor columns show **relative support**.

### 19.1 A — Queues & workers

| Capability | MoSCoW | Jobinn MVP | Growth | Ent | Trig | Inng | Temp | AWS | GCT | Az | CF | Bull | Side | Cel | QSt | Cron | Dependency notes |
|------------|--------|------------|--------|-----|------|------|------|-----|-----|----|----|------|------|-----|-----|------|------------------|
| Create named queues | Must | M | M | M | ●●● | ●● | ●●● | ●●● | ●● | ●●● | ●● | ●●● | ●●● | ●●● | ● | ○ | Foundation |
| Default queue | Must | M | M | M | ●●● | ●●● | ●● | ●● | ●● | ●● | ●● | ●●● | ●●● | ●●● | ●● | ○ | DX |
| Enqueue job API | Must | M | M | M | ●●● | ●●● | ●● | ●● | ●●● | ●● | ●●● | ●●● | ●●● | ●●● | ●●● | ● | North-star |
| Delayed enqueue | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●●● | ●● | ●● | ●●● | ●●● | ●●● | ●●● | ○ | Scheduler clock |
| Job payload size limits | Must | M | M | M | ●● | ●● | ●● | ●●● | ●● | ●● | ●● | ●● | ●● | ●● | ●● | ● | Security/COGS |
| Idempotency keys | Must | M | M | M | ●● | ●●● | ●●● | ●● | ●● | ●● | ●● | ●● | ●● | ● | ●● | ○ | Dedup store |
| Worker pool managed | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ● | ●● | ●●● | ● | ● | ● | ● | ● | vs DIY |
| Bring-your-own worker runtime | Should | P | G | E | ●● | ●● | ●●● | ●●● | ●●● | ●●● | ●● | ●●● | ●●● | ●●● | ●● | ●● | Isolation model |
| Job cancellation | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●● | ●● | ●● | ●●● | ●●● | ●● | ●● | ○ | Cooperative cancel |
| Job timeout | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●● | ● | Heartbeats later |
| Dead-letter queue | Must | M | M | M | ●● | ●● | ●● | ●●● | ●● | ●●● | ●● | ●●● | ●● | ●● | ●● | ○ | After max retries |
| Pause queue | Should | P | G | E | ●● | ●● | ●●● | ●● | ● | ●● | ● | ●●● | ●●● | ●● | ● | ○ | Ops control |
| Drain queue | Should | — | G | E | ●● | ● | ●● | ●● | ● | ●● | ● | ●● | ●● | ●● | ● | ○ | Depends pause |
| Per-queue concurrency | Must | M | M | M | ●●● | ●● | ●●● | ●● | ●● | ●● | ●● | ●●● | ●●● | ●●● | ●● | ○ | Fairness |
| Unique jobs | Should | P | G | E | ●● | ●● | ●● | ● | ● | ● | ● | ●●● | ●●● | ●● | ● | ○ | Dedupe index |
| Job priority field | Must | M | M | M | ●● | ●● | ●● | ●● | ● | ●● | ● | ●●● | ●●● | ●● | ● | ○ | See priorities |
| Batch enqueue | Should | — | G | E | ●● | ●●● | ●● | ●● | ●● | ●● | ●● | ●● | ●● | ●● | ●● | ○ | API + metering |
| Job tags / labels | Should | P | G | E | ●● | ●● | ●● | ● | ● | ● | ● | ●● | ●● | ● | ● | ○ | Search/index |
| Stalled job detection | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●● | ●● | ●● | ●●● | ●●● | ●● | ●● | ○ | Lease/heartbeat |

---

### 19.2 B — Scheduling

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | GCT | Az | CF | Bull | Side | Cel | QSt | Cron | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|-----|----|----|------|------|-----|-----|------|------------------|
| Cron expressions | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | Parser + TZ |
| One-shot schedule | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●●● | ●● | ●● | ●●● | ●● | ●● | ●●● | ● | Delayed jobs |
| Timezone-aware cron | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●● | ●● | ●● | ●● | ●● | ●● | ●● | ●● | TZ DB |
| Calendar skips / blackouts | Could | — | P | E | ● | ●● | ●● | ● | ● | ●● | ○ | ● | ● | ● | ● | ○ | Workflow calendars |
| Schedule concurrency policy (forbid/overlap/replace) | Must | M | M | M | ●● | ●●● | ●●● | ●● | ●● | ●● | ● | ●●● | ●● | ●● | ●● | ○ | Critical footgun |
| Schedule CRUD UI | Must | M | M | M | ●●● | ●●● | ●● | ● | ● | ● | ● | ● | ● | ● | ●● | ●● | Dashboard |
| Missed run catch-up policy | Should | P | G | E | ●● | ●●● | ●●● | ●● | ●● | ●● | ● | ●● | ●● | ●● | ●● | ● | Clock continuity |

---

### 19.3 C — Retries & failures

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | GCT | Az | CF | Bull | Side | Cel | QSt | Cron | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|-----|----|----|------|------|-----|-----|------|------------------|
| Automatic retries | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ● | Core promise |
| Exponential backoff | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●● | ●●● | ●● | ●●● | ●●● | ●●● | ●●● | ○ | Jitter |
| Full jitter | Should | M | M | M | ●● | ●● | ●● | ●● | ● | ●● | ● | ●● | ●● | ●● | ●● | ○ | Thundering herd |
| Per-error retry policies | Should | P | G | E | ●● | ●●● | ●●● | ●● | ● | ●● | ● | ●● | ●● | ●● | ●● | ○ | Classification |
| Manual retry from UI | Must | M | M | M | ●●● | ●●● | ●● | ● | ● | ● | ● | ●● | ●● | ● | ●● | ○ | Authz |
| Retry storm protection | Must | M | M | M | ●● | ●● | ●● | ●● | ● | ●● | ●● | ● | ● | ● | ●● | ○ | Metering + safety |
| Poison message handling | Must | M | M | M | ●● | ●● | ●● | ●●● | ●● | ●●● | ●● | ●●● | ●● | ●● | ●● | ○ | DLQ |
| Failure webhooks | Should | P | G | E | ●● | ●●● | ●● | ●● | ● | ●● | ●● | ● | ● | ● | ●●● | ○ | Signing secrets |
| On-failure job chaining | Should | — | G | E | ●● | ●●● | ●●● | ●● | ● | ●● | ● | ●● | ●● | ●● | ● | ○ | Workflows help |

---

### 19.4 D — Workflows & durable execution

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | GCT | Az | CF | Bull | Side | Cel | QSt | Cron | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|-----|----|----|------|------|-----|-----|------|------------------|
| Sequential steps | Must | P | G | E | ●●● | ●●● | ●●● | ●●● | ● | ●●● | ●● | ● | ●● | ●● | ● | ○ | MVP: light chains |
| Parallel steps / fan-out | Should | — | G | E | ●●● | ●●● | ●●● | ●●● | ● | ●●● | ●● | ● | ●● | ●●● | ● | ○ | Orchestrator |
| Fan-in / join | Should | — | G | E | ●● | ●●● | ●●● | ●●● | ○ | ●●● | ● | ● | ● | ●●● | ○ | ○ | State store |
| Sleep / wait durable | Should | P | G | E | ●●● | ●●● | ●●● | ●●● | ● | ●●● | ●● | ●● | ●● | ●● | ●●● | ○ | Timer service |
| Wait for external event/signal | Could | — | P | E | ●● | ●●● | ●●● | ●●● | ○ | ●●● | ● | ○ | ○ | ● | ● | ○ | Temporal strength |
| Saga / compensation | Could | — | P | E | ●● | ●● | ●●● | ●● | ○ | ●● | ○ | ○ | ○ | ● | ○ | ○ | Advanced |
| Deterministic replay durable exec | Could | — | P | E | ●● | ●● | ●●● | ● | ○ | ●●● | ○ | ○ | ○ | ○ | ○ | ○ | Do not fake |
| Workflow versioning | Should | — | G | E | ●● | ●● | ●●● | ●● | ○ | ●● | ● | ○ | ○ | ● | ○ | ○ | Code evolve |
| Visual workflow map UI | Should | — | G | E | ●● | ●●● | ●● | ●●● | ○ | ●● | ○ | ○ | ○ | ○ | ○ | ○ | Depends tracing |
| Max workflow size guards | Must | P | G | E | ●● | ●● | ●●● | ●● | ○ | ●● | ● | ○ | ○ | ● | ● | ○ | COGS |

**Decision:** MVP ships **job chains / limited steps**, not full Temporal-class durable execution.  
**Tradeoff:** Lose some Inngest/Temporal bake-offs early; win clarity and delivery speed.

---

### 19.5 E — Priorities, rate limits, concurrency

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | GCT | Az | CF | Bull | Side | Cel | QSt | Cron | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|-----|----|----|------|------|-----|-----|------|------------------|
| Priority queues | Must | M | M | M | ●● | ●● | ●● | ●● | ● | ●● | ● | ●●● | ●●● | ●● | ● | ○ | Bull migrants expect |
| Weighted fair scheduling | Could | — | P | E | ● | ● | ●● | ●● | ● | ●● | ● | ● | ● | ● | ○ | ○ | Advanced |
| Global rate limit | Must | M | M | M | ●● | ●●● | ●● | ●● | ●● | ●● | ●●● | ●●● | ●● | ●● | ●●● | ○ | Abuse + fairness |
| Per-tenant rate limit | Must | M | M | M | ●● | ●● | ●● | ●● | ●● | ●● | ●● | ● | ● | ● | ●● | ○ | Multi-tenant |
| Per-key rate limit | Should | P | G | E | ●● | ●●● | ●● | ● | ● | ● | ●● | ●●● | ●● | ●● | ●● | ○ | API patterns |
| Concurrency limits org-wide | Must | M | M | M | ●●● | ●●● | ●● | ●● | ●● | ●● | ●●● | ●● | ●● | ●● | ●● | ● | Entitlements |
| Burst tokens | Could | — | G | E | ● | ●● | ● | ●● | ● | ● | ●● | ● | ● | ● | ● | ○ | UX complexity |
| Queue-specific QoS classes | Should | — | G | E | ● | ● | ●● | ●● | ● | ●● | ● | ●● | ●● | ●● | ○ | ○ | Priority++ |

---

### 19.6 F — Metrics, logs, traces

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | GCT | Az | CF | Bull | Side | Cel | QSt | Cron | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|-----|----|----|------|------|-----|-----|------|------------------|
| Run history list | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ● | ●● | ●● | ●● | ●●● | ● | ●● | ● | Index |
| Per-run logs | Must | M | M | M | ●●● | ●●● | ●● | ●● | ● | ●● | ●● | ● | ●● | ● | ● | ○ | Retention tiers |
| Structured log fields | Should | P | G | E | ●● | ●●● | ●● | ●●● | ● | ●● | ●● | ● | ● | ● | ● | ○ | Parsing |
| Metrics: throughput | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●● | ●●● | ●●● | ●● | ●●● | ●● | ●● | ● | Emit |
| Metrics: latency | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ● | ●●● | ●● | ●● | ●● | ●● | ● | ○ | Histograms |
| Metrics: error rate | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ● | ●●● | ●● | ●● | ●●● | ●● | ●● | ● | Alerts later |
| Dashboards built-in | Must | M | M | M | ●●● | ●●● | ●● | ●● | ● | ●● | ●● | ● | ●● | ● | ●● | ● | UI |
| Prometheus export | Should | — | G | E | ●● | ●● | ●●● | ●●● | ●● | ●●● | ●● | ●● | ●●● | ●● | ● | ○ | Enterprise love |
| OpenTelemetry traces | Should | P | G | E | ●● | ●●● | ●●● | ●●● | ● | ●●● | ●● | ● | ● | ● | ● | ○ | Propagation |
| Log search | Should | P | G | E | ●● | ●●● | ●● | ●●● | ● | ●● | ●● | ● | ● | ● | ● | ○ | Index cost |
| Retention controls | Must | M | M | M | ●● | ●● | ●● | ●●● | ●● | ●●● | ●● | ● | ● | ● | ●● | ● | Billing link |
| Export logs | Should | — | G | E | ●● | ●● | ●● | ●●● | ● | ●●● | ●● | ● | ● | ● | ● | ○ | Egress $ |
| Alerting rules | Should | P | G | E | ●● | ●●● | ●● | ●●● | ● | ●●● | ●● | ● | ●● | ● | ● | ○ | Notify channels |
| Anomaly detection | Could | — | — | E | ● | ● | ● | ●● | ○ | ●● | ● | ○ | ○ | ○ | ○ | ○ | ML later |

---

### 19.7 G — Dashboard

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | CF | Bull | Side | Cel | QSt | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|----|------|------|-----|-----|------------------|
| Runs explorer | Must | M | M | M | ●●● | ●●● | ●●● | ●● | ●● | ●● | ●●● | ● | ●● | Core |
| Queue health view | Must | M | M | M | ●● | ●● | ●● | ●● | ●● | ●●● | ●●● | ●● | ● | Depth/lag |
| Flame / timeline per run | Should | P | G | E | ●●● | ●●● | ●●● | ●● | ● | ○ | ● | ○ | ● | Workflows |
| Org usage & billing widgets | Must | M | M | M | ●● | ●● | ●● | ●●● | ●● | ○ | ○ | ○ | ●● | Commercial |
| API key management UI | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●●● | ○ | ○ | ○ | ●●● | Security |
| Dark mode | Should | M | M | M | ●●● | ●●● | ●● | ● | ●● | ● | ● | ● | ●● | Design system |
| Keyboard navigation | Should | P | G | E | ●● | ●● | ●● | ● | ● | ● | ● | ● | ● | A11y |
| Saved views / filters | Could | — | G | E | ●● | ●● | ●● | ●● | ● | ● | ● | ○ | ● | Nice-to-have |
| Impersonation (support) | Won’t MVP | — | — | E | ? | ? | ●● | ●●● | ? | ○ | ○ | ○ | ○ | Audit heavy |

---

### 19.8 H — SDK languages

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | CF | Bull | Side | Cel | QSt | River | Faktory | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|----|------|------|-----|-----|-------|---------|------------------|
| TypeScript/Node SDK | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●●● | ●●● | ○ | ○ | ●●● | ○ | ●● | First |
| Python SDK | Should | — | G | E | ● | ●● | ●●● | ●●● | ● | ○ | ○ | ●●● | ● | ○ | ●● | Celery migrants |
| Go SDK | Could | — | P | E | ● | ● | ●●● | ●●● | ● | ○ | ○ | ○ | ● | ●●● | ●●● | River overlap |
| Ruby SDK | Could | — | — | E | ○ | ○ | ●●● | ●● | ○ | ○ | ●●● | ○ | ○ | ○ | ●●● | Sidekiq world |
| Java/Kotlin SDK | Could | — | — | E | ○ | ○ | ●●● | ●●● | ○ | ○ | ○ | ○ | ○ | ○ | ●● | Enterprise |
| HTTP-only enqueue | Must | M | M | M | ●● | ●● | ●● | ●●● | ●●● | ● | ● | ● | ●●● | ● | ●● | Polyglot bridge |
| Local emulator / dev server | Must | M | M | M | ●●● | ●●● | ●● | ●● | ●● | ●●● | ●●● | ●●● | ●● | ●●● | ●● | DX critical |
| Type-safe job payloads | Must | M | M | M | ●●● | ●●● | ●● | ● | ●● | ●● | ●● | ● | ●● | ●● | ● | TS first |

---

### 19.9 I — CLI

| Capability | MoSCoW | MVP | G | E | Notes |
|------------|--------|-----|---|---|-------|
| Login / auth device flow | Must | M | M | M | Secrets never in logs |
| Deploy / sync project config | Should | P | G | E | Config-as-code |
| Tail logs | Must | M | M | M | Dev love |
| Trigger job | Must | M | M | M | Debug |
| List runs | Must | M | M | M | |
| Manage schedules | Should | P | G | E | |
| Whoami / org switch | Must | M | M | M | Multi-org |
| CI-friendly noninteractive | Should | P | G | E | Tokens |

Competitors: Trigger/Inngest strong CLI culture; hyperscalers use their CLIs; DIY often script wrappers.

---

### 19.10 J — Auth, orgs, RBAC

| Capability | MoSCoW | MVP | G | E | Trig | Inng | Temp | AWS | CF | Bull | Dependency notes |
|------------|--------|-----|---|---|------|------|------|-----|----|------|------------------|
| Email/OAuth signup | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●●● | ○ | PLG |
| Organizations | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●●● | ○ | Billing boundary |
| Projects / apps | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●●● | ○ | Isolation |
| Environments (dev/stage/prod) | Should | P | G | E | ●●● | ●●● | ●● | ●●● | ●● | ● | Growth |
| API keys (scoped) | Must | M | M | M | ●●● | ●●● | ●●● | ●●● | ●●● | ○ | Hash at rest |
| Member invite | Must | P | G | E | ●●● | ●●● | ●●● | ●●● | ●●● | ○ | Seats |
| Roles (admin/developer/viewer) | Must | P | G | E | ●● | ●●● | ●●● | ●●● | ●● | ○ | Team plan |
| Fine-grained RBAC | Should | — | P | E | ● | ●● | ●● | ●●● | ●● | ○ | Enterprise |
| Audit log | Should | P | G | E | ●● | ●● | ●●● | ●●● | ●● | ○ | Retention |
| SAML SSO | Must (Ent) | — | — | E | ●● | ●●● | ●●● | ●●● | ●●● | ○ | Sales trigger |
| SCIM provisioning | Should | — | — | E | ● | ●● | ●●● | ●●● | ●● | ○ | IdP sync |
| Session security (MFA) | Should | P | G | E | ●● | ●●● | ●●● | ●●● | ●●● | ○ | Account takeover |

---

### 19.11 K — Billing & commercial

| Capability | MoSCoW | MVP | G | E | Notes |
|------------|--------|-----|---|---|-------|
| Free plan hard caps | Must | M | M | M | No silent charge |
| Pro self-serve | Must | M | M | M | Stripe |
| Team self-serve | Should | — | G | E | Seats |
| Usage dashboard | Must | M | M | M | Trust |
| Overage billing | Must | M | M | M | Spend caps |
| Spend limits | Must | M | M | M | Anti bill-shock |
| Annual plans | Should | P | G | E | Discount |
| Credits / coupons | Should | P | G | E | Growth |
| Invoice history | Must | M | M | M | |
| Enterprise quotes / overrides | Must (Ent) | — | P | E | Sales-assist |
| Marketplace payouts | Won’t | W | W | — | Future ecosystem |

---

### 19.12 L — Enterprise & compliance

| Capability | MoSCoW | MVP | G | E | Temp | AWS | Trig/Inng | Notes |
|------------|--------|-----|---|---|------|-----|-----------|-------|
| SOC 2 Type II | Must (Ent motion) | — | P | E | ●●● | ●●● | ●●→●●● | Start early |
| DPA / GDPR tools | Must | P | G | E | ●●● | ●●● | ●●● | Data deletion |
| HIPAA / BAA | Could | — | — | E | ●● | ●●● | ? | Vertical |
| Penetration test reports | Should | — | P | E | ●●● | ●●● | ●● | Under NDA |
| Custom MSA / SLA | Must | — | — | E | ●●● | ●●● | ●●● | Legal |
| Dedicated support / CSM | Should | — | P | E | ●●● | ●●● | ●● | ACV-based |
| Private slack channel | Could | — | — | E | ●● | ●● | ●● | |
| On-prem / self-host | Won’t | W | W | W* | ●● | N/A | varies | *revisit Year 3 |
| Customer-managed keys (CMEK) | Could | — | — | E | ●● | ●●● | ● | Hard |

---

### 19.13 M — Multi-region & networking

| Capability | MoSCoW | MVP | G | E | Notes |
|------------|--------|-----|---|---|-------|
| Single region GA | Must | M | M | M | Pick one carefully |
| Multi-region control plane | Should | — | P | E | Complexity |
| Data residency selection | Should | — | — | E | Enterprise |
| Active-active jobs | Could | — | — | E | Conflict rules |
| Private link / VPC peering | Should | — | — | E | Sales trigger |
| IP allowlists | Should | — | G | E | Dashboard/API |
| Regional failover RPO documented | Must (Ent) | — | P | E | Honesty |

---

### 19.14 N — Platform security

| Capability | MoSCoW | MVP | G | E | Notes |
|------------|--------|-----|---|---|-------|
| TLS everywhere | Must | M | M | M | |
| Secret encryption at rest | Must | M | M | M | KMS |
| Tenant isolation | Must | M | M | M | Hard multi-tenant |
| Signed webhooks | Should | P | G | E | |
| WAF / DDoS posture | Must | M | M | M | Edge |
| Vulnerability disclosure program | Should | — | G | E | |
| SBOM for SDKs | Could | — | G | E | Enterprise asks |

---

### 19.15 O — DevOps & quality

| Capability | MoSCoW | MVP | G | E | Notes |
|------------|--------|-----|---|---|-------|
| Status page | Must | M | M | M | Trust |
| Public SLOs | Should | P | G | E | |
| Chaos testing internally | Should | P | G | E | Phase 10 |
| Migration guides (Bull/Side/Celery) | Must | P | G | E | GTM |
| Terraform provider | Could | — | G | E | Enterprise IaC |
| Config-as-code | Should | P | G | E | CLI sync |

---

### 19.16 P — Ecosystem

| Capability | MoSCoW | MVP | G | E | Notes |
|------------|--------|-----|---|---|-------|
| Official templates | Must | M | M | M | Activation |
| Example apps | Must | M | M | M | |
| Community Discord | Should | M | M | M | Support load watch |
| Partner directory | Could | — | G | E | Business model |
| Connector marketplace | Won’t | W | W | — | Gate on density |
| AI job helpers | Could | — | P | E | Differentiate carefully |

---

## 20. MoSCoW Rollup by Stage

### 20.1 MVP Must (summary list)

- Auth + org + project  
- `enqueue`, delay, cron (TZ), retries+backoff+DLQ  
- Managed workers, concurrency, rate limits, priorities (basic)  
- Run logs + core metrics + dashboard explorer  
- TS SDK + HTTP + local/dev + CLI basics  
- Free hard caps + Pro billing + usage UI + spend limits  
- Status page, encryption, tenant isolation  
- Templates / quickstart  

### 20.2 Growth Should/Must additions

- Team seats/RBAC, environments  
- Richer workflows (parallel/fan-in), deeper OTel/metrics export  
- Python SDK, alerting, log search  
- Annual plans, credits, partner seeds  
- IP allowlists, stronger audit  

### 20.3 Enterprise Must additions

- SAML/SCIM, custom MSA/SLA, residency, private networking options  
- Advanced RBAC, SIEM export, SOC2  
- Multi-region story, CMEK evaluation, CSM  

### 20.4 Explicit Won’t (near-term)

- Marketplace payouts  
- On-prem self-host as productized SKU  
- Full Temporal-parity deterministic workflow VM at MVP  
- Ruby/Java SDKs before Python/Go signals  
- Lifetime deals / unlimited free compute  

---

## 21. Competitor Gap → Jobinn Exploits (Matrix-derived)

| Gap theme | Who leaves the gap | Jobinn response stage |
|-----------|--------------------|-----------------------|
| Redis/broker ops pain | Bull, Sidekiq, Celery | MVP managed workers |
| Event mental model friction | Inngest | MVP classic jobs vocabulary |
| Temporal complexity | Temporal | Growth progressive workflows |
| Hyperscaler DX maze | AWS/GCP/Azure | MVP unified product |
| Edge job depth | Cloudflare, QStash | Growth long-job + UI depth |
| Cron outgrowth | Render/Railway | MVP schedules + retries + DLQ |
| Billing clarity | Usage peers | MVP spend limits + definitions |
| Polyglot DIY without cloud | Faktory, River | Growth HTTP + Go/Python SDKs |

---

## 22. Future Expansion

- Expand matrix into machine-readable YAML for entitlement codegen.  
- Add AI-pipeline-specific capability rows.  
- Per-competitor last-verified timestamps.  
- Customer-requested row intake process with MoSCoW committee.

---

## 23. Implementation Order (Capability Delivery)

1. **Spine:** Auth → enqueue → queue → worker → retry → logs → dashboard.  
2. **Safety:** rate limits, concurrency, DLQ, spend/quotas.  
3. **Schedules:** cron + policies.  
4. **Billing:** Free/Pro metering.  
5. **DX polish:** CLI, local, templates.  
6. **Priorities + richer metrics.**  
7. **Team:** seats, RBAC, environments.  
8. **Workflows Growth.**  
9. **Python SDK + alerting + exports.**  
10. **Enterprise:** SSO, residency, private net, SLA.  
11. **Durable execution depth** only after workflow basics proven.  
12. **Marketplace** after partner density gate.

---

## 24. Performance / Security / Testing cross-checks

| Concern | Matrix enforcement |
|---------|-------------------|
| Security | No public unauthenticated run URLs in MVP Must without authz design |
| Performance | Retention & search marked Growth due to cost |
| Testing | Every MVP Must maps to Phase 10 test plan IDs (later) |
| Entitlements | Billing rows gate Team/Ent features |

---

## 25. Review Checklist

- [ ] Legend complete (stages, MoSCoW, competitor symbols)  
- [ ] Domains A–P covered with tables  
- [ ] MVP Must spine sufficient for north-star DX  
- [ ] Enterprise features not required for MVP architecture dead-ends  
- [ ] Dependencies documented (mermaid + notes column)  
- [ ] Won’t list explicit  
- [ ] Competitor gaps mapped to stages  
- [ ] Pricing entitlement alignment checked vs `07-pricing-strategy.md`  
- [ ] Competitor honesty caveat present  
- [ ] Security/performance/testing implications noted  
- [ ] Implementation order sequenced  
- [ ] No implementation code  
- [ ] Decisions include alternatives (workflows depth, SDK order, self-host Won’t)  

---

## Document Control

| Version | Date | Author role | Notes |
|---------|------|-------------|-------|
| 0.1 | 2026-09-09 | Principal PM / Architect | Initial exhaustive feature matrix for Phase 0 |
