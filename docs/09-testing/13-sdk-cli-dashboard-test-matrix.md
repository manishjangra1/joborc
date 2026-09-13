# P10-13 — SDK · CLI · Dashboard Test Matrix

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P10-13` |
| **Phase** | 10 — Testing |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Engineer / DX + Frontend + Reliability |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P1-11`](../01-engineering/11-testing-standards.md) (§16.5–16.7), [`JOBORC-P7-09`](../06-sdk/09-testing.md), [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md), [`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md), [`JOBORC-P2-09`](../02-architecture/09-dashboard-architecture.md), [`../07-cli/02-exit-codes.md`](../07-cli/02-exit-codes.md), [`JOBORC-P1-06`](../01-engineering/06-error-handling-standards.md), [`09-security-testing.md`](./09-security-testing.md), [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md) |
| **Blocks** | Cross-surface CI planning; Phase 12 multi-package test wiring |
| **Related** | [`07-load-testing.md`](./07-load-testing.md), [`10-performance-benchmarking.md`](./10-performance-benchmarking.md), [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md) |
| **Rule** | **Documentation only.** Coverage **map** across SDK, CLI, and Dashboard — not a rewrite of per-surface test docs. |

---

## 1. Purpose

JobOrc’s product promise is experienced through **three operator surfaces** plus the API/worker core:

```text
SDK (await jobs.enqueue) · CLI (joborc jobs …) · Dashboard (observe/retry)
```

Defects often appear as **skew**: SDK maps `JOBORC-CONFLICT-IDEMPOTENCY` correctly while CLI exits wrong; dashboard shows a job the API would 404 for another tenant; worker SDK completes while dashboard SSE lags.

This document is the **cross-surface coverage map**: which behaviors must be proven on which surfaces, at which pyramid layer, with shared fixtures and shared error expectations. It cites [`JOBORC-P7-09`](../06-sdk/09-testing.md), CLI exit-code law, dashboard critical e2e from P1-11, and security tenancy suites from [`09-security-testing.md`](./09-security-testing.md).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| XM-G1 | No critical job lifecycle gap across SDK/CLI/UI | Matrix cells filled |
| XM-G2 | Shared `JOBORC-*` expectations | One error fixture pack reused |
| XM-G3 | Tenancy negatives on all surfaces | TEN-* mirrored |
| XM-G4 | CI cost bounded | Path filters + shared contracts |
| XM-G5 | Boundaries respected | CLI/SDK never touch Postgres (P2-10/11) |
| XM-G6 | Observability path tested | Enqueue→dashboard see success |
| XM-G7 | Extensible to Python/Go/Rust SDKs | Parity rows reserved |

### 2.1 Non-goals

- Duplicating full SDK testing doc narrative.
- Visual regression pixel encyclopedia (cite design-system rules lightly).
- Load testing from CLI as primary RPS tool (P10-07 owns k6).

---

## 3. Scope

### 3.1 In scope

| Surface | Packages (logical) |
|---------|-------------------|
| SDK | `@joborc/sdk` (+ future langs) |
| CLI | `joborc` CLI |
| Dashboard | Next.js app + BFF |
| Shared | OpenAPI contracts, Problem+JSON fixtures, tenant factories |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| API/worker domain unit depth | Phase 4 service tests + P1-11 |
| Chaos/load | P10-07/08 |
| Enterprise SSO UI | Phase 11 |

### 3.3 Acceptance criteria

- [x] Matrix covers enqueue, observe, retry/cancel, auth failure, tenancy, idempotency.
- [x] Layers (unit/contract/integration/e2e) marked per cell.
- [x] Exit code ↔ `JOBORC-*` mapping tested for CLI.
- [x] Dashboard SSE/poll observe path included.
- [x] Gate ownership linked to P10-12.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| XM-R01 | Critical path e2e: SDK enqueue → worker → dashboard shows succeeded | P0 | P1-11 §16.7 |
| XM-R02 | CLI enqueue/list/get parity with SDK against same API | P0 | P2-11 |
| XM-R03 | Error fixtures shared: Problem+JSON → SDK types → CLI exits | P0 | P1-06, P8-02 |
| XM-R04 | Cross-tenant negatives on API, CLI, dashboard | P0 | P10-09 |
| XM-R05 | Revoked key fails on SDK, CLI, dashboard actions | P0 | P1-11 |
| XM-R06 | Idempotency conflict surfaces consistently | P0 | P1-06 |
| XM-R07 | CLI unit tests offline by default | P0 | P7/P8 norms |
| XM-R08 | SDK CI never calls production | P0 | P7-09 |
| XM-R09 | Dashboard RBAC Viewer cannot mutate | P0 | P10-09 |
| XM-R10 | Matrix reviewed when OpenAPI adds routes | P0 | Contracts |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| XM-NFR-01 | SDK+CLI PR jobs | Within monorepo 15m P50 budget share |
| XM-NFR-02 | Full cross-surface e2e | ≤ 10 min shard |
| XM-NFR-03 | Fixture regen | Documented; human-reviewed |

### 4.3 Decision ADR-XM-001 — **Contract-first shared fixtures**, surface-specific adapters

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Independent fixtures per surface | Autonomy | Skew | Reject |
| **B. Canonical Problem+JSON + OpenAPI examples → generate/adapt** | Consistency | Generator investment | **Select** |
| C. Only e2e proves parity | — | Slow/flake | Reject sole |

### 4.4 Decision ADR-XM-002 — One **journey e2e**, many **surface unit/contract** tests

Avoid combinatorial explosion of UI × CLI × SDK e2e. Prefer:

- Deep unit/contract per surface
- Single shared journey e2e (+ tenancy e2e + retry e2e)

### 4.5 Decision ADR-XM-003 — CLI wraps SDK where practical

Tests should catch double-implementation drift; prefer CLI calling SDK so behavior inherits — boundary tests still ensure CLI exit mapping.

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Shared["Shared test assets"]
    OA[OpenAPI]
    PJ[Problem+JSON fixtures]
    TF[Tenant factories]
  end

  subgraph Surfaces
    SDK[SDK suites]
    CLI[CLI suites]
    DASH[Dashboard suites]
  end

  subgraph Core["Platform under test"]
    API["/v1 API"]
    WRK[worker]
  end

  OA --> SDK & CLI & DASH
  PJ --> SDK & CLI & DASH
  TF --> SDK & CLI & DASH
  SDK --> API
  CLI --> API
  DASH --> API
  WRK --> API
```

---

## 6. Folder Structure

```text
tests/cross-surface/
  fixtures/
    problem_json/                 # JOBORC-* golden
    openapi_examples/
  matrix/
    coverage_matrix.md            # this doc’s executable mirror
  e2e/
    journey_enqueue_observe.md
    journey_retry_dlq.md
    journey_tenancy.md
  parity/
    sdk_cli_enqueue.md
    error_exit_map.md
```

Per-package tests remain under SDK/CLI/dashboard trees per P1-03 folder rules when frozen.

---

## 7. Component Hierarchy

| Layer | Owner |
|-------|-------|
| Canonical fixtures | API platform |
| SDK mappers | DX |
| CLI printers/exits | DX |
| Dashboard query hooks | Frontend |
| Journey e2e | Shared QA/reliability |
| Matrix updates | Staff Eng on API change |

---

## 8. Data Flow — Shared journey

1. Provision synthetic org/project/keys (factory).
2. SDK `jobs.enqueue` with idempotency key → 201.
3. Worker noop handler completes.
4. Dashboard (playwright-class) login as Member → job details `succeeded`.
5. CLI `joborc jobs get <id>` → exit 0 + status succeeded.
6. Teardown tenant.

Failure at any surface fails the journey; triage by layer logs.

---

## 9. Sequence Diagrams

### 9.1 Error parity

```mermaid
sequenceDiagram
  participant SDK as SDK
  participant CLI as CLI
  participant API as api

  SDK->>API: enqueue duplicate idempotency different body
  API-->>SDK: 409 JOBORC-CONFLICT-IDEMPOTENCY
  Note over SDK: throws typed ConflictError

  CLI->>API: same
  API-->>CLI: 409 same body
  Note over CLI: exit code 5 per P8 mapping
```

### 9.2 Dashboard observe

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Dashboard
  participant BFF as BFF
  participant API as api

  U->>UI: open job
  UI->>BFF: session GET
  BFF->>API: GET /v1/jobs/id
  API-->>BFF: job JSON
  BFF-->>UI: props
  UI-->>U: status badge
```

---

## 10. Mermaid — Coverage heatmap (logical)

```mermaid
flowchart LR
  subgraph Must["Must on all surfaces"]
    E[Enqueue]
    G[Get/List]
    X[Auth fail]
    T[Tenancy deny]
    I[Idempotency]
  end

  subgraph SDK_only["SDK-heavy"]
    W[Worker manager claim/complete]
    R[Client retries/backoff]
  end

  subgraph UI_only["Dashboard-heavy"]
    S[SSE/live updates]
    RB[RBAC UI hide/disable]
    RT[Manual retry button]
  end

  subgraph CLI_only["CLI-heavy"]
    EX[Exit codes]
    CF[Config resolution]
  end
```

---

## 11. Database

Surfaces **must not** open DB connections in tests (P2-10/11). Integration uses API/ephemeral server. Journey e2e may use compose stack with real PG/Redis behind API — still no direct SQL from SDK/CLI/UI tests.

---

## 12. Interfaces — Matrix schema

```ts
type Surface = "sdk" | "cli" | "dashboard" | "api";
type Layer = "unit" | "contract" | "integration" | "e2e";

interface MatrixCell {
  behaviorId: string;
  surfaces: Surface[];
  layers: Partial<Record<Surface, Layer[]>>;
  errorCodes?: string[];
  gate: "merge" | "nightly" | "release";
  cite: string;
}
```

### 12.1 Normative coverage matrix (MVP)

| behaviorId | SDK | CLI | Dashboard | API | Gate | Notes |
|------------|-----|-----|-----------|-----|------|-------|
| `enqueue_success` | unit+contract+e2e | unit+integ+e2e | e2e observe | integ+contract | merge | PC-01 |
| `enqueue_validation` | contract | unit exit | form errors | contract | merge | `JOBORC-VALIDATION-*` |
| `idempotency_replay` | unit+contract | integ | — | domain+integ | merge | same body |
| `idempotency_conflict` | contract | exit 5 | toast/error | contract | merge | `JOBORC-CONFLICT-IDEMPOTENCY` |
| `get_job` | contract | integ | page | integ | merge | |
| `list_jobs` | contract | integ | table | integ | merge | pagination |
| `cancel_job` | contract | integ | action | integ | merge | `JOBORC-CONFLICT-STATE` cases |
| `replay_job` | contract | integ | action | integ | merge | |
| `auth_unauthenticated` | unit mapper | exit | redirect | integ | merge | `JOBORC-AUTH-UNAUTHENTICATED` |
| `auth_revoked_key` | contract | integ | — | integ | merge | `JOBORC-AUTH-API_KEY_REVOKED` |
| `auth_forbidden_rbac` | — | — | e2e Viewer | integ | merge | `JOBORC-AUTH-FORBIDDEN` |
| `tenancy_cross_get` | integ neg | integ neg | e2e | TEN-01 | merge | 404 |
| `rate_limit` | mapper | exit 6 | banner | integ | nightly | `JOBORC-RATE_LIMIT-*` |
| `unavailable_503` | retry unit | exit map | error | integ | merge | `JOBORC-UNAVAILABLE-*` |
| `worker_claim_complete` | unit+integ | — | status reflect | worker integ | merge | P2-08 |
| `retry_then_fail` | — | — | history UI | e2e | merge | P1-11 path 2 |
| `manual_retry_ui` | — | — | e2e | API | merge | P1-11 path 3 |
| `sse_or_poll_live` | — | — | integ/e2e | — | nightly | flake-sensitive |
| `help_stdout_cli` | — | unit golden | — | — | merge | careful goldens |
| `sdk_type_tests` | type | — | — | — | merge | TS |
| `parity_lang_python` | reserved | — | — | — | later | P7 parity |
| `load_enqueue_sdk` | optional | — | — | — | nightly | prefer k6 |

---

## 13. API Design

All surfaces consume `/v1` OpenAPI. Matrix updates are **required** in the same PR that changes OpenAPI for MVP routes. Contract suites fail closed on breaking response changes without version bump (P1-11).

---

## 14. Events

Dashboard may subscribe to projected events/SSE. Tests assert **eventual** consistency with API GET as source of display truth — do not assert on raw outbox tables from UI tests.

---

## 15. Security

| Surface | Mandatory |
|---------|-----------|
| All | TEN cross-get; revoked key |
| Dashboard | RBAC Viewer mutate deny; session CSRF as designed |
| CLI | Key from env/file permissions guidance tests (unit) |
| SDK | Redaction in debug logs (P7-09 FR-TST-07) |

Security suites quarantine rules: P10-12 / P10-09.

---

## 16. Performance

| Surface | Perf testing role |
|---------|-------------------|
| SDK | Unit fake timers for retries; no live load in PR |
| CLI | Startup time smoke optional |
| Dashboard | Core web vitals separately; not this matrix’s primary |
| Cross | Journey e2e budget ≤ 10 min |

---

## 17. Testing — Parity packs

### 17.1 Error → exit map (CLI)

| `JOBORC-*` | HTTP | CLI exit (cite P8) | SDK |
|------------|------|---------------------|-----|
| `JOBORC-VALIDATION-*` | 400 | non-zero validation | ValidationError |
| `JOBORC-AUTH-UNAUTHENTICATED` | 401 | auth exit | AuthError |
| `JOBORC-AUTH-FORBIDDEN` | 403 | auth/forbidden | AuthError |
| `JOBORC-NOT_FOUND-*` | 404 | not-found (4) | NotFound |
| `JOBORC-CONFLICT-*` | 409 | conflict (5) | Conflict |
| `JOBORC-RATE_LIMIT-*` | 429 | rate (6) | RateLimit |
| `JOBORC-QUOTA-*` | 402 | rate/quota (6) | Quota |
| `JOBORC-UNAVAILABLE-*` | 503/504 | retryable/unavailable | Unavailable |

Exact exit integers follow [`../07-cli/02-exit-codes.md`](../07-cli/02-exit-codes.md); this table mandates **tests exist** for each row used by MVP commands.

### 17.2 Journey list (executable)

1. `e2e_journey_enqueue_observe` — SDK → worker → UI → CLI get  
2. `e2e_journey_retry_dlq` — fail handler → attempts → UI history → manual retry  
3. `e2e_journey_tenancy` — org B cannot see org A via UI/CLI  
4. `e2e_journey_revoked_key` — SDK+CLI fail closed  

---

## 18. Future Expansion

| Horizon | Item |
|---------|------|
| Python/Go/Rust SDK rows | Same behaviorIds |
| Workflow builder UI | New matrix section |
| Mobile — none MVP | — |
| Customer handler test helpers | SDK docs only |

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Canonical Problem+JSON fixture pack |
| 2 | SDK mapper tests consume pack |
| 3 | CLI exit map tests consume pack |
| 4 | Dashboard error toast mapping |
| 5 | Journey e2e enqueue_observe |
| 6 | Tenancy journey |
| 7 | Wire merge gates per P10-12 |
| 8 | Parity languages as they ship |

---

## 20. Review Checklist

- [x] Matrix includes enqueue/observe/retry/auth/tenancy/idempotency
- [x] ADR-XM-001 shared fixtures selected
- [x] ADR-XM-002 limits e2e combinatorial explosion
- [x] CLI exit ↔ `JOBORC-*` test obligation tabulated
- [x] P2-10/11 no direct DB from surfaces stated
- [x] P7-09 no prod in SDK CI cited
- [x] P1-11 critical paths covered by journeys
- [x] Security TEN mirrors on CLI/UI
- [x] Gates linked to P10-12
- [x] Mermaid + sequences present
- [x] Decisions/tradeoffs explicit
- [x] Documentation only

---

## 21. Decisions summary

| ADR | Choice |
|-----|--------|
| ADR-XM-001 | Canonical fixtures → surface adapters |
| ADR-XM-002 | Few journeys; deep per-surface tests |
| ADR-XM-003 | CLI prefers SDK wrap to reduce drift |
| ADR-XM-004 | OpenAPI PR must update matrix cells |

---

## 22. Ownership RACI (summary)

| Behavior class | SDK | CLI | Dashboard | API |
|----------------|-----|-----|-----------|-----|
| Mapper/exit/UI copy | R | R | R | C |
| Contract truth | C | C | C | A/R |
| Journey e2e | C | C | C | A |
| Tenancy | C | C | C | A/R |

R=Responsible, A=Accountable, C=Consulted.

---


---

## 23. Surface-specific obligations (expanded)

### 23.1 SDK

| Obligation | Detail |
|------------|--------|
| Contract | Request/response vs OpenAPI for enqueue/get/list/cancel/replay/claim/complete |
| Mapper | Every MVP `JOBORC-*` → typed error class |
| Retries | Fake timers; honor `Retry-After`; no prod |
| Worker manager | Mock claim loop; leaseToken plumbing |
| Redaction | Debug logger tests |
| Types | `expectTypeOf` public exports |
| Publish smoke | Nightly against staging ephemeral — not PR default |

Cite P7-09 for fixture recording workflow.

### 23.2 CLI

| Obligation | Detail |
|------------|--------|
| Parsing | Flags/env/config precedence unit tests |
| Exit codes | Table in §17.1 fully covered for MVP commands |
| Integration | Ephemeral API or mock HTTP |
| Printers | Prefer structured asserts over brittle goldens |
| Tenancy | `jobs get` foreign id → not-found exit |
| Offline | Units never require network |

Boundary: CLI must not import domain packages or `pg` clients (P2-11). Ban tests via dependency cruiser / archunit-class.

### 23.3 Dashboard

| Obligation | Detail |
|------------|--------|
| Critical e2e | Observe succeeded; retry; revoked session |
| RBAC | Viewer cannot see mutate controls enabled |
| Tenancy | Deep link foreign job |
| Live updates | SSE/poll eventual consistency vs GET |
| a11y smoke | Not full matrix owner but journey must be operable |
| BFF | Session → project scope enforced server-side (not only CSS hide) |

---

## 24. Shared fixture governance

1. API team updates Problem+JSON examples when codes change (P1-06).  
2. SDK/CLI/Dashboard PRs fail if mapper snapshots drift.  
3. Regenerating recordings requires human review (P7-09).  
4. Fixtures never contain live staging secrets — placeholders only.

---

## 25. CI path filters (recommended)

| Path touched | Run |
|--------------|-----|
| `packages/sdk/**` | SDK + contracts + journey subset |
| `packages/cli/**` | CLI + exit map + journey subset |
| `apps/dashboard/**` | Dashboard unit/e2e + journey |
| `packages/api/**` or OpenAPI | All contracts + journeys + tenancy |
| `docs/**` only | Doc lint; skip e2e |

Exact globbing owned by P9-04; this matrix defines **intent**.

---

## 26. Skew failure examples (why matrix exists)

| Bug | SDK | CLI | UI | Caught by |
|-----|-----|-----|----|-----------|
| Wrong exit on 409 | OK typed | exit 1 | OK | CLI exit map |
| Toast shows raw SQL | OK | OK | leak | UI + secret suite |
| List shows foreign job | OK | OK | leak | TEN journey |
| Idempotency header dropped | fail | OK if raw fetch | — | SDK contract |
| Viewer mutate via BFF | — | — | hidden btn but API allows | RBAC API + UI e2e |

---

## 27. Extending for new languages

When Python SDK ships:

1. Add columns/rows to §12.1 for `sdk_py`.  
2. Reuse Problem+JSON pack.  
3. Contract tests against same OpenAPI.  
4. Journey may keep Node SDK as canonical producer; language matrix focuses contract+unit until cost justifies multi-lang e2e.

---

## 28. Release notes checklist (DX)

Before SDK/CLI release:

- [x] Matrix cells for changed behaviors green on CI  
- [x] Error map updated if new `JOBORC-*`  
- [x] Journey e2e green on staging digest  
- [x] No prod keys in fixtures  
- [x] Versioning/semver tests pass (P7)


---

## 29. Journey e2e reliability tactics

Journey tests are flake-prone (SSE timing, worker scheduling). Apply P1-11 determinism:

- Prefer eventual assert with bounded polling (not fixed sleep).
- Isolate tenants per run ID.
- Fail on timeout with dump of API GET status (source of truth).
- Quarantine journeys only with Staff Eng approval; keep API tenancy integ required.

---

## 30. Contract change workflow

```text
OpenAPI PR
  → regenerate SDK types
  → update Problem+JSON fixtures if errors change
  → update CLI exit map tests if status mapping changes
  → update dashboard error copy map
  → update this matrix cells
  → run contracts + journey subset
```

Missing matrix update is a review checklist fail (P1-15).

---

## 31. Observability across surfaces

Developers debug with `X-Request-Id` / `trace_id` shared across SDK→API→worker→dashboard logs (P1-07). Cross-surface e2e should assert correlation id present on CLI stderr verbose mode and UI debug panel when enabled — without printing secrets.

---

## 32. MVP vs Growth matrix rows

| Growth behavior | Surfaces | When |
|-----------------|----------|------|
| Workflows UI | dashboard+api | workflows GA |
| Pause queue | CLI+UI+API | queue admin growth |
| Multi-lang SDK enqueue | sdk_* | per language GA |
| Billing entitlement errors | all | billing GA (`JOBORC-QUOTA-*`) |

Add rows rather than overloading MVP cells.


---

## 33. Full behavior ID index (quick lookup)

`enqueue_success` · `enqueue_validation` · `idempotency_replay` · `idempotency_conflict` · `get_job` · `list_jobs` · `cancel_job` · `replay_job` · `auth_unauthenticated` · `auth_revoked_key` · `auth_forbidden_rbac` · `tenancy_cross_get` · `rate_limit` · `unavailable_503` · `worker_claim_complete` · `retry_then_fail` · `manual_retry_ui` · `sse_or_poll_live` · `help_stdout_cli` · `sdk_type_tests`

Each ID must appear in CI job names or test tags for greppability (`@behaviorId=enqueue_success`).

---

## 34. Worker SDK vs dashboard observe coupling

Worker manager tests prove claim/complete tokens. Dashboard observe proves human visibility. Cross-surface journey ties them: if worker completes but UI stuck `running` beyond poll budget, fail journey and triage projector/SSE — not “CLI flake.”

---

## 35. Training scenario for new hires

1. Break CLI exit map deliberately on a branch → see merge gate.  
2. Introduce cross-tenant list leak in fake BFF → see TEN journey fail.  
3. Drop Idempotency-Key in SDK → see contract fail.  

These drills encode why the matrix exists without production risk.


---

## 36. Definition of done for a new `/v1` route

1. OpenAPI entry + contract tests.  
2. SDK method + mapper tests if client-exposed.  
3. CLI command or explicit “API-only” matrix note.  
4. Dashboard surface or explicit “no UI” note.  
5. Tenancy negative if resource-scoped.  
6. Error codes added to shared fixtures.  
7. Matrix row `behaviorId` added.  
8. Merge gates pick up via path filters.

Skipping 3–4 is allowed only with an explicit matrix cell saying `n/a` and rationale — silence is not n/a.

---

## 37. Cross-links recap

| Concern | Doc |
|---------|-----|
| Pyramid / flake base law | P1-11 |
| SDK tests | P7-09 |
| CLI exits | P8-02 |
| Security TEN | P10-09 |
| Gates | P10-12 |
| Load not via CLI | P10-07 |


---

## 38. Narrative summary for implementers

SDK, CLI, and Dashboard are three doors into the same `/v1` house. The matrix ensures each door handles success, `JOBORC-*` failures, and PC-07 tenancy without drift. Prefer shared fixtures and few journeys over combinatorial e2e explosion. CLI should wrap SDK when practical. Dashboard must enforce RBAC on the BFF, not only hide buttons. When OpenAPI changes, update fixtures, mappers, exits, UI maps, and this matrix in the same PR. Phase 12 scaffolds CI jobs from these behavior IDs — greppable tags are mandatory.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 10 cross-surface matrix draft |

**End of JOBORC-P10-13**
