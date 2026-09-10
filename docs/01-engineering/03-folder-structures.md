# Folder Structures — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P1-03` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft complete |
| **Owner** | Principal Software Architect / Staff Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-coding-standards.md`](./01-coding-standards.md), [`02-naming-conventions.md`](./02-naming-conventions.md), Phase 0 PC-01/PC-02 |
| **Blocks** | Phase 2 service topology packaging; Phase 12 monorepo scaffold |

---

## 1. Purpose

This document decides **where Jobinn code and docs live**, including the monorepo vs polyrepo decision, package topology, Clean Architecture layer folders per service, and **replaceability points** so infrastructure can change without rewriting domain logic.

A wrong repository strategy fractures PC-01 (`await jobs.enqueue(...)`): SDK, API, worker, and dashboard drift into incompatible worlds. Stripe/Vercel/GitHub-grade platforms treat repo layout as architecture.

**Documentation only** — trees below are normative targets for Phase 12 scaffolding, not created as code in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| FS-G1 | One clear repo strategy with recorded tradeoffs | Team cites this ADR-equivalent |
| FS-G2 | Apps vs packages separation supports Clean Architecture | Domain packages have zero app imports |
| FS-G3 | Replaceability points explicit | Postgres/Redis/Stripe adapters swappable |
| FS-G4 | Docs colocated under `docs/` with phase folders | Navigable like current tree |
| FS-G5 | Tooling (pnpm + Turborepo) chosen for DX + CI | Consistent scripts |

---

## 3. Scope

### 3.1 In scope

- Monorepo vs polyrepo decision  
- Tooling: pnpm, Turborepo vs Nx  
- Full target tree: apps, packages, docs  
- Per-service Clean Architecture folders  
- Replaceability / seam catalog  

### 3.2 Out of scope

- Kubernetes deploy layouts (Phase 8)  
- Exact microservice split count (Phase 2 may map multiple contexts → one deployable initially)  
- Publishing strategy for public `@jobinn/sdk` (Phase 7; tree reserves package)  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FS-R01 | Single product monorepo for platform + SDK + dashboard + docs | P0 |
| FS-R02 | `apps/*` are composition roots; `packages/*` are libraries | P0 |
| FS-R03 | Domain / application / infrastructure packages separable | P0 |
| FS-R04 | Config shared via `@jobinn/config` | P0 |
| FS-R05 | No hardcoding of paths to secrets or env files in domain | P0 |
| FS-R06 | Trees support horizontal scaling (stateless apps) | P0 |
| FS-R07 | Documentation remains under `docs/` phase structure | P0 |

---

## 5. Architecture (Repository Architecture)

```mermaid
flowchart TB
  subgraph Repo["jobinn monorepo"]
    Apps["apps/"]
    Pkgs["packages/"]
    Docs["docs/"]
    Tool["tooling / .github"]
  end

  Apps --> API[api]
  Apps --> WRK[worker]
  Apps --> DASH[dashboard]
  Apps --> CLI[cli]

  Pkgs --> DOM[domain-*]
  Pkgs --> APP[application-*]
  Pkgs --> INF[infra-*]
  Pkgs --> SDK[sdk]
  Pkgs --> UI[ui]
  Pkgs --> CFG[config]
  Pkgs --> CTR[contracts-*]

  API --> APP
  WRK --> APP
  APP --> DOM
  INF --> APP
  API --> INF
  WRK --> INF
  CLI --> SDK
  DASH --> UI
```

---

## 6. Decision: Monorepo vs Polyrepo

### 6.1 Alternatives

| Alternative | Description | Pros | Cons |
|-------------|-------------|------|------|
| **A. Polyrepo** | Separate repos: api, worker, sdk, dashboard, docs | Hard isolation; independent versioning | Cross-cutting changes (enqueue path) need multi-repo PRs; version hell; weak PC-01 coherence; onboarding tax |
| **B. Two-repo** | `jobinn` platform + `jobinn-sdk` public | Clean public boundary | Still splits API contracts vs SDK; docs duplicate |
| **C. Monorepo** | One repo, many packages/apps | Atomic PRs across SDK+API+worker; shared types; single CI graph; Vercel/Turborepo-aligned | Requires tooling discipline; blast radius if CI misconfigured |
| **D. Monorepo + later extract** | Start mono; extract SDK publish | Best of both over time | Need clear public package boundary from day 1 |

### 6.2 Selected: **C + D posture — pnpm workspaces monorepo with extractable public SDK package**

**Rationale:**

1. **PC-01 coherence** — `jobs.enqueue` types, API DTOs, and worker handlers must change atomically in early years.  
2. **Quality bar** — Vercel, Turborepo exemplars, and many Stripe-adjacent DX companies optimize monorepos for product speed.  
3. **Clean Architecture** — packages encode dependency rules better than repo boundaries alone.  
4. **Docs-as-product** — Phase 0–11 docs already live here; splitting loses the constitution.  
5. **Publish boundary** — `@jobinn/sdk` remains a package with explicit public exports; can move to separate repo later without rewriting domain.

**Tradeoff accepted:** Must invest in Turborepo caching, package boundaries, and CODEOWNERS so the monorepo does not become a junk drawer.

**Rejected polyrepo for v1–v3** unless a future enterprise compliance constraint forces air-gapped SDK distribution (then extract per D).

---

## 7. Decision: pnpm + Turborepo (not Nx as default)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. npm workspaces only | Simple | Weaker strictness; slower installs | Reject |
| B. Yarn Berry | Features | Operational complexity | Reject for default |
| C. pnpm workspaces + Turborepo | Strict deps; fast; Vercel-aligned; simple pipelines | Fewer generators than Nx | **Select** |
| D. Nx monorepo | Generators, graph UI, strong boundaries | Heavier; more conceptual overhead early | Defer — revisit if graph sprawl hurts |
| E. Bazel | Hermetic | Extreme cost for team size | Reject |

**Policy:**

- `pnpm-workspace.yaml` defines `apps/*`, `packages/*`.  
- Turborepo `turbo.json` pipelines: `build`, `lint`, `typecheck`, `test`, `dev`.  
- `packageManager` field pinned.  
- Nx migration only via RFC after package count / generator need justifies.

---

## 8. Folder Structure (Full Target Tree)

```text
jobinn/
├── .github/
│   ├── workflows/                 # CI (Phase 8 encodes)
│   ├── CODEOWNERS
│   └── PULL_REQUEST_TEMPLATE.md
├── .changeset/                    # SDK/public package versioning (Phase 7)
├── apps/
│   ├── api/                       # HTTP/control-plane composition root
│   ├── worker/                    # Execution composition root
│   ├── dashboard/                 # React app
│   └── cli/                       # Developer CLI
├── packages/
│   ├── config/                    # eslint, prettier, tsconfig, turbo helpers
│   ├── ui/                        # design-system components + tokens (Phase 5)
│   ├── sdk/                       # @jobinn/sdk — PC-01 surface
│   ├── contracts-jobs/            # shared DTOs / event types (wire)
│   ├── contracts-identity/
│   ├── domain-jobs/
│   ├── domain-queues/
│   ├── domain-workers/
│   ├── domain-schedules/
│   ├── domain-workflows/
│   ├── domain-identity/
│   ├── domain-billing/
│   ├── domain-observability/
│   ├── application-jobs/
│   ├── application-queues/
│   ├── application-workers/
│   ├── application-schedules/
│   ├── application-workflows/
│   ├── application-identity/
│   ├── application-billing/
│   ├── application-observability/
│   ├── infra-jobs-postgres/
│   ├── infra-jobs-redis/          # or queue broker adapter
│   ├── infra-identity-auth/
│   ├── infra-billing-stripe/      # example replaceable adapter
│   ├── infra-observability-otel/
│   ├── infra-email-*/             # optional later
│   └── testing/                   # shared fakes, builders (Phase 9)
├── docs/                          # already exists — phase docs
│   ├── 00-product/
│   ├── 01-engineering/
│   ├── 02-architecture/
│   └── ...
├── scripts/                       # repo maintenance (codegen, sync)
├── package.json                   # root private workspace
├── pnpm-workspace.yaml
├── turbo.json
├── README.md
└── LICENSE
```

### 8.1 Pragmatic MVP packaging note

Phase 2 may **deploy** `api` + `worker` as two processes while **physically** keeping multiple domain packages. Do **not** collapse all domains into `packages/domain-core` long-term — that recreates a monolith ball of mud. Short-term, unused contexts can remain stub packages or deferred folders reserved in docs until MVP needs them (Identity, Jobs, Queues, Workers, Billing skeleton first per Phase 0 MVP).

**Decision: reserve full context package names in standards; scaffold MVP contexts first in Phase 12.**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. One `domain` package forever | Fast start | Boundary erasure | Reject |
| B. All contexts scaffolded empty day 1 | Completeness | Noise | Reject |
| C. Standards list all; implement MVP set first | Honest | Requires discipline | **Select** |

MVP-first packages: `domain/application/infra` for **jobs, queues, workers, identity, billing (thin), observability (thin)**; schedules/workflows when roadmap says.

---

## 9. Clean Architecture Folders Per App & Package

### 9.1 Domain package (`packages/domain-jobs`)

```text
packages/domain-jobs/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts                 # public exports only
│   ├── job.ts                   # aggregate
│   ├── job-id.ts
│   ├── job-status.ts
│   ├── events/
│   │   └── job-enqueued.ts
│   ├── services/                # domain services if needed
│   └── errors/
└── tests/
```

**No** `infra/`, **no** HTTP, **no** framework imports.

### 9.2 Application package (`packages/application-jobs`)

```text
packages/application-jobs/
├── src/
│   ├── index.ts
│   ├── commands/
│   │   ├── enqueue-job-command.ts
│   │   └── enqueue-job-handler.ts
│   ├── queries/
│   │   ├── get-job-query.ts
│   │   └── get-job-handler.ts
│   ├── ports/
│   │   ├── job-repository.ts
│   │   ├── outbox.ts
│   │   └── clock.ts
│   └── policies/
│       └── idempotency.ts
└── tests/
```

### 9.3 Infrastructure adapter package

```text
packages/infra-jobs-postgres/
├── src/
│   ├── index.ts
│   ├── postgres-job-repository.ts
│   ├── mappers/
│   │   └── job-record-mapper.ts
│   └── migrations/              # or reference central migrate app
└── tests/
```

### 9.4 API app composition root

```text
apps/api/
├── package.json
├── src/
│   ├── main.ts                  # boot
│   ├── composition-root.ts      # DI wiring ONLY heavy imports
│   ├── config/
│   │   └── load-config.ts       # zod/env → readonly config
│   ├── routes/
│   │   └── v1/
│   │       ├── jobs.ts          # thin controllers
│   │       └── health.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   └── request-id.ts
│   └── adapters/                # app-local adapters if not shared pkgs
└── tests/
```

### 9.5 Worker app

```text
apps/worker/
├── src/
│   ├── main.ts
│   ├── composition-root.ts
│   ├── runners/
│   │   └── job-runner.ts        # orchestration; domain in packages
│   ├── leases/
│   └── heartbeats/
└── tests/
```

### 9.6 Dashboard app

Next.js App Router + feature-first layout (Ash & Lime stack — see [`JOBINN-P2-09`](../02-architecture/09-dashboard-architecture.md), [`JOBINN-P5-GATE`](../05-frontend/README.md)):

```text
apps/dashboard/
├── package.json
├── next.config.ts
├── tailwind.config.ts              # theme.extend → var(--jobinn-*)
├── src/
│   ├── app/                        # App Router routes + layouts
│   │   ├── (marketing)/            # landing
│   │   ├── (auth)/                 # login / signup
│   │   ├── (app)/                  # authenticated shell
│   │   ├── api/                    # thin BFF Route Handlers + SSE proxy
│   │   └── globals.css             # shadcn vars aliased to --jobinn-*
│   ├── components/
│   │   └── ui/                     # local shadcn copies skinned to Jobinn tokens
│   ├── features/                   # feature-first modules
│   │   └── jobs/
│   │       ├── components/
│   │       ├── hooks/              # TanStack Query + SSE merge
│   │       ├── view-models/
│   │       └── api.ts
│   ├── shared/
│   │   ├── lib/                    # api-client, session, sse
│   │   └── components/             # app-only composites
│   └── middleware.ts               # auth gate
└── tests/
```

Feature folders consume `@jobinn/tokens` / `@jobinn/ui` (+ tokenized Tailwind/shadcn) and the BFF/API client — **no** domain package imports in React (use DTO/contracts). Packages live at `packages/tokens` (`@jobinn/tokens`) and `packages/ui` (`@jobinn/ui`).

### 9.7 CLI app

```text
apps/cli/
├── src/
│   ├── main.ts
│   ├── commands/
│   │   ├── jobs-enqueue.ts      # mirrors PC-01
│   │   └── login.ts
│   └── composition-root.ts
└── tests/
```

### 9.8 SDK package

```text
packages/sdk/
├── src/
│   ├── index.ts                 # export jobs.enqueue
│   ├── client.ts
│   ├── jobs.ts                  # enqueue, get, cancel...
│   ├── types.ts
│   └── errors.ts
└── tests/
```

Public API must keep **`jobs.enqueue`** as the hero export path (PC-01).

---

## 10. Component Hierarchy (Repo → Runtime)

```mermaid
flowchart TB
  Repo[Monorepo]
  Repo --> Apps
  Repo --> Packages
  Apps --> Process[Deployable process]
  Packages --> Lib[Versioned library]
  Process --> CompRoot[Composition root]
  CompRoot --> Handlers[Application handlers]
  Handlers --> Domain
  CompRoot --> Adapters[Infra adapters]
  Adapters --> Ext[External systems]
```

---

## 11. Data Flow (Code location of enqueue path)

```mermaid
flowchart LR
  SDK[packages/sdk] -->|HTTP| API[apps/api routes]
  API --> APP[application-jobs EnqueueJobHandler]
  APP --> DOM[domain-jobs Job]
  APP --> PORT[JobRepository port]
  PORT --> PG[infra-jobs-postgres]
  APP --> OUT[Outbox port]
  OUT --> PG
  WRK[apps/worker] --> APP2[application-jobs execute]
  APP2 --> DOM
```

---

## 12. Sequence Diagram — Adding a replaceable billing provider

```mermaid
sequenceDiagram
  participant Dev as Engineer
  participant Port as BillingGateway port
  participant Stripe as infra-billing-stripe
  participant Other as infra-billing-other

  Dev->>Port: Define in application-billing
  Dev->>Stripe: Implement adapter package
  Dev->>Dev: Wire in apps/api composition-root via config
  Note over Other: Later swap implementation
  Dev->>Other: New package same port
  Dev->>Dev: Config BILLING_PROVIDER=other
```

---

## 13. Database

**N/A as schema.** Migration files live either:

- Prefer: `apps/api/migrations` or `packages/infra-*/migrations` owned by infra packages  
- **Decision: migrations colocated with the infra package that owns the tables**, orchestrated by a single migrate runner in `apps/api` or `scripts/migrate`.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. One mega migrate app | Simple order | Weak ownership | Acceptable short-term |
| B. Per-infra package migrations + runner | Clear ownership | Ordering discipline | **Select** |
| C. DB-only separate repo | Isolation | Cross-repo pain | Reject |

---

## 14. Interfaces (Replaceability Points Catalog)

| Seam (Port) | Default adapter | Replaceable with | Config key (illustrative) |
|-------------|-----------------|------------------|---------------------------|
| `JobRepository` | Postgres | Cockroach/other SQL | `JOBINN_JOBS_STORE` |
| `QueueBroker` | Redis / chosen broker | SQS, NATS, Pulsar | `JOBINN_QUEUE_BROKER` |
| `OutboxPublisher` | Postgres outbox + worker | Debezium later | `JOBINN_OUTBOX_MODE` |
| `Clock` | System clock | Frozen clock (tests) | n/a test |
| `IdGenerator` | ULID | UUID v7 | `JOBINN_ID_STRATEGY` |
| `BillingGateway` | Stripe | Other PSP / no-op | `JOBINN_BILLING_PROVIDER` |
| `AuthProvider` | Jobinn keys + session | Enterprise SSO adapters | `JOBINN_AUTH_MODE` |
| `FeatureFlagPort` | Config/env | LaunchDarkly etc. | `JOBINN_FLAGS_PROVIDER` |
| `Telemetry` | OpenTelemetry SDK | Vendor exporters | OTEL env standards |
| `ObjectStore` | S3-compatible | GCS/Azure | `JOBINN_BLOB_PROVIDER` |

**Rule:** New third-party dependency requires a port first if it touches application flow.

---

## 15. API Design

**N/A** for HTTP semantics. Route files live under `apps/api/src/routes/v1/*` per naming conventions.

---

## 16. Events

Contracts packages (`contracts-*`) hold **integration event type constants and payloads**. Domain events stay in `domain-*`. Mapping occurs in application/infra outbox adapters.

---

## 17. Security

| Rule | Detail |
|------|--------|
| Secrets only via config loaders in apps | Never in packages' default exports |
| Dashboard never imports infra DB packages | Attack surface |
| SDK contains no server secrets | Public client |
| `scripts/` may hold privileged ops | Restricted CODEOWNERS |

---

## 18. Performance

| Rule | Detail |
|------|--------|
| Turborepo remote cache for CI | Faster feedback |
| Avoid barrel files that pull entire infra into SDK | Package export maps |
| Worker app depends only on needed application packages | Smaller deploy artifacts |

---

## 19. Testing

| Location | Tests |
|----------|-------|
| `packages/domain-*/tests` | Pure unit |
| `packages/application-*/tests` | Fakes |
| `packages/infra-*/tests` | Integration |
| `apps/*/tests` | Smoke / e2e hooks |
| `packages/testing` | Shared builders |

---

## 20. Future Expansion

| Expansion | Folder impact |
|-----------|---------------|
| Go worker | `apps/worker-go/` or `runtimes/go/` — RFC |
| Python SDK | `packages/sdk-python/` or separate publish repo |
| Multi-region control | `packages/infra-routing-*` |
| Nx migration | Root tooling change only; preserve package names |
| Enterprise self-host bundle | `apps/selfhost/` compose |

---

## 21. Implementation Order

1. Freeze monorepo + pnpm + Turborepo (this doc).  
2. Phase 2 maps deployables to apps.  
3. Phase 12 scaffolds root + `config` + MVP domain/application packages.  
4. Add `apps/api` and `apps/worker` composition roots.  
5. Add `@jobinn/sdk` thin client.  
6. Add dashboard + ui when Phase 5 ready.  
7. Add remaining context packages as features unlock.  
8. Extract SDK repo only if publishing/compliance requires.

---

## 22. Review Checklist

- [x] Change respects apps vs packages split  
- [x] New code in correct Clean Architecture package  
- [x] No domain → infra import  
- [x] Replaceability: new vendor behind port  
- [x] Naming matches `02-naming-conventions.md`  
- [x] MVP does not invent parallel trees  
- [x] Docs still under `docs/`  
- [x] Public SDK path still supports PC-01  

---

## 23. Mermaid — Allowed package dependency direction (preview; full rules in `05`)

```mermaid
flowchart BT
  DOM[domain-*]
  APP[application-*]
  CTR[contracts-*]
  INF[infra-*]
  SDK[sdk]
  API[apps/api]
  WRK[apps/worker]
  UI[ui]
  DASH[apps/dashboard]

  APP --> DOM
  INF --> APP
  INF --> DOM
  API --> APP
  API --> INF
  API --> CTR
  WRK --> APP
  WRK --> INF
  SDK --> CTR
  DASH --> UI
  DASH --> SDK
```

---

## 24. Change Control

Repo strategy reversal (mono → poly) requires Principal Architect + Staff Eng RFC with migration plan. Adding an `apps/*` deployable requires Phase 2 alignment. Adding `packages/domain-*` requires architecture context map update (`04`).


---

## 25. Deep Dive — Why Turborepo Pipelines Matter for PC-01

Atomic changes to enqueue semantics typically touch:

1. `packages/domain-jobs` (invariants)
2. `packages/application-jobs` (handler)
3. `packages/contracts-jobs` (wire DTO)
4. `packages/sdk` (`jobs.enqueue`)
5. `apps/api` (route mapping)
6. `apps/worker` (execution path)
7. `docs/` (contract citation)

In a polyrepo, that is 4–6 coordinated releases. In this monorepo, one PR + Turborepo affected-graph builds only what changed.

### 25.1 Suggested `turbo.json` pipeline semantics (documentation)

| Task | Depends on | Outputs | Notes |
|------|------------|---------|-------|
| `lint` | — | cacheable | ESLint + Prettier check |
| `typecheck` | `^build` optional | — | Project references |
| `test` | `typecheck` | coverage | |
| `build` | `^build` | `dist/**` | Packages before apps |
| `dev` | — | persistent | Not cached |

**Decision:** `dev` tasks are persistent and uncached; CI uses `lint` → `typecheck` → `test` → `build`.

### 25.2 pnpm strictness rules

| Rule | Rationale |
|------|-----------|
| `shamefully-hoist=false` (default pnpm) | Prevent phantom deps |
| No importing undeclared workspace packages | Forces `package.json` honesty |
| `public-hoist-pattern` only for ESLint/Prettier peers if required | Document exceptions |

### 25.3 Workspace package.json template fields (normative)

Every package SHOULD declare:

| Field | Value |
|-------|-------|
| `name` | `@jobinn/...` per naming doc |
| `private` | `true` except publishable `sdk` / future public packages |
| `type` | `module` (ESM-first) |
| `exports` | Explicit map; no accidental deep imports |
| `files` | `dist` only for publishables |
| `scripts` | `lint`, `typecheck`, `test`, `build` aligned to turbo |

### 25.4 Decision: ESM-first TypeScript packages

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. CJS everywhere | Legacy compatible | Dual-package hazard | Reject |
| B. Dual CJS+ESM | Max consumers | Maintenance tax | SDK may dual-publish later |
| C. ESM-first internal; SDK dual if needed | Modern Node | Some tooling friction | **Select** |

---

## 26. App Responsibility Matrix

| App | Runtime role | Owns composition of | Must not own |
|-----|--------------|---------------------|--------------|
| `api` | Control plane HTTP | Identity, Jobs enqueue/query, Billing webhooks ACL, Outbox admin | Long-running job CPU |
| `worker` | Execution plane | Claim/lease, execute, complete/fail, outbox relay optional | Public internet auth UX |
| `dashboard` | Human control plane UI | React features via API | Domain packages |
| `cli` | Developer terminal UX | Auth device flow + SDK calls | DB access |

### 26.1 Co-location vs extraction triggers

| Signal | Action |
|--------|--------|
| Worker CPU profile dominated by one language | Consider `apps/worker-<lang>` |
| SDK download size / release cadence fights mono CI | Extract publish repo (posture D) |
| Compliance requires separate audit boundary | Split with mirrored contracts packages |
| Dashboard design system reused externally | Publish `@jobinn/ui` |

---

## 27. Docs Tree Contract

`docs/` remains the constitution. Engineering MUST NOT move Phase docs into `apps/` or Notion-only sources of truth.

| Phase folder | Owner after Wave A |
|--------------|--------------------|
| `00-product` | Product |
| `01-engineering` | Staff Eng / Architect |
| `02-architecture` | Architect (blocked on Wave A) |
| `03-database` … | As phase gates open |

---

## 28. Replaceability Worked Examples

### 28.1 Queue broker swap

1. Define `QueueBroker` port in `application-queues` or `application-jobs` (routing).  
2. Implement `infra-jobs-redis` and later `infra-jobs-sqs`.  
3. `apps/worker` + `apps/api` composition roots switch via config.  
4. Domain `Job` unchanged — only queue id / priority VOs.

### 28.2 Postgres → alternative SQL

1. Keep SQL dialect differences inside infra mappers.  
2. Repository port semantics stable (`save`, `findById`, `claimNext` if owned here).  
3. Migration runner abstraction in scripts.

### 28.3 Stripe → alternate PSP

1. `BillingGateway` port remains.  
2. New `infra-billing-<psp>` package.  
3. Webhook ACL translates to the same billing commands.

---

## 29. Anti-Patterns in Repo Layout

| Anti-pattern | Why harmful | Remedy |
|--------------|-------------|--------|
| `packages/common` dumping ground | Hidden coupling | Split by context or `contracts-*` |
| `apps/api/src/domain` duplicate | Twin domains | Use `packages/domain-*` |
| SDK inside `apps/api` | Cannot version independently | `packages/sdk` |
| Docs only in README scraps | Drift from Phase 0 | `docs/` phases |
| One `infra` package for all vendors | Impossible bans | `infra-<ctx>-<tech>` |

---

## 30. Onboarding Path for New Engineers

1. Read Phase 0 index + vision (PC-01).  
2. Read Phase 1 Wave A in order.  
3. Sketch where a change lives using §8 tree.  
4. Open PR touching only allowed packages per `05`.  
5. Run turbo affected tests.

---

## 31. Extended Review Checklist (Folder Changes)

- [x] New package named per `02`  
- [x] `exports` map minimal  
- [x] Listed in pnpm workspace  
- [x] turbo pipeline scripts present  
- [x] CODEOWNERS updated  
- [x] No new `packages/common`  
- [x] MVP scaffold doesn’t create unused empty contexts without comment  
- [x] Replaceability port identified for new vendor


---

## 32. Environment Layout (local / CI / prod) — documentation

| Concern | Local | CI | Production |
|---------|-------|-----|------------|
| Install | `pnpm install` | frozen lockfile | image build |
| Secrets | `.env.local` gitignored | OIDC / secrets store | secret manager |
| DB | docker compose (Phase 8) | ephemeral | managed Postgres |
| Apps run | `turbo run dev --filter=...` | not persistent | k8s/containers |

**Rule:** compose files and Dockerfiles live under `deploy/` or `apps/*/Dockerfile` when Phase 8 arrives — still not domain code.

### 32.1 Suggested future `deploy/` (not created now)

```text
deploy/
  docker/
  k8s/
  terraform/   # or pulumi — Phase 8 decision
```

Monorepo keeps deploy config with product code for atomic change; IaC modules remain replaceable.

---

## 33. Package Export Map Example (documentation)

```json
{
  "name": "@jobinn/domain-jobs",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "sideEffects": false
}
```

Deep imports like `@jobinn/domain-jobs/src/job.js` are **forbidden** — forces deliberate public API.

---

## 34. Capacity Planning for Packages

| Horizon | Expected package count | Mitigation if exceeded |
|---------|------------------------|------------------------|
| MVP | ~15–25 | OK |
| Year 2 | ~40–60 | Cruise + CODEOWNERS |
| Year 3+ | 80+ | Consider Nx generators RFC |

