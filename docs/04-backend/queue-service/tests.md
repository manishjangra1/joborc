# Queue Service — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-QS-TEST` |
| **Phase** | 4 — Backend Services |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / QA architect |
| **Depends on** | [`README.md`](./README.md), companions, `JOBORC-P1-11` |
| **Blocks** | CI quality gates for jobs packages |

---

## 1. Purpose

Define the **unit / integration / contract** test matrix for queue-service so Phase 12 implements coverage without inventing critical cases (idempotency, CAS, outbox, tenant isolation, lease fence).

---

## 2. Goals

| Goal | Signal |
|------|--------|
| Domain pure tests | No Docker for state machine |
| Integration proves TX+outbox | Testcontainers PG (+ Redis for lease) |
| Contract locks OpenAPI/events | Schemas in CI |
| Security cases | Cross-tenant denied |

---

## 3. Scope

In: jobs/queues use-cases, repos, projector, promoter. Out: full worker SDK e2e (shared with worker-runtime tests); load tests ownership Phase 9.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| T-QS-01 | Every use-case has happy + at least one failure path unit test |
| T-QS-02 | Idempotency matrix mandatory |
| T-QS-03 | CAS conflict tested |
| T-QS-04 | Outbox written iff commit |
| T-QS-05 | PC-07 cross-tenant tests |
| T-QS-06 | OpenAPI response examples validated |

---

## 5. Architecture (test pyramid)

```mermaid
flowchart TB
  U[Unit — domain + UC fakes] --> I[Integration — PG/Redis]
  I --> C[Contract — OpenAPI/events]
  C --> E[E2E smoke — optional]
```

**Decision:** Prefer testcontainers over shared staging DB for CI determinism.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Shared staging | Realism | Flaky; contention | Reject CI primary |
| B. Testcontainers | Isolated | Heavier CI | **Select** |
| C. Sqlite in-memory | Fast | Diverges from PG | Reject for repos |

---

## 6. Folder Structure

```text
packages/domain-jobs/src/**/*.test.ts
packages/application-jobs/src/**/*.test.ts
packages/infra-jobs-postgres/src/**/*.int.test.ts
packages/infra-queue-redis/src/**/*.int.test.ts
packages/contracts-jobs-openapi/tests/contract.test.ts
apps/api/src/modules/jobs/**/*.test.ts
```

---

## 7. Component Hierarchy

Test doubles: `InMemoryJobRepository`, `FakeClock`, `FakeIdGenerator`, `RecordingOutbox`, `FakeQueuePort`.

---

## 8. Data Flow (test harness enqueue)

```text
buildApp({ pg, redis })
  → POST /jobs
  → assert row + outbox
  → run relay once
  → assert redis ZSET
```

---

## 9. Sequences (chaos)

```mermaid
sequenceDiagram
  participant T as Test
  participant PG
  participant RD

  T->>RD: lease job
  T->>PG: kill connection before CAS
  T->>RD: assert lease released or reclaim path
  T->>PG: job still queued/retrying
```

---

## 10. Database

Integration migrations apply P3-04 DDL specs. Assert indexes exist for hot paths (smoke).

---

## 11. Interfaces

N/A beyond fakes implementing ports from [`repositories.md`](./repositories.md).

---

## 12. API Design (contract cases)

| Case | Expect |
|------|--------|
| Enqueue valid | 201 + body schema |
| Missing Idempotency-Key | 400 `JOBORC-VALIDATION-IDEMPOTENCY_KEY` |
| Replay same key/body | 201 + `Idempotency-Replayed: true` |
| Same key different body | 409 `JOBORC-CONFLICT-IDEMPOTENCY` |
| Payload >256KiB | 413 |
| Get other project job id | 404 (not 403 leakage) |
| Cancel succeeded job | 409 `JOBORC-CONFLICT-STATE` |
| List cursor | stable forward page |

---

## 13. Events (contract)

| Fixture | Assert |
|---------|--------|
| `job.enqueued.v1.json` | schema + required fields |
| Fail path | `retrying` flag coherent with DB |
| TX rollback | no event |

---

## 14. Security tests

| Test | Expect |
|------|--------|
| API key project A lists B | empty / forbidden |
| Direct repo get cross-tenant | null |
| Worker scope cannot admin queues | 403 |

---

## 15. Performance tests (lightweight)

| Test | Budget |
|------|--------|
| 100 sequential enqueues local | no TX leaks |
| Claim 10 concurrent workers | no double lease same job |
| Outbox relay batch | all published |

Not full prod NFR certification — that is Phase 9.

---

## 16. Testing Matrix

### 16.1 Unit — domain

| ID | Case |
|----|------|
| U1 | Legal transitions only |
| U2 | Illegal → domain error |
| U3 | Retry backoff monotonic + jitter bounds |
| U4 | Attempts exhausted → terminal |
| U5 | Priority compare |

### 16.2 Unit — application

| ID | Case |
|----|------|
| A1 | Enqueue creates outbox record in UoW |
| A2 | Idempotent hit returns same id |
| A3 | Idempotent mismatch throws conflict |
| A4 | Auto-create default queue |
| A5 | Cancel queued removes via QueuePort |
| A6 | Replay failed → queued |
| A7 | Complete with wrong version fails |
| A8 | Fail retryable schedules run_at |

### 16.3 Integration — Postgres

| ID | Case |
|----|------|
| I1 | Unique idempotency constraint |
| I2 | CAS 0-row on stale version |
| I3 | Attempt unique (job_id, number) |
| I4 | DLQ unique job_id |
| I5 | Outbox row visibility after commit only |
| I6 | Soft-deleted queue name reusable per index rule |

### 16.4 Integration — Redis + PG

| ID | Case |
|----|------|
| R1 | Enqueued → relay → ready member |
| R2 | Delayed not claimable before run_at |
| R3 | Lease exclusivity under concurrency |
| R4 | Extend VT |
| R5 | Ack drops inflight |
| R6 | Reconcile reprojects missing ready |
| R7 | Stale fence ack rejected |

### 16.5 Contract

| ID | Case |
|----|------|
| C1 | OpenAPI enqueue |
| C2 | Event schemas |
| C3 | Error envelope Problem+JSON |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Property-based fingerprint canonicalization | |
| Jepsen-like lease suite | Growth |
| Multi-region reconcile | Post-MVP |

---

## 18. Implementation Order

1. Domain unit tests.
2. Application fakes.
3. PG testcontainers + migrations.
4. Redis lease tests.
5. OpenAPI contract CI.
6. Chaos reclaim cases.

---

## 19. Review Checklist

- [x] Pyramid defined
- [x] Testcontainers ADR
- [x] Idempotency matrix
- [x] CAS + fence cases
- [x] PC-07 cases
- [x] Outbox atomicity
- [x] Contract OpenAPI/events
- [x] Folder structure
- [x] Implementation order
- [x] Checklist `- [ ]`

---

## 20. Fixtures & Factories

| Factory | Purpose |
|---------|---------|
| `makeTenant()` | org+project UUIDv7s |
| `makeEnqueueCmd()` | valid command |
| `makeJobRow()` | PG insert helper |
| `seedReadyJob()` | PG+Redis coherent state |

Factories must not bypass tenant fields.

---

## 21. CI Job Layout

```text
unit-domain-jobs
unit-application-jobs
int-jobs-postgres
int-queue-redis
contract-jobs-openapi
```

Fail CI on coverage thresholds defined in P1-11 once code exists; for docs phase, matrix completeness is the gate.

---

## 22. Flake Control

| Risk | Mitigation |
|------|------------|
| Time dependency | FakeClock |
| Redis TTL | inject short TTL + advance clock / mock |
| Long-poll | waitSeconds=0 in most tests |
| Parallel test tenants | unique projectId per test |

---

## 23. Review Checklist (expanded)

- [x] Factories listed
- [x] CI job layout listed
- [x] Flake control present


---

## 24. Coverage Priorities

| Area | Min cases before merge |
|------|------------------------|
| Idempotency | 4 (new, replay, conflict, missing key) |
| State machine | all legal + 3 illegal |
| Lease fence | acquire, extend, stale reject |
| Outbox | commit present, rollback absent |
| Tenant | cross-project get/list |

---

## 25. Example Unit Test Outline (pseudocode)

```text
test enqueue idempotent replay:
  given empty repos
  when EnqueueJob(cmd key=K)
  and EnqueueJob(cmd key=K same body)
  then same job id
  and outbox count == 1
```

```text
test complete stale fence:
  given leased job fence=2
  when Complete(token fence=1)
  then ConflictLeaseFence
  and status remains running
```

---

## 26. Integration Bootstrap

1. Start PG testcontainer; apply jobs migrations.
2. Start Redis testcontainer.
3. Wire real adapters + FakeClock.
4. Run relay once synchronously in tests (no background flakiness).

---

## 27. Review Checklist (final)

- [x] Coverage priorities table
- [x] Example outlines present
- [x] Bootstrap steps listed

---

## Appendix — Continuity

### Appendix §1

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBORC-P2-12`). Local emphasis for this document: continuity item 4-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Testing strategy follows the pyramid in `JOBORC-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 4-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.
