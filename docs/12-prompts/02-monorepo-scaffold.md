# Monorepo Scaffold — AI Coding Prompt Pack

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-02` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md), `/docs/01-engineering/03-folder-structures.md` (**JOBINN-P1-03**), `/docs/04-backend/00-index.md` ADR-P4-001, `/docs/02-architecture/01-system-architecture-overview.md`, `/docs/02-architecture/14-deployment-topology.md` |
| **Blocks** | All subsequent application packages |
| **Module name (auth phrase)** | `monorepo-scaffold` |
| **Global order** | **1 — scaffold** (before migrations) |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until human says:** `Implement monorepo-scaffold`

---

## 1. Purpose

Prompt pack to scaffold Jobinn’s **pnpm workspaces + Turborepo** monorepo: `apps/*` composition roots and `packages/*` libraries per **JOBINN-P1-03**, composed into few deployables per **ADR-P4-001** (`apps/api`, `apps/worker`, later dashboard/cli).

This pack creates **empty/skeleton structure, tooling, and boundary lint** — not business features. No runnable migrations here (see [`03-db-migrations.md`](./03-db-migrations.md)). No enqueue implementation (see [`06-queue-service.md`](./06-queue-service.md)).

Preserve **PC-01**: package layout must keep `@jobinn/sdk`, API, and worker able to change atomically.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MS-G1 | pnpm + Turborepo root matches P1-03 | `pnpm-workspace.yaml`, `turbo.json`, pinned `packageManager` |
| MS-G2 | Apps vs packages separation | Domain packages cannot import apps |
| MS-G3 | MVP packages reserved | jobs, queues, workers, identity, config, contracts, testing stubs |
| MS-G4 | Deployables | `apps/api`, `apps/worker` skeletons; dashboard/cli stubs OK |
| MS-G5 | No invention | Tree nodes only if cited in P1-03 or P4 composition |

---

## 3. Doc Citations Table

| Topic | Path | Doc ID |
|-------|------|--------|
| Folder structures / tooling ADR | `/docs/01-engineering/03-folder-structures.md` | JOBINN-P1-03 |
| Dependency / CA rules | `/docs/01-engineering/04-architecture-rules.md`, `05-dependency-rules.md` | P1-04/05 |
| Naming | `/docs/01-engineering/02-naming-conventions.md` | P1-02 |
| Coding standards / TS | `/docs/01-engineering/01-coding-standards.md` | P1-01 |
| Modular monorepo deployables | `/docs/04-backend/00-index.md` §5.1–5.2 | ADR-P4-001 |
| System overview | `/docs/02-architecture/01-system-architecture-overview.md` | P2-01 |
| Deployment topology | `/docs/02-architecture/14-deployment-topology.md` | P2-14 |
| Git / branches | `/docs/01-engineering/12-git-standards.md`, `13-branch-strategy.md` | P1-12/13 |
| Testing package note | `/docs/01-engineering/11-testing-standards.md` | P1-11 |
| Phase 12 order | `/docs/12-prompts/00-index.md` | P12-00 |
| Universal preamble | `/docs/12-prompts/01-universal-implementation-rules.md` | P12-01 |

---

## 4. Scope

### 4.1 In scope

- Root workspace: `package.json` (private), `pnpm-workspace.yaml`, `turbo.json`, `.npmrc` as needed for shamefully-hoist policy per standards.
- `packages/config` — shared eslint, prettier, tsconfig baselines.
- Skeleton `apps/api`, `apps/worker` with `main.ts` / health stub only if cited patterns in P1-03 §9.4.
- Reserved MVP package folders: `domain-*`, `application-*`, `infra-*` for identity/jobs/queues/workers; `contracts-jobs`, `contracts-identity`; `sdk` placeholder; `testing` placeholder.
- Turborepo pipelines: `build`, `lint`, `typecheck`, `test`, `dev`.
- ESLint boundary / dependency-cruiser or equivalent **only if** P1-03/P1-05 specify — else configure minimal import restrictions and RFC if tooling choice unspecified.

### 4.2 Out of scope

- DDL / `db-migrations` content (pack 03).
- Auth, queue, worker business logic.
- Dashboard UI, CLI commands, public SDK publish.
- Kubernetes manifests (Phase 8 / `08-devops`).
- Inventing Nx (P1-03 rejected Nx as default).

---

## 5. Ordered Prompt Blocks

**Session start:** Paste Universal Rules preamble, then human: `Implement monorepo-scaffold`, then one stage at a time.

### Prompt 1 — Architecture

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Architecture

Human authorization required: Implement monorepo-scaffold

Read and cite:
- /docs/01-engineering/03-folder-structures.md (pnpm + Turborepo ADR; full target tree; MVP packaging note §8.1)
- /docs/04-backend/00-index.md §5.1–5.2 (ADR-P4-001 modular packages → apps/api + apps/worker)
- /docs/02-architecture/01-system-architecture-overview.md
- /docs/02-architecture/14-deployment-topology.md
- /docs/12-prompts/01-universal-implementation-rules.md
- /docs/12-prompts/00-index.md (global order slot 1)

Deliverable: Architecture decision summary confirming:
1. Monorepo (not polyrepo) selected.
2. Tooling: pnpm workspaces + Turborepo (not Nx default).
3. Deployables day-1: api + worker (+ stub dashboard/cli packages or apps as P1-03 lists).
4. Context packages for MVP-first set: identity, jobs, queues, workers; schedules/workflows reserved or stub only.
5. PC-01 coherence: sdk package reserved for later Phase 12 SDK pack (`12-node-sdk.md`).
6. No application business features in this pack (auth/enqueue/migrations SQL deferred).

Acceptance criteria:
- [x] Gate line acknowledged; human said Implement monorepo-scaffold
- [x] Citations list exact /docs/... paths above
- [x] Explicit non-goals: no Kafka adapters, no Nx, no 13 microservices, no migration SQL
- [x] Forbidden restated: temporary hacks, hardcoded secrets/URLs/ports/limits, controller BL, skipping tests
- [x] Pipeline will proceed Architecture → Folder Structure → … → Refactor without jumping
- [x] Conflicts between P1-03 and P4 → RFC, do not invent
- [x] No source files created in this stage

Do not create files yet. Stop if any path conflicts between P1-03 and P4 — open RFC.
```

### Prompt 2 — Folder Structure

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Folder Structure

Create ONLY the directory tree and package.json stubs that appear in /docs/01-engineering/03-folder-structures.md §8 and §8.1 MVP note.
Include:
- apps/api, apps/worker (required)
- apps/dashboard, apps/cli as empty stubs if present in P1-03 tree
- packages/config, packages/sdk (placeholder), packages/ui (placeholder OK empty), packages/testing
- packages/contracts-jobs, packages/contracts-identity
- packages/domain-jobs, domain-queues, domain-workers, domain-identity
- packages/application-jobs, application-queues, application-workers, application-identity
- packages/infra-jobs-postgres, infra-jobs-redis (or infra-queue-redis name EXACTLY as P1-03), infra-identity-auth
- packages/db-migrations as EMPTY placeholder package.json only if P3-11 / P1-03 allow; do not add migration SQL yet

Write pnpm-workspace.yaml globs apps/*, packages/*.
Write turbo.json pipelines: build, lint, typecheck, test, dev.
Pin packageManager field.

Do NOT invent packages not listed (e.g. do not create kafka adapters).
Do NOT add business source beyond package entry stubs exporting empty or placeholder types.
```

### Prompt 3 — Interfaces

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Interfaces

Define shared TypeScript project references / package exports maps only:
- packages/config exports for eslint/tsconfig paths as described in P1-03
- Empty port placeholder files ONLY where P1-03 §9.2 shows ports/ folders — use TODO comments pointing to Phase 4 docs, not invented method signatures

If P1-03 does not specify exact export map JSON, use minimal "exports": { ".": "./src/index.ts" } and RFC for complex conditional exports.
```

### Prompt 4 — Entities

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Entities

Do not implement Job/User aggregates here. Only ensure domain-* packages have src/index.ts that exports nothing or a package marker, with README pointing to future packs 04–07.
Creating fake domain models now is invention — forbid.
```

### Prompt 5 — Repositories

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Repositories

Scaffold infra-* package folders with empty index and package.json dependencies listed in P1-03 (pg, ioredis, etc. ONLY if versions/policy appear in engineering standards). Prefer leaving dependency versions to packages/config catalog if cited; otherwise RFC for version pinning policy — do not hardcode random versions without cite.
No repository classes yet.
```

### Prompt 6 — Services

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Services

application-* packages: empty commands/ ports/ folders matching P1-03 §9.2 tree shape. No handlers.
```

### Prompt 7 — Controllers

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Controllers

apps/api: composition-root stub + health route ONLY if P1-03 §9.4 lists health.ts. No /v1 business routes.
apps/worker: main stub that boots and exits or sleeps with config — no claim loop yet.
Zero business logic. No hardcoded listen ports — read from config schema.
```

### Prompt 8 — Tests

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Tests

Add root/turbo test script wiring and a trivial smoke test proving workspaces resolve (e.g. config package import). Cite /docs/01-engineering/11-testing-standards.md for runner choice; if Vitest/Jest not explicitly selected in standards, open RFC rather than inventing — or use the runner named in P1-11 if present.

Boundary test: fail CI if domain-jobs imports from apps/api (if tooling available).
```

### Prompt 9 — Implementation

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Implementation

Finalize: pnpm install lockfile, turbo run build/lint/typecheck/test green on skeletons.
Document in root README how to run turbo tasks — keep concise; do not duplicate Phase 8 runbooks.
Ensure .gitignore covers node_modules, dist, .turbo, .env (never commit secrets).
```

### Prompt 10 — Review

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Review

Execute Review Checklist below. Diff tree against P1-03 §8. Report extras (must RFC or delete) and missing MVP packages.
```

### Prompt 11 — Refactor

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Refactor

Remove accidental god-files, align package names to P1-02 naming, ensure no circular workspace deps. Do not collapse domain packages into domain-core (P1-03 rejects).
```

---

## 6. Acceptance / Definition of Done

- [x] `pnpm-workspace.yaml` + `turbo.json` + pinned `packageManager`
- [x] `apps/api` and `apps/worker` skeletons exist
- [x] MVP domain/application/infra packages exist as stubs per P1-03 §8.1
- [x] `packages/config` shares tsconfig/eslint baselines
- [x] `turbo run build lint typecheck test` succeeds on stubs
- [x] No business enqueue/auth logic
- [x] No migration SQL
- [x] No hardcoded secrets/URLs/ports
- [x] Domain packages do not depend on apps
- [x] Human said `Implement monorepo-scaffold` before file creation

---

## 7. Review Checklist

- [x] Tree matches JOBINN-P1-03 (cite section)
- [x] Turborepo pipelines named as standards require
- [x] ADR-P4-001 composition respected (not 13 microservices)
- [x] PC-01 sdk package reserved for pack `12-node-sdk`
- [x] Nx not introduced without RFC
- [x] Gate line present in all stage prompts
- [x] Tests smoke + boundary addressed
- [x] Gaps filed as RFC, not invented
- [x] Universal preamble used in session
- [x] Explicit hold respected until human auth phrase
- [x] Traceability matrix §8 validated in PR evidence
- [x] No migration SQL / auth / enqueue logic in scaffold
- [x] Handoff to `03-db-migrations` acknowledged

---

## 8. Traceability Matrix (scaffold)

| Req ID | Concern | Doc path | Stage |
|--------|---------|----------|-------|
| P1-03 ADR | pnpm + Turborepo (not Nx default) | `/docs/01-engineering/03-folder-structures.md` | Architecture |
| P1-03 §8 | Target monorepo tree | same | Folder Structure |
| P1-03 §8.1 | MVP package subset | same | Folder Structure |
| P1-02 | Package naming | `/docs/01-engineering/02-naming-conventions.md` | Refactor |
| P1-04/05 | Domain↛apps imports | `/docs/01-engineering/04-architecture-rules.md`, `05-dependency-rules.md` | Tests (boundary) |
| ADR-P4-001 | Few deployables api+worker | `/docs/04-backend/00-index.md` §5.1–5.2 | Architecture |
| P2-01 | System boxes | `/docs/02-architecture/01-system-architecture-overview.md` | Architecture |
| P2-14 | Topology | `/docs/02-architecture/14-deployment-topology.md` | Architecture |
| PC-01 | Reserve `@jobinn/sdk` | `/docs/00-product/01-product-vision.md` | Folder Structure |
| P1-11 | Test runner choice | `/docs/01-engineering/11-testing-standards.md` | Tests |
| P12-02 | This pack hold | `/docs/12-prompts/02-monorepo-scaffold.md` | All |

---

## 9. Failure Modes & Gap→RFC (scaffold)

| Failure mode | Example | RFC slug pattern | Do not |
|--------------|---------|------------------|--------|
| Invented package | `packages/infra-kafka` without cite | `RFC-…-kafka-adapter-day1` | Create folder “for later” |
| Nx introduced | Agent scaffolds Nx | `RFC-…-nx-vs-turbo` against P1-03 | “Nx is finer” |
| Microservice split | `apps/auth` deployable day 1 | `RFC-…-auth-deployable` vs ADR-P4-001 | Split for purity |
| Version pin fiction | Random dependency versions | `RFC-…-version-catalog` | Hardcode without cite |
| Business logic leak | Fake Job entity in scaffold | N/A — delete | Domain models early |
| Migration SQL early | SQL in pack 02 | Defer to pack 03 | “Save a PR” |
| Hardcoded port | `listen(3000)` | Config schema / RFC env names | Magic port |

**Worked gap:** P1-03 lists `infra-queue-redis` but agent wants `infra-jobs-redis`.

```markdown
# RFC-JOBINN-20260909-infra-redis-package-name
## Problem
Naming mismatch risk between P1-03 tree and P4-QS Folder Structure.
## Docs consulted
/docs/01-engineering/03-folder-structures.md
/docs/04-backend/queue-service/README.md
## Options
A) Exact P1-03 string  B) Exact P4-QS string  C) Alias package.json name + directory per SoT winner
## Recommendation
Stop; human picks A or B; do not create both.
## Impact on PC-01
None until QueuePort lands in pack 06.
```

---

## 10. Session Runbook (monorepo-scaffold)

1. Confirm Wave A order: this is **first** application-adjacent pack.
2. Say: `Implement monorepo-scaffold`.
3. Paste Universal Rules preamble (`01`).
4. Paste Prompt 1 Architecture — approve plan (pnpm/Turborepo/ADR-P4-001).
5. Prompt 2 Folder Structure — create tree **only** from P1-03 §8 / §8.1.
6. Continue Interfaces → … → Tests (smoke + boundary) → Implementation (turbo green) → Review → Refactor.
7. Do **not** add migration SQL, auth, or enqueue.
8. Hand off to [`03-db-migrations.md`](./03-db-migrations.md).

**Dense Prompt — Tests (expanded acceptance):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: monorepo-scaffold
Stage: Tests
Auth: Implement monorepo-scaffold

Cite /docs/01-engineering/11-testing-standards.md for runner. If runner unspecified → RFC (do not invent Vitest vs Jest silently).

Acceptance criteria:
- [x] Root/turbo test script wires workspaces
- [x] Smoke test: config package import resolves
- [x] Boundary: domain-* must not import apps/* (lint or cruiser if cited tooling; else minimal eslint no-restricted-imports)
- [x] No business enqueue/auth tests invented
- [x] No hardcoded secrets in fixtures
- [x] Skipping tests forbidden
- [x] Pipeline stage is Tests — do not jump to publishing SDK
```

---

## 11. Cross-Links

| Related | Path | Why |
|---------|------|-----|
| Universal | [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) | Preamble |
| Next | [`03-db-migrations.md`](./03-db-migrations.md) | Empty `db-migrations` filled next |
| Identity | [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | Fills domain-identity |
| Storage | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | Blob adapters |
| Queue | [`06-queue-service.md`](./06-queue-service.md) | domain-jobs / QueuePort |
| Worker | [`07-worker-runtime.md`](./07-worker-runtime.md) | apps/worker loops |
| Design system | [`10-design-system-ui.md`](./10-design-system-ui.md) | Uses `packages/ui` stub later |
| SDK | [`12-node-sdk.md`](./12-node-sdk.md) | Fills `packages/sdk` |
| Index | [`00-index.md`](./00-index.md) | Order slot 1 |

**Scaffold non-negotiables (quick reference):** preserve Clean Architecture package boundaries from day one; never hardcode listen ports or registry URLs; never skip the Tests stage smoke/boundary checks; never invent packages absent from P1-03 / ADR-P4-001. Application features begin only after human phrases for packs 03+.

---

## Explicit hold

**Do not implement until human says:** `Implement monorepo-scaffold`
