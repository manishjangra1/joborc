# Worker Runtime — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-WR-TEST` |
| **Status** | Authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), queue-service tests, P1-11 |

---

## 1. Purpose

Unit/integration/contract matrix for claim, heartbeat, complete/fail, fence safety, reclaim, concurrency, HTTP delivery status mapping, graceful shutdown.

---

## 2. Goals

No double-ack success; stale fence rejected; reclaim restores runnable jobs; delivery SSRF blocked in tests.

---

## 3. Scope

application-workers + api worker module + delivery supervisor. Out: Phase 7 SDK hermetic e2e full matrix (smoke shared).

---

## 4. Requirements

| ID | Req |
|----|-----|
| T-WR-01 | Concurrent claim exclusivity |
| T-WR-02 | Stale fence complete → 409 |
| T-WR-03 | Heartbeat extends expiry |
| T-WR-04 | HTTP 2xx/4xx/5xx mapping |
| T-WR-05 | Shutdown nacks unfinished |

---

## 5. Architecture

```mermaid
flowchart TB
  U[Unit token/concurrency] --> I[PG+Redis integration]
  I --> C[OpenAPI contract]
  C --> D[Delivery mock server]
```

**Decision:** Use mock HTTPS server for delivery tests; never real external network in CI.

---

## 6. Folder Structure

`application-workers/**/*.test.ts`, `apps/api/.../worker/**/*.test.ts`, `apps/worker/src/delivery/**/*.int.test.ts`.

---

## 7. Component Hierarchy

Fakes: `FakeQueuePort`, `FakeConcurrencyPort`, `RecordingJobsFacade`.

---

## 8. Data Flow

```text
seed queued job → claim → assert running → complete → succeeded
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant T as Test
  participant API
  T->>API: claim
  T->>API: complete with old fence after reclaim
  API-->>T: 409 LEASE_FENCE
```

---

## 10. Database

Jobs attempt rows increment on claim; finalize on complete.

---

## 11. Interfaces

N/A.

---

## 12. API contract cases

| Case | Expect |
|------|--------|
| claim limit 33 | 400 |
| claim empty | 200 [] |
| heartbeat bad token | 409 |
| complete ok | 200 succeeded |
| fail retryable | 200 retrying |

---

## 13. Events

claim → job.started outbox; heartbeat → 0 outbox; reclaim → lease.expired.

---

## 14. Security

Cross-project claim denied; SSRF to `127.0.0.1` blocked; signature header present on delivery.

---

## 15. Performance

10 parallel workers claim 100 jobs — each job once.

---

## 16. Testing Matrix

### Unit

| ID | Case |
|----|------|
| U1 | Token parse/verify |
| U2 | Concurrency acquire/release |
| U3 | Delivery status classifier |

### Integration

| ID | Case |
|----|------|
| I1 | Dual claim same job impossible |
| I2 | Heartbeat extends Redis TTL |
| I3 | Complete ack removes inflight |
| I4 | Fail schedules retry run_at |
| I5 | Expiry reclaim requeues |
| I6 | Stale complete after reclaim fails |
| I7 | Queue concurrency cap |
| I8 | Long-poll returns when job appears |

### Delivery

| ID | Case |
|----|------|
| D1 | 200 → succeeded |
| D2 | 500 → retrying |
| D3 | 400 → terminal/non-retry |
| D4 | Timeout → retrying |
| D5 | SSRF blocked |

### Shutdown

| ID | Case |
|----|------|
| S1 | In-flight completes before exit |
| S2 | Timeout nacks remainder |

### Contract

| ID | Case |
|----|------|
| C1 | OpenAPI claim/complete |

---

## 17. Future Expansion

Chaos mesh network partition during heartbeat; managed runner suite.

---

## 18. Implementation Order

Token unit → claim integration → fence → heartbeat → reclaim → delivery → shutdown → contract.

---

## 19. Review Checklist

- [x] Fence tests mandatory
- [x] Delivery mapping matrix
- [x] SSRF test
- [x] Heartbeat outbox absence asserted
- [x] Checklist `- [ ]`

---

## 20. Property Tests (planned)

| Property | Statement |
|----------|-----------|
| Exclusion | ∀ jobs, ≤1 active fence concurrently |
| Progress | expired leases eventually reclaimed |
| Complete idempotence | repeating complete does not revert status |

---

## 21. Review Checklist (expanded)

- [x] Properties listed


---

## 22. Expanded Integration Matrix

| ID | Case | Expect |
|----|------|--------|
| I9 | claim waitSeconds until job enqueued mid-wait | returns job before timeout |
| I10 | complete twice | idempotent success |
| I11 | fail then policy DLQ | dead_letter row |
| I12 | heartbeat after complete | 409 |
| I13 | multi-queue round robin fill | both queues represented when possible |
| I14 | paused queue skipped | never leased |
| I15 | rate limit empty tokens | empty claim |
| I16 | presence list shows worker after claim | workerId visible |

---

## 23. Delivery Mock Cases Expanded

| ID | Case |
|----|------|
| D6 | bad signature ignored by customer — N/A platform |
| D7 | redirect to private IP blocked |
| D8 | slow 29s response within timeout succeeds |
| D9 | 31s timeout → retryable fail |

---

## 24. Contract Schemas

Validate ClaimResponse jobs[].leaseToken minLength > 20; error envelopes include code.

---

## 25. Concurrency Stress

32 workers, 320 jobs, limit=1: final succeeded=320; attempts unique; no fence collisions in completes.

---

## 26. Chaos

| Case | Expect |
|------|--------|
| Redis flap during HB | reclaim path safe |
| PG restart during complete | retry complete idempotent |

---

## 27. SDK Shutdown Test Harness

Fake API server; send SIGTERM; assert fail called for unfinished; exit code 0.

---

## 28. Review Checklist (final)

- [x] Expanded integration matrix
- [x] Delivery cases expanded
- [x] Stress case defined
- [x] Chaos cases listed

---

## Appendix — Continuity

### Appendix §1

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 10-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 10-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 10-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

Testing strategy follows the pyramid in `JOBINN-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 10-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 10-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 10-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBINN-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
