# Multi-Region Strategy — Jobinn (Design)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-15` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | **Draft** — authorized 2026-09-09 — **design-only / post-MVP** |
| **Owner** | Principal Software Architect / DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`12-storage-architecture.md`](./12-storage-architecture.md), [`14-deployment-topology.md`](./14-deployment-topology.md), [`13-metrics-monitoring.md`](./13-metrics-monitoring.md) |
| **Blocks** | Nothing for MVP ship — **gates Enterprise residency / GA multi-region claims** |
| **Quality bar** | Stripe region honesty · Supabase residency clarity · no false active-active marketing |

---

## 1. Purpose

This document is a **post-MVP design** for Jobinn multi-region operation: active-passive vs active-active, data residency, routing, conflict rules, and RPO/RTO **product-claim placeholders** aligned with Phase 0. It also lists what MVP **must not paint into a corner**, including **region pin per org/project**.

Phase 0 MVP explicitly **WON’T** ship multi-region active-active or customer-selectable residency (`10-mvp-scope.md`). Enterprise scope requires extension points for residency without rewrite (`11-enterprise-scope.md`). This doc is that extension-point contract.

**Not an implementation plan for beta.** No app/IaC code.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MR-G1 | Choose a first multi-region posture (likely active-passive) with tradeoffs | ADR table approved |
| MR-G2 | Align RPO/RTO language with Phase 0 durability/availability claims | No contradiction with NFR-02 / NFR-03 |
| MR-G3 | Define residency & region pin model | Org/project `home_region` |
| MR-G4 | Specify conflict rules before any active-active experiment | Engineers cannot invent merge semantics later |
| MR-G5 | List MVP non-negotiable escape hatches | Architecture review checklist green |
| MR-G6 | Keep control-plane vs data-plane residency implications explicit | Enterprise trust doc can cite this |

### 2.1 Non-goals

- Shipping second region in MVP.
- Solving CRDTs for job state.
- Global perfectly consistent dashboard queries across regions on day one.
- Choosing final CDN/DNS vendor SKUs.

---

## 3. Scope

### 3.1 In scope (design)

- Active-passive vs active-active comparison
- Data residency / pin model
- Request routing
- Replication & conflict rules
- RPO/RTO placeholders as **product claims** (not contracted until GA packaging)
- MVP corner-avoidance list
- Observability / failover implications

### 3.2 Out of scope

| Topic | Notes |
|-------|-------|
| MVP single-region EKS topology | [`14-deployment-topology.md`](./14-deployment-topology.md) |
| Physical schema cross-region | Phase 3 cites pins only |
| Legal DPA text | Enterprise / legal |

### 3.3 Acceptance for “design complete”

- [x] First-wave posture selected (active-passive).
- [x] Pin model documented.
- [x] MVP anti-corner list reviewed by architecture.
- [x] Claim placeholders do not exceed Phase 0 promises.

---

## 4. Requirements

### 4.1 Functional (future)

| ID | Requirement | Priority | Wave |
|----|-------------|----------|------|
| MR-R01 | Customer can pin org or project to a **home region** | P0 | Enterprise residency |
| MR-R02 | Job data + payloads reside in home region unless explicit consent to replicate | P0 | Enterprise |
| MR-R03 | Enqueue ACK remains persist-before-ACK **in the home region** | P0 | Always |
| MR-R04 | Failover runbook exists for active-passive promotion | P0 | First multi-region |
| MR-R05 | Cross-region enqueue without pin misroute is rejected or redirected safely | P0 | Residency |
| MR-R06 | Control plane may be global with documented metadata leakage implications | P1 | Enterprise trust |
| MR-R07 | Active-active for the same project is **opt-in / later** and conflict-ruled | P2 | Later |

### 4.2 Non-functional — claim placeholders (align Phase 0)

These are **architecture targets / marketing placeholders**, not beta contracts. Contracted SLOs need GA legal review.

| Claim ID | Placeholder target | Phase 0 alignment |
|----------|--------------------|-------------------|
| **MR-C1 ACK RPO** | **RPO ≈ 0** for acknowledged enqueues within home region (sync commit / equivalent) | NFR-02; G-REL-2 |
| **MR-C2 Regional availability** | **99.9%** monthly enqueue availability aspirational (measure from beta) | NFR-03; G-REL-1 99.5% beta / 99.9% GA aspirational |
| **MR-C3 Enqueue latency** | p99 ≤ **200 ms** region-local aspirational; beta guardrail **500 ms** | NFR-01; G-PERF-1 |
| **MR-C4 Failover RPO (passive)** | **RPO minutes** (async replica lag) unless sync standby sold | Must **not** claim RPO≈0 across failover without sync |
| **MR-C5 Failover RTO** | **RTO ≤ 1 hour** placeholder for regional failover Sev-1 (ops refine) | Continuity summary in enterprise scope |
| **MR-C6 Backup restore RTO** | **≤ 4 hours** single-region catastrophic restore placeholder | Storage doc |

**Honesty rule:** Never market “multi-region durable ACK” as RPO≈0 unless the ACK path sync-replicates or pins to a single writer region.

### 4.3 Decision — First multi-region posture (ADR)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Active-active all projects everywhere | Latency everywhere | Conflicts, residency violations, huge complexity | **Reject** as first wave |
| B. **Active-passive** (warm standby region) | Clear RPO/RTO story; operable | Failover drama; write region sticky | **Select for first multi-region wave** |
| C. Active-active **per pin** (each project single-writer region; many regions live) | Residency + local latency | Routing + capacity complexity | **Select as residency model** (orthogonal to failover) |
| D. Customer-managed BYO region day one | Enterprise appeal | Support nightmare | Defer |

**Summary:**

1. **MVP:** single region (e.g. `us-east-1`).  
2. **Wave 1 multi-region:** **region pin** (single-writer per project) + optional **active-passive DR** pair.  
3. **Wave 2+:** additional pins (EU, APAC); true active-active same aggregate **only** with explicit conflict rules (likely never for job row SoR).

---

## 5. Architecture

### 5.1 Target mental model

```mermaid
flowchart TB
  subgraph Global["Control plane light / global edge"]
    DNS[Geo / latency DNS]
    AUTH[Auth / session / billing metadata]
  end

  subgraph R1["Region A — home for Project P"]
    APIa[api]
    WRKa[worker]
    PGa[(Postgres primary)]
    RD1[(Redis)]
    S3a[(S3)]
  end

  subgraph R2["Region B — passive / other homes"]
    APIb[api standby or other pins]
    PGb[(Postgres replica / other primary)]
    S3b[(S3)]
  end

  DNS --> APIa
  DNS --> APIb
  AUTH -.->|metadata only; document leakage| R1
  APIa --> PGa & RD1 & S3a
  PGa -.->|async DR replicate| PGb
```

### 5.2 Region pin

| Entity | Pin field | Rule |
|--------|-----------|------|
| Organization | `home_region` default | Default for new projects |
| Project | `home_region` | **Authoritative** for job SoR + blobs |
| Environment | Inherits project | No split-brain env across regions in v1 |

Workers and API keys are **region-scoped** in practice: a worker connected in EU must claim EU-pinned projects only (or reconnect to correct regional endpoint).

### 5.3 Control plane vs data plane

Per enterprise scope: **residency is a data-plane property**.  

| Data | Residency expectation |
|------|----------------------|
| Job rows, attempts, payloads | Home region |
| Outbox | Home region |
| Redis leases | Home region (not replicated as truth) |
| Billing, org name, user emails | May be global — **disclose** |
| Aggregated metrics | Ops may centralize; product analytics anonymize |

---

## 6. Folder Structure

Future packages (do not build in MVP beyond stubs/comments):

```text
packages/
  application-*/ports/
    region-resolver.ts          # maps project → endpoint/region
  infra-routing-edge/           # later
  infra-jobs-postgres/          # DSN per region in composition root
apps/api/
  composition-root wires regional clients
infra/k8s/overlays/
  prod-us-east-1/
  prod-eu-west-1/
```

MVP: reserve `home_region` in logical model ([`12-storage-architecture.md`](./12-storage-architecture.md)); no routing package required.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Edge[Edge router]
  Edge --> RR[RegionResolver]
  RR --> APIu[api us-east-1]
  RR --> APIe[api eu-west-1]
  APIu --> SoRu[Regional SoR]
  APIe --> SoRe[Regional SoR]
  Failover[DR controller / runbook] --> Promote[Promote passive]
```

| Component | Responsibility |
|-----------|----------------|
| RegionResolver | Pin lookup + endpoint selection |
| Regional api/worker | Entire job lifecycle for pinned projects |
| DR controller | Human/automated promote passive → active |
| Global auth (optional) | Issue tokens including `home_region` claim |

---

## 8. Data Flow

### 8.1 Enqueue with pin (future)

```text
Client → global endpoint or regional URL
  → resolve project home_region
  → if wrong region: 307/409 with correct base URL (SDK follows)
  → persist in home region Postgres (+ blob)
  → ACK
```

### 8.2 Active-passive failover

```text
Detect primary region failure
  → stop writers (fence)
  → promote Postgres replica (accept MR-C4 RPO)
  → redirect DNS / config
  → workers reconnect
  → accept new enqueues
```

Leases in Redis are **abandoned**; in-flight attempts marked lost/retry per product rules after fence.

---

## 9. Sequence / Mermaid

### 9.1 Misrouted enqueue

```mermaid
sequenceDiagram
  participant SDK
  participant Edge as Edge us-east-1
  participant RES as RegionResolver
  participant EUapi as api eu-west-1

  SDK->>Edge: enqueue project EU
  Edge->>RES: lookup pin
  RES-->>Edge: home=eu-west-1
  Edge-->>SDK: 409 / 307 Location regional base URL
  SDK->>EUapi: enqueue
  EUapi-->>SDK: ACK
```

### 9.2 Passive promotion (simplified)

```mermaid
sequenceDiagram
  participant Oncall
  participant DNS
  participant PGas as Region A primary
  participant PGbs as Region B standby

  Oncall->>PGas: fence writes (if partial)
  Oncall->>PGbs: promote
  Oncall->>DNS: cut traffic to B
  Note over PGbs: RPO = replication lag (MR-C4)
```

---

## 10. Database (logical)

| Concern | Multi-region rule |
|---------|-------------------|
| Job aggregate | **Single-writer region** = home_region |
| Replication DR | Async physical/logical replica for passive |
| Object storage | Replicate only with consent; else restore from backups |
| Redis | Per-region; never cross-region lease sharing |
| IDs | Globally unique (`ULID`/`UUIDv7`) so rows can move if ever migrated |
| Migrations | Expand/contract compatible across rolling regional deploys |

**Conflict rules (normative for future):**

| Scenario | Rule |
|----------|------|
| Two writers same `job_id` in two regions | **Forbidden** — pin enforces single writer |
| Dual-active accidental split brain | Fence via epoch / region generation; lose unfenced writes; page Sev-1 |
| Dashboard read from other region | Stale-ok secondary **only** if product marks eventually consistent; default read-local |
| Re-pin project to new region | Offline migration tool; dual-write window forbidden without ADR |

---

## 11. Interfaces

```text
RegionResolver
  resolve(projectId): { region, apiBaseUrl }

RegionalEndpoints (SDK config)
  baseUrls: { "us-east-1": "...", "eu-west-1": "..." }
  defaultRegion: from project metadata

Admin (enterprise)
  setResidency(orgId|projectId, region)
```

Token/API key metadata should carry `home_region` to fail fast.

---

## 12. API Design

| API | Behavior |
|-----|----------|
| Enqueue on wrong region | **409 Region Mismatch** or **307** with `Location` — pick one in Phase 4/7; prefer SDK-friendly **307/redirect** or explicit error with `correct_base_url` |
| `GET /v1/projects/{id}` | Returns `home_region` |
| Enterprise `setResidency` | Async migration job; not instant flip |

Public docs must not claim global single endpoint with strong residency until resolver exists.

---

## 13. Events

| Event | Purpose |
|-------|---------|
| `project.region_pinned` | Audit |
| `project.region_migration_started/completed` | Ops + customer |
| `platform.region_failover` | Sev-1 audit |

Do not replicate all domain events globally by default (residency).

---

## 14. Security

| Topic | Rule |
|-------|------|
| Residency misconfig | Treat as security/privacy incident class |
| Cross-region admin | Break-glass only; audited |
| Replication consent | Explicit for payloads |
| Encryption | Per-region KMS keys preferred for enterprise |
| Tenancy | Unchanged — pin ≠ isolation substitute |

---

## 15. Performance

| Path | Expectation |
|------|-------------|
| Region-local enqueue | NFR-01 targets |
| Cross-ocean without pin fix | Do not optimize — **redirect** |
| Passive lag | Monitor replication delay; alert before claiming DR ready |
| Global auth hop | Keep out of enqueue p99 critical path where possible |

---

## 16. Testing (when built)

| Test | Intent |
|------|--------|
| Pin routing | Wrong-region enqueue rejected/redirected |
| Failover drill | Quarterly game day; measure RTO vs MR-C5 |
| Residency | Automated check: no job row outside home region store |
| Split brain | Simulate dual writers → fence |

---

## 17. What MVP must not paint into a corner

| Anti-pattern | Instead |
|--------------|---------|
| Hardcode `us-east-1` in SDKs/domain | Config + future `home_region` |
| Globally unique **sequential** ints as public IDs | ULID/UUID |
| Redis as SoR (blocks regional truth) | Postgres SoR ([`12`](./12-storage-architecture.md)) |
| Payloads only in DB without blob port | `BlobStore` already regionalizable |
| Single global connection string in domain | Composition root / resolver |
| Metrics labels requiring global job scrape join | Cardinality rules already forbid `job_id` |
| “We are multi-region” marketing in beta | Explicit WON’T list messaging |
| Sync dual-write two regions on enqueue | Violates latency + conflict simplicity |
| Shared Redis across regions | Per-region leases |
| Schema without tenant + region attributes reserved | Logical model reserves pin |

---

## 18. Future Expansion

| Wave | Capability |
|------|------------|
| MVP | Single region; reserve pin fields |
| Growth | Second region pin (e.g. EU); regional endpoints |
| Enterprise | Contractual residency, DPA, private networking |
| Later | Autopilot failover; customer-select DR; dedicated regional cells |
| Not planned without ADR | Active-active same project job SoR |

---

## 19. Implementation Order (post-MVP)

1. Confirm `home_region` on org/project in Phase 3 schema.  
2. Regionalize compose/EKS overlays (second cluster).  
3. RegionResolver + SDK multi-base-url.  
4. Block cross-region claims.  
5. Async DR replica + failover runbook + game days.  
6. Customer-facing residency controls + audit events.  
7. Only then consider read replicas for dashboard.  
8. Active-active remains **out** unless new ADR.

---

## 20. Review Checklist

- [x] Document marked design-only / post-MVP
- [x] Active-passive selected as first failover posture
- [x] Region pin per org/project defined
- [x] Conflict rules forbid dual writers for same job aggregate
- [x] RPO/RTO placeholders aligned with NFR-01/02/03 and guardrails; failover RPO honesty (MR-C4)
- [x] Control vs data plane residency implications stated
- [x] MVP anti-corner list complete
- [x] No implementation code/IaC in this phase
- [x] Links to storage, deployment, metrics, Phase 0 enterprise/MVP docs

---

## 21. References

- [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) — WON’T multi-region; NFRs  
- [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) — residency, continuity  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — G-REL-*, G-PERF-1  
- [`12-storage-architecture.md`](./12-storage-architecture.md)  
- [`14-deployment-topology.md`](./14-deployment-topology.md)  
