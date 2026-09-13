# Billing Service — Repositories

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-BILLING-REPOS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer |
| **Depends on** | [`README.md`](./README.md), [`../../03-database/07-billing-usage-schema.md`](../../03-database/07-billing-usage-schema.md), [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md), [`../../03-database/08-audit-events-schema.md`](../../03-database/08-audit-events-schema.md), [`../../01-engineering/04-architecture-rules.md`](../../01-engineering/04-architecture-rules.md) |

---

## 1. Purpose

Defines **persistence ports** for Billing over Phase 3 schemas. Adapters implement SQL; domain depends on ports only (AR-R01 / ST-R05 pattern).

---

## 2. Goals

| ID | Goal |
|----|------|
| BR-G1 | One writer path per aggregate |
| BR-G2 | Idempotent usage inserts |
| BR-G3 | Tenant isolation on every query |

---

## 3. Scope

Ports + key methods + transactional boundaries. DDL remains P3-07/P3-06.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| BR-R01 | No Stripe/Redis types leak into domain ports |
| BR-R02 | Usage write: dedupe + counter + record in one TX when sync path |
| BR-R03 | Subscription mutations: state + audit + outbox same TX |
| BR-R04 | All reads filter `organization_id` for tenant data |

---

## 5. Architecture

```mermaid
flowchart TB
  DOM[Domain / Use-cases] --> PLAN[PlanRepository]
  DOM --> SUB[SubscriptionRepository]
  DOM --> USAGE[UsageRepository]
  DOM --> INV[InvoiceRepository]
  DOM --> DEDUPE[StripeEventDedupeRepository]
  DOM --> OUT[OutboxPort]
  DOM --> AUD[AuditPort]
  PLAN & SUB & USAGE & INV & DEDUPE & OUT & AUD --> PG[(Postgres)]
  DOM --> CACHE[EntitlementCachePort]
  CACHE --> RD[(Redis)]
```

---

## 6. Port catalog

### 6.1 `PlanRepository`

| Method | Semantics |
|--------|-----------|
| `getById(plan_id)` | Active plan version |
| `listCatalog(filter)` | Public matrix rows |
| `getIncludedQuotas(plan_version)` | Quota rows |
| `getOverageRates(plan_version)` | Null/empty for Free |
| `getFeatures(plan_version)` | Feature gates |

### 6.2 `SubscriptionRepository`

| Method | Semantics |
|--------|-----------|
| `getByOrg(org_id)` | Current subscription |
| `upsert(subscription)` | Create/update with optimistic version |
| `setPlanVersion(org_id, plan_version, meta)` | Grandfather-aware change |
| `setStripeIds(org_id, customer_id, sub_id?)` | Link only |
| `getSpendLimit(org_id)` / `upsertSpendLimit(...)` | Spend guard |

### 6.3 `UsageRepository`

| Method | Semantics |
|--------|-----------|
| `tryInsertDedupe(dedupe_key, attrs)` | Returns inserted bool |
| `incrementCounter(org_id, period, dimension, units)` | P3-06 upsert |
| `appendRecord(record)` | P3-07 ledger |
| `getCounter(org_id, period, dimension)` | Authorize remaining |
| `listRollups(org_id, period)` | Invoice / usage API |
| `recordUsageAtomic(...)` | Preferred: dedupe+counter+record one TX |

### 6.4 `InvoiceRepository`

| Method | Semantics |
|--------|-----------|
| `createStub(invoice)` | Draft from rollups |
| `addLineItems(invoice_id, items)` | |
| `updateStatus(invoice_id, status)` | State machine |
| `get(org_id, invoice_id)` | Tenant-scoped |
| `list(org_id, cursor)` | |

### 6.5 `StripeEventDedupeRepository`

| Method | Semantics |
|--------|-----------|
| `tryClaim(event_id)` | Insert-only; conflict ⇒ duplicate |

### 6.6 `EntitlementCachePort`

| Method | Semantics |
|--------|-----------|
| `get(org_id)` / `set(org_id, snapshot, ttl)` / `invalidate(org_id)` | Redis adapter |

### 6.7 Shared ports

`OutboxPort.insert(...)`, `AuditPort.append(...)` — same TX helpers used by billing use-cases.

---

## 7. Transactional recipes

### Recipe A — ChangePlan

```text
BEGIN
  lock subscription row
  update subscription
  AuditPort.append(plan_change)
  OutboxPort.insert(subscription.changed)
  COMMIT
EntitlementCache.invalidate(org)
```

### Recipe B — RecordUsage (sync)

```text
BEGIN
  if not tryInsertDedupe: COMMIT no-op
  incrementCounter
  appendRecord
  COMMIT
```

### Recipe C — ApplyStripeEvent

```text
BEGIN
  if not tryClaim(event_id): COMMIT ack duplicate
  apply mirror mutations
  optional outbox invoice.paid
  COMMIT
```

---

## 8. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Dual-write counters + ledger | Ledger-only / counter-only | **Dual** | ADR-BU-001 |
| Optimistic version on subscription | Pessimistic always | **Optimistic + row lock on change** | Balance |
| Cache not SoR | Redis entitlements SoR | **Postgres SoR** | P2-12 |

---

## 9. Review Checklist

- [x] Ports cover all P3-07 aggregates used by MVP
- [x] Usage atomic recipe matches idempotent metering
- [x] Tenancy on get/list invoice & subscription
- [x] Outbox + audit in ChangePlan recipe
- [x] Stripe dedupe port exists
- [x] No SQL in domain package
- [x] EntitlementCache invalidation after commercial mutations

---

**End of JOBORC-P4-BILLING-REPOS**
