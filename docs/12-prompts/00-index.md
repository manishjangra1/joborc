# Phase 12 — AI Coding Prompts Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-00` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | Phases 0–11 **Complete / Approved** (cite paths below) |
| **Blocks** | Application source generation; any Cursor “implement” session without a reviewed pack + human module auth |
| **Quality bar** | Docs-only prompts · cite-don’t-invent · PC-01 coherence · Clean Architecture pipeline |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

This phase produces **PROMPT DOCUMENTS** only. It does **not** create application packages, runnable migrations, Docker Compose as SoT, or SDK source. Code generation begins only when a human pastes a pack’s stage prompt **and** says: `Implement <module>`.

---

## 1. Purpose

Phase 12 is the **implementation gate**: a catalog of Cursor-ready prompt packs that force implementers (human or agent) to follow approved Phases 0–11 without redefining architecture.

Without this phase:

- Agents invent OpenAPI paths that fight `04-backend/*/api.md`.
- Migrations diverge from `03-database/` and `JOBINN-P3-11`.
- Controllers absorb business logic (violates P1 Clean Architecture).
- `await jobs.enqueue(...)` (**PC-01**) drifts across SDK, API, and worker.

With this phase: every module walks the same pipeline; every stage prompt cites SoT docs; gaps become RFCs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P12-G1 | Catalog all MVP prompt packs with citations | Table §5 complete |
| P12-G2 | Freeze global implementation order | Matches P0-10 + P4 code order |
| P12-G3 | Per-module human authorization rule | No pack implements without explicit phrase |
| P12-G4 | Preserve PC-01 | Queue + SDK packs never redefine enqueue DX |
| P12-G5 | Uniform pipeline | Architecture → … → Refactor for every module |
| P12-G6 | Exit criteria before first code PR | Checklist §8 green |

---

## 3. Scope

### 3.1 In scope (this authorization — Wave P12-A)

| Pack file | Module | MVP posture |
|-----------|--------|-------------|
| [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) | Master preamble / DoD / RFC | **MUST** before any module |
| [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) | pnpm + Turborepo apps/packages | **MUST** first |
| [`03-db-migrations.md`](./03-db-migrations.md) | `packages/db-migrations` + identity/jobs/outbox MVP DDL | **MUST** second |
| [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | Auth + Orgs + API keys | **MUST** control plane |
| [`05-storage-blobstore.md`](./05-storage-blobstore.md) | BlobStore + payload router | **MUST** before enqueue hydration |
| [`06-queue-service.md`](./06-queue-service.md) | Queue service — **PC-01 critical path** | **MUST** |
| [`07-worker-runtime.md`](./07-worker-runtime.md) | Worker claim/heartbeat/complete | **MUST** |

### 3.2 Wave P12-B packs (on disk — owned by separate authorization wave)

These files **exist** under `docs/12-prompts/`. Wave P12-A does **not** rewrite them; this index catalogs them so humans know the full Phase 12 surface. Implement only after Wave A DoD for prerequisites and the matching human phrase.

| Pack file | Module auth phrase | Primary cites |
|-----------|--------------------|---------------|
| [`08-scheduler.md`](./08-scheduler.md) | `Implement scheduler` | `04-backend/scheduler/`, `02-architecture/07-scheduler.md`, `03-database/05-schedules-workflows-schema.md` |
| [`09-billing-notifications-metrics.md`](./09-billing-notifications-metrics.md) | `Implement billing-notifications-metrics` | `04-backend/billing/`, `notifications/`, `metrics/`, P3 billing/metrics schema |
| [`10-design-system-ui.md`](./10-design-system-ui.md) | `Implement design-system-ui` | `05-frontend/design-system/`, `05-frontend/components/` |
| [`11-dashboard-pages.md`](./11-dashboard-pages.md) | `Implement dashboard-pages` | `05-frontend/pages/`, `02-architecture/09-dashboard-architecture.md` |
| [`12-node-sdk.md`](./12-node-sdk.md) | `Implement node-sdk` | `06-sdk/`, queue + worker OpenAPI |

### 3.3 Planned later packs (not yet as Phase 12 prompt files)

| Future pack | Primary cites |
|-------------|---------------|
| CLI core | `07-cli/` |
| CI / test harness | `08-devops/`, `09-testing/` |
| Auth surfaces (dashboard session UX polish) | P5 + auth APIs after identity pack |

### 3.4 Explicitly out of scope for Phase 12 docs

- Writing application TypeScript, SQL migration files, or Docker images in this phase.
- Redefining schema columns, OpenAPI paths, or event names.
- Skipping tests “to move faster.”
- Temporary hacks, hardcoded secrets/URLs/limits.

---

## 4. Doc Citations (constitution)

| Concern | Authoritative paths |
|---------|---------------------|
| Product / PC-01 / MVP order | `/docs/00-product/00-index.md`, `/docs/00-product/10-mvp-scope.md`, `/docs/00-product/01-product-vision.md` |
| Engineering law | `/docs/01-engineering/` especially `03-folder-structures.md`, `04-architecture-rules.md`, `05-dependency-rules.md`, `06-error-handling-standards.md`, `09-api-standards.md`, `10-security-standards.md`, `11-testing-standards.md` |
| Architecture | `/docs/02-architecture/` especially `01-system-architecture-overview.md`, `02-control-plane.md`, `03-data-plane.md`, `06-queue-layer.md`, `08-worker-runtime.md`, `12-storage-architecture.md` |
| Database | `/docs/03-database/` especially `03-identity-organizations-schema.md`, `04-queues-jobs-attempts-schema.md`, `11-migration-versioning-strategy.md` |
| Backend services | `/docs/04-backend/00-index.md` + per-service packs |
| Frontend / SDK / CLI / DevOps / Testing / Enterprise | `/docs/05-frontend/`, `/docs/06-sdk/`, `/docs/07-cli/`, `/docs/08-devops/`, `/docs/09-testing/`, `/docs/10-security/`, `/docs/11-enterprise/` |
| Process | `/docs/README.md`, `/docs/MASTER_PROMPT.md`, `/docs/12-prompts/README.md` |

**North-star (immutable):**

```ts
await jobs.enqueue(...)
```

Preserve **PC-01**. Do not invent a second job model, broker-facing SDK, or Redis-as-SoR path.

---

## 5. Prompt Pack Catalog

### 5.1 Wave P12-A (this authorization)

| # | Pack | Document ID | Primary SoT | Global order slot |
|---|------|-------------|-------------|-------------------|
| 0 | Universal rules | `JOBINN-P12-01` | P1 + P4 INV-* | Always prepend |
| 1 | Monorepo scaffold | `JOBINN-P12-02` | P1-03, P4 ADR-P4-001 | **1 — scaffold** |
| 2 | DB migrations | `JOBINN-P12-03` | P3-11, P3-03, P3-04 | **2 — migrations** |
| 3 | Auth / Orgs / API keys | `JOBINN-P12-04` | P4-AUTH, P4-ORGS, P4-KEYS, P3-03, P2-02 | **3 — identity** |
| 4 | Storage / BlobStore | `JOBINN-P12-05` | P4-STORAGE, P2-12, P3-04 payload, P3-10 | **4 — storage** |
| 5 | Queue service | `JOBINN-P12-06` | P4-QS, P3-04, P2-06 | **5 — queue** |
| 6 | Worker runtime | `JOBINN-P12-07` | P4-WR, P2-08, P3-04 leases | **6 — worker** |

### 5.2 Wave P12-B (files on disk — do not rewrite from Wave A)

| # | Pack | Document ID | Primary SoT | Global order slot |
|---|------|-------------|-------------|-------------------|
| 7 | Scheduler | `JOBINN-P12-08` | P4-SCHED, P2-07, P3-05 | After queue+worker; delayed MUST |
| 8 | Billing / notifications / metrics | `JOBINN-P12-09` | P4 billing/notif/metrics | Thin MVP slices |
| 9 | Design system UI | `JOBINN-P12-10` | `05-frontend/design-system/` | Before dashboard pages |
| 10 | Dashboard pages | `JOBINN-P12-11` | `05-frontend/pages/` | Observe PC-01 loop |
| 11 | Node SDK | `JOBINN-P12-12` | `06-sdk/` | **PC-01 client** `await jobs.enqueue` |

### 5.3 Later (no pack file yet)

| Slot | Topic | Primary SoT |
|------|-------|-------------|
| Auth surfaces | Dashboard session UX wiring | P5 + auth APIs |
| CLI | CLI core | `07-cli/` |
| CI / test harness | Harness hardening | `08-devops/`, `09-testing/` |

---

## 6. Global Implementation Order (MVP)

Derived from [`/docs/00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) §15 and [`/docs/04-backend/00-index.md`](../04-backend/00-index.md) §18.2 — **product delivery order**, not sprint theater.

```text
1.  Monorepo scaffold          → 02-monorepo-scaffold.md
2.  Migrations (identity+jobs+outbox) → 03-db-migrations.md
3.  Identity (auth/orgs/api-keys)     → 04-auth-organizations-api-keys.md
4.  Storage (BlobStore)               → 05-storage-blobstore.md
5.  Queue service (PC-01)             → 06-queue-service.md
6.  Worker runtime                    → 07-worker-runtime.md
7.  Auth surfaces (dashboard session wiring)
8.  Dashboard (list/detail/retry — not polish-first)
9.  Node SDK (`await jobs.enqueue`)
10. CLI core
11. CI + test harness hardening
```

**Hard rules:**

- Do **not** start dashboard polish before enqueue + worker correctness (P0-10).
- Do **not** start a second SDK language before Node SDK + docs are excellent (P0-10).
- Do **not** implement queue before identity keys exist (machine AuthN required for PC-01).
- Do **not** implement enqueue payload externalization before BlobStore port exists.
- Scheduler / workflow writers follow queue+worker; workflow **no writers in MVP** (P4 INV-09).

```mermaid
flowchart LR
  S[Scaffold] --> M[Migrations]
  M --> I[Identity]
  I --> ST[Storage]
  ST --> Q[Queue PC-01]
  Q --> W[Worker]
  W --> AS[Auth surfaces]
  AS --> D[Dashboard]
  D --> SDK[SDK]
  SDK --> CLI[CLI]
  CLI --> CI[CI/Harness]
```

---

## 7. Per-Module Authorization Rule

| Rule | Detail |
|------|--------|
| Pack exists | Module’s `docs/12-prompts/*.md` reviewed |
| Upstream green | Owning phase Review Checklists cited and green |
| Human phrase | Human must say exactly: **`Implement <module>`** where `<module>` matches pack title (e.g. `Implement queue-service`) |
| Stage order | Within a module, run pipeline stages in order; do not jump to Implementation before Tests prompt is executed |
| Gap → RFC | Any missing column, route, event, or limit → stop; open RFC; do not invent |

**Unauthorized implementation is an architecture violation**, even if “just for local demo.”

---

## 8. Pipeline (every module pack)

```text
Architecture
  → Folder Structure
  → Interfaces
  → Entities
  → Repositories
  → Services
  → Controllers
  → Tests
  → Implementation
  → Review
  → Refactor
```

Each stage is a **copy-paste prompt block** opening with the gate line. Universal rules ([`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md)) are prepended to every Cursor session.

---

## 9. Exit Criteria (Phase 12 Wave P12-A)

- [x] `00-index.md` authorized and catalog matches files on disk
- [x] Universal rules pack complete (preamble, RFC, DoD, anti-patterns)
- [x] Packs 02–07 exist with citations, stage prompts, DoD, review checklists
- [x] Each pack ends with “Do not implement until human says: Implement \<module\>”
- [x] Global MVP order frozen and aligned with P0-10 / P4
- [x] PC-01 called out as critical path on queue pack
- [x] Parent [`README.md`](./README.md) updated to Reflect Wave P12-A
- [x] `/docs/README.md` Phase 12 status updated
- [x] No application source code introduced by this phase

---

## 10. How to Run a Cursor Implementation Session

1. Confirm human said `Implement <module>` for an authorized pack.
2. Paste **Universal Implementation Rules** preamble from pack 01.
3. Paste the next **uncompleted stage** prompt from the module pack (start at Architecture).
4. Require the agent to list cited `/docs/...` paths in its plan before editing files.
5. On any gap: agent stops and drafts RFC stub — human decides.
6. After Implementation + Review + Refactor stages: mark module DoD checklist.

---

## 11. Traceability Matrix (requirement → doc → stage)

Use this matrix when opening a Cursor session or reviewing a PR that claims “Phase 12 compliant.” Every requirement ID must map to a cited path and the pipeline stage that first locks the decision.

| Req ID | Concern | Authoritative path | First locking stage | Owning pack |
|--------|---------|--------------------|---------------------|-------------|
| PC-01 | `await jobs.enqueue(...)` DX | `/docs/00-product/01-product-vision.md`, `/docs/00-product/00-index.md` | Architecture (every module) | 06 + 12 |
| PC-07 | Org+project tenancy | `/docs/03-database/01-data-architecture-tenancy.md` | Entities / Repositories | 03–07 |
| INV-01 | PG commit before enqueue ACK | `/docs/04-backend/00-index.md` §23 | Services (queue) | 06 |
| INV-02 | Redis never sole durability | `/docs/02-architecture/06-queue-layer.md`, P4 INV | Architecture | 06–07 |
| INV-03 | Transactional outbox | `/docs/01-engineering/04-architecture-rules.md` AR-R05 | Services | 04, 06 |
| INV-04 | No BL in controllers | `/docs/01-engineering/04-architecture-rules.md` | Controllers | All |
| INV-06 | UUIDv7 public IDs | P4 INV / P3 schemas | Entities | 03–07 |
| INV-07 | Lease fence on complete/fail | `/docs/02-architecture/08-worker-runtime.md` | Services (worker) | 07 |
| INV-09 | No workflow writers MVP | `/docs/04-backend/00-index.md` | Architecture | All |
| P1-03 | pnpm + Turborepo tree | `/docs/01-engineering/03-folder-structures.md` | Folder Structure | 02 |
| P3-11 | node-pg-migrate single clock | `/docs/03-database/11-migration-versioning-strategy.md` | Architecture | 03 |
| P2-12 | BlobStore + inline thresholds | `/docs/02-architecture/12-storage-architecture.md` | Interfaces | 05 |
| P0-10 | MVP delivery order | `/docs/00-product/10-mvp-scope.md` §15 | Index §6 | 00 |

**Acceptance criteria for using this matrix in a session:**

- [x] Agent lists Req IDs touched by the module before editing files
- [x] Each Req ID cites a concrete `/docs/...` path (not “the docs”)
- [x] Stage column matches the stage prompt being run
- [x] Any Req ID without a doc path → stop → RFC

---

## 12. Failure Modes & Gap→RFC Examples (index-level)

| Failure mode | Symptom in Cursor session | Correct response | Bad response (forbidden) |
|--------------|---------------------------|------------------|--------------------------|
| Catalog drift | Agent implements SDK before worker | Cite §6 order; refuse; wait for pack 07 DoD | “We’ll stub worker later” |
| Invented OpenAPI | New `/v1/admin/jobs/purge` appears | Stop; RFC against `api.md` | Ship “useful” admin route |
| Dual job model | SDK talks Redis directly | Cite INV-02 + P4 anti-patterns; RFC | “Faster local demo” |
| Hardcoded limits | `if (size > 32768)` in domain | Move to config schema; cite P2-12 | Leave magic number |
| Skipped tests | “Tests in follow-up PR” | Fail DoD; run Tests stage | Merge anyway |
| Wrong wave | Agent rewrites `08-scheduler.md` from Wave A chat | Out of scope for Wave A owner | Drive-by rewrite |
| Missing auth phrase | Code generated without `Implement <module>` | Delete/revert; hold | Continue because “obvious” |

### Example RFC stubs (index governance)

**Gap:** P1-03 tree lists a package Wave A needs, but P4 service README omits it.

```markdown
# RFC-JOBINN-20260909-package-path-conflict
## Problem
P1-03 §8 lists packages/X; P4-QS Folder Structure omits it.
## Docs consulted
/docs/01-engineering/03-folder-structures.md, /docs/04-backend/queue-service/README.md
## Options
A) Prefer P1-03 and amend P4-QS  B) Prefer P4-QS and amend P1-03  C) Stub package empty until P4 updated
## Recommendation
C until human picks A/B — do not invent ports inside X.
## Impact on PC-01 / PC-07 / INV-*
None until ports exist; blocks scaffold completeness only.
```

**Gap:** Human asks to implement dashboard before queue.

```markdown
# RFC-JOBINN-20260909-order-override-dashboard-early
## Problem
Request to Implement dashboard-pages before queue-service DoD.
## Docs consulted
/docs/00-product/10-mvp-scope.md §15, /docs/12-prompts/00-index.md §6
## Options
A) Refuse until queue+worker green  B) Read-only dashboard shell against mocks (new pack scope)  C) Formal P0-10 exception RFC
## Recommendation
A — mocks that invent job shapes fight PC-01.
```

---

## 13. Session Runbook (human operating Cursor with this index)

1. **Pick module** from Wave P12-A §5.1 (or Wave P12-B only after prerequisites). Confirm pack file exists and Review Checklist upstream is green.
2. **Say the phrase** in chat: `Implement <module>` (exact slug from pack). Without this phrase, agent must not create application source.
3. **Paste Universal Rules** from [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) §4 (full preamble).
4. **Paste one stage** only — start at Architecture. Pipeline: Architecture → Folder Structure → Interfaces → Entities → Repositories → Services → Controllers → Tests → Implementation → Review → Refactor.
5. **Require a plan** listing cited `/docs/...` paths and Req IDs from §11 before file edits.
6. **On gap:** agent stops, drafts RFC stub (§12). Human accepts / rejects / defers. No invention.
7. **Advance stage** only when stage acceptance bullets in the pack prompt are checked.
8. **Close module** when pack DoD + owning Phase Review Checklist are evidence-backed.
9. **Do not** open Wave P12-B packs from a Wave A session unless human explicitly authorizes that module and Wave A prerequisites are satisfied.
10. **Never** ask the agent to “just generate the whole monorepo” in one prompt — that skips Tests and Review stages.

**Copy-paste session opener (index + universal):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

I authorize: Implement <module>

Prepend: /docs/12-prompts/01-universal-implementation-rules.md master preamble (paste full block).
Then run ONLY stage: Architecture from /docs/12-prompts/<pack>.md

Acceptance for this message:
- [x] Cite PC-01 and PC-07 relevance for <module>
- [x] List INV-* that apply (or N/A with cite)
- [x] List exact /docs/... paths you will read before edits
- [x] Confirm no application files until Architecture plan is approved
- [x] Confirm you will not invent OpenAPI, columns, events, or limits
- [x] Confirm temporary hacks and hardcoded secrets/URLs/limits are forbidden
- [x] Confirm controllers will contain zero business logic when that stage runs
- [x] Confirm Tests stage will not be skipped
- [x] Confirm pipeline order will not be jumped
```

---

## 14. Cross-Links to Related Packs

| From this index | Link | When to open |
|-----------------|------|--------------|
| Always | [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) | Every Cursor implement session |
| Order 1 | [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) | First code-adjacent session |
| Order 2 | [`03-db-migrations.md`](./03-db-migrations.md) | After scaffold DoD |
| Order 3 | [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | After migrations |
| Order 4 | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | Before enqueue hydration |
| Order 5 | [`06-queue-service.md`](./06-queue-service.md) | PC-01 critical path |
| Order 6 | [`07-worker-runtime.md`](./07-worker-runtime.md) | After queue claim ports |
| Wave B | [`08-scheduler.md`](./08-scheduler.md) | Delayed promoter / cron flag |
| Wave B | [`09-billing-notifications-metrics.md`](./09-billing-notifications-metrics.md) | Entitlements / thin metrics |
| Wave B | [`10-design-system-ui.md`](./10-design-system-ui.md) | Tokens before pages |
| Wave B | [`11-dashboard-pages.md`](./11-dashboard-pages.md) | Observe loop UI |
| Wave B | [`12-node-sdk.md`](./12-node-sdk.md) | Client `await jobs.enqueue` |
| Parent | [`README.md`](./README.md) | Wave tables + gate reminder |
| Process | `/docs/README.md`, `/docs/MASTER_PROMPT.md` | Phase status |

---

## 15. Dense Architecture Prompt (catalog governance — docs only)

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: phase-12-index-governance (docs/process only — no application packages)
Stage: Architecture
Human must still say Implement <module> before ANY application code; this prompt only audits the catalog.

Task: Produce a Catalog Compliance Report:
1. Diff §5.1 Wave P12-A files on disk vs table rows (00–07).
2. Diff §5.2 Wave P12-B files on disk vs table rows (08–12) — list only; do not rewrite those files.
3. Confirm global order §6 matches /docs/00-product/10-mvp-scope.md §15 and /docs/04-backend/00-index.md §18.2.
4. Confirm PC-01 is named on packs 06 and 12 only as critical client/server path owners (other packs cite preservation).
5. Confirm every pack ends with Explicit hold + Implement <module> phrase.
6. Flag any prompt block missing the gate opening line.

Acceptance criteria:
- [x] No application TypeScript/SQL created by this task
- [x] Wave B files listed but not modified
- [x] Gaps filed as RFC stubs, not silent catalog edits that invent new modules
- [x] Pipeline stages named exactly: Architecture → Folder Structure → Interfaces → Entities → Repositories → Services → Controllers → Tests → Implementation → Review → Refactor
- [x] Forbidden items restated: temporary hacks, hardcoded secrets/URLs/limits, controller BL, skipping tests
- [x] Output includes path citations for Phases 0–11 used in the audit
```

---

## 16. Review Checklist (this index)

- [x] Purpose states prompts-only; no app code in Phase 12 docs
- [x] Gate line defined and binding
- [x] Catalog covers Wave P12-A packs 00–07
- [x] Catalog lists Wave P12-B packs 08–12 as on-disk files (no rewrite claim)
- [x] Global order: scaffold → migrations → identity → storage → queue → worker → …
- [x] PC-01 preserved and cited
- [x] Per-module auth rule explicit
- [x] Pipeline stages listed
- [x] Traceability matrix §11 present
- [x] Failure-mode / RFC examples §12 present
- [x] Session runbook §13 present
- [x] Cross-links §14 cover packs 01–12
- [x] Exit criteria use `- [ ]`
- [x] Cross-links to Phases 0–11 valid
- [x] Later packs (CLI/CI) listed without fake files

---

## 17. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-A index authorized |
| 0.2 | 2026-09-09 | Densified: Wave B catalog, matrix, runbook, RFC examples |

---

## Explicit hold

**Do not implement any application module until a human says:** `Implement <module>` **for a pack in this catalog.**
