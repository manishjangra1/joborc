# Dependency Rules — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P1-05` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft complete |
| **Owner** | Principal Software Architect / Staff Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-coding-standards.md`](./01-coding-standards.md), [`03-folder-structures.md`](./03-folder-structures.md), [`04-architecture-rules.md`](./04-architecture-rules.md), Phase 0 **PC-01, PC-07**, MASTER_PROMPT (Clean Architecture, SOLID, DI) |
| **Blocks** | Phase 2 packaging; all implementation PRs touching imports |

---

## 1. Purpose

This document defines **strict allowed dependency directions**, **ban lists** (framework leakage into domain), **adapter pattern requirements**, **DI container rules**, **circular dependency prohibition**, **import lint rules**, and **enforcement mechanisms**.

Without dependency law, Clean Architecture becomes slideshow architecture: Express types in aggregates, Prisma in use cases, and PC-01 SDK accidentally importing worker Redis clients.

Quality bar: enforce like high-scale monorepos (boundary lint + cruise graphs), not “please remember layers.”

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DR-G1 | Machine-enforceable import directions | CI fails on illegal edges |
| DR-G2 | Domain remains pure | Zero banned imports in `domain-*` |
| DR-G3 | Adapters implement ports; apps wire DI | No service locator in domain |
| DR-G4 | No cycles across packages | Cruise/graph clean |
| DR-G5 | Tooling decision recorded with tradeoffs | ESLint boundaries + dependency-cruiser |

---

## 3. Scope

### 3.1 In scope

Package-level and layer-level dependency rules; ban lists; adapter/DI rules; cycles; enforcement tooling; Mermaid graphs.

### 3.2 Out of scope

- npm supply-chain CVE process (Phase 8/10)  
- Exact `dependency-cruiser` JSON committed (Phase 12 encodes from this)  
- Runtime mesh (service-to-service ACL) beyond package law — Phase 2 cites  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| DR-R01 | Dependencies point toward domain (inward) | P0 |
| DR-R02 | `domain-*` may not import application, infra, apps, sdk, ui, frameworks | P0 |
| DR-R03 | `application-*` may not import infra concrete packages or apps | P0 |
| DR-R04 | Cross-bounded-context domain imports forbidden (use contracts/ACL) | P0 |
| DR-R05 | Circular dependencies between packages forbidden | P0 |
| DR-R06 | Composition roots only in `apps/*` (and tests) | P0 |
| DR-R07 | New third-party I/O behind ports | P0 |
| DR-R08 | Enforcement in CI before merge | P0 |

---

## 5. Architecture (Dependency Architecture)

```mermaid
flowchart BT
  subgraph Forbidden["Forbidden direction ✕"]
    direction TB
    X1[domain → infra]
    X2[domain → express]
    X3[application → prisma client]
  end

  subgraph Allowed["Allowed direction ✓"]
    direction BT
    DOM[domain-*]
    APP[application-*]
    INF[infra-*]
    CTR[contracts-*]
    APP --> DOM
    APP --> CTR
    INF --> APP
    INF --> DOM
    INF --> CTR
  end
```

**Mental model:** source code import edges may only flow **down** the diagram toward more abstract policies (domain), except infrastructure/adapters which depend on application ports to implement them (classic CA: outer depends on inner abstractions).

Clarification used by Jobinn:

- **Domain** depends on nothing Jobinn-specific outward.  
- **Application** depends on domain + port interfaces (ports live in application or domain — see §8).  
- **Infrastructure** depends on application ports + domain types.  
- **Apps** depend on application + infrastructure to wire.  

---

## 6. Folder Structure (enforcement targets)

```text
packages/domain-*           # purity zone A
packages/application-*      # purity zone B
packages/infra-*            # adapter zone
packages/contracts-*        # shared wire types (DTO/events) — careful
packages/sdk                # public client — no server infra
packages/ui                 # frontend only
packages/config             # tooling; not imported by domain runtime
apps/*                      # composition roots
```

---

## 7. Component Hierarchy (dependency tiers)

| Tier | Packages | May depend on tiers |
|------|----------|---------------------|
| T0 | `domain-*` | External pure utils only (see allowlist) |
| T1 | `contracts-*` | T0 carefully / or standalone DTOs without domain |
| T2 | `application-*` | T0, T1 |
| T3 | `infra-*` | T2, T0, T1 |
| T4 | `sdk`, `ui` | T1 primarily; sdk ↛ infra |
| T5 | `apps/*` | T2–T4 as needed |

---

## 8. Decision: Where ports live

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Ports in domain | Hexagonal purity | Domain polluted with use-case-shaped repos | Accept for true domain repos only |
| B. All ports in application | Keeps domain tiny | Some say less “pure hexagonal” | **Select as default** |
| C. Ports in separate `ports-*` packages | Clear | Package explosion | Defer |

**Selected rule:** Repository and outbound ports default to `packages/application-<ctx>/src/ports`. Domain defines only ports essential to domain services (rare). Infrastructure implements application ports.

---

## 9. Allowed Dependency Directions (Strict Matrix)

| From ↓ \ To → | domain-X | domain-Y | application-X | infra-* | contracts-* | sdk | ui | apps | config |
|---------------|----------|----------|---------------|---------|-------------|-----|----|------|--------|
| **domain-X** | — | ✕ | ✕ | ✕ | △ read-only shared kernels discouraged | ✕ | ✕ | ✕ | ✕ |
| **application-X** | ✓ same X | ✕ | △ same X only | ✕ | ✓ | ✕ | ✕ | ✕ | ✕ |
| **infra-*** | ✓ | ✕ direct Y | ✓ matching | △ peer infra discouraged | ✓ | ✕ | ✕ | ✕ | ✕ |
| **contracts-*** | △ avoid | △ | ✕ | ✕ | — | ✕ | ✕ | ✕ | ✕ |
| **sdk** | ✕ | ✕ | ✕ | ✕ | ✓ | — | ✕ | ✕ | ✕ |
| **ui** | ✕ | ✕ | ✕ | ✕ | ✓ DTO only | ✓ optional thin client | — | ✕ | ✕ |
| **apps/api** | ✕ direct prefer via app | ✕ | ✓ | ✓ | ✓ | △ admin only | ✕ | — | ✓ types |
| **apps/worker** | ✕ prefer via app | ✕ | ✓ | ✓ | ✓ | ✕ | ✕ | — | ✓ |
| **apps/dashboard** | ✕ | ✕ | ✕ | ✕ | ✓ | ✓ | ✓ | — | ✓ |
| **apps/cli** | ✕ | ✕ | △ | ✕ | ✓ | ✓ | ✕ | — | ✓ |

**Legend:** ✓ allowed · ✕ forbidden · △ discouraged / exception via RFC.

### 9.1 Cross-context rule

`domain-jobs` **must not** import `domain-billing`. Billing interaction occurs in `application-jobs` via `EntitlementPort` implemented by billing infra/ACL, or via integration events.

---

## 10. Ban Lists

### 10.1 Banned in `domain-*`

| Banned import / API | Reason |
|---------------------|--------|
| `express`, `fastify`, `hono`, `koa` | Transport leakage |
| `react`, `next` | UI leakage |
| `@prisma/client`, `drizzle-orm`, `typeorm`, `knex` | Persistence leakage |
| `ioredis`, `bullmq`, `amqplib`, `kafkajs` | Broker leakage |
| `@aws-sdk/*`, `stripe` | Vendor leakage |
| `process.env` | Hardcoding/config smell — inject config VOs |
| `fs`, `net`, `http` Node I/O | Side effects |
| `apps/*` paths | Wrong direction |
| Relative imports escaping package | Use package name |

**Allowed pure libs (examples):** branded types helpers, `neverthrow`/`oxide` if adopted org-wide, date-fns **only if** wrapped behind clock for testability (prefer Clock port). Prefer zero deps in domain.

### 10.2 Banned in `application-*`

| Banned | Reason |
|--------|--------|
| Concrete `infra-*` packages | Breaks replaceability |
| HTTP frameworks | Adapters only |
| React | |
| Direct SQL/Redis clients | Use ports |

### 10.3 Banned in `packages/sdk`

| Banned | Reason |
|--------|--------|
| Server infra, DB, Redis | SDK is client (PC-01) |
| Internal domain aggregates | Expose stable DTOs |
| Secrets | |

### 10.4 Banned generally

| Pattern | Reason |
|---------|--------|
| Circular package refs | Build & mental cycles |
| Deep relative `../../../infra` from domain | Boundary break |
| Dynamic `import()` to circumvent lint | Treated as violation |
| Barrel re-exports that create cycles | Forbidden |

---

## 11. Adapter Pattern Requirements

| Requirement | Detail |
|-------------|--------|
| Every outbound I/O capability has a port interface | Named per `02` |
| Adapter class in `infra-*` | `implements Port` |
| Mapping isolated | `mappers/` — never leak DB row types upward |
| Config selects adapter | Composition root reads `JOBINN_*_PROVIDER` |
| Fail closed if provider unknown | Startup error |
| Contract tests for adapters | Against port suite |

```ts
// DOCUMENTATION ONLY
// application-jobs/src/ports/job-repository.ts
export interface JobRepository {
  save(job: Job): Promise<void>;
}

// infra-jobs-postgres/src/postgres-job-repository.ts
export class PostgresJobRepository implements JobRepository {
  constructor(private readonly db: DbHandle) {}
  save(job: Job): Promise<void> { /* map + SQL */ }
}
```

---

## 12. DI Container Rules

| Rule | Detail |
|------|--------|
| Wire only in `apps/*/src/composition-root.ts` (or `main` bootstrap) | |
| Domain/application constructors receive ports | No container import |
| Forbidden: service locator `container.get(X)` inside domain/application | |
| Lifetimes | DB pool singleton; handlers: prefer stateless singletons; request-scoped only at HTTP adapter if needed |
| Tests | Build lightweight test composition or manual fakes |
| Optional typed container library | Allowed **only** in apps |

### 12.1 Decision: no NestJS-style global DI as architecture foundation

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Nest everywhere | Fast CRUD | Framework becomes domain; hard polyglot | Reject |
| B. Pure manual DI | Clear | Verbose | OK small |
| C. Manual + thin app-level registry | Balance | Discipline | **Select** |

---

## 13. Circular Dependency Prohibition

| Level | Rule |
|-------|------|
| Package | No cycles in workspace graph |
| File | No A↔B import cycles; extract `types` or invert |
| Context | No mutual domain imports |

**Break cycles by:** moving shared VO to carefully named shared kernel **only if truly shared** (prefer duplicate VO or ID references); or introducing `contracts-*`; or inverting with ports/events.

---

## 14. Import Lint Rules (normative intent)

Future ESLint / cruise config must encode:

1. `domain-*` cannot import listed ban packages.  
2. `application-*` cannot import `infra-*` or `apps/*`.  
3. `sdk` cannot import `infra-*` or `domain-*`.  
4. `ui` / `dashboard` cannot import `infra-*` or `domain-*`.  
5. No circular dependencies.  
6. Prefer package name imports over deep relative across packages.  

---

## 15. Enforcement Mechanisms — Decision

### 15.1 Alternatives

| Alternative | Pros | Cons |
|-------------|------|------|
| **A. ESLint `import/no-restricted-paths` + `eslint-plugin-boundaries` only** | Fast IDE feedback; familiar with Prettier+ESLint stack (`01`) | Weaker whole-graph visualization; easy to misconfigure globs |
| **B. dependency-cruiser only** | Excellent graph, cycles, MD reports; CI-friendly | Weaker real-time IDE unless integrated; another tool |
| **C. Nx enforce-module-boundaries** | Strong | We did not select Nx (`03`) |
| **D. Manual review only** | Zero tooling | Will rot | 
| **E. ESLint boundaries (IDE) + dependency-cruiser (CI graph)** | Defense in depth; matches Prettier+ESLint decision | Two configs to maintain |

### 15.2 Selected: **E — ESLint plugin boundaries for local DX + dependency-cruiser for CI gate & Mermaid/HTML reports**

**Rationale:**

- Aligns with `01-coding-standards.md` Prettier + ESLint choice.  
- Cruise catches cycles and generates audit artifacts Staff Eng can review.  
- IDE fails fast; CI is source of truth.  
- Avoids adopting Nx solely for boundaries.

**Tradeoff accepted:** Maintain two declarative configs in `packages/config`; keep them generated from one documented matrix (this file).

**Revisit:** If cruise+ESLint drift becomes costly, consolidate via codegen from a single `boundaries.json`.

---

## 16. Data Flow (Illegal import caught)

```mermaid
sequenceDiagram
  participant Dev as Engineer
  participant ES as ESLint boundaries
  participant CI as dependency-cruiser
  participant Rev as Reviewer

  Dev->>ES: import prisma in domain-jobs
  ES-->>Dev: error local
  Dev->>CI: push anyway
  CI-->>Dev: fail forbidden edge + cycle check
  Rev->>Rev: cite JOBINN-P1-05
```

---

## 17. Sequence Diagram — Legal adapter swap

```mermaid
sequenceDiagram
  participant App as apps/api composition-root
  participant Port as JobRepository
  participant PG as PostgresJobRepository
  participant Mem as InMemoryJobRepository

  App->>Port: bind interface
  alt config JOBINN_JOBS_STORE=postgres
    App->>PG: new PostgresJobRepository(db)
  else test
    App->>Mem: new InMemoryJobRepository()
  end
  Note over Port: application-jobs depends only on Port
```

---

## 18. Mermaid — Full dependency graph (target)

```mermaid
flowchart TB
  subgraph Apps
    API[apps/api]
    WRK[apps/worker]
    DASH[apps/dashboard]
    CLI[apps/cli]
  end

  subgraph Libs
    SDK[sdk]
    UI[ui]
    CFG[config]
  end

  subgraph VerticalJobs[Jobs vertical]
    DJ[domain-jobs]
    AJ[application-jobs]
    IJ[infra-jobs-postgres]
    CJ[contracts-jobs]
  end

  subgraph VerticalId[Identity vertical]
    DI[domain-identity]
    AI[application-identity]
    II[infra-identity-auth]
  end

  AJ --> DJ
  AJ --> CJ
  IJ --> AJ
  IJ --> DJ
  AI --> DI
  II --> AI

  API --> AJ
  API --> AI
  API --> IJ
  API --> II
  API --> CJ
  WRK --> AJ
  WRK --> IJ
  SDK --> CJ
  CLI --> SDK
  DASH --> UI
  DASH --> SDK
  API --> CFG
```

**Explicit non-edges:** `DJ ↛ IJ`, `AJ ↛ IJ`, `DJ ↛ DI`, `SDK ↛ IJ`.

---

## 19. Database

**N/A.** Persistence clients only in `infra-*`. Application must not import migration runners except apps scripts.

---

## 20. Interfaces

| Interface | Role |
|-----------|------|
| Port interfaces | Dependency inversion targets |
| `composition-root` | Sole wiring API per app |
| `boundaries` config | Machine contract mirroring this doc |
| RFC exception tag | Time-boxed allow in cruise “forbidden” overrides |

---

## 21. API Design

**N/A.** HTTP controllers live in apps and may import application handlers only — not domain deeply if avoidable (prefer application façade).

---

## 22. Events

`contracts-*` may be imported by application and infra. Domain emits domain events as types inside domain package; must not import contracts that pull infra. Prefer domain events independent; map outward in application.

---

## 23. Security

| Rule | Detail |
|------|--------|
| Preventing infra in SDK reduces secret leakage | |
| Dashboard ↛ infra prevents accidental SSR DB credentials in client bundles | Enforce cruise |
| Entitlement checks via ports | Avoid hardcoding plan names in domain; config/policy objects |

---

## 24. Performance

| Rule | Detail |
|------|--------|
| Thin SDK dependency tree | Cruise max depth / dep count budgets later |
| Avoid mega-barrel `@jobinn/application` | Prefer per-context packages |
| Worker apps import only needed verticals | Smaller cold start |

---

## 25. Testing

| Test | Purpose |
|------|---------|
| CI cruise on PR | Forbidden edges |
| Unit test domain with zero mocks of DB | Proves purity |
| Adapter contract suite | Port conformance |
| Architecture test importing graph snapshot | Optional golden file |

---

## 26. Future Expansion

| Expansion | Dependency impact |
|-----------|-------------------|
| New context | New vertical; no domain→domain edges |
| Go worker | Separate module graph; mirror rules |
| Plugin marketplace | Ports + sandbox; never domain import plugin code |
| Publish SDK separate repo | Still forbids server deps; contracts published |

---

## 27. Implementation Order

1. Approve matrix + tooling decision (this doc).  
2. Author `packages/config` ESLint boundaries + cruise config in Phase 12.  
3. Wire CI job `pnpm deps:lint`.  
4. Baseline MVP packages; fix violations before feature work.  
5. Add CODEOWNERS for `packages/config` boundary changes.  
6. Quarterly graph review in Staff Eng forum.

---

## 28. Review Checklist

- [x] Imports match matrix (§9)  
- [x] No ban-list hits (§10)  
- [x] New I/O behind port + infra adapter  
- [x] DI only at composition root  
- [x] No package cycles  
- [x] SDK/UI remain server-free  
- [x] Cross-context via ports/events not domain imports  
- [x] CI cruise/ESLint green  
- [x] Exceptions have RFC + expiry  

---

## 29. Change Control

Changing allowed directions or ban lists requires Principal Architect RFC and simultaneous update of ESLint + cruise configs. Temporary suppressions expire ≤ 30 days unless renewed.

---

## 30. Appendix — Common Violations & Fixes

| Violation | Fix |
|-----------|-----|
| `domain-jobs` imports Stripe types | Move to billing ACL; domain uses `Money` VO |
| `application-jobs` imports `PostgresJobRepository` | Depend on `JobRepository` port |
| `sdk` imports `domain-jobs` Job class | Define public DTO in contracts/sdk types |
| `dashboard` imports prisma | Call API/SDK |
| `domain-jobs` imports `domain-queues` | Pass `QueueId` VO; resolve in application |
| Cycle `contracts-jobs` ↔ `application-jobs` | Keep contracts free of application imports |

---

## 31. Alignment to Product Contracts

| Contract | Dependency implication |
|----------|------------------------|
| PC-01 | SDK package graph stays client-thin so `await jobs.enqueue(...)` remains trustworthy |
| PC-07 | Isolation logic not bypassable via “convenient” cross-package DB helpers |
| MASTER_PROMPT | SOLID DIP enforced by ports; Clean Architecture by matrix; configurable providers at composition root; no hardcoding of adapters |


---

## 32. Dependency Cruise — Illustrative Forbidden Rules (documentation)

```text
# PSEUDOCONFIG — not checked-in implementation
forbidden:
  - name: domain-no-infra
    from: { path: "^packages/domain-" }
    to:   { path: "^packages/infra-" }
  - name: domain-no-apps
    from: { path: "^packages/domain-" }
    to:   { path: "^apps/" }
  - name: application-no-infra
    from: { path: "^packages/application-" }
    to:   { path: "^packages/infra-" }
  - name: sdk-no-server
    from: { path: "^packages/sdk" }
    to:   { path: "^packages/(infra|domain|application)-" }
  - name: no-circular
    from: {}
    to:   { circular: true }
```

ESLint boundaries mirror the same path groups for editor feedback.

---

## 33. Allowlisted External Packages by Tier

| Tier | Examples allowed | Notes |
|------|------------------|-------|
| T0 domain | none preferred; tiny pure libs only via RFC | Prefer zero |
| T2 application | validation types if not I/O; never DB | |
| T3 infra | prisma/drizzle, redis, stripe, otel API | Behind adapters |
| T4 sdk | `fetch`/undici, tiny utils | Semver careful |
| T5 apps | frameworks (hono/fastify/react) | Composition only |

---

## 34. SOLID Mapping to Dependency Rules

| SOLID | Enforcement |
|-------|-------------|
| SRP | Packages split by context + layer |
| OCP | New provider = new infra package, not domain edits |
| LSP | Adapters must honor port contracts (tests) |
| ISP | Small ports (`Clock`, `JobRepository`) not god interfaces |
| DIP | Application depends on abstractions; infra depends inward |

---

## 35. Import Style Rules

| Rule | Example |
|------|---------|
| Prefer package imports | `import { Job } from '@jobinn/domain-jobs'` |
| Forbid deep infra imports from apps except composition | OK in composition-root |
| No wildcard re-exports across tiers | Prevents accidental graphs |
| Type-only imports where possible | `import type` |

---

## 36. Gradual Adoption Plan

| Sprint | Action |
|--------|--------|
| 0 | Document matrix (done) |
| 1 | Cruise + ESLint config scaffold |
| 2 | Fix MVP package violations |
| 3 | Make CI blocking |
| 4 | Publish weekly dependency graph artifact |

---

## 37. Exception Process

1. Open RFC citing rule ID (e.g. DR-R02).  
2. State blast radius and expiry (≤30 days).  
3. Add cruise `allowed` exception with comment link.  
4. Staff Eng approves.  
5. Remove exception or renew with evidence.

---

## 38. Threat Scenarios Prevented

| Scenario | Without rules | With rules |
|----------|---------------|------------|
| SDK bundles Redis | Secret + size risk | Cruise fails |
| Domain calls Stripe | Untestable billing in core | Ban list |
| Dashboard imports DB | Credential leak to client | Forbidden edge |
| Silent cycles | Heisenbuilds | Cycle gate |

---

## 39. Polyglot Note

Go/Python/Rust SDKs MUST NOT depend on TypeScript domain packages. They depend on **published contracts** (OpenAPI / event schemas). Internal Go worker would mirror tiers (`internal/domain`, `internal/application`, `internal/infra`) with equivalent ban lists (e.g. no `net/http` in domain).

---

## 40. Metrics for Dependency Health

| Metric | Target |
|--------|--------|
| Forbidden edge count | 0 on main |
| Cycle count | 0 |
| Avg deps of `@jobinn/sdk` | Track; alert on spikes |
| Time-to-fix illegal import in IDE | <1s ESLint |

---

## 41. Extended Checklist for Dependency PRs

- [x] Matrix cell cited for new edge  
- [x] Ban list scanned  
- [x] Port added before infra client  
- [x] Cruise HTML report attached for boundary RFCs  
- [x] No `@ts-ignore` on import restrictions  
- [x] Public SDK changelog if exports change


---

## 42. Example Illegal PR Diff (documentation)

```diff
# ILLEGAL — do not merge
+ import { PrismaClient } from '@prisma/client';
+ import { stripe } from '@jobinn/infra-billing-stripe';
  // inside packages/domain-jobs/src/job.ts
```

```diff
# LEGAL
  // packages/application-jobs/src/ports/job-repository.ts — interface only
  // packages/infra-jobs-postgres — implements
  // apps/api/src/composition-root.ts — wires PrismaClient into adapter
```

---

## 43. Boundary Test Pseudocode

```ts
// DOCUMENTATION ONLY — architecture test idea
import { cruise } from 'dependency-cruiser'; // illustrative

export async function assertNoDomainInfraEdges() {
  const result = await cruise(['packages']);
  const illegal = result.output.violations.filter(v => v.rule.name === 'domain-no-infra');
  if (illegal.length) throw new Error(JSON.stringify(illegal, null, 2));
}
```

---

## 44. Relationship to Phase 2 Service Mesh

Package dependency rules ≠ network ACL, but Phase 2 SHOULD map:

| Package vertical | Likely deployable | Network peers |
|------------------|-------------------|---------------|
| Jobs + Queues app layers | api + worker | DB, broker |
| Identity | api (initially) | IdP |
| Billing | api | Stripe |

When services split, **contracts packages** become the shared dependency — still no domain↔domain.

---

## 45. Summary Decision Table

| Topic | Selected |
|-------|----------|
| Direction | Inward to domain; infra implements ports |
| Ports location | Application packages by default |
| Cycles | Forbidden |
| IDE enforcement | ESLint boundaries |
| CI enforcement | dependency-cruiser |
| SDK | contracts only; no domain/infra |
| Cross-context | Ports + integration events |
