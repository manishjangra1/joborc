# P10-03 — Integration Testing (Testcontainers & Adapters)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-03` |
| **Phase** | 10 — Testing |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Staff Engineer / QA Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-test-strategy-pyramid.md`](./01-test-strategy-pyramid.md), [`02-unit-testing.md`](./02-unit-testing.md), [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), [`JOBINN-P2-06`](../02-architecture/06-queue-layer.md), [`JOBINN-P2-12`](../02-architecture/12-storage-architecture.md), [`JOBINN-P3-01`](../03-database/01-data-architecture-tenancy.md), [`JOBINN-P3-04`](../03-database/04-queues-jobs-attempts-schema.md), [`JOBINN-P3-11`](../03-database/11-migration-versioning-strategy.md), [`JOBINN-P4-00`](../04-backend/00-index.md), Phase 0 **PC-07**, [`JOBINN-P9-01`](../08-devops/01-environments.md) |
| **Blocks** | Phase 12 adapter test scaffolds; CI integration job design |
| **Rule** | **Documentation only.** Testcontainers strategies — no runnable compose-as-SoT. |

---

## 1. Purpose

This document freezes **integration / adapter testing** for Jobinn: how Postgres and Redis are provisioned ephemerally (Testcontainers or equivalent), how migrations apply, how adapters prove they honor domain ports, and how flake is avoided when outbox relays, leases, and transactions meet real infrastructure.

Integration tests are **15–25%** of the pyramid (P1-11) and the primary instrument for the **adapters ≥ 70%** coverage floor. They prove **persist-before-ACK**, lease exclusivity in Redis, tenant predicates in SQL (PC-07), and publish-after-commit outbox behavior that unit fakes can only approximate.

They must never point at shared mutable staging databases (P1-11 NFR-T-03, P9-01).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| INT-G1 | Ephemeral Postgres + Redis for adapter suites | CI green without shared DBs |
| INT-G2 | Migrations from scratch ≥ once per CI job | Cold-start path proven |
| INT-G3 | Port conformance tests per adapter | Repository/lease suites |
| INT-G4 | Sync outbox relay in-test | No background flake |
| INT-G5 | PC-07 SQL isolation proven with two orgs | Mandatory cases |
| INT-G6 | Adapter coverage ≥70% enforceable | Gate JSON |
| INT-G7 | Parallelizable isolation model | Schema-per-worker or container-per-job |

### 2.1 Non-goals

- Load with production-sized data (Wave B).
- Chaos partitions (Wave C) — but hooks noted.
- Contract OpenAPI diffing (P10-04).
- Playwright (P10-05).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Postgres adapter tests | Jobs, attempts, queues, outbox, keys, orgs |
| Redis adapter tests | Leases, ready indexes, rate counters |
| HTTP server wiring | API + DB smoke integration |
| Migration application | Versioning per P3-11 |
| Isolation strategies | Containers, schemas, transactional rollback |
| Object storage adapters | When storage service enabled |
| Worker delivery adapters | HTTP callback sinks with mock servers |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Domain pure logic | P10-02 |
| Consumer-driven contracts | P10-04 |
| Full stack e2e | P10-05 |
| Prod data cloning | Forbidden without scrub — P9-01 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| INT-R01 | Integration tests use ephemeral Postgres (Testcontainers or CI service with unique namespace) | P0 |
| INT-R02 | Redis lease/ready adapters use ephemeral Redis likewise | P0 |
| INT-R03 | Suite applies migrations from scratch at least once per CI job | P0 |
| INT-R04 | No shared mutable staging/prod connection strings in CI | P0 |
| INT-R05 | Outbox relay invoked synchronously in tests by default | P0 |
| INT-R06 | Cross-tenant SQL tests for every new query path | P0 |
| INT-R07 | Persist-before-ACK demonstrated (job row exists before success response path) | P0 |
| INT-R08 | Lease claim exclusivity demonstrated under concurrent clients | P0 |
| INT-R09 | Adapter error mapping to `JOBINN-*` codes tested | P0 |
| INT-R10 | Flake ≤48h; ban sleep-based readiness without timeout budgets | P0 |
| INT-R11 | Coverage for adapter packages ≥70% line | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| INT-NFR-01 | Integration job P50 | Fits overall CI <15 min with unit |
| INT-NFR-02 | Container startup amortized | Reuse within job where safe |
| INT-NFR-03 | Deterministic seeds | Factories from P10-02 |
| INT-NFR-04 | Prefer production-like images | Same major PG/Redis as staging |

---

## 5. Architecture

### 5.1 Decision: Testcontainers vs CI services vs in-process

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Always external shared staging** | “Real” | Flake, coupling, data races, secrets | **Reject** |
| **B. CI service containers (GitHub services)** | Simple YAML | Weaker local parity; port collisions | Accept as secondary |
| **C. Testcontainers from test process** | Local=CI parity; dynamic | Needs Docker socket | **Select primary** |
| **D. Embedded PG (pg-mem etc.)** | Fast | Divergence from real SQL/locks | Reject for adapters; optional for smoke only |

**Selected (ADR-P10-INT-001):** Testcontainers-first for adapter packages; CI may also run service containers if Testcontainers unavailable — but **semantics identical**: ephemeral, migrated, destroyed.

### 5.2 Decision: isolation granularity

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| DB per test | Max isolation | Slow | Reject default |
| DB per suite / worker + truncate | Balanced | Need careful truncate order | **Select** |
| Transaction rollback per test | Fast | Breaks sessions/LISTEN; Redis unaffected | **Select optional for pure SQL** |
| Schema-per-parallel-worker | Parallel friendly | Migration complexity | **Select for high parallelism** |

**Selected:** Hybrid — one container per CI job (or Testcontainers singleton), migrate once, then either transactional rollback **or** truncate+factory reseed per test; Redis FLUSHDB between tests in dedicated logical DB index per worker.

### 5.3 Decision: Redis role honesty

Per P2-06 / P2-12: Redis is **not** SoR. Integration tests must:

- Prove lease/ready behavior.
- Never treat Redis as durable source after flush.
- Assert Postgres remains authoritative after reclaim scenarios.

### 5.4 Decision: concurrent claim tests

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Single-threaded pretend concurrency | Easy | Misses races | Reject sole |
| Two clients real Redis | Catches exclusivity bugs | Timing sensitive | **Select** with FakeClock only for TTL *assertions*, not for skipping Redis |
| Chaos mesh | Strong | Wave C | Later |

Use unique job IDs and assert exactly one winner; loser gets documented error code.

---

## 6. Folder Structure

```text
packages/adapter-postgres-queue/tests/integration/
packages/adapter-redis-lease/tests/integration/
packages/api/tests/integration/
tools/test/integration/
  containers/     # module contracts: postgres, redis
  migrations/     # runner contract
  harness/        # createAppForIntegration()
```

Tags: `@integration`. CI selects via label `test-integration`.

---

## 7. Component Hierarchy

```text
IntegrationHarness
├── PostgresContainer (image pin contract)
├── RedisContainer
├── MigrationRunner (P3-11)
├── AdapterUnderTest
├── DomainPorts wiring (real adapters, fake clock optional)
├── SyncOutboxRelay
├── HttpTestClient (for API integration)
└── Cleanup (truncate / flush / rollback)
```

---

## 8. Data Flow

### 8.1 Suite lifecycle

```text
Job start
  → start Postgres + Redis containers
  → migrate from scratch
  → for each test:
       → begin tx OR truncate+flush
       → seed via factories (tenant explicit)
       → exercise adapter / HTTP
       → assert DB/Redis/HTTP
       → cleanup
  → stop containers
```

### 8.2 Enqueue persist-before-ACK path

```text
HTTP/API enqueue
  → application use-case
  → Postgres INSERT job + outbox (one TX)
  → commit
  → sync relay publishes
  → Redis ready ZADD
  → response 201
Assert: row visible in PG before/with ACK; tenant columns set
```

### 8.3 Claim path

```text
Worker claim
  → Redis lease SET NX + readiness pop per P2-06 semantics
  → Postgres state → running
Assert: second claim fails; heartbeat extends TTL
```

---

## 9. Mermaid

### 9.1 Container harness

```mermaid
flowchart LR
  T[Integration test] --> H[Harness]
  H --> PG[(Postgres ephemeral)]
  H --> RD[(Redis ephemeral)]
  H --> MIG[MigrationRunner]
  MIG --> PG
  T --> AD[Adapter]
  AD --> PG
  AD --> RD
```

### 9.2 Outbox sync relay

```mermaid
sequenceDiagram
  participant API as API/Use-case
  participant PG as Postgres
  participant Rel as SyncRelay
  participant Bus as Bus fake/recorder

  API->>PG: TX job + outbox
  API->>PG: COMMIT
  API->>Rel: drainOnce()
  Rel->>PG: select outbox
  Rel->>Bus: publish
  Rel->>PG: mark published
```

### 9.3 PC-07 isolation integration

```mermaid
sequenceDiagram
  participant T as Test
  participant Repo as JobRepository
  participant PG as Postgres

  T->>PG: seed orgA job + orgB job
  T->>Repo: get(jobB.id, orgA, projectA)
  Repo->>PG: SELECT ... AND org/project predicates
  PG-->>Repo: 0 rows
  Repo-->>T: not found
```

---

## 10. Database

| Rule | Detail |
|------|--------|
| Image | Pin major version matching staging (document in Phase 12) |
| Migrations | Full chain from empty (P3-11); no “assume schema exists” |
| Extensions | Enable required extensions in harness (e.g., if used) |
| Truncate order | Respect FKs; prefer helper `resetData()` |
| Seeds | Factories only; no prod dumps |
| Performance indexes | Prefer production-like; reduced indexes only if documented |
| Retention GC | Optional integration for GC jobs — not every PR |

**Transactional rollback caveats:** Avoid when test opens additional connections, uses LISTEN/NOTIFY, or commits intentionally mid-test. Prefer truncate in those cases.

---

## 11. Interfaces

### 11.1 Container module (contract)

| API | Semantics |
|-----|-----------|
| `startPostgres(): DbHandle` | URL, stop hook |
| `startRedis(): RedisHandle` | URL, db index, stop |
| `migrate(db): void` | Apply all |
| `resetData(db, redis): void` | Truncate + flush |

### 11.2 Adapter conformance suite

Each repository port must have integration cases:

| Case | Intent |
|------|--------|
| insert + get roundtrip | Mapping |
| unique constraint / idempotency | Conflict |
| tenant miss | Empty |
| concurrent update | Optimistic / version rules if any |
| list pagination | Cursor stability |

### 11.3 HTTP integration harness

| API | Semantics |
|-----|-----------|
| `createTestApp()` | DI with real PG/Redis adapters |
| `authAs(apiKey)` | Header injection |
| `request(method, path, body)` | Supertest-like contract |

---

## 12. API Design

Product API owned by P4. Integration tests **consume** `/v1` against ephemeral app:

| Focus | Examples |
|-------|----------|
| Enqueue | 201 + PG row |
| Get job | 200 / 404 cross-tenant |
| Replay | State transition |
| Revoked key | 401/403 |

Do not invent parallel test-only public routes in production apps. Prefer harness internals for non-product seams.

**Test-only harness APIs** (process-local, not exposed on prod listeners):

| Harness API | Purpose |
|-------------|---------|
| `drainOutboxOnce()` | Sync relay |
| `resetData()` | Isolation |
| `setClock(instant)` | Optional for lease TTL tests with controllable worker |

---

## 13. Events

| Requirement | Detail |
|-------------|--------|
| Outbox row written in same TX as aggregate | Assert both committed |
| Relay marks published | Idempotent re-drain safe |
| Payload schema | Structure assert; full AsyncAPI in P10-04 |
| At-least-once | Re-drain does not corrupt; consumers tested elsewhere |

---

## 14. Security

| Control | Integration requirement |
|---------|-------------------------|
| PC-07 | Two-org seeds; assert isolation on get/list/update |
| Credentials | Container passwords ephemeral; never log full URLs with secrets in CI artifacts |
| API keys | Store hashes; raw key only in memory for request header |
| RLS (if used) | Dedicated tests; do not assume app filters alone if RLS enabled in schema |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Amortize container start | Singleton per job |
| Parallel workers | Separate Redis DB index / PG schema |
| Move heavy scenarios | Nightly `@nightly` tag |
| Avoid | `SELECT *` huge payloads in asserts |

---

## 16. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Healthcheck wait | Official container wait strategies — not fixed sleep |
| One retry | Infra failure only |
| Quarantine ≤48h | Same flake policy |
| Canary | Deliberate migration fail test in tools (optional) |
| Tagging | `@integration` required for path filters |

### 16.1 P4 service integration matrix (MVP emphasis)

| Service | PG | Redis | Notes |
|---------|----|-------|-------|
| queue-service | Yes | Yes | Core |
| worker-runtime | Yes | Yes | Claim/heartbeat |
| scheduler | Yes | Optional | Growth if deferred MVP |
| workflow-engine | Growth tagged | — | MVP disabled writer gates elsewhere |
| auth / api-keys | Yes | Session/redis optional | Revoke path |
| organizations | Yes | — | Membership |
| storage | Optional S3 mock | — | When enabled |
| notifications | Mock HTTP sink | — | Webhook allowlist |

### 16.2 Minimum integration catalog

| ID | Scenario |
|----|----------|
| I-PG-01 | Migrate empty → current |
| I-PG-02 | Enqueue inserts job + outbox atomically |
| I-PG-03 | Idempotency conflict row behavior |
| I-PG-04 | Cross-tenant get returns empty |
| I-RD-01 | Claim SET NX exclusivity |
| I-RD-02 | Heartbeat extends TTL |
| I-RD-03 | Reclaim after expiry makes job claimable |
| I-OX-01 | Sync relay publishes once |
| I-HTTP-01 | Enqueue 201 + observe get |
| I-HTTP-02 | Revoked key denied |
| I-HTTP-03 | Cross-tenant 404/403 no leakage |

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Wave C | Toxiproxy / fault injection between app and Redis/PG |
| Multi-region | Read replica lag tests (post-MVP) |
| Kafka bus adapter | When bus ADR expands |
| pgTAP optional | DBA-owned SQL unit extras — not primary |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve integration playbook | Staff Eng |
| 2 | Container module contracts in Phase 12 | Before adapters |
| 3 | Migration cold-start job | Before first adapter merge |
| 4 | Queue+Redis core catalog I-* | Before private beta |
| 5 | API HTTP integration | With API package |
| 6 | Coverage gate adapters ≥70% | With CI gates |

---

## 19. Review Checklist

- [x] Testcontainers-first decision + rejected shared staging
- [x] Migration from scratch requirement
- [x] Sync outbox relay default
- [x] PC-07 SQL isolation cases
- [x] Redis non-SoR honesty
- [x] Concurrent claim exclusivity
- [x] Adapter ≥70% cited
- [x] Flake ≤48h / no sleep readiness
- [x] P3/P4 citations present
- [x] Alternatives/tradeoffs recorded
- [x] No app test code trees
- [x] Mermaid present

---

## 20. Decisions Summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Infra | Ephemeral Testcontainers-first | Shared staging |
| Isolation | Suite container + truncate/tx hybrid | DB-per-test default |
| Outbox | Sync drain in test | Background worker in CI |
| Embedded PG | Not for adapters | pg-mem as primary |

### 20.1 Local developer experience

Developers run the same harness as CI via Docker. If Docker unavailable, document a **degraded** path: skip `@integration` locally but **never** skip in CI. Committing with only unit tests for adapter changes fails review.

### 20.2 Image pinning policy

| Concern | Rule |
|---------|------|
| Major version | Match staging/prod major |
| Digest pin | Preferred in Phase 12 lockfile |
| Upgrade | Explicit PR updating harness + changelog |

### 20.3 Failure localization guideline

When integration fails:

1. Prefer asserting on DB state and error codes over opaque 500s.
2. Dump truncated diagnostic rows on failure (tenant ids redacted if needed).
3. Do not add e2e to “get more signal” until integration asserts are strong.

---

---

## 21. Appendix — Migration failure drills

| Drill | Expectation |
|-------|-------------|
| Migrate from empty on clean volume | Success |
| Re-run migrate (idempotent) | Success no-op/version table |
| Deliberately broken migration in branch | CI fails closed |
| Partial migrate crash mid-way | Document recovery: recreate ephemeral volume — never repair shared |

Production migrate runbooks remain P9; integration only proves **harness cold start**.

---

## 22. Appendix — Redis DB index allocation

| Worker index | Redis logical DB | Purpose |
|--------------|------------------|---------|
| 0 | 0 | Default single-worker CI |
| 1 | 1 | Parallel shard 1 |
| 2 | 2 | Parallel shard 2 |
| … | … | Cap documented in Phase 12 |

Never use production Redis DB 0 from laptop config files committed to git.

---

## 23. Appendix — Observability during integration failures

On failure, harness should dump:

1. Job row summary (id, org, project, state, attempts) — redact payload if sensitive.
2. Outbox pending count.
3. Redis lease key TTL.
4. Last HTTP problem+json body.

This reduces “add e2e to see more” pressure.

---

## 24. Appendix — Concurrency test recipe (documentation)

```text
given: single queued job ready in Redis+PG
when: two claim clients start simultaneously
then: exactly one success; one documented conflict/lease error
and: PG running owner matches winner
and: loser cannot heartbeat winner lease
```

Implement with real threads/async clients — not mocked locks — against ephemeral Redis.

---

## 25. Appendix — Object storage & webhook sinks

When P4 storage/notifications enabled:

| Adapter | Integration approach |
|---------|----------------------|
| S3 | Localstack / MinIO ephemeral |
| Webhooks | Mock HTTP server; assert allowlist denials |

Do not call real third-party SaaS in PR CI.

---

## 26. Appendix — Mapping to adapter coverage ≥70%

Focus coverage on:

- Error branches (connection errors → JOBINN codes)
- Tenant predicate queries
- Serialization edge cases (nullables, JSON payloads)
- Transaction rollback paths

Skip chasing 100% of generated SQL builder branches.

---

---

## 27. Appendix — Persist-before-ACK detailed assert plan

Goal: prove an accepted enqueue is durable even if the process crashes after commit and before response write (crash injection may be chaos Wave C; integration proves commit boundary).

| Step | Assert |
|------|--------|
| Begin enqueue | — |
| After TX commit hook | Job row exists; outbox row exists |
| Before HTTP write | Optional probe via harness |
| Response 201 | Id matches row |
| Kill before Redis ZADD (simulated by skipping relay) | Job still in PG; reclaim/ready repair path documented |

Redis is acceleration — Postgres remains SoR (P2-06/P2-12). Tests that only check Redis are insufficient.

---

## 28. Appendix — Flake taxonomy for integration

| Class | Example | Action |
|-------|---------|--------|
| Infra | Docker pull timeout | Single CI retry |
| Readiness | Port not open | Fix wait strategy |
| Data race | Shared DB | Ban; use ephemeral |
| Logic | Wrong SQL predicate | Fix code/test |
| Background race | Async relay | Sync drain |

Only infra may use automatic retry; others count toward flake SLA if intermittent.

---

## 29. Appendix — Local vs CI parity checklist

- [x] Same major PG/Redis versions
- [x] Same migration chain
- [x] Same `resetAll` semantics
- [x] Same env var names
- [x] Docker required documented in contributor guide (Phase 12)

Parity failures are platform bugs, not “works on my machine” absolutions.

---

## 30. Appendix — Service pack pointers (P4)

Each P4 service `tests.md` remains the **service-local** matrix. This Phase 10 doc is the **cross-cutting** integration law. When conflicts arise, P1-11 + P10-03 win on harness isolation; P4 wins on domain scenarios specific to that service.

---

---

## 31. Appendix — End-to-end of an integration test file (conceptual)

Though Phase 10 forbids authoring application test trees, reviewers should expect Phase 12 files to read conceptually like:

1. Import harness `startPostgres`, `startRedis`, `migrate`, `resetData`.
2. `beforeAll`: start containers once; migrate.
3. `beforeEach`: resetData; build org/project via factories inserted through repositories.
4. `it("JobRepository_get_forOrgA_doesNotReturnOrgBJobs")`: insert two jobs; query; assert.
5. `afterAll`: stop containers.

Naming still follows P1-11. Tags `@integration`. Timeout budgets higher than unit but finite.

### 31.1 Transaction + outbox dual-write assert

```text
act: enqueueUseCase.execute(...)
assert: count(jobs)=1 AND count(outbox)=1 in same committed state
act: drainOutboxOnce()
assert: outbox marked published; recording bus received envelope with org/project
```

If bus receive happens before commit in a buggy implementation, integration must fail — this is exactly why fakes-only tests are insufficient for the outbox adapter.

### 31.2 Rate limit counter integration

Redis rate counters (P2-03 DP-R09) need integration:

- N enqueues under limit succeed.
- N+1 returns 429 with Problem+JSON.
- FakeClock or TTL expiry restores allowance.

Domain may unit-test the pure limiter math; Redis adapter proves the counter key encoding includes tenant/project dimensions (PC-07).

---

## 32. Appendix — Decision log (integration)

| ID | Decision | Date |
|----|----------|------|
| ADR-P10-INT-001 | Testcontainers-first | 2026-09-09 |
| ADR-P10-INT-002 | Sync outbox drain in tests | 2026-09-09 |
| ADR-P10-INT-003 | Hybrid truncate/tx isolation | 2026-09-09 |
| ADR-P10-INT-004 | Reject shared staging for automated integration | 2026-09-09 |

---

---

## 33. Closing guidance

Integration tests are where Jobinn proves honesty about durability and leases. Prefer one sharp Testcontainers suite over a dozen flaky staging hits. Keep relays synchronous, tenants explicit, and Redis non-SoR. When unsure whether a case is unit or integration, ask: “Would a fake hide the bug?” If yes, write integration.

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Testcontainers & adapter integration strategy |
