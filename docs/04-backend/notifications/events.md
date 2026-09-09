# Notifications Service — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-NOTIFICATIONS-EVENTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md), [`../../03-database/08-audit-events-schema.md`](../../03-database/08-audit-events-schema.md), [`../billing/events.md`](../billing/events.md) |

---

## 1. Purpose

Inbound events Notifications **consumes**, and outbound events it **emits** (delivery lifecycle / endpoint changes) via outbox.

---

## 2. Goals

Reliable consume of job + billing signals; emit management/audit fan-out; customers receive stable `event_type` strings on wire.

---

## 3. Scope

Consumer subscriptions + notifications-owned outbox types. Does not redefine billing/job schemas — references them.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| NE-R01 | Consume at-least-once; idempotent by source `event_id` + endpoint_id |
| NE-R02 | Outbound customer payload preserves `event_type` / `event_id` / `occurred_at` |
| NE-R03 | Endpoint mutations outbox + audit |

---

## 5. Architecture

```mermaid
flowchart LR
  SRC[jobinn.jobs.* / jobinn.billing.*] --> CONS[Notifications consumer]
  CONS --> DEL[Delivery records]
  CONS --> OUT[Customer HTTP]
  MGT[Endpoint CRUD] --> OB[outbox jobinn.notifications.*]
```

---

## 6. Consumed events (MVP)

| event_type | Action |
|------------|--------|
| `jobinn.jobs.job.failed.v1` | Webhook (filter) + optional email |
| `jobinn.jobs.attempt.failed.v1` | If distinct from job.failed — prefer one canonical |
| `jobinn.billing.spend_limit.approaching.v1` | Email + webhook |
| `jobinn.billing.spend_limit.hit.v1` | Email + webhook |
| `jobinn.billing.usage.threshold.v1` | Email + webhook |
| `jobinn.billing.invoice.finalized.v1` | Email + webhook |

**Decision:** Prefer a single job-failure canonical type from jobs context; notifications maps aliases if both exist during transition.

---

## 7. Emitted events

| event_type | When |
|------------|------|
| `jobinn.notifications.webhook_endpoint.created.v1` | Create |
| `jobinn.notifications.webhook_endpoint.updated.v1` | Patch/rotate |
| `jobinn.notifications.webhook_endpoint.deleted.v1` | Revoke |
| `jobinn.notifications.delivery.failed_permanently.v1` | DLQ | Ops / dashboard |
| `jobinn.notifications.email.sent.v1` | Optional ops | Low-volume; avoid PII |

---

## 8. Customer webhook body sketch

```json
{
  "event_id": "evt_…",
  "event_type": "jobinn.billing.spend_limit.hit.v1",
  "occurred_at": "2026-09-09T12:00:00.000Z",
  "organization_id": "org_…",
  "data": { "amount_cents": 5000, "spent_cents": 5000, "mode": "hard_stop" }
}
```

Headers: `Jobinn-Signature`, `Jobinn-Timestamp`, `Jobinn-Event-Id`, `Content-Type: application/json`.

---

## 9. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| Pass-through event_type to customer | Remap to friendlier names | **Pass-through** — one vocabulary |
| Delivery.failed_permanently event | Only metrics | **Emit** for dashboard badge |

---

## 10. Review Checklist

- [x] Consumed list agrees with billing/jobs event docs
- [x] Idempotency key = event_id + endpoint_id
- [x] Signing headers documented
- [x] Audit + outbox on endpoint lifecycle
- [x] No secret material in emitted payloads
- [x] Naming `jobinn.notifications.*.vN`

---

**End of JOBINN-P4-NOTIFICATIONS-EVENTS**
