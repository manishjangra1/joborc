# Worker Runtime — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-WR-EVT` |
| **Status** | Authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), queue-service events, Phase 4 envelope |

---

## 1. Purpose

Define worker-context integration events and clarify which lifecycle facts remain **job.*** events owned by queue-service.

---

## 2. Goals

Avoid heartbeat outbox storms; emit reclaim/expiry facts; keep envelope standard.

---

## 3. Scope

Worker presence/reclaim/delivery failure signals. Out: inventing parallel job state events.

---

## 4. Requirements

| ID | Req |
|----|-----|
| EVT-WR-01 | job.started/succeeded/failed emitted by jobs use-cases on claim/complete/fail |
| EVT-WR-02 | lease.expired outboxed on reclaim |
| EVT-WR-03 | No per-heartbeat outbox |

---

## 5. Architecture

```mermaid
flowchart TB
  Claim --> JobStarted[job.started]
  Complete --> JobSucceeded[job.succeeded]
  Fail --> JobFailed[job.failed]
  Reclaim --> LeaseExp[workers.lease.expired]
  HB[Heartbeat] --> MetricsOnly[metrics/presence]
```

**Decision ADR-EVT-WR-001 — heartbeat not in outbox**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Outbox every HB | Auditable | Volume explosion | Reject |
| B. Metrics + Redis TTL presence | Cheap | Less audit | **Select** |
| C. Sampled HB events | Compromise | Complexity | Growth optional |

---

## 6. Folder Structure

`contracts-events/joborc/workers/`

---

## 7. Component Hierarchy

Reclaimer → OutboxWriter; Delivery supervisor → FailJob (job events).

---

## 8. Data Flow

```text
expired lease detected → update job if needed → outbox lease.expired
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant Rec as Reclaimer
  participant PG
  participant OB as Outbox
  Rec->>PG: reclaim job
  Rec->>OB: lease.expired.v1
```

---

## 10. Database

Uses jobs outbox for job.*; workers may use workers schema outbox or jobs outbox with aggregate_type worker — prefer **workers context outbox** if table exists; else emit via jobs reclaim path as job.failed retrying without separate type. **Select:** `joborc.workers.lease.expired.v1` written from worker app using shared outbox infra with aggregate_type=`worker_lease`.

---

## 11. Interfaces

Standard envelope; `source: joborc/worker-runtime`.

---

## 12. API Design

N/A.

---

## 13. Events Catalog

### Relied-upon job events (owned by queue-service)

`job.started`, `job.succeeded`, `job.failed`, `job.dead_lettered` — see queue-service `events.md`.

### `joborc.workers.lease.expired.v1`

```json
{
  "jobId": "…",
  "projectId": "…",
  "workerId": "…",
  "fence": "12",
  "expiredAt": "…",
  "disposition": "requeued"
}
```

### `joborc.workers.delivery.attempted.v1` (optional MVP)

```json
{
  "jobId": "…",
  "urlHost": "hooks.example.com",
  "httpStatus": 500,
  "durationMs": 820,
  "retryable": true
}
```

Prefer metrics if event volume high.

### Domain-only

`LeaseExtended`, `ConcurrencyAcquired` — in-process.

---

## 14. Security

Do not put lease HMAC secrets in events; fence number ok. Redact delivery URLs to host-only.

---

## 15. Performance

Reclaim events low volume; delivery.attempted sampled.

---

## 16. Testing

Reclaim emits one expired event; heartbeat emits zero outbox rows.

---

## 17. Future Expansion

Worker registered/deregistered; autoscaler signals.

---

## 18. Implementation Order

Rely on job.* → lease.expired → optional delivery.attempted.

---

## 19. Review Checklist

- [x] Heartbeat outbox rejected with ADR
- [x] lease.expired defined
- [x] job.* ownership clear
- [x] Checklist `- [ ]`

---

## 20. Metrics Substitutes for Heartbeats

Export `joborc_worker_last_seen_timestamp{workerId}` from presence refreshes. Dashboards use this instead of event streams.

---

## 21. Review Checklist (expanded)

- [x] Presence metrics substitute documented


---

## 22. Full lease.expired Envelope

```json
{
  "id": "018f...",
  "type": "joborc.workers.lease.expired.v1",
  "source": "joborc/worker-runtime",
  "time": "2026-09-09T12:00:00Z",
  "subject": "018f-job-id",
  "data": {
    "jobId": "018f-job-id",
    "projectId": "018f-project",
    "workerId": "ip-10-0-1-5:22411:01J...",
    "fence": "12",
    "expiredAt": "2026-09-09T12:00:00Z",
    "disposition": "requeued"
  },
  "joborc": {
    "organizationId": "018f...",
    "projectId": "018f..."
  }
}
```

---

## 23. Disposition Enum

| Value | Meaning |
|-------|---------|
| `requeued` | back to queued/retrying ready |
| `dead_lettered` | if policy exhaust during reclaim path |
| `ignored` | job already terminal |

---

## 24. Relationship Diagram

```mermaid
flowchart LR
  jobStarted[job.started] --> inflight
  leaseExpired[lease.expired] --> reclaim
  reclaim --> jobFailed[job.failed retrying]
  jobSucceeded[job.succeeded] --> done
```

---

## 25. When Not to Emit

| Situation | Emit? |
|-----------|-------|
| Heartbeat success | no |
| Heartbeat failure | no (metrics) |
| Successful complete | job.succeeded only |
| Reclaim | lease.expired + maybe job.failed |

---

## 26. Consumer Uses

| Consumer | Use |
|----------|-----|
| Metrics | reclaim rate |
| Alerting | spike ⇒ worker health |
| Audit enterprise | optional store |

---

## 27. Testing Notes

Simulate VT=1s; stop HB; wait; assert event + job runnable.

---

## 28. Security

workerId is not a secret; still avoid putting IP in customer webhooks.

---

## 29. Future `worker.registered.v1`

Optional Growth event when SDK calls register endpoint — not MVP.

---

## 30. Review Checklist (final)

- [x] Full envelope present
- [x] Disposition enum
- [x] Emit/no-emit table

---

## Appendix — Continuity

### Appendix §1

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBORC-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBORC-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 9-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBORC-P2-13`). Local emphasis for this document: continuity item 9-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 9-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBORC-P2-12`). Local emphasis for this document: continuity item 9-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Testing strategy follows the pyramid in `JOBORC-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 9-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 9-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBORC-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 9-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBORC-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.


Additional continuity note: implementers must keep PC-01 enqueue semantics identical whether traffic originates from SDK, scheduler fire, HTTP delivery completion path, or future workflow step expansion, preserving a single Jobs aggregate lifecycle and a single dashboard mental model for operators and developers alike.
