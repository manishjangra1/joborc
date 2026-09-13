# P10-04 — Contract Testing (OpenAPI, AsyncAPI, SDK, CLI)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P10-04` |
| **Phase** | 10 — Testing |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Staff Engineer / QA Architect (with API + DX CODEOWNERS) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-test-strategy-pyramid.md`](./01-test-strategy-pyramid.md), [`JOBORC-P1-09`](../01-engineering/09-api-standards.md), [`JOBORC-P1-06`](../01-engineering/06-error-handling-standards.md), [`JOBORC-P1-11`](../01-engineering/11-testing-standards.md), [`JOBORC-P2-04`](../02-architecture/04-service-communication.md), [`JOBORC-P4-00`](../04-backend/00-index.md), [`JOBORC-P7-09`](../06-sdk/09-testing.md), [`JOBORC-P7-14`](../06-sdk/14-parity-matrix.md), [`JOBORC-P8-12`](../07-cli/12-ux-ci-testing.md), Phase 0 **PC-01** |
| **Blocks** | Phase 12 contract pipelines; SDK/CLI CI contract jobs |
| **Rule** | **Documentation only.** Consumer-driven matrices — no Pact/OpenAPI runner source trees. |

---

## 1. Purpose

This document freezes **contract testing** for JobOrc: how OpenAPI and AsyncAPI remain honest sources of truth, how **consumer-driven** checks prevent control plane, data plane, SDK, and CLI from drifting, and how Problem+JSON / `JOBORC-*` error envelopes stay stable across languages.

Contract tests are **5–10%** of the pyramid (P1-11) but punch above their weight: they protect the north-star DX `await jobs.enqueue(...)` (PC-01) from silent request-shape breakage and ensure P7 SDK / P8 CLI never invent a second API.

**Hard rule (P7-09):** CI uses mocks/fixtures — **never live production**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CTR-G1 | OpenAPI breaking changes fail CI without version bump | Gate |
| CTR-G2 | AsyncAPI producer/consumer compatibility | Event suites green |
| CTR-G3 | SDK request/response mapping matches OpenAPI | P7-09 matrix |
| CTR-G4 | CLI `--json` shapes and exit mapping stable | P8-12 goldens + contracts |
| CTR-G5 | Consumer-driven workflow documented | Provider verification |
| CTR-G6 | Error envelope fixtures cover major status classes | Golden set |
| CTR-G7 | Idempotency-Key semantics contracted | Replay vectors |

### 2.1 Non-goals

- Replacing domain unit tests for retry math.
- Full e2e journeys (P10-05).
- Generating SDKs from OpenAPI as the product SDK (forbidden — thin hand-crafted clients per P2-10 / P7).

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| Provider OpenAPI verification | Server responses match spec |
| Consumer-driven contracts | SDK/CLI expectations vs provider |
| AsyncAPI / event schemas | Outbox payloads |
| Error catalog fixtures | Problem+JSON |
| Versioning gates | Breaking change detection |
| Parity hooks | Multi-language vectors (P7-14) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| UI visual contracts | Phase 5–6 |
| Load contracts | Wave B |
| GraphQL | Not in MVP |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| CTR-R01 | Published OpenAPI artifact is SoT for `/v1` | P0 |
| CTR-R02 | CI fails on incompatible OpenAPI changes without explicit versioning decision | P0 |
| CTR-R03 | SDK contract tests cover MVP methods: enqueue/get/list/cancel/replay + worker claim/complete paths | P0 |
| CTR-R04 | CLI contract/golden tests cover jobs list/enqueue/retry JSON | P0 |
| CTR-R05 | AsyncAPI (or equivalent schema) validates job lifecycle events used by dashboard/SSE | P0 |
| CTR-R06 | Problem+JSON fixtures map to SDK typed errors | P0 |
| CTR-R07 | No live prod in CI | P0 |
| CTR-R08 | Idempotency-Key request/response behaviors contracted | P0 |
| CTR-R09 | Consumer contracts versioned with provider | P0 |
| CTR-R10 | Flake ≤48h; contracts must be deterministic | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| CTR-NFR-01 | Contract suite runtime | Seconds–low minutes |
| CTR-NFR-02 | Fixture review | Human review for golden updates |
| CTR-NFR-03 | Artifact immutability | Digest published per build |

---

## 5. Architecture

### 5.1 Decision: contract style mix

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Spec-only (Spectral/OpenAPI validate)** | Simple | Weak runtime proof | Insufficient alone |
| **B. Pact-only consumer-driven** | Strong CDCT | Heavier ops; AsyncAPI less native | Accept as option |
| **C. OpenAPI-driven request/response tests + consumer fixtures + optional Pact** | Pragmatic | Multiple tools | **Select** |
| **D. Record all traffic from staging** | Realistic | Secretful, flaky | Reject for CI default |

**Selected (ADR-P10-CTR-001):** 

1. **Provider:** Schemathesis / OpenAPI response validators / hand-written examples against ephemeral app **or** recorded fixtures verified against OpenAPI.
2. **Consumer (SDK/CLI):** MSW/WireMock/httptest fixtures whose shapes are validated against the same OpenAPI artifact (P7-09 ADR).
3. **Optional Pact** for cross-team consumer pressures post-MVP if multiple external consumers appear.

### 5.2 Decision: generated clients vs hand SDKs

JobOrc SDKs are **thin hand-crafted** (P7). Contracts assert that hand-crafted request builders match OpenAPI — they do **not** replace the SDK with generated code.

### 5.3 Decision: breaking change policy

| Change type | Gate |
|-------------|------|
| Add optional field | Allowed; consumers ignore |
| Remove / rename field; change type; tighten enum | Fail unless API version bump / migration guide |
| Change error code meaning | Fail |
| Add new route | Allowed with examples |

Tooling candidates: `openapi-diff`, oasdiff, custom allowlist.

### 5.4 Alternatives for event contracts

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| AsyncAPI documents | Standard | Tooling maturity varies | **Select** |
| JSON Schema only in repo | Simple | Less discoverable | Accept interim |
| No event contracts | Fast | Dashboard/SSE drift | Reject |

---

## 6. Folder Structure

```text
packages/api/
  openapi/v1.yaml          # SoT artifact input
  tests/contract/
packages/events/
  asyncapi.yaml            # or schemas/
  tests/contract/
packages/sdk-node/tests/contract/
packages/cli/tests/contract/
tools/contract/
  vectors/                 # shared request/response JSON
  errors/                  # Problem+JSON goldens
```

Vectors may be exported for Python/Go/Rust Growth waves (P7-14).

---

## 7. Component Hierarchy

```text
ContractProgram
├── OpenAPI Artifact (digest)
├── AsyncAPI Artifact (digest)
├── Provider Verifier
├── Consumer Suites
│   ├── SDK Node (MVP)
│   ├── SDK other languages (waves)
│   └── CLI
├── Error Fixture Catalog
└── Diff Gate (breaking change)
```

---

## 8. Data Flow

### 8.1 PR touching OpenAPI

```text
Change OpenAPI
  → lint Spectral
  → openapi-diff vs main
  → provider contract tests
  → regenerate/validate SDK vectors
  → SDK+CLI contract jobs
  → require human approval on golden updates
```

### 8.2 Consumer-driven flow (conceptual)

```text
Consumer defines expected interactions (fixtures/pacts)
  → CI publishes consumer expectations
  → Provider verifies against ephemeral app OR schema compatibility
  → Merge only if provider satisfies consumers
```

For MVP, “consumer expectations” may be versioned JSON vectors rather than full Pact Broker — document evolution path.

### 8.3 Error mapping flow

```text
Problem+JSON fixture
  → SDK mapper
  → typed error class + code
  → CLI exit code map (P8-12)
```

---

## 9. Mermaid

### 9.1 Contract topology

```mermaid
flowchart TB
  OA[OpenAPI SoT] --> PROV[Provider tests]
  OA --> SDK[SDK contracts]
  OA --> CLI[CLI contracts]
  AA[AsyncAPI] --> EV[Event contracts]
  ERR[Error goldens] --> SDK
  ERR --> CLI
  PROV --> GATE[Diff gate]
  SDK --> GATE
```

### 9.2 Enqueue contract sequence

```mermaid
sequenceDiagram
  participant SDK as SDK consumer test
  participant Mock as MSW/WireMock
  participant Spec as OpenAPI validator

  SDK->>Mock: POST /v1/jobs + Idempotency-Key
  Mock-->>SDK: 201 body
  SDK->>Spec: assert request/response schemas
```

### 9.3 Breaking change gate

```mermaid
stateDiagram-v2
  [*] --> Diff
  Diff --> Allow: additive non-breaking
  Diff --> Block: breaking
  Block --> VersionBump: explicit versioning PR
  VersionBump --> Allow
```

---

## 10. Database

**Generally N/A** for pure contract suites using mocks.

When provider verification runs against ephemeral API + DB:

- Use P10-03 harness.
- Contracts still assert **wire shapes**, not full lifecycle matrices (those remain unit/integration).

---

## 11. Interfaces

### 11.1 Artifact interface

| Field | Meaning |
|-------|---------|
| `openapi_digest` | SHA of published spec |
| `asyncapi_digest` | SHA of events |
| `vectors_version` | Shared fixture pack semver |

### 11.2 Vector file interface

| Field | Meaning |
|-------|---------|
| `operationId` | OpenAPI operation |
| `request` | headers/body/path |
| `response` | status/body |
| `notes` | idempotency / tenancy |

### 11.3 Consumer report

| Field | Meaning |
|-------|---------|
| `consumer` | sdk-node@x / cli@y |
| `provider` | api@z |
| `result` | pass/fail |
| `breaking` | boolean |

---

## 12. API Design

Contracts **validate** P1-09 / P4 APIs; they do not design new product routes.

**Test harness APIs:**

| API | Purpose |
|-----|---------|
| `loadOpenApi()` | Artifact loader |
| `validateInteraction(req,res)` | Schema check |
| `diffSpecs(base, head)` | Breaking gate |
| `mapProblemJson(fixture)` | SDK error test helper |

MVP HTTP paths under contract (minimum):

| Area | Operations |
|------|------------|
| Jobs | enqueue, get, list, cancel, replay |
| Queues | CRUD/list as shipped |
| Workers | claim, heartbeat, complete, fail |
| API keys | create, revoke, list |
| Auth session | as required for dashboard BFF |

---

## 13. Events

| Event family | Contract need |
|--------------|---------------|
| `job.*` lifecycle | Dashboard/SSE consumers |
| Outbox envelope | metadata: org/project ids, idempotency |
| Billing entitlement (Growth) | Soft; tagged |

Rules:

- No secrets/PII in fixtures.
- At-least-once: consumers must tolerate duplicates — contract notes + domain tests.

---

## 14. Security

| Control | Contract requirement |
|---------|----------------------|
| Auth headers | Documented; examples use fake keys |
| Cross-tenant responses | 404/403 body shapes — no foreign payload fields |
| Redaction | Snapshots scrub tokens |
| Error leakage | Assert no stack traces in public Problem+JSON |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Prefer mocks for consumer CI | Fast, deterministic |
| Provider verification | Path-filtered; nightly full |
| Avoid | Re-recording on every PR without need |

---

## 16. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Golden update policy | Require rationale in PR |
| Vector canary | Broken fixture fails suite |
| Parity export | Node vectors consumed by other languages in Growth |
| Flake | Should be near-zero; ≤48h if infra |

### 16.1 SDK contract matrix (cite P7-09 / P7-14)

| Endpoint | Node MVP | Python/Go/Rust |
|----------|----------|----------------|
| POST jobs | Required | Wave |
| GET job | Required | Wave |
| LIST jobs | Required | Wave |
| CANCEL | Required | Wave |
| REPLAY | Required | Wave |
| Worker claim/complete | Required Node | Wave |
| Schedules | Growth | Growth |

### 16.2 CLI contract matrix (cite P8-12)

| Command | `--json` schema | Exit map |
|---------|-----------------|----------|
| `jobs enqueue` | Yes | Yes |
| `jobs list` | Yes | Yes |
| `jobs retry` / replay | Yes | Yes |
| `auth` / keys | Yes | Yes |
| `--help` goldens | Yes | N/A |

### 16.3 Consumer-driven expansion path

1. MVP: shared vectors + OpenAPI validate.
2. Multiple external consumers: introduce Pact Broker or equivalent.
3. Keep OpenAPI as human SoT regardless.

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Multi-language vector CI | P7-14 |
| Pact Broker | External consumers |
| GraphQL | If ever introduced — new contract family |
| Webhook signature contracts | Notifications Growth |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve contract playbook | API + DX + QA |
| 2 | OpenAPI lint + diff gate | Before public freeze |
| 3 | Error golden catalog | With P1-06 registry |
| 4 | SDK Node contracts | With P7 impl |
| 5 | CLI contracts | With P8 impl |
| 6 | AsyncAPI job events | With SSE/dashboard |
| 7 | Cross-language vectors | Growth |

---

## 19. Review Checklist

- [x] OpenAPI SoT + breaking diff gate accepted
- [x] Consumer-driven path documented (vectors → optional Pact)
- [x] SDK MVP method matrix present; cites P7-09
- [x] CLI JSON/exit contracts cite P8-12
- [x] AsyncAPI/event obligations stated
- [x] No live prod in CI
- [x] Problem+JSON goldens required
- [x] Idempotency-Key contracted
- [x] PC-01 enqueue verb preserved (no synonym primary)
- [x] Alternatives/tradeoffs recorded
- [x] Documentation-only constraint
- [x] Mermaid present

---

## 20. Decisions Summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Style | OpenAPI-driven + consumer fixtures (+ optional Pact later) | Staging recording CI / Pact-only |
| SDK | Hand-crafted validated by contracts | Generated SDK as product |
| Events | AsyncAPI (or interim JSON Schema) | No event contracts |
| Prod | Never in CI | Live tenant hits |

### 20.1 Worked example — changing enqueue response

1. Update OpenAPI example + schema.
2. Run diff — if field removed, bump version or fail.
3. Update shared vectors.
4. Update SDK mapper tests + CLI JSON golden.
5. Integration/e2e only if behavior changed beyond shape.

### 20.2 Worked example — new error code

1. Add to P1-06 registry.
2. Add Problem+JSON golden.
3. SDK typed error map test.
4. CLI exit mapping test.
5. Provider returns code in integration.

---

---

## 21. Appendix — Spectral / lint rules (normative themes)

| Rule theme | Intent |
|------------|--------|
| OperationIds present | Stable vector keys |
| Problem+JSON error responses documented | P1-06 |
| Security schemes on mutating routes | Auth honesty |
| Idempotency-Key documented on enqueue | P1-09 |
| No undocumented 500 bare strings | Envelope discipline |

Exact Spectral rule set ships in Phase 12; themes are binding.

---

## 22. Appendix — Consumer versioning matrix

| Consumer | Pins to | Breakage action |
|----------|---------|-----------------|
| sdk-node@major | openapi digest compatibility within supported API version | Fail CI |
| cli@major | same | Fail CI |
| dashboard BFF | same | Fail CI |
| External partner (future) | Pact + OpenAPI | Broker verify |

---

## 23. Appendix — Recording workflow (human, not CI default)

1. Engineer runs ephemeral API locally.
2. Records interactions with redaction filter (strip keys, cookies).
3. Validates against OpenAPI.
4. Commits vectors with PR rationale.
5. CI replays offline only.

Aligns P7-09: recording against staging optional for humans — never default CI.

---

## 24. Appendix — AsyncAPI job event minimum set

| Event | Consumers | Contract fields |
|-------|-----------|-----------------|
| `job.enqueued` | metrics, dashboard | jobId, org, project, queue |
| `job.running` | dashboard | jobId, attempt |
| `job.succeeded` | dashboard, metrics | jobId, duration |
| `job.failed` | dashboard, alerts | jobId, code, terminal? |
| `job.retrying` | dashboard | jobId, nextAttemptAt |

Field lists are illustrative — authoritative schemas live in Phase 4 event docs; contracts must track them.

---

## 25. Appendix — CLI JSON stability rules

| Rule | Detail |
|------|--------|
| Field order | Document serialization stability (P8-12) |
| Additional fields | Consumers must ignore unknown fields |
| Removing fields | Breaking — bump CLI major or keep deprecated |
| Exit codes | Contract-tested against Problem+JSON map |

---

## 26. Appendix — SDK transport retry vs server job retry (contract note)

Contracts must not confuse:

- **SDK HTTP transport retry** (idempotent GET; careful POST with Idempotency-Key) — P7-05
- **Server job attempt retry** — domain/P2-03

Consumer tests assert headers and error retryability flags — not server backoff timestamps.

---

## 27. Appendix — Breaking change exception process

1. Open RFC citing P1-09 versioning.
2. Update OpenAPI with version strategy.
3. Provide migration notes for SDK/CLI.
4. Dual-run vectors during transition if needed.
5. Staff Backend + DX approve.

Without this process, diff gate stays red.

---

---

## 28. Appendix — Full MVP contract vector list (documentation)

| Vector ID | operationId | Notes |
|-----------|-------------|-------|
| V-JOB-ENQ-201 | createJob | Idempotency-Key present |
| V-JOB-ENQ-409 | createJob | Idempotency conflict body |
| V-JOB-GET-200 | getJob | Tenant scoped |
| V-JOB-GET-404 | getJob | Cross-tenant or missing |
| V-JOB-LIST-200 | listJobs | Pagination cursor |
| V-JOB-CANCEL-200 | cancelJob | From queued |
| V-JOB-REPLAY-200 | replayJob | From failed |
| V-WRK-CLAIM-200 | claimJobs | Worker auth |
| V-WRK-HB-200 | heartbeat | Lease extend |
| V-WRK-COMPLETE-200 | completeJob | Success |
| V-WRK-FAIL-200 | failJob | Retryable vs terminal |
| V-KEY-CREATE-201 | createApiKey | Returns raw once |
| V-KEY-REVOKE-200 | revokeApiKey | Subsequent enqueue fails |

Exact path strings live in P4 OpenAPI — vectors reference operationIds to survive path refactors.

---

## 29. Appendix — Problem+JSON golden classes

| HTTP | Example code | SDK expectation |
|------|--------------|-----------------|
| 400 | validation | Typed validation error |
| 401 | unauthorized | Auth error |
| 403 | forbidden | AuthZ error |
| 404 | not found | NotFound — no leakage |
| 409 | idempotency conflict | Conflict |
| 429 | rate limit | Retry-after handling |
| 500 | internal | Non-retryable unless marked |

Each class needs at least one golden fixture consumed by SDK + CLI maps.

---

## 30. Appendix — Dashboard BFF as consumer

Dashboard is not `@joborc/sdk` in browser (P7), but BFF routes are OpenAPI consumers. Contract tests may include BFF client vectors. Playwright does not replace those contracts.

---

## 31. Appendix — Governance for golden updates

PR description must include:

1. Why the wire shape changed.
2. Link to OpenAPI diff.
3. Customer impact (breaking or not).
4. SDK/CLI version implications.

Reviewers reject unexplained golden churn.

---

---

## 32. Appendix — Provider verification modes

| Mode | How | When |
|------|-----|------|
| A. Fixture-only validate vs OpenAPI | No server | Every PR consumer job |
| B. Ephemeral server + example requests | Real responses | When API package changes |
| C. Schemathesis / property fuzz against OpenAPI | Generated | Nightly; triage carefully |
| D. Pact provider verify | Broker | When external consumers exist |

MVP selects A+B; C informational until noise budget understood; D optional later.

### 32.1 Compatibility with error registry

P1-06 registry codes appear in OpenAPI examples and goldens. Adding a code without SDK/CLI maps fails contract suites — intentional coupling that keeps DX honest.

### 32.2 PC-01 verb freeze in contracts

Consumer vectors for enqueue must use job-oriented operation naming consistent with `jobs.enqueue` — not `queue.push` as primary. Contract review rejects synonym-primary drifts (P7-00 / PC-01).

### 32.3 Cross-plane contracts

Control plane (keys, orgs, auth) and data plane (jobs, workers) share `/v1` and Problem+JSON. Contract suite organization may split folders but **one** OpenAPI digest gates breaking changes across planes.

---

## 33. Appendix — Decision log (contract)

| ID | Decision | Date |
|----|----------|------|
| ADR-P10-CTR-001 | OpenAPI-driven + consumer fixtures; Pact optional later | 2026-09-09 |
| ADR-P10-CTR-002 | No live prod in CI | 2026-09-09 |
| ADR-P10-CTR-003 | Hand-crafted SDKs validated by contracts | 2026-09-09 |
| ADR-P10-CTR-004 | AsyncAPI (or interim JSON Schema) required for job events | 2026-09-09 |

---

---

## 34. Appendix — SDK/CLI/OpenAPI triangle

Think of three artifacts that must move together:

1. **OpenAPI digest** — server truth.
2. **SDK consumer vectors** — DX truth for `jobs.enqueue`.
3. **CLI JSON goldens** — operator truth for scripts/CI.

A change that updates only one corner is incomplete. Phase 12 CI should fail if OpenAPI changes without a vectors touch when operationIds in the diff set are listed in the MVP vector table (§28). Similarly, CLI command docs that claim new JSON fields need golden updates in the same PR (P8-12).

### 34.1 Event contract vs SSE transport

AsyncAPI validates payload shapes. Playwright may observe SSE, but transport framing bugs belong in BFF integration tests. Do not overload contract suites with browser EventSource flake.

### 34.2 Final checklist reminder

Before marking P10-04 review complete: breaking-diff gate designed, prod banned, P7-09/P8-12 cited, Problem+JSON goldens planned, PC-01 verb preserved, consumer-driven evolution path documented.

---

---

## 35. Staff note on contract ROI

Contract tests are inexpensive compared to e2e yet catch the class of bugs that break customer SDKs after a “tiny” OpenAPI tweak. Invest early in vectors and goldens; defer Pact Broker until a second external consumer appears. Keep the triangle (OpenAPI, SDK, CLI) moving in lockstep, and treat unexplained golden churn as a review defect equal to missing PC-07 tests.

---

Contract suites also document **explicit non-goals**: they do not prove worker lease exclusivity under contention, do not replace FakeClock retry matrices, and do not certify dashboard pixel layout. Those remain integration, unit, and selective Playwright concerns respectively. Keeping contracts humble preserves their speed and determinism advantages while still gating the DX surfaces that customers feel first.
When in doubt, prefer failing a PR on a contract mismatch over shipping a polite but incompatible SDK release notes entry after customers upgrade.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | OpenAPI/AsyncAPI/SDK/CLI contract strategy |
