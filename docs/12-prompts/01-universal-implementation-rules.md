# Universal Implementation Rules — Master Preamble

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-01` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), `/docs/01-engineering/*`, `/docs/04-backend/00-index.md` §23 INV-*, `/docs/00-product/10-mvp-scope.md` |
| **Blocks** | Every module implementation session |
| **Usage** | **Paste this preamble at the start of every Cursor implement session**, then paste the module stage prompt |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

---

## 1. Purpose

This pack is the **master constitution** for all Phase 12 code generation. Module packs assume these rules; they do not restate every Phase 1 law. Agents that skip this preamble produce temporary hacks, hardcoded limits, controller business logic, and PC-01 drift.

**Documentation only in this file.** The copy-paste blocks below instruct future sessions to generate code — they are not code themselves.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| UR-G1 | One pasteable preamble | Agents cite same law every session |
| UR-G2 | RFC process for gaps | No silent invention |
| UR-G3 | Uniform Definition of Done | Tests + review before “done” |
| UR-G4 | Explicit anti-patterns | Controllers BL, dual-write, Redis-SoR rejected |
| UR-G5 | Preserve PC-01 | `await jobs.enqueue(...)` remains north-star |

---

## 3. Doc Citations Table

| Topic | Path | Doc ID |
|-------|------|--------|
| Phase 12 index / order | `/docs/12-prompts/00-index.md` | JOBINN-P12-00 |
| Coding standards | `/docs/01-engineering/01-coding-standards.md` | JOBINN-P1-01 |
| Naming | `/docs/01-engineering/02-naming-conventions.md` | JOBINN-P1-02 |
| Folder / monorepo | `/docs/01-engineering/03-folder-structures.md` | JOBINN-P1-03 |
| Architecture rules | `/docs/01-engineering/04-architecture-rules.md` | JOBINN-P1-04 |
| Dependency rules | `/docs/01-engineering/05-dependency-rules.md` | JOBINN-P1-05 |
| Errors | `/docs/01-engineering/06-error-handling-standards.md` | JOBINN-P1-06 |
| Logging | `/docs/01-engineering/07-logging-standards.md` | JOBINN-P1-07 |
| Validation | `/docs/01-engineering/08-validation-standards.md` | JOBINN-P1-08 |
| API / OpenAPI / Idempotency-Key | `/docs/01-engineering/09-api-standards.md` | JOBINN-P1-09 |
| Security / RBAC | `/docs/01-engineering/10-security-standards.md` | JOBINN-P1-10 |
| Testing | `/docs/01-engineering/11-testing-standards.md` | JOBINN-P1-11 |
| Cross-service invariants | `/docs/04-backend/00-index.md` §23 | JOBINN-P4-00 |
| MVP scope / order | `/docs/00-product/10-mvp-scope.md` | JOBINN-P0-10 |
| Product north-star PC-01 | `/docs/00-product/01-product-vision.md`, `/docs/00-product/00-index.md` | PC-01 |
| Tenancy PC-07 | `/docs/03-database/01-data-architecture-tenancy.md` | PC-07 |
| Review process | `/docs/01-engineering/15-review-process.md` | JOBINN-P1-15 |

---

## 4. Master Preamble Template (copy-paste)

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

You are implementing Jobinn under Phase 12. You generate application code ONLY when the human has said: Implement <module>.

CONSTITUTION (read before any edit):
- North-star PC-01: await jobs.enqueue(...) — do not redefine DX or invent a second job system.
- Phases 0–11 docs under /docs/ are Source of Truth. Cite paths in your plan.
- Clean Architecture + DDD + SOLID + DI (JOBINN-P1-04, P1-05). Domain has zero framework/DB/HTTP imports.
- Zero business logic in controllers — HTTP ↔ DTO mapping only; use-cases orchestrate; domain owns invariants.
- Config-driven: no hardcoded secrets, URLs, limits, thresholds, or feature flags inlined as magic numbers. Use @jobinn/config / env validated with schema.
- Errors: JOBINN-* Problem+JSON (JOBINN-P1-06, P1-09).
- Tenancy: every mutation/read predicates organization_id + project_id (PC-07). Fail closed; prefer 404 over existence leaks across tenants.
- Durability: Postgres SoR for accepted jobs; Redis never sole durability; transactional outbox for cross-context facts (P4 INV-01..03).
- Public IDs: UUIDv7 (P4 INV-06).
- Idempotency-Key on create/enqueue (P1-09).
- Tests required before marking stage done (P1-11). Do not skip tests.
- Forbidden: temporary hacks, TODO-driven architecture, dual-write without outbox, SDK talking to Redis/Postgres, shared mutable tables across identity and jobs schemas.

PIPELINE (mandatory order — do not jump):
Architecture → Folder Structure → Interfaces → Entities → Repositories → Services → Controllers → Tests → Implementation → Review → Refactor.
Run ONLY the stage the human requested.

RFC PROCESS:
1. Detect gap (missing column, route, event name, limit, behavior).
2. STOP implementation for that gap.
3. Open RFC stub: problem, cited docs consulted, proposed options (A/B/C), recommendation, impact on PC-01/tenancy.
4. Do not invent a “reasonable default” that contradicts or extends SoT.

DEFINITION OF DONE (module):
- [x] All cited OpenAPI / ports / schema fields implemented or explicitly deferred with RFC
- [x] Unit tests for domain + use-cases with fake ports
- [x] Integration tests for persistence / lease paths where applicable
- [x] No business logic in controllers
- [x] No secrets or magic URLs/limits in source
- [x] Review Checklist in the module’s Phase 4/owning doc addressed
- [x] Observability: requestId, OTel hooks per standards
- [x] Tenant isolation tests where data-plane or control-plane mutates tenant rows
- [x] PC-01 path unchanged unless module is queue/SDK and changes are cited from /docs/
- [x] Human said Implement <module> before any application file was created
- [x] No temporary hacks left as “follow-up”
- [x] Feature flags for deferred capabilities remain fail-closed per SoT

ACCEPTANCE FOR THIS SESSION OPENING:
- [x] Gate line acknowledged
- [x] Cited /docs/12-prompts/00-index.md for global order
- [x] Cited /docs/01-engineering/04-architecture-rules.md and 05-dependency-rules.md
- [x] Cited /docs/04-backend/00-index.md §23 INV-* applicable set
- [x] Will not create packages/migrations/SDK source without module auth phrase
- [x] Will stop on doc conflict rather than picking a silent winner

Now wait for the module stage prompt and the human authorization phrase.
```

---

## 5. Ordered Prompt Blocks (meta-pipeline for this rules pack)

### Prompt — Architecture (rules adoption)

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Architecture (Universal Rules adoption — docs/process only; no app packages).

Task: Confirm the implementing agent has loaded JOBINN-P12-01 preamble and /docs/12-prompts/00-index.md global order. Produce a short Architecture Compliance Plan listing:
1. INV-01..INV-10 from /docs/04-backend/00-index.md §23 and how this module will honor each (or N/A with cite).
2. PC-01 and PC-07 implications for this module.
3. Which deployable(s) are touched (apps/api, apps/worker) per P1-03 / P4 ADR-P4-001.
4. Explicit non-goals from the module’s Phase 4 README Scope.

Do not create source files. Output the plan as markdown in the PR description draft.
Do not implement until human says: Implement <module>.
```

### Prompt — Folder Structure

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Folder Structure (planning only).

Task: From /docs/01-engineering/03-folder-structures.md and the module pack’s Folder Structure section, list exact packages/apps paths to create or extend. Flag any path not present in P1-03 or the module SoT — those require RFC, not invention.

Do not create folders yet unless human said Implement <module> AND this stage is authorized for file creation in the module pack.
```

### Prompt — Interfaces

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Interfaces.

Task: Extract ports, commands, queries, and DTOs EXACTLY as named in the cited Phase 4 interfaces / repositories / api docs. Place them in contracts-* or application-*/ports per P1-03. If a method is described in prose without a signature, open RFC — do not invent method names.
```

### Prompt — Entities

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Entities / domain model.

Task: Implement aggregates, value objects, and domain errors per cited schema + domain sections. Enforce invariants in domain. No ORM entities leaking into domain. UUIDv7 for public ids. Soft-delete and version/CAS fields only when cited in P3.
```

### Prompt — Repositories

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Repositories.

Task: Implement repository ports and Postgres/Redis adapters per cited repositories.md. Every query predicates organization_id + project_id where tenant-owned. No business rules in SQL beyond persistence and cited constraints.
```

### Prompt — Services

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Services / use-cases.

Task: Implement application use-cases/command handlers per SoT. Orchestrate ports; own transactions including outbox inserts when required. Retry policy authority remains where Phase 4 places it (Jobs, not worker).
```

### Prompt — Controllers

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Controllers.

Task: Thin HTTP controllers only: parse/validate DTO → call use-case → map result/errors to Problem+JSON. Zero business logic. Routes and status codes must match cited api.md / P1-09. AuthN/AuthZ via middleware/ports — not ad-hoc checks with invented scopes.
```

### Prompt — Tests

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Tests.

Task: Write tests BEFORE or with Implementation per /docs/01-engineering/11-testing-standards.md and the module’s tests.md. Required: unit (domain/use-case fakes), integration (testcontainers where persistence), tenant isolation negatives. Skipping tests is forbidden.
```

### Prompt — Implementation

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Implementation (composition root wiring).

Task: Wire DI in apps/api and/or apps/worker composition roots. Load config via validated env. No hardcoded secrets/URLs/limits. Feature flags for deferred capabilities (cron writers, workflow writers, OAuth) remain off by default per SoT.
```

### Prompt — Review

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Review.

Task: Execute the module pack Review Checklist and the owning Phase 4 Review Checklist. Report pass/fail per item with file evidence. Any fail blocks “done.”
```

### Prompt — Refactor

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Refactor.

Task: Remove duplication, tighten boundaries, extract adapters only where SoT allows. Do not “simplify” by collapsing domain packages or moving BL into controllers. Do not change public contracts without RFC.
```

---

## 6. RFC Process (normative)

### 6.1 When to open an RFC

| Trigger | Example |
|---------|---------|
| Missing SoT detail | Column mentioned in use-case but absent from P3 |
| Conflict between docs | P4 route disagrees with P7 SDK method |
| New limit/threshold | Want different inline payload size than P2-12 |
| New event or OpenAPI path | Not in events.md / api.md |
| Deployable split | Want separate `auth` microservice day 1 vs P4 composition |

### 6.2 RFC stub template

```markdown
# RFC-JOBINN-YYYYMMDD-<slug>

## Problem
## Docs consulted (`/docs/...`)
## Options
### A …
### B …
### C …
## Recommendation
## Impact on PC-01 / PC-07 / INV-*
## Migration / compatibility
## Decision (human)
- [x] Accepted
- [x] Rejected
- [x] Deferred
```

Place RFCs under `docs/` only when human asks; until then, stop and surface the stub in chat/PR.

---

## 7. Definition of Done (global)

A module is **Done** only when:

1. Human authorized `Implement <module>`.
2. All pipeline stages completed for that module.
3. Tests green per P1-11 + module `tests.md`.
4. No hardcoded secrets/URLs/limits.
5. No controller business logic.
6. Tenant predicates verified.
7. Review Checklist items checked with evidence.
8. PC-01 path unchanged unless module is queue/SDK and changes are cited.

---

## 8. Anti-Patterns (explicit reject)

| Anti-pattern | Why rejected | Cite |
|--------------|--------------|------|
| Temporary hack / “fix later” architecture | Becomes permanent; fights docs-first | P12 README |
| Hardcoded secrets, base URLs, rate limits, thresholds | Breaks env parity; security | P1-03 FS-R05, P2-12 config |
| Business logic in controllers | Untestable; duplicates use-cases | P1-04, P4 INV-04 |
| Skipping tests | Lies about Done | P1-11 |
| Dual-write Redis+PG without outbox | Durability lie | P4 INV-02/03 |
| Redis as SoR for accepted jobs | Violates MVP NFR | P2-06, P2-12 |
| SDK → Redis/Postgres direct | Breaks tenancy/versioning | P4 anti-patterns |
| Shared mutable tables across identity & jobs | AR-R04 | P4 |
| Inventing OpenAPI paths | Contract drift | P1-09 |
| Workflow writers in MVP | INV-09 | P4 |
| Returning 403 with existence proof cross-tenant | Prefer 404 | P4 |
| Big-bang DROP migrations | Expand/contract required | P3-11 |
| Startup migrate inside api pods | Race under HPA | P3-11 |

---

## 9. Acceptance / DoD (this pack)

- [x] Preamble template is pasteable and includes gate line
- [x] RFC process documented with stub
- [x] Global DoD listed
- [x] Anti-patterns table present
- [x] Meta pipeline prompts present for all 11 stages
- [x] Citations cover P1 + P4 INV + PC-01/PC-07

---

## 10. Review Checklist

- [x] Gate line opens every prompt block
- [x] PC-01 and PC-07 called out
- [x] INV-01..10 referenced
- [x] Forbidden list includes hacks, secrets, controller BL, skipped tests
- [x] RFC stop-the-line clear
- [x] No application source code in this document
- [x] Aligns with `/docs/12-prompts/00-index.md` order
- [x] Explicit human auth hold present

---

## 11. Traceability Matrix (law → doc → stage)

| Req / Law ID | Meaning | Path | Stage that first enforces |
|--------------|---------|------|---------------------------|
| PC-01 | `await jobs.enqueue(...)` | `/docs/00-product/01-product-vision.md` | Architecture (every module) |
| PC-07 | Tenant predicates | `/docs/03-database/01-data-architecture-tenancy.md` | Repositories |
| INV-01 | PG before ACK | `/docs/04-backend/00-index.md` §23 | Services |
| INV-02 | Redis not SoR | `/docs/02-architecture/06-queue-layer.md` | Architecture |
| INV-03 | Outbox | `/docs/01-engineering/04-architecture-rules.md` AR-R05 | Services |
| INV-04 | No controller BL | `/docs/01-engineering/04-architecture-rules.md` | Controllers |
| INV-05 | AuthZ in application | `/docs/01-engineering/10-security-standards.md` | Services |
| INV-06 | UUIDv7 | P4 INV / P3 | Entities |
| INV-07 | Lease fences | `/docs/02-architecture/08-worker-runtime.md` | Services (worker) |
| INV-09 | No workflow writers MVP | `/docs/04-backend/00-index.md` | Architecture |
| P1-03 FS | Folder / deployables | `/docs/01-engineering/03-folder-structures.md` | Folder Structure |
| P1-09 | Idempotency-Key + Problem+JSON | `/docs/01-engineering/09-api-standards.md` | Controllers |
| P1-11 | Tests before Done | `/docs/01-engineering/11-testing-standards.md` | Tests |
| P12-GATE | Cite-don’t-invent | `/docs/12-prompts/00-index.md` | Every prompt open |

**Matrix acceptance (paste into Architecture stage):**

- [x] Each applicable law cited with path
- [x] N/A laws marked N/A with one-line cite
- [x] Conflicts between paths → RFC, not silent pick
- [x] PC-01 called out even for non-queue modules (preservation)

---

## 12. Failure Modes & Gap→RFC Examples (universal)

| Failure mode | Detect when | Gap→RFC example | Forbidden workaround |
|--------------|-------------|-----------------|----------------------|
| Silent invention | Agent adds `maxRetries` field not in api.md | `RFC-…-openapi-field-maxRetries` options: amend api.md / drop field / map to existing `maxAttempts` | Ship “reasonable” field |
| Doc conflict | P2 lease semantics ≠ P4 repositories.md | `RFC-…-lease-sot-conflict` pick SoT owner | Average the two |
| Hardcoded limit | `const INLINE = 32768` in domain | Move to config schema per P2-12; RFC if default undocumented | Leave literal |
| Controller BL | Retry math in HTTP layer | Extract to Jobs policy; cite INV-04 | “Just this once” |
| Skipped tests | PR says “tests later” | Fail DoD; run Tests stage | Merge green-looking code |
| Dual-write | Write Redis + PG without outbox | Cite INV-02/03; redesign TX | “Eventual consistency ok” |
| Startup migrate | `apps/api` runs migrations on boot | Cite P3-11; migrate job only | Convenience scripts in prod path |
| Auth without phrase | Files created before `Implement <module>` | Revert; hold | Continue |

### Worked RFC stub (universal template filled)

```markdown
# RFC-JOBINN-20260909-inline-threshold-default
## Problem
Implementer wants 64KiB inline default; P2-12 cites 32KiB config default.
## Docs consulted
/docs/02-architecture/12-storage-architecture.md
/docs/04-backend/storage/README.md
/docs/01-engineering/03-folder-structures.md (config package)
## Options
### A Keep 32KiB default in config schema
### B Change product default via P2/P4 doc amendment first
### C Per-tenant override (out of MVP — reject unless P0 says)
## Recommendation
A for code; B only if product signs doc change first.
## Impact on PC-01 / PC-07 / INV-*
PC-01 DX unchanged; thresholds remain config-driven (INV config / anti-hardcode).
## Decision (human)
- [x] Accepted
- [x] Rejected
- [x] Deferred
```

---

## 13. Session Runbook (human + Cursor)

1. Confirm module pack Review Checklist upstream is green (`/docs/12-prompts/00-index.md` order).
2. In chat, say exactly: `Implement <module>` (or `Implement universal-rules` for process-only).
3. Paste **§4 Master Preamble** in full (do not paraphrase away the gate).
4. Paste **one** stage prompt from the module pack (Architecture first).
5. Require agent output: cited paths, INV applicability, non-goals, RFC list (empty OK).
6. Approve plan → allow Folder Structure file creation only after Architecture accepted.
7. On gap: stop; fill §6.2 stub; human decides before continuing.
8. Never authorize “Implement everything through Refactor” in one message.
9. After Tests stage green, allow Implementation wiring.
10. Review + Refactor close the module; mark pack DoD with evidence links.

**Dense meta prompt — Review stage (universal):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Stage: Review (Universal Rules enforcement audit)
Auth: human already said Implement <module>

Audit the working tree / PR against this preamble:
1. List any hardcoded secrets, URLs, ports, thresholds — must be zero or RFC.
2. List controllers with non-mapping logic — must be zero.
3. Confirm Tests stage artifacts exist per /docs/01-engineering/11-testing-standards.md.
4. Confirm PC-01 not redefined (no second enqueue API shape).
5. Confirm tenant predicates on mutated tables (PC-07).
6. Confirm pipeline stages completed in order with no skip.

Acceptance criteria:
- [x] Gate line respected in all stage transcripts
- [x] RFC stubs linked for every gap encountered
- [x] No temporary hacks remain
- [x] DoD checklist §7 items evidenced with paths
- [x] Aligns with /docs/12-prompts/00-index.md global order
- [x] Forbidden: inventing routes, skipping tests, Redis-as-SoR, workflow writers
```

---

## 14. Cross-Links to Related Packs

| Pack | Path | Relationship |
|------|------|--------------|
| Index | [`00-index.md`](./00-index.md) | Global order + catalog |
| Scaffold | [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) | First structural consumer of P1-03 |
| Migrations | [`03-db-migrations.md`](./03-db-migrations.md) | P3-11 clock; no startup migrate |
| Identity | [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | Principal + keys for PC-01 |
| Storage | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | PayloadRouter thresholds via config |
| Queue | [`06-queue-service.md`](./06-queue-service.md) | PC-01 server path; INV-01..03 |
| Worker | [`07-worker-runtime.md`](./07-worker-runtime.md) | INV-07 fences; no retry authority steal |
| Scheduler | [`08-scheduler.md`](./08-scheduler.md) | Wave B; delayed MUST |
| Billing/notif/metrics | [`09-billing-notifications-metrics.md`](./09-billing-notifications-metrics.md) | Wave B thin slices |
| Design system | [`10-design-system-ui.md`](./10-design-system-ui.md) | Wave B UI tokens |
| Dashboard | [`11-dashboard-pages.md`](./11-dashboard-pages.md) | Wave B observe loop |
| Node SDK | [`12-node-sdk.md`](./12-node-sdk.md) | Wave B PC-01 client |
| Parent README | [`README.md`](./README.md) | Wave A/B tables |

---

## Explicit hold

**Do not implement until human says:** `Implement universal-rules` **(process adoption only)** or `Implement <module>` **for a module pack after pasting this preamble.**
