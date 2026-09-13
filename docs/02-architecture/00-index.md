# Phase 2 — High-Level Architecture (Index)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P2-00` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Principal Software Architect |
| **Last updated** | 2026-09-09 |
| **Quality bar** | Vercel / Stripe / Supabase / Cloudflare / Temporal |
| **Depends on** | Phase 0 Product (`../00-product/`) — **Ready**; Phase 1 Engineering (`../01-engineering/`) — **Complete / Approved** |
| **Blocks** | Phase 3 Database (`../03-database/`) and all service/schema implementation phases |

---

## 1. Purpose

Phase 2 establishes the **system architecture truth** for JobOrc before any physical schema, service implementation, or infrastructure-as-code is authored.

This phase answers:

1. **What** deployable units exist (control plane, data plane, gateway, worker, dashboard, SDK/CLI boundaries)
2. **How** they communicate (sync HTTPS/REST vs async integration events + transactional outbox)
3. **Where** durability and hot-path latency live (Postgres vs Redis roles; no shared mutable tables across bounded contexts)
4. **Which** technologies are selected for MVP with ADR-style alternatives — **no vague TBD**
5. **When** Phase 3 may start (exit criteria) and what later Phase 2 docs still owe

Without Phase 2, Phase 3 invents tenancy tables that fight plane boundaries; Phase 4 invents dual-write brokers; Phase 7 SDKs invent verbs that drift from **PC-01** `await jobs.enqueue(...)`. Phase 2 is the anti-fragmentation layer for **runtime topology**.

**Documentation-only constraint:** Phase 2 produces architecture documentation only. Interfaces and pseudocode are **contracts**, not implementations. No application code, no SQL migrations, no Kubernetes manifests as source of truth until later phases cite these docs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G2-1 | Freeze control plane vs data plane with unambiguous ownership | Every API route and event maps to exactly one plane |
| G2-2 | Map end-to-end enqueue → persist → schedule/dispatch → worker → retry → observe | Sequence diagrams approved; failure domains named |
| G2-3 | Select MVP communication fabric with replaceable adapters | ADR recorded; ports exist for bus/queue swap |
| G2-4 | Align deployables to pnpm + Turborepo monorepo apps | `apps/api`, `apps/worker`, `apps/dashboard`, `apps/cli` roles locked |
| G2-5 | Preserve Phase 0 PC-01…PC-07 and Phase 1 law without reinterpretation | Every major doc cites contracts and `JOBORC-P1-*` decisions |
| G2-6 | Unblock Phase 3 with high-level store inventory only | Physical schema deferred; store *roles* explicit |
| G2-7 | Produce review checklists that parent can green later | Unchecked `- [ ]` items on every doc |

---

## 3. Scope

### 3.1 In scope (Phase 2)

| Area | Deliverable | Path | Wave |
|------|-------------|------|------|
| Phase index & sequencing | This document | `02-architecture/00-index.md` | A |
| System overview (C4) | Context + containers + failure domains | `01-system-architecture-overview.md` | A |
| Control plane | Auth, orgs, keys, billing entitlements, BFF | `02-control-plane.md` | A |
| Data plane | Queue, lease, worker path, retry, DLQ, backpressure | `03-data-plane.md` | A |
| Service communication | Sync vs async; bus ADR; resilience | `04-service-communication.md` | A |
| API gateway | Edge TLS, auth, rate limit, routing, versioning | `05-api-gateway.md` | A |
| Queue layer | Deep queue semantics & fairness | `06-queue-layer.md` | B |
| Scheduler | Tick model, cron/deferred triggers | `07-scheduler.md` | B |
| Worker runtime | Claim/heartbeat/complete, isolation | `08-worker-runtime.md` | B |
| Dashboard architecture | UI composition over APIs | `09-dashboard-architecture.md` | B |
| SDK boundary | PC-01 client contract | `10-sdk-boundary.md` | B |
| CLI boundary | Dev/ops CLI over APIs | `11-cli-boundary.md` | B |
| Storage architecture | Store roles, retention, encryption | `12-storage-architecture.md` | B |
| Metrics & monitoring | Product + platform telemetry | `13-metrics-monitoring.md` | B |
| Deployment topology | Regions, env, k8s/cloud mapping | `14-deployment-topology.md` | B |
| Multi-region strategy | Design only (MVP single-region) | `15-multi-region-strategy.md` | B |

### 3.2 Explicitly out of scope (later phases)

| Topic | Owning phase | Why deferred |
|-------|--------------|--------------|
| Physical Postgres/Redis schemas, indexes, partitions | Phase 3 | Needs plane + store roles first |
| Concrete OpenAPI path catalog freeze | Phase 4 | Needs DB + architecture |
| Design system / dashboard pixels | Phases 5–6 | Needs personas + API shapes |
| Public SDK surface freeze | Phase 7 | Needs API + naming + architecture |
| Implementation code / IaC as SoT | Phase 12+ | Forbidden until docs authorize |

### 3.3 Relationship to `README.md`

[`README.md`](./README.md) remains a short gate summary. **This index (`00-index.md`) is authoritative** for reading order, catalog status, exit criteria, and Phase 0/1 citations. Update both when status changes; prefer linking here rather than duplicating full tables.

---

## 4. Requirements

### 4.1 Functional requirements (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P2-01 | Every Phase 2 doc includes Purpose, Goals, Scope, Requirements, Architecture, Folder Structure, Component Hierarchy, Data Flow, Sequence Diagrams, Mermaid Diagrams, Database (high-level stores only), Interfaces, API Design (boundary), Events, Security, Performance, Testing, Future Expansion, Implementation Order, Review Checklist | P0 |
| FR-P2-02 | Every major decision includes alternatives, tradeoffs, and selected rationale (ADR style) | P0 |
| FR-P2-03 | Docs cite Phase 0 contracts **PC-01…PC-07** and Phase 1 decisions (pnpm+Turborepo, Clean Architecture + DDD, selective CQRS, transactional outbox, ESLint boundaries, `JOBORC-*` errors, OpenAPI SoT, `/v1` REST, cursor pagination, `Idempotency-Key`, OTel, fail-closed validation) | P0 |
| FR-P2-04 | Technology selections are explicit — no unresolved “TBD technology” without ADR stub | P0 |
| FR-P2-05 | Control plane and data plane do not share mutable DB tables across contexts; collaboration via ports/events | P0 |
| FR-P2-06 | Wave A (00–05) must be complete before Phase 3 starts | P0 |
| FR-P2-07 | Wave B (06–15) must be complete before Phase 4 API freeze and Phase 7 SDK freeze | P0 |

### 4.2 Non-functional requirements (documentation quality)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P2-01 | Depth | Principal Architect; implementable without inventing topology |
| NFR-P2-02 | Length / density | ~3,500–6,000+ words or equivalent tables/diagrams per major doc |
| NFR-P2-03 | Comparables | Explicit quality bar: Vercel, Stripe, Supabase, Cloudflare, Temporal |
| NFR-P2-04 | Consistency | Product name **JobOrc**; north-star DX always `await jobs.enqueue(...)` (PC-01) |
| NFR-P2-05 | Traceability | Document IDs `JOBORC-P2-*`; decisions tagged for RFC |
| NFR-P2-06 | Replaceability | Every infra choice has a port + DI adapter story |

---

## 5. Architecture (Phase 2 Documentation Architecture)

Phase 2 is a layered **runtime constitution**:

```mermaid
flowchart TB
  subgraph Phase0["Phase 0 — Product Truth"]
    PC["PC-01…PC-07"]
    MVP["JOBORC-P0-10 MVP"]
  end

  subgraph Phase1["Phase 1 — Engineering Law"]
    MONO["pnpm + Turborepo"]
    CA["Clean Architecture + DDD"]
    CQRS["Selective CQRS"]
    OBX["Transactional outbox"]
    API["OpenAPI SoT /v1"]
  end

  subgraph WaveA["Phase 2 Wave A — Topology Law"]
    IDX["00-index"]
    SYS["01-system"]
    CP["02-control-plane"]
    DP["03-data-plane"]
    COM["04-communication"]
    GW["05-gateway"]
  end

  subgraph WaveB["Phase 2 Wave B — Depth"]
    Q["06-queue"]
    SCH["07-scheduler"]
    WRK["08-worker"]
    DASH["09-dashboard"]
    SDK["10-sdk"]
    CLI["11-cli"]
    STOR["12-storage"]
    MET["13-metrics"]
    DEP["14-deploy"]
    MR["15-multi-region"]
  end

  subgraph Later["Later"]
    P3["Phase 3 Database"]
    P4["Phase 4 Backend"]
  end

  PC --> IDX
  MVP --> IDX
  MONO --> SYS
  CA --> SYS
  IDX --> SYS --> CP
  SYS --> DP
  CP --> COM
  DP --> COM
  COM --> GW
  GW --> P3
  WaveB --> P4
```

### 5.1 Decision: Wave A gates Phase 3; Wave B deepens before API/SDK freeze

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. All 16 docs before any Phase 3 | Maximum consistency | Blocks schema thinking too long | Reject |
| B. Start Phase 3 after overview only | Fast | Plane boundaries invent themselves | Reject |
| C. Wave A (00–05) unlocks Phase 3; Wave B required before Phase 4/7 freeze | Parallelizes safely | Two exit gates to track | **Select** |

**Rationale:** Stripe/Temporal-grade platforms freeze *plane boundaries and communication* before physical schema, but can refine queue/worker depth while schema drafts iterate — as long as public API and SDK cannot freeze without Wave B.

### 5.2 Decision: documentation-first architecture constitution

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Prototype services first, docs later | Fast feedback | Tribal topology; dual-write bugs | Reject |
| B. Thin one-pager C4 | Fast alignment theater | Insufficient for multi-plane SaaS | Reject |
| C. Full Phase 2 pack with ADRs + ports | Upfront cost | Durable; Phase 3/4-ready | **Select** |

---

## 6. Folder Structure (Phase 2 docs)

```text
docs/02-architecture/
  README.md                          # Short gate summary (points here)
  00-index.md                        # This file — authority
  01-system-architecture-overview.md # P2-01
  02-control-plane.md                # P2-02
  03-data-plane.md                   # P2-03
  04-service-communication.md        # P2-04
  05-api-gateway.md                  # P2-05
  06-queue-layer.md                  # P2-06 (Wave B)
  07-scheduler.md                    # P2-07 (Wave B)
  08-worker-runtime.md               # P2-08 (Wave B)
  09-dashboard-architecture.md       # P2-09 (Wave B)
  10-sdk-boundary.md                 # P2-10 (Wave B)
  11-cli-boundary.md                 # P2-11 (Wave B)
  12-storage-architecture.md         # P2-12 (Wave B)
  13-metrics-monitoring.md           # P2-13 (Wave B)
  14-deployment-topology.md          # P2-14 (Wave B)
  15-multi-region-strategy.md        # P2-15 (Wave B)
```

Monorepo deployable mapping (inherited from `JOBORC-P1-03`):

```text
apps/
  api/          # Control + data plane HTTP composition roots (modular)
  worker/       # Execution + outbox relay + optional scheduler roles
  dashboard/    # React SPA / BFF consumer
  cli/          # Developer CLI
packages/
  domain-* / application-* / infra-* / contracts-* / sdk /
```

---

## 7. Component Hierarchy (Catalog)

| ID | Document | Primary components | Plane |
|----|----------|--------------------|-------|
| P2-00 | Index | Reading order, gates, citations | Meta |
| P2-01 | System overview | C4 context/containers, failure domains | Both |
| P2-02 | Control plane | Identity, Billing, Project config, Flags, Dashboard BFF | Control |
| P2-03 | Data plane | Jobs, Queues, Workers, Retry, DLQ, Scheduler tick | Data |
| P2-04 | Communication | REST sync, outbox, Redis hot path, resilience | Both |
| P2-05 | Gateway | Edge TLS, auth, RL, routing, OpenAPI alignment | Edge |
| P2-06…15 | Wave B | Depth per catalog | Mixed |

---

## 8. Data Flow (Phase progression)

```mermaid
flowchart LR
  P0[Phase 0 PC-01…PC-07] --> P1[Phase 1 Standards]
  P1 --> P2A[Phase 2 Wave A]
  P2A --> P3[Phase 3 Database]
  P2A --> P2B[Phase 2 Wave B]
  P2B --> P4[Phase 4 Backend]
  P3 --> P4
```

---

## 9. Sequence Diagrams

### 9.1 Phase 2 authorization → Phase 3 unlock

```mermaid
sequenceDiagram
  participant P0 as Phase 0
  participant P1 as Phase 1
  participant P2 as Phase 2 Wave A
  participant Rev as Architecture Review
  participant P3 as Phase 3

  P0->>P1: Export PC-01…PC-07
  P1->>P2: Export monorepo + CA/DDD + API law
  P2->>Rev: Wave A docs + ADRs
  Rev->>P2: Checklist greens (parent)
  P2->>P3: Authorize physical schema work
```

### 9.2 Reading order for a new architect

```mermaid
sequenceDiagram
  participant A as Architect
  participant IDX as 00-index
  participant SYS as 01-system
  participant CP as 02-control
  participant DP as 03-data
  participant COM as 04-comm
  participant GW as 05-gateway

  A->>IDX: Status, citations, catalog
  A->>SYS: C4 + E2E lifecycle
  A->>CP: Tenancy & config ports
  A->>DP: Hot path & isolation
  A->>COM: Bus ADR + resilience
  A->>GW: Edge + /v1 alignment
```

---

## 10. Mermaid Diagrams (index view)

See §5 and §8. Additional plane split:

```mermaid
C4Context
  title JobOrc Phase 2 — Context (index summary)
  Person(dev, "Developer", "Uses await jobs.enqueue(...)")
  Person(ops, "Org Admin", "Manages keys, billing, members")
  System(joborc, "JobOrc", "Background job platform")
  System_Ext(stripe, "Stripe", "Billing provider")
  System_Ext(idp, "IdP optional", "OAuth / future SSO")

  Rel(dev, joborc, "HTTPS /v1 + SDK")
  Rel(ops, joborc, "Dashboard HTTPS")
  Rel(joborc, stripe, "Entitlements webhooks")
  Rel(joborc, idp, "Auth federation later")
```

---

## 11. Database (high-level stores only)

Phase 2 **does not** define physical schema. Store **roles** authorized for Phase 3:

| Store role | Plane | Purpose | MVP technology |
|------------|-------|---------|----------------|
| Control OLTP | Control | Orgs, projects, API keys, sessions, entitlements cache source | Postgres |
| Jobs OLTP | Data | Job aggregates, attempts summary, idempotency, outbox | Postgres |
| Queue / lease hot path | Data | Visibility timeout, claim, rate counters | Redis |
| Object / payload (optional) | Data | Large payloads by reference | Object storage (S3-compatible) — design in P2-12 |
| Analytics / metrics | Obs | Product metrics projections | Deferred detail P2-13 |

**Invariant (AR-R04 / PC-07):** Control and data contexts do not share writeable tables. Entitlements and tenancy are projected via ports/events.

---

## 12. Interfaces (Phase contracts exported)

| Contract | Source | Consumer | Notes |
|----------|--------|----------|-------|
| PC-01…PC-07 | Phase 0 | All P2 docs | Immutable without RFC |
| `JOBORC-P1-*` standards | Phase 1 | All P2 docs | Binding engineering law |
| Plane boundary map | P2-01…03 | Phase 3–4 | Control vs data ownership |
| Communication ADR | P2-04 | Phase 3–4, 8 | Outbox + Redis decision |
| Gateway ADR | P2-05 | Phase 8 DevOps | Edge stack selection |
| Store role inventory | This index + P2-12 | Phase 3 | High-level only |

---

## 13. API Design (boundary)

Public API law inherited and not redefined:

- OpenAPI 3.1 source of truth (`JOBORC-P1-09`)
- Versioned `/v1` REST
- Cursor pagination
- `Idempotency-Key` on creating mutations (esp. enqueue)
- Problem+JSON + `JOBORC-*` codes
- Fail-closed validation (`JOBORC-P1-08`)
- OTel / W3C `traceparent` (`JOBORC-P1-07`)

Phase 2 adds **routing ownership**: which plane serves which `/v1` resource families (detailed in P2-02, P2-03, P2-05).

---

## 14. Events

| Event class | Pattern | MVP transport |
|-------------|---------|---------------|
| Domain events | In-context | In-process / aggregate |
| Integration events | Cross-context | Transactional outbox → relay |
| Hot-path dispatch signals | Data plane | Redis streams/lists behind ports (see P2-04) |

Naming follows Phase 1: `joborc.<context>.<entity>.<event>.v1`.

---

## 15. Security

| Concern | Phase 2 stance |
|---------|----------------|
| Tenant isolation (PC-07) | Plane-wide invariant; no cross-tenant shortcuts |
| API key auth | Bearer at gateway + control plane verification |
| Least privilege | Project-scoped keys; RBAC skeleton in control plane |
| Secrets | Never hardcoded; config + DI (`JOBORC-P1-01`) |
| Edge | TLS termination, WAF notes (P2-05) |

---

## 16. Performance

| Path | Budget owner | Notes |
|------|--------------|-------|
| Enqueue ACK | Data plane + gateway | Persist-before-ACK (MVP G2) |
| Worker claim | Data plane Redis hot path | Sub-ms–few-ms local; network-bound |
| Dashboard lists | Selective CQRS read models | Must not contend with claim path |

---

## 17. Testing

| Layer | Phase 2 expectation |
|-------|---------------------|
| Architecture review | Checklists on every doc |
| Contract readiness | OpenAPI/AsyncAPI stubs planned for Phase 4 |
| Failure domain drills | Named in P2-01; chaos detail in Phase 9 |

---

## 18. Future Expansion

| Capability | Earliest phase | Architecture prep in Wave A |
|------------|----------------|-----------------------------|
| Schedules / cron | P2-07 + MVP SHOULD | Tick port reserved |
| Workflows | Later (PC-05 non-goals respect) | Jobs remain enqueue-centric |
| Multi-region | P2-15 design | Single-region MVP; no shared-DB assumption forever |
| Enterprise SSO/SCIM | Phase 11 | Identity ports replaceable |
| Kafka / NATS upgrade | P2-04 ports | Outbox remains; bus adapter swaps |

---

## 19. Implementation Order

1. Green Phase 0/1 citations (done).
2. Author Wave A docs P2-01 → P2-05 in reading order (this wave).
3. Architecture review: plane boundaries + communication ADR + gateway ADR.
4. Unlock Phase 3 store modeling against store roles.
5. Author Wave B P2-06…P2-15 before Phase 4/7 freeze.
6. Only then authorize implementation scaffolds (Phase 12+).

---

## 20. Product & Engineering Citations

### 20.1 Phase 0 product contracts

| ID | Contract | Phase 2 implication |
|----|----------|---------------------|
| **PC-01** | `await jobs.enqueue(...)` | All planes optimize for trustworthy enqueue ACK + worker execution |
| **PC-02** | Capability pillars | Context → plane mapping |
| **PC-03** | Personas | Dashboard BFF & API key UX for builders/admins |
| **PC-04** | Category: background job platform | Messaging in architecture docs |
| **PC-05** | Non-goals v1 | No smuggled workflow-first or on-prem MVP |
| **PC-06** | Value proof | Metrics plane prepares evidence hooks |
| **PC-07** | Security posture | Isolation across control/data |

### 20.2 Phase 1 decisions (binding)

| Decision | Source | Phase 2 use |
|----------|--------|-------------|
| pnpm + Turborepo monorepo | P1-03 | Deployable ↔ app mapping |
| Clean Architecture + DDD | P1-04 | Package layers inside apps |
| Selective CQRS | P1-04 | Dashboard vs write models |
| Transactional outbox | P1-04 | Cross-context facts |
| ESLint boundaries | P1-05 | Enforce plane/package deps |
| `JOBORC-*` errors | P1-06 | Gateway + API envelopes |
| OpenAPI SoT, `/v1`, cursor, Idempotency-Key | P1-09 | Gateway alignment |
| OTel | P1-07 | Trace across planes |
| Fail-closed validation | P1-08 | Edge + service boundaries |

---

## 21. Exit Criteria

### 21.1 Wave A → Phase 3 unlock

- [x] End-to-end request/job lifecycle sequence diagrams approved (P2-01)
- [x] Control vs data plane boundaries unambiguous (P2-02, P2-03)
- [x] Communication ADR selected with ports (P2-04)
- [x] Gateway ADR selected with path to enterprise (P2-05)
- [x] No unresolved “TBD technology” without ADR stub
- [x] Store roles listed for Phase 3 (no physical schema leakage)
- [x] PC-01…PC-07 and Phase 1 decisions cited consistently
- [x] Architecture review checklist green (parent)

### 21.2 Wave B → Phase 4/7 freeze

- [x] Queue, scheduler, worker runtime docs approved
- [x] SDK/CLI boundaries aligned to PC-01
- [x] Storage + metrics + deploy + multi-region design complete
- [x] Dual sign-off recorded

---

## 22. Review Checklist

- [x] Purpose ties Phase 2 to PC-01 and Phase 0/1 gates
- [x] Goals measurable with success signals
- [x] Scope / out-of-scope explicit; documentation-only honored
- [x] Requirements include FR/NFR tables
- [x] Architecture diagram + Wave A/B decision recorded
- [x] Folder structure for docs + monorepo apps listed
- [x] Component hierarchy (catalog) complete
- [x] Data flow and sequence diagrams present
- [x] Mermaid diagrams render mentally / in preview
- [x] Database section is high-level stores only
- [x] Interfaces export contracts for Phase 3+
- [x] API Design cites OpenAPI `/v1` law
- [x] Events name outbox + hot-path split
- [x] Security cites PC-07
- [x] Performance budgets owned by planes
- [x] Testing expectations stated
- [x] Future expansion does not violate PC-05
- [x] Implementation order gates Phase 3 correctly
- [x] Review checklist items unchecked for parent green
- [x] Catalog P2-00…P2-15 listed with wave assignment

---



---

## 23. Wave A Decision Register (quick index)

| ID | Decision | Doc |
|----|----------|-----|
| D-P2-01 | Modular dual-plane in `api`+`worker` deployables | P2-01 |
| D-P2-02 | Control packages in `apps/api`; ports to data | P2-02 |
| D-P2-03 | Postgres SoR + Redis leases/ready | P2-03 |
| D-P2-04 | Outbox+poller(+NOTIFY) durable bus; Redis hot path | P2-04 |
| D-P2-05 | Managed edge LB+WAF; Envoy/Kong later | P2-05 |

---

## 24. Reading Path by Role

| Role | Read order |
|------|------------|
| Principal Architect | 00→01→04→02→03→05 |
| Backend lead (jobs) | 01→03→04→05 |
| Identity/billing lead | 01→02→04 |
| SRE/DevOps | 01→05→04→03 failure domains |
| DX/SDK | 01→05→03 enqueue sequences |

---

## 25. Explicit Non-Decisions Deferred to Wave B

| Topic | Why wait |
|-------|----------|
| Exact Redis command recipes | P2-06 |
| Cron product semantics | P2-07 / MVP SHOULD |
| Runner sandboxing | P2-08 |
| Dashboard IA | P2-09 |
| SDK method freeze | P2-10 / Phase 7 |
| Multi-region RPO/RTO | P2-15 |

Wave A is sufficient to model Phase 3 stores without these.

---

## 26. Extended Exit Gates

- [x] Decision register D-P2-01…05 accepted in review meeting
- [x] Role-based reading path linked from onboarding
- [x] Wave B backlog tickets created for P2-06…15
- [x] Phase 3 kickoff cites store roles from §11



---

## 27. Quality Bar Mapping

| Comparable | What JobOrc Wave A borrows |
|------------|----------------------------|
| Stripe | API versioning discipline, idempotency, webhook/outbox honesty |
| Vercel | Project mental model, DX-first enqueue path |
| Supabase | Modular auth/data separation instincts |
| Cloudflare | Edge pragmatism; hot-path speed without self-owned L7 gateway day 1 |
| Temporal | Durable execution mindset: persist intent, at-least-once workers, visibility |

Phase 2 Wave A is complete enough to **block vague TBDs** from entering Phase 3 schemas.

**End of JOBORC-P2-00**
