# P10-05 — E2E Testing (Critical Path, Playwright, API)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-05` |
| **Phase** | 10 — Testing |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | QA Architect (with Frontend + Backend CODEOWNERS) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-test-strategy-pyramid.md`](./01-test-strategy-pyramid.md), [`06-test-data-environments.md`](./06-test-data-environments.md), [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), Phase 0 [`10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-07**, [`JOBINN-P2-03`](../02-architecture/03-data-plane.md), [`JOBINN-P2-09`](../02-architecture/09-dashboard-architecture.md), [`JOBINN-P4-00`](../04-backend/00-index.md), [`JOBINN-P7-09`](../06-sdk/09-testing.md), [`JOBINN-P8-12`](../07-cli/12-ux-ci-testing.md), [`JOBINN-P9-01`](../08-devops/01-environments.md) |
| **Blocks** | Phase 12 e2e scaffolds; merge-blocking critical-path job |
| **Rule** | **Documentation only.** Suite plans and env contracts — no Playwright trees. |

---

## 1. Purpose

This document freezes **end-to-end testing** for Jobinn: the **thin** critical-path suites that prove the P0 MVP journey **enqueue → execute → observe** still works across API, worker, and dashboard; how Playwright and API e2e share environments; and how e2e stays a **5–10%** pyramid tip rather than a second integration suite.

P1-11 §16.7 lists MVP minimum journeys. This playbook expands them into suite design, environment topology, determinism tactics, ownership, and anti-flake rules (quarantine ≤48h; no sleep-based sync as policy).

E2E is **not** where retry math or SQL tenancy predicates are primarily proven — those belong in unit/integration (P10-01/02/03). E2E proves **wiring + product trust**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| E2E-G1 | Critical path green on every runtime PR | Required check |
| E2E-G2 | Playwright dashboard observe + retry journeys | Stable selectors |
| E2E-G3 | API e2e covers SDK-equivalent path without browser | Parallel suite |
| E2E-G4 | PC-07 cross-tenant UI/API negatives in e2e | Mandatory |
| E2E-G5 | Environments ephemeral or dedicated e2e stacks | No shared mutable staging |
| E2E-G6 | Suite count stays ≤10% with approval to grow | Pyramid audit |
| E2E-G7 | Traceability from enqueue to attempt history | Assertions include attempts |

### 2.1 Non-goals

- Full dashboard page coverage (use component tests).
- Visual regression encyclopedia (Phase 5–6 owns; cite flake rules).
- Multi-region failover e2e (Wave C / post-MVP).
- Workflow builder e2e (Growth).

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| Critical-path catalog | P1-11 §16.7 expanded |
| Playwright dashboard e2e | Auth session, jobs list/detail, retry |
| API e2e | Enqueue→worker→get without UI |
| CLI smoke | Optional on CLI changes (P8-12) |
| Environments | local compose-like, CI ephemeral, preview optional |
| Selectors & a11y hooks | Stable test IDs policy |
| Artifacts | Traces, videos on failure |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Load soak | Wave B |
| Chaos kill-worker | Wave C |
| Pen-test | Wave D / security |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| E2E-R01 | Suite includes enqueue via SDK/API → worker executes → dashboard/API shows succeeded | P0 |
| E2E-R02 | Handler fails → retry → terminal failed/DLQ with attempt history | P0 |
| E2E-R03 | Manual retry from dashboard/API recovers job | P0 |
| E2E-R04 | Revoked API key cannot enqueue | P0 |
| E2E-R05 | Cross-tenant job ID returns 404/403 without leakage (PC-07) | P0 |
| E2E-R06 | Required on runtime/schema/API/SDK/CLI/dashboard PRs | P0 |
| E2E-R07 | Docs-only PRs may skip via path filter | P0 |
| E2E-R08 | Deterministic seeds; avoid wall-clock flake; poll with timeouts | P0 |
| E2E-R09 | Flake quarantine ≤48h | P0 |
| E2E-R10 | No production tenant credentials | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| E2E-NFR-01 | Critical path wall clock P50 | Prefer < 8 min |
| E2E-NFR-02 | Parallel shards | When suite grows |
| E2E-NFR-03 | Artifacts retention | ≥ 7 days on failure |

---

## 5. Architecture

### 5.1 Decision: dual track API e2e + Playwright

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Playwright only** | UX confidence | Slow; weak for pure API regressions | Reject sole |
| **B. API e2e only** | Fast | Misses dashboard BFF/SSE bugs | Reject sole |
| **C. API e2e core + thin Playwright for observe/retry UI** | Balanced | Two harnesses | **Select** |

**Selected (ADR-P10-E2E-001):** API e2e owns lifecycle truth; Playwright owns dashboard trust surfaces on the same ephemeral backend.

### 5.2 Decision: environment for PR CI

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Shared staging | Easy | Collisions, flake, data pollution | **Reject** |
| Ephemeral stack per CI job | Isolation | Cost/complexity | **Select** |
| Preview env per PR | Realistic | Cost; slower | Optional for UI-heavy PRs |

Align with P9-01: preview namespaces ephemeral; staging for release soak — not PR e2e default.

### 5.3 Decision: worker in e2e

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Mock worker | Fast | Lies about execute | Reject for critical path |
| Real worker process in stack | Honest | Heavier | **Select** |
| External SaaS worker | — | N/A | Reject |

Critical path **must** run a real worker against ephemeral API+PG+Redis.

### 5.4 Decision: time control in e2e

Full FakeClock across processes is hard. Policy:

- Prefer short backoff configs in e2e seed (seconds, not hours).
- Poll with exponential backoff and overall timeout.
- Do not `sleep(30)` unconditionally.
- Deep timing proof remains unit (FakeClock).

---

## 6. Folder Structure

```text
e2e/
  critical-path/
    api/
      enqueue-execute-observe.spec
      retry-and-dlq.spec
      revoke-key.spec
      cross-tenant.spec
    playwright/
      observe-succeeded.spec
      manual-retry.spec
      cross-tenant-ui.spec
  fixtures/          # thin; prefer shared factories via harness API
  env/
    bootstrap.md-contract
```

Tags: `@e2e`, `@critical`. Label `test-e2e-critical`.

---

## 7. Component Hierarchy

```text
E2EProgram
├── EnvBootstrapper (API, PG, Redis, worker, dashboard)
├── SeedKit (orgs, projects, keys, handler fixtures)
├── ApiClient (SDK or raw)
├── WorkerRuntime (real)
├── PlaywrightRunner
│   ├── AuthSession helper
│   ├── JobsPage / JobDetailPage objects
│   └── AssertObserve
└── Artifacts (trace, video, junit)
```

Page objects wrap roles/labels/test ids — not brittle CSS chains.

---

## 8. Data Flow

### 8.1 Critical path (API)

```text
bootstrap env
  → create org/project/apiKey
  → register/echo handler worker
  → SDK/API enqueue
  → poll get until succeeded
  → assert attempts length ≥ 1
  → teardown
```

### 8.2 Critical path (Playwright)

```text
bootstrap + seed succeeded or running job
  → login session cookie/BFF
  → open jobs list
  → open job detail
  → assert status + attempts timeline
  → (retry suite) click Retry → assert recovery
```

### 8.3 PR gate flow

```text
path filter → if runtime change → start ephemeral stack → api e2e → playwright subset → publish artifacts → gate
```

---

## 9. Mermaid

### 9.1 Critical path sequence

```mermaid
sequenceDiagram
  participant C as Client SDK
  participant API as API
  participant PG as Postgres
  participant W as Worker
  participant UI as Dashboard

  C->>API: enqueue
  API->>PG: persist+outbox
  API-->>C: 201 jobId
  W->>API: claim
  W->>W: execute
  W->>API: complete
  UI->>API: get job
  API-->>UI: succeeded + attempts
```

### 9.2 Env topology

```mermaid
flowchart TB
  subgraph CI["CI ephemeral"]
    API[api]
    WR[worker]
    DASH[dashboard]
    PG[(postgres)]
    RD[(redis)]
  end
  E2E[e2e runner] --> API
  E2E --> DASH
  WR --> API
  API --> PG
  API --> RD
```

### 9.3 Flake state for e2e

```mermaid
stateDiagram-v2
  [*] --> Green
  Green --> Suspect: intermittent
  Suspect --> Quarantined: flake label
  Quarantined --> Fixed: harden selectors/timeouts
  Quarantined --> Escalated: over 48h
```

---

## 10. Database

E2E uses the same ephemeral DB principles as integration, but **full migrated schema** for the stack:

| Rule | Detail |
|------|--------|
| Fresh migrate | Per CI job |
| Seed | Factories via harness or admin test API (non-prod only) |
| Teardown | Destroy namespace/containers |
| Never | Point at prod or shared staging for PR e2e |

---

## 11. Interfaces

### 11.1 Env bootstrap contract

| Field | Meaning |
|-------|---------|
| `apiBaseUrl` | `/v1` root |
| `dashboardUrl` | UI origin |
| `databaseUrl` | ephemeral |
| `redisUrl` | ephemeral |
| `workerReady` | health gate |
| `seedToken` | test-only seed credential |

### 11.2 Seed harness API (non-prod)

Allowed in e2e/local/preview **only**:

| API | Purpose |
|-----|---------|
| `POST /test/seed/org` | Create org/project |
| `POST /test/seed/api-key` | Return raw key once |
| `POST /test/seed/fast-retry-policy` | Short backoff |

**Must not** exist on prod listeners (P9-01 / security). Feature-flag or separate binary.

### 11.3 Playwright page object interface

| Method | Asserts |
|--------|---------|
| `gotoJobs()` | list loads |
| `openJob(id)` | detail |
| `expectStatus(status)` | badge/text |
| `expectAttempts(min)` | timeline |
| `retryJob()` | confirm dialog + success |

---

## 12. API Design

Product APIs unchanged. E2E consumes `/v1` + optional `/test/seed/*` in non-prod.

API e2e minimum assertions mirror contracts but wait for eventual worker completion.

---

## 13. Events

| Concern | E2E approach |
|---------|--------------|
| SSE `job.*` | Optional Playwright assert on live update **or** refresh button path for MVP |
| Outbox | Proven indirectly via observe |
| Prefer | Don’t block critical path on SSE flakiness — have refresh fallback |

---

## 14. Security

| Control | E2E requirement |
|---------|-----------------|
| PC-07 | Org B cannot view Org A job in UI; API returns 404/403 |
| Sessions | Test users only; CSRF as per P2-09 BFF |
| Keys | Revoked key suite |
| Artifacts | Redact Authorization headers in traces |
| Prod | No prod credentials in CI secrets for e2e |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Keep scenarios few | Critical list only |
| Shard by file | When > budget |
| Short retries | Seed fast policies |
| Nightly | Expanded UI journeys optional — not merge gate |

---

## 16. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Trace on retry | Playwright trace zip |
| Selector review | Prefer role/label/`data-testid` agreed with design system |
| Quarantine SLA | ≤48h |
| Pyramid check | New e2e needs QA Architect approval if not on critical list |

### 16.1 Critical path catalog (binding)

| ID | Suite | Track | Cite |
|----|-------|-------|------|
| E2E-01 | Enqueue → execute → observe succeeded | API + Playwright observe | P0, P1-11 |
| E2E-02 | Fail → retry → failed/DLQ + attempts | API | P2-03 |
| E2E-03 | Manual retry recovers | API + Playwright | P0 |
| E2E-04 | Revoked API key blocks enqueue | API | P4 api-keys |
| E2E-05 | Cross-tenant isolation | API + Playwright | PC-07 |
| E2E-06 | CLI enqueue smoke (optional path filter) | CLI | P8-12 |

### 16.2 Explicit non-goals for merge e2e

- Settings theme FOUC (page-level; may be nightly).
- Billing portal.
- Workflow builder.
- Multi-browser matrix beyond one WebKit/Chromium choice in MVP CI (expand nightly).

### 16.3 Browser matrix

| When | Browsers |
|------|----------|
| PR critical | Chromium |
| Nightly | Chromium + WebKit (+ Firefox optional) |

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| SSE-first observe | When stable |
| Multi-region | Post-MVP |
| Chaos e2e | Wave C hooks |
| Mobile viewport | Responsive rules nightly |
| Synthetic prod probes | P9 / Wave B — distinct from PR e2e |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve e2e playbook | QA + FE + BE |
| 2 | Env bootstrap contract in Phase 12 | Before beta |
| 3 | API e2e E2E-01..05 | Before private beta |
| 4 | Playwright observe + retry | Before private beta |
| 5 | Wire required CI check | With main protection |
| 6 | CLI smoke path filter | With CLI package |

---

## 19. Review Checklist

- [x] Critical path matches P0 + P1-11 §16.7
- [x] Dual track API + Playwright decision accepted
- [x] Shared staging rejected for PR e2e
- [x] Real worker required on critical path
- [x] PC-07 UI/API negatives included
- [x] Seed harness non-prod only
- [x] Flake ≤48h + no unconditional long sleeps
- [x] Suite growth governance ≤10%
- [x] Path filter for docs-only PRs
- [x] Alternatives/tradeoffs recorded
- [x] Documentation-only constraint
- [x] Mermaid present

---

## 20. Decisions Summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Tracks | API e2e + thin Playwright | Playwright-only |
| Env | Ephemeral per CI | Shared staging |
| Worker | Real | Mocked critical path |
| Time | Short policies + poll | FakeClock across all processes |

### 20.1 Assertion standards

Always assert:

1. Terminal or expected intermediate **state**.
2. **Attempt history** non-empty when execution occurred.
3. **Tenant scope** (ids match seed).
4. **Error code** on negative paths — not only HTTP status.

Never assert:

- Exact wall-clock durations (except coarse upper bounds).
- Full HTML snapshots of entire pages.

### 20.2 Relationship to SDK/CLI

- SDK contract tests (P10-04) do not replace E2E-01.
- Nightly SDK smoke against staging is **release** adjacent, not PR critical path default (P7-09).
- CLI smoke runs when CLI paths change (P8-12).

---

---

## 21. Appendix — Step-level outline for E2E-01 (API)

1. Bootstrap ephemeral stack; wait healthy.
2. Seed org/project/queue/api key via harness.
3. Start worker with succeeding handler.
4. `jobs.enqueue` with Idempotency-Key.
5. Poll `GET job` until `succeeded` or timeout.
6. Assert attempts ≥ 1; timestamps coherent; tenant ids match.
7. Re-enqueue same Idempotency-Key + body → same job id.
8. Teardown.

### 21.1 E2E-01 Playwright twin

1. Use API seed to create succeeded job **or** drive enqueue via UI if product supports (MVP may be API-first).
2. Login as org member.
3. Navigate jobs → detail.
4. Assert status Succeeded; attempts visible.
5. Confirm no access to forged orgB job id.

---

## 22. Appendix — Selector strategy

| Preference order | Example |
|------------------|---------|
| 1. Role + name | `getByRole("button", { name: "Retry" })` |
| 2. Label | form fields |
| 3. `data-testid` agreed with design system | `job-status-badge` |
| 4. Text content | status strings from design tokens copy |
| Avoid | CSS class hashes, nth-child chains |

Design system / Phase 6 pages must not remove test ids without e2e PR co-change.

---

## 23. Appendix — Timeouts budget

| Wait | Budget guidance |
|------|-----------------|
| Stack health | ≤ 2–3 min cold |
| Job success poll | ≤ 60s with short handler |
| Retry/DLQ path | ≤ 120s with fast policy seed |
| Playwright navigation | Framework defaults + explicit expect timeouts |

If budgets exceeded chronically, fix product/harness — don’t silently raise to 10 minutes without QA Architect approval.

---

## 24. Appendix — Artifact policy

| Artifact | When | Redact |
|----------|------|--------|
| Playwright trace | On failure | Auth headers |
| Video | On failure (optional) | — |
| JUnit | Always | — |
| API e2e dumps | On failure | Payloads/secrets |

Retention ≥ 7 days for debugging flake within 48h SLA window.

---

## 25. Appendix — Preview env e2e (optional)

For large dashboard PRs:

1. Deploy preview namespace (P9-01).
2. Run Playwright against preview URL.
3. Still use synthetic seeds.
4. Destroy on PR close.

Does not replace ephemeral CI critical path for API/worker unless explicitly dual-run.

---

## 26. Appendix — Mapping SLIs to e2e asserts (light touch)

E2E is not load testing, but can assert coarse SLI presence:

- Enqueue returns success under test load of 1 job.
- Observe path latency not part of hard assert — rely on Wave B.

Do not encode p99 targets into Playwright expects.

---

## 27. Appendix — On-call playbook for red critical path

1. Check infra (containers pull, Docker).
2. Re-run once for infra.
3. If logic fail — bisect; do not quarantine without issue.
4. If intermittent — quarantine + owner + 48h clock.
5. Escalate to QA Architect at 24h.

---

---

## 28. Appendix — E2E-02 fail/retry narrative

Seed a handler that fails with retryable error for `maxAttempts-1`, then succeeds — **or** fails until DLQ depending on variant.

Variant A — eventual success:

1. Fast retry policy (100–200ms base).
2. Enqueue.
3. Poll until succeeded.
4. Assert attempts == N.

Variant B — terminal DLQ:

1. Handler always fails.
2. Poll until failed/terminal.
3. Assert attempts == maxAttempts; dashboard shows history.
4. Manual replay (E2E-03) can be chained.

Keep variants separate files to localize failures.

---

## 29. Appendix — Cross-tenant UI specifics (PC-07)

1. Login as user in orgA.
2. Capture jobB id from seed (orgB).
3. Navigate to `/jobs/{jobB}` (or project-scoped path).
4. Expect empty/error state — **not** jobB payload flash.
5. Network assert: API response 404/403 without foreign fields.

This complements API-only cross-tenant tests and catches BFF bugs.

---

## 30. Appendix — What “thin” means quantitatively

Guidance for QA Architect:

| Metric | Soft target |
|--------|-------------|
| Critical Playwright files | ≤ ~8–12 MVP |
| API e2e files | ≤ ~10 MVP |
| Total e2e runtime P50 | < 8 min |
| Share of repo test count | ≤ 10% |

Exceeding targets requires written exception in PR / RFC.

---

## 31. Appendix — Relationship to design system a11y tests

A11y component tests live with `@jobinn/ui` (Phase 5). E2E may include one smoke tab-order on Retry dialog focus restore — not a full axe sweep on every page in PR CI. Nightly can expand.

---

---

## 32. Appendix — Environment variables contract (e2e runner)

| Variable | Meaning |
|----------|---------|
| `E2E_API_BASE_URL` | API `/v1` |
| `E2E_DASHBOARD_URL` | UI origin |
| `E2E_SEED_TOKEN` | Non-prod seed auth |
| `E2E_WORKER_HEALTH_URL` | Readiness |
| `E2E_TIMEOUT_MS` | Global override (review if raised) |

Runner fails closed if URLs point at denylisted prod hosts (shared with P10-06 guards).

### 32.1 Shard strategy

When runtime grows:

- Shard API e2e by file group (lifecycle vs auth).
- Shard Playwright by spec file.
- Keep total wall clock within NFR; do not hide slowness by infinite shards without addressing seeds/handlers.

### 32.2 Manual exploratory QA vs automated e2e

Exploratory sessions on staging use synthetic canary orgs — still not customer data. Findings that belong in automation should be filed as new critical-path candidates and approved by QA Architect before expanding the merge suite.

### 32.3 Sign-off for private beta

Private beta requires E2E-01..05 green on main for N consecutive days (N set by Staff Eng; suggest 3–5) with zero open flake quarantines past SLA.

---

## 33. Appendix — Decision log (e2e)

| ID | Decision | Date |
|----|----------|------|
| ADR-P10-E2E-001 | Dual track API e2e + thin Playwright | 2026-09-09 |
| ADR-P10-E2E-002 | Ephemeral stack for PR CI | 2026-09-09 |
| ADR-P10-E2E-003 | Real worker on critical path | 2026-09-09 |
| ADR-P10-E2E-004 | Short retry policies + poll; not cross-process FakeClock | 2026-09-09 |

---

---

## 34. Appendix — Critical path Definition of Done

A critical-path scenario is **Done** when:

1. Documented in this catalog with ID E2E-0x.
2. Implemented as API and/or Playwright per matrix.
3. Runs in required CI for applicable path filters.
4. Has ownership for flakes (QA Architect + layer helpers).
5. Uses scenario packs from P10-06 (not one-off SQL).
6. Asserts state, attempts, tenant, and error codes as applicable.
7. Leaves no seed residue (teardown verified).

### 34.1 Beta go/no-go excerpt

| Signal | Go | No-go |
|--------|----|-------|
| E2E-01..05 | Green on main | Any red without incident |
| Open flakes | Zero past 48h | Quarantine aged out |
| Env denylist | Guard tested | Prod URL ever used |

E2E is the last line of defense for the product promise — keep it thin, ruthless, and green.

---

---

## 35. Staff note on e2e ROI

The critical path exists to protect `await jobs.enqueue(...)` as a lived product journey, not to re-encode the domain. Every new Playwright file should answer: which merge-blocking risk is unique to UI/wiring? If the answer is “none — unit would suffice,” reject the addition. Thin, green, and owned beats broad and flaky.

---

Finally, treat path filters as a safety valve for documentation-only PRs, not as a way to sneak runtime changes past the critical path. If a PR touches OpenAPI, worker runtime, queue adapters, dashboard job pages, SDK enqueue, or CLI jobs commands, `test-e2e-critical` remains mandatory. Reviewers should bounce attempts to widen filters without QA Architect approval recorded in the PR.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Critical-path e2e + Playwright/API strategy |
