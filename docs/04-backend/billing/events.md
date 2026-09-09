# Billing Service — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-BILLING-EVENTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md), [`../../03-database/08-audit-events-schema.md`](../../03-database/08-audit-events-schema.md), [`../../02-architecture/04-service-communication.md`](../../02-architecture/04-service-communication.md), [`../../00-product/07-pricing-strategy.md`](../../00-product/07-pricing-strategy.md) |

---

## 1. Purpose

Defines **integration/domain events** emitted by Billing via transactional outbox. Consumers: Notifications, Metrics (product usage signals), dashboard SSE/BFF, future SIEM. Naming follows `jobinn.billing.<entity>.<event>.vN`.

---

## 2. Goals

| ID | Goal |
|----|------|
| BE-G1 | At-least-once publish with consumer idempotency |
| BE-G2 | Same-TX outbox for subscription/spend mutations |
| BE-G3 | No raw secrets or PAN in payloads |

---

## 3. Scope

Outbox event types for billing; audit companion writes; inbound Stripe events (not outbox — webhook command).

Out of scope: Kafka topic topology (optional later behind port); customer webhook delivery (Notifications).

---

## 4. Requirements

| ID | Requirement | Cite |
|----|-------------|------|
| BE-R01 | `event_type` Phase 1 dotted naming | NC events |
| BE-R02 | Outbox insert same TX as state change | ST-R06; AE-R04 |
| BE-R03 | Payload includes `organization_id`, `event_id`, `occurred_at` | Correlation |
| BE-R04 | Consumers idempotent on `event_id` / outbox id | AE-R06 |
| BE-R05 | Commercial security actions also write `audit_logs` | AE-R01 |

---

## 5. Architecture

```mermaid
sequenceDiagram
  participant UC as ChangePlan
  participant PG as Postgres
  participant REL as OutboxRelay
  participant N as Notifications
  participant M as Metrics

  UC->>PG: UPDATE subscription
  UC->>PG: INSERT audit_logs
  UC->>PG: INSERT outbox_messages
  UC->>PG: COMMIT
  REL->>PG: claim outbox
  REL->>N: jobinn.billing.subscription.changed.v1
  REL->>M: optional usage mirror hooks
```

---

## 6. Event catalog

| event_type | Trigger | Key payload fields | Consumers |
|------------|---------|----------------------|-----------|
| `jobinn.billing.subscription.changed.v1` | Plan/status/interval change | `organization_id`, `from_plan_id`, `to_plan_id`, `plan_version`, `actor_id` | Notifications, cache bust peers, audit mirrors |
| `jobinn.billing.spend_limit.updated.v1` | Spend limit upsert | `amount_cents`, `mode` | Notifications, dashboard |
| `jobinn.billing.spend_limit.approaching.v1` | Watermark (e.g. 80%) | `percent`, `amount_cents`, `spent_cents` | Notifications |
| `jobinn.billing.spend_limit.hit.v1` | Cap reached | `mode`, `spent_cents` | Notifications; enqueue authorize reads SoR |
| `jobinn.billing.usage.threshold.v1` | Included usage watermark | `dimension`, `used`, `included`, `percent` | Notifications |
| `jobinn.billing.invoice.finalized.v1` | Invoice stub/live finalized | `invoice_id`, `period_start`, `period_end`, `total_cents` | Notifications, dashboard |
| `jobinn.billing.invoice.paid.v1` | Paid (Stripe sync) | `invoice_id`, `stripe_invoice_id` | Dashboard |
| `jobinn.billing.stripe.customer_linked.v1` | Customer id linked | `stripe_customer_id` | Audit/ops |
| `jobinn.billing.entitlements.invalidated.v1` | Explicit cache bust signal | `organization_id`, `reason` | Other API replicas |

### Envelope (normative sketch)

```json
{
  "event_id": "evt_…",
  "event_type": "jobinn.billing.subscription.changed.v1",
  "occurred_at": "2026-09-09T10:00:00.000Z",
  "organization_id": "org_…",
  "request_id": "req_…",
  "trace_id": "…",
  "data": {}
}
```

---

## 7. Inbound Stripe events (command mapping)

Not outbox types — handled by `ApplyStripeWebhook`:

| Stripe type (examples) | Effect |
|------------------------|--------|
| `customer.subscription.updated` | Mirror status/period |
| `customer.subscription.deleted` | Downgrade/cancel path |
| `invoice.paid` / `invoice.payment_failed` | Invoice stub status |
| `checkout.session.completed` | Link + activate |

Dedupe table keyed by Stripe `event.id` (P3-07 BU-NFR-04).

---

## 8. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Emit usage.threshold from billing worker | From metrics service | **Billing** | Commercial watermarks own spend semantics |
| Audit separate from outbox | Audit-as-outbox-only | **Both** (P3-08 ADR-AE-002) | Compliance SoR ≠ fan-out |
| MVP retain outbox short window | Forever event store | **Short retain** | AE-001 MVP |

---

## 9. Review Checklist

- [x] All event types use `jobinn.billing.*.vN`
- [x] Outbox same-TX called out for each mutating command
- [x] Notifications owns delivery of customer-facing alerts
- [x] No PAN / webhook secrets in payloads
- [x] Stripe inbound dedupe documented
- [x] AsyncAPI or schema registry stub listed for Phase 9 contracts
- [x] `spend_limit.hit` consumer guidance: authorize reads Postgres/cache, event is notification

---

**End of JOBINN-P4-BILLING-EVENTS**
