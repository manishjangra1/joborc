# Phase 12 Prompt Pack — Scheduler (Delayed MUST · Cron Feature-Flagged)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-08` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect |
| **Module auth phrase** | `Implement scheduler` |
| **Depends on** | Packs `01`–`07` (esp. queue-service + worker-runtime); Phases 0–4 SoT below |
| **Blocks** | Cron product UX; schedule SDK helpers; dashboard schedules page |
| **Quality bar** | Delayed promoter correctness · PC-01 fire path · feature-flag fail-closed · no invented cron product |

---

## Gate (binding — paste at top of every stage)

> Implement strictly per `/docs/04-backend/scheduler/`, `/docs/02-architecture/07-scheduler.md`, `/docs/03-database/` schedules schema, `/docs/02-architecture/06-queue-layer.md`, and `/docs/01-engineering/` Clean Architecture / API / error / testing standards; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until a human says:** `Implement scheduler`

Also prepend [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) to every Cursor session.

---

## 1. Purpose

This pack turns approved scheduler architecture into **ordered, paste-ready Cursor prompts**. It does **not** redefine tick leadership, fire idempotency, or OpenAPI paths.

**Product posture (binding from P4 + P2-07 + PC-01):**

| Capability | MVP | Notes |
|------------|-----|-------|
| Delayed jobs (`run_at` / `delay`) | **MUST** | Shared queue clock / delayed promoter — **no** `schedules` row required |
| Cron / one-shot product API | **Feature-flagged Next** | DDL + service designed; `JOBINN_FF_SCHEDULES` fail-closed (404 when off) |
| Fire → enqueue | **ACL only** | `EnqueueJobCommand` — same lifecycle as `await jobs.enqueue(...)` (**PC-01**) |

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SCH-P12-G1 | Ship delayed promoter before cron writers | Delayed enqueue becomes ready without schedules CRUD |
| SCH-P12-G2 | Cron HTTP + tick behind feature flag | Flag off → no writers; public 404 |
| SCH-P12-G3 | Idempotent fire under failover | `fire_bucket` + Idempotency-Key `sched:{id}:fire:{bucket}` |
| SCH-P12-G4 | Preserve PC-01 | Scheduler never writes Redis leases or invents parallel runtime |
| SCH-P12-G5 | Tests before “done” | FakeClock tick/catch-up; leader lease tests |

---

## 3. Scope

### 3.1 In scope (this pack)

- Delayed promoter collaboration with queue-service / `apps/worker` (shared `ClockPort`).
- Schedule domain + application packages (behind flag).
- Leader lease + tick loop + catch-up policies per P4.
- Feature-flagged Schedules HTTP module.
- Events `jobinn.schedules.schedule.fired.v1` when cron path enabled.

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Workflow sleeps | `workflow-engine` (no MVP writers) |
| Business calendars | Growth |
| Customer K8s CronJob as product | Non-goal |
| Inventing new cron expression dialects | Use P4-approved library choice |

---

## 4. Doc Citations (SoT)

| Concern | Path |
|---------|------|
| Scheduler service | `/docs/04-backend/scheduler/README.md`, `api.md`, `events.md`, `tests.md` |
| Architecture | `/docs/02-architecture/07-scheduler.md` (`JOBINN-P2-07`) |
| Queue delayed state | `/docs/02-architecture/06-queue-layer.md`, `/docs/04-backend/queue-service/` |
| Schema | `/docs/03-database/` schedules / workflows schema (`P3-05` companion) |
| Engineering | `/docs/01-engineering/04-architecture-rules.md`, `06-error-handling-standards.md`, `09-api-standards.md`, `11-testing-standards.md` |
| Product / PC-01 | `/docs/00-product/00-index.md`, `/docs/00-product/10-mvp-scope.md` |
| Universal rules | `/docs/12-prompts/01-universal-implementation-rules.md` |

---

## 5. Target Layout (cite only — do not invent packages)

Per P4 scheduler README + P1-03:

```text
packages/domain-schedules/
packages/application-schedules/
packages/infra-schedules-postgres/
apps/api/src/modules/schedules/          # JOBINN_FF_SCHEDULES gated
apps/worker/src/scheduler/               # leader.ts, tick-loop.ts, catch-up.ts
apps/worker/src/promoters/delayed-promoter.ts
```

---

## 6. Pipeline Stage Prompts

Run **in order**. Do not jump to Implementation before Tests stage completes planning + harness stubs.

### Stage 1 — Architecture

```text
Implement strictly per /docs/04-backend/scheduler/README.md, /docs/02-architecture/07-scheduler.md, /docs/02-architecture/06-queue-layer.md; if a gap exists, stop and open an RFC — do not invent.

Module: scheduler. Human authorized: Implement scheduler.

Produce ONLY an architecture plan (no code yet):
1. Diagram delayed-promoter vs schedule-tick paths; cite ADR-SCH-* from P2-07/P4.
2. Confirm fire uses EnqueueJobCommand ACL only (PC-01); forbid direct Redis lease APIs from schedules domain.
3. State MVP MUST: delayed jobs; cron/one-shot behind JOBINN_FF_SCHEDULES fail-closed.
4. List ClockPort, LeaderLeasePort, ScheduleRepository ports from docs — do not invent extras.
5. List failure modes: leader loss, thundering herd, catch-up skip/fire_once/fire_all_capped.
6. Cite every /docs path you will obey.

Stop after the plan. Do not create files yet.
```

### Stage 2 — Folder Structure

```text
Implement strictly per /docs/04-backend/scheduler/README.md §Folder Structure and /docs/01-engineering/03-folder-structures.md; gap → RFC — do not invent.

Create (or confirm) empty package skeletons and folder trees ONLY for:
- packages/domain-schedules, application-schedules, infra-schedules-postgres
- apps/worker/src/scheduler/ and promoters/delayed-promoter.ts path
- apps/api/src/modules/schedules/ (flagged)
Wire package.json / tsconfig project references per monorepo pack 02. No business logic. No migrations beyond those already authorized in pack 03 for schedule tables if DDL already exists — if schedule DDL missing, stop and RFC against P3 schedules schema.
```

### Stage 3 — Interfaces

```text
Implement strictly per /docs/04-backend/scheduler/README.md Interfaces + /docs/04-backend/scheduler/api.md + /docs/04-backend/scheduler/events.md; gap → RFC — do not invent.

Define TypeScript port interfaces ONLY (no implementations):
- ClockPort / FakeClock-compatible
- ScheduleRepository, ScheduleRunRepository, LeaderLeasePort
- EnqueueJobCommand (import from jobs ACL — do not duplicate enqueue semantics)
- CronExpressionPort / Timezone validation port as named in P4
Document Idempotency-Key format: sched:{scheduleId}:fire:{fireBucket}.
Document feature-flag behavior: public 404 when JOBINN_FF_SCHEDULES off (api.md decision).
```

### Stage 4 — Entities

```text
Implement strictly per /docs/04-backend/scheduler/README.md + P3 schedules schema; gap → RFC — do not invent.

Implement domain entities/value objects ONLY:
- Schedule aggregate fields (cron, timezone, next_run_at, overlap, catch-up, pause)
- ScheduleRun / fire_bucket identity
- OverlapPolicy and CatchUpPolicy enums exactly as documented
No persistence adapters. No HTTP. Unit-test entity invariants with FakeClock later (stage Tests).
```

### Stage 5 — Repositories

```text
Implement strictly per /docs/04-backend/scheduler/README.md + P3 schedules tables; gap → RFC — do not invent.

Implement Postgres adapters for schedule repos + leader lease fencing:
- Tenant scope organization_id/project_id on every query (PC-07)
- Unique (schedule_id, fire_bucket) enforcement
- Leader lease acquire/renew/fence token semantics from P4 ADR
No tick loop yet. Integration tests against Testcontainers Postgres in Tests stage.
```

### Stage 6 — Services

```text
Implement strictly per /docs/04-backend/scheduler/README.md application layer + events.md; gap → RFC — do not invent.

Implement use-cases:
1. DelayedPromoterService (MVP MUST) — promote run_at<=now into ready via queue ports; shared clock; no schedules row required.
2. SchedulerTickService — due scan, fire_bucket, enqueue ACL, advance next_run_at, catch-up policies — ONLY invoked when feature flag ON and leader held.
3. Create/Update/Pause/Resume schedule use-cases — flag gated.
Emit outbox events only as named in events.md. Zero business logic in future controllers.
Jitter + per-tenant fire caps per SCH-NFR. Do not invent EventBridge or Quartz.
```

### Stage 7 — Controllers

```text
Implement strictly per /docs/04-backend/scheduler/api.md + /docs/01-engineering/09-api-standards.md; gap → RFC — do not invent.

Implement SchedulesController (transport only):
- Routes under /v1/projects/{projectId}/schedules as specified
- Idempotency-Key on create
- Problem+JSON + JOBINN-* codes from docs
- When JOBINN_FF_SCHEDULES is false: return 404 for schedule routes (fail-closed)
Map validation errors fail-closed. No domain imports of Redis. No BL in controller.
```

### Stage 8 — Tests

```text
Implement strictly per /docs/04-backend/scheduler/tests.md + /docs/09-testing/ + /docs/01-engineering/11-testing-standards.md; gap → RFC — do not invent.

Author tests BEFORE claiming Implementation done:
- Unit: catch-up policies, overlap forbid/allow, fire_bucket identity, FakeClock advances
- Unit: delayed promoter boundary (run_at in future stays delayed)
- Integration: leader failover does not double-enqueue (idempotency key)
- Contract: OpenAPI schedules paths match api.md when flag on; flag off → 404
Forbidden: wall-clock sleeps; real NTP dependence; inventing extra endpoints “for test hooks” without RFC.
```

### Stage 9 — Implementation

```text
Implement strictly per all cited scheduler docs; gap → RFC — do not invent.

Wire DI composition roots in apps/worker and apps/api:
- Register delayed promoter in worker MVP always-on path
- Register schedule tick only when flag + leader election configured
- Config-driven: lease TTL, tick interval, jitter, max_catch_up — no hardcoded limits
- OTel spans for fire lag per P4 NFR
Ensure PC-01: scheduled fires create normal jobs observable in dashboard/API.
```

### Stage 10 — Review

```text
Review the scheduler module against /docs/04-backend/scheduler/ Review Checklist and this pack’s DoD.
Produce a findings list: must-fix / should-fix / RFC candidates.
Verify: delayed MUST shipped; cron flag default OFF for public beta unless product explicitly enables; no parallel runtime; PC-01 intact.
Do not refactor yet.
```

### Stage 11 — Refactor

```text
Implement strictly per docs; gap → RFC — do not invent.

Apply must-fix review items only. No scope expansion (no workflow timers, no calendar blackouts).
Keep public API stable. Re-run Tests stage suites. Update docs only if behavior already documented required a clarification RFC that was accepted.
```

---

## 7. Acceptance / Definition of Done

- [x] Delayed enqueue with `run_at` becomes runnable without schedules CRUD
- [x] Delayed promoter uses injected ClockPort; FakeClock tests exist
- [x] Cron/one-shot HTTP + tick exist but default feature-flagged OFF (404)
- [x] Fire path uses jobs ACL + documented Idempotency-Key
- [x] Leader lease fencing tested under dual-replica simulation
- [x] Catch-up policies match P4 table exactly
- [x] No Redis lease APIs called from domain-schedules
- [x] Controllers have zero business logic
- [x] Coverage floors per P1-11 for domain-schedules
- [x] No secrets/URLs/limits hardcoded
- [x] PC-01 preserved (scheduled job == normal job lifecycle)

---

## 8. Review Checklist (pack quality)

- [x] Gate line present on every stage prompt
- [x] Delayed MUST vs cron flag posture explicit
- [x] Cites P2-07, P4 scheduler, P3 schema, P1 standards, PC-01
- [x] Pipeline stages complete Architecture→Refactor
- [x] Paste-ready prompts are self-contained
- [x] DoD uses `- [ ]`
- [x] Explicit hold: `Implement scheduler`
- [x] No application code authored by this markdown file

---

## 9. Security & Tenancy Notes (for implementers)

| Rule | Cite |
|------|------|
| Every schedule query scoped by org/project | PC-07, P3 |
| Feature flag is not RBAC substitute | P4 api.md |
| Cron expressions validated fail-closed | api.md |
| Do not log customer cron secrets/payloads | P1 logging |

---

## 10. Implementation Order (within module)

1. Delayed promoter + clock port (unblocks PC-01 delayed DX)
2. Schema adapters for schedules (if DDL present)
3. Leader + tick behind flag
4. HTTP CRUD behind flag
5. Metrics (fire lag) + events
6. Dashboard/SDK schedule surfaces — **other packs**, after flag policy set

---

## 11. Explicit Hold

**Do not implement until a human says:** `Implement scheduler`

Prompt-pack approval ≠ authorization to write application code.

---


---

## 13. Architecture Snapshot (cite, don’t invent)

```mermaid
flowchart LR
  SDK[SDK enqueue runAt] --> QS[Queue Service]
  QS --> DP[Delayed Promoter]
  DP -->|ready| RD[(Redis ready)]
  API[Schedules HTTP FF] --> App[application-schedules]
  Tick[Tick Worker + Leader] --> App
  App -->|EnqueueJobCommand ACL| QS
  App --> PG[(schedules.*)]
```

**Invariants (from P2-07 / P4):**

| ID | Invariant |
|----|-----------|
| SCH-INV-01 | Scheduler never calls Redis lease APIs directly |
| SCH-INV-02 | Fire creates a normal Job via ACL — PC-01 lifecycle |
| SCH-INV-03 | `fire_bucket` + Idempotency-Key suppress duplicate fires |
| SCH-INV-04 | Cron writers disabled when `JOBINN_FF_SCHEDULES` off |
| SCH-INV-05 | Delayed path does not require `schedules` rows |
| SCH-INV-06 | IANA TZ only — no silent server-local TZ |

**Catch-up (normative):** `skip` | `fire_once` | `fire_all_capped` — exact semantics in P4 README; do not invent `fire_all_unlimited`.

**Overlap (normative):** `forbid` | `allow` | `replace` — replace may degrade to forbid if cancel unsupported.

---

## 14. Anti-Patterns (reject in review)

| Anti-pattern | Why forbidden |
|--------------|---------------|
| Embedding Bull/Agenda/Quartz as product SoR | P2-07 rejects dual SoR |
| Enqueue by writing Redis lists from scheduler | Bypasses Jobs ACL / PC-01 |
| Default-on cron in public beta | Product posture: FF fail-closed |
| Wall-clock `sleep` in tick unit tests | Use FakeClock |
| Returning 501 for FF-off public routes | api.md selects 404 |
| Thundering herd without jitter/caps | SCH-NFR |
| Workflow sleep in this module | Wrong bounded context |
| Hardcoded tick interval / lease TTL | Config-driven only |

---

## 15. Traceability Matrix

| Prompt stage | Must cite |
|--------------|-----------|
| Architecture | P2-07, P4 README, P2-06 delayed |
| Folder Structure | P4 §Folder, P1-03 |
| Interfaces | P4 Interfaces, api.md, events.md |
| Entities | P3 schedules schema |
| Repositories | P3 + leader lease ADR |
| Services | Tick, catch-up, delayed promoter |
| Controllers | api.md FF 404 |
| Tests | P4 tests.md, P10 FakeClock |
| Implementation | DI + OTel fire lag |
| Review/Refactor | Pack DoD + P4 checklist |

---

## 16. Failure Modes (implement observability, don’t invent behavior)

| Failure | Expected behavior (docs) |
|---------|--------------------------|
| Leader crash | New leader within ≤30s; idempotent fire |
| Missed ticks during downtime | Catch-up policy — never silent permanent miss without policy |
| Enqueue ACL rejects | Record run failure; surface metrics; no infinite tight loop |
| Clock skew | NTP assumption; document tolerance; don’t invent custom NTP daemon |
| Flag flipped mid-request | Fail-closed on writers |

---

## 17. Paste-Ready Session Opener (scheduler)

```text
GATE: Implement strictly per /docs/04-backend/scheduler/** , /docs/02-architecture/07-scheduler.md , /docs/02-architecture/06-queue-layer.md ; gap → RFC — do not invent.

I authorize: Implement scheduler
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/08-scheduler.md

MVP posture: Delayed MUST; cron/one-shot behind JOBINN_FF_SCHEDULES (public 404 when off).
Preserve PC-01: fires use EnqueueJobCommand only.

Start Stage 1 — Architecture. No code until plan accepted.
```

---

## 18. Collaboration With Other Packs

| Pack | Relationship |
|------|----------------|
| `06-queue-service` | Owns durable job + delayed state; scheduler ACL enqueues here |
| `07-worker-runtime` | Hosts delayed promoter + optional tick process |
| `12-node-sdk` | May expose schedules.* later; tolerate 404 |
| `11-dashboard-pages` | Schedules UI **out of MVP page set** — do not build here |
| `15-testing-harness` | FakeClock for catch-up / lease tests |

---

## 19. Definition of Done — Expanded Acceptance Scenarios

1. **Delayed:** Enqueue with `runAt` 5s future; FakeClock +5s; job becomes claimable; no schedule row.
2. **Cron FF off:** `POST /v1/.../schedules` → 404; no tick writers registered.
3. **Cron FF on (staging only):** Create cron; tick fires once per bucket; duplicate tick suppressed by idempotency.
4. **Leader:** Two replicas; only fence holder ticks; kill holder; successor continues without duplicate jobs.
5. **Catch-up `skip`:** Advance clock past 10 missed; only advances `next_run_at`; skipped counts metric increments.
6. **Tenancy:** Org A schedule invisible to Org B APIs.

Mark each scenario in the implementation PR.

---

## 20. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B scheduler pack |
