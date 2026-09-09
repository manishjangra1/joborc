# Billing Service — API

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-BILLING-API` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md), [`../../00-product/07-pricing-strategy.md`](../../00-product/07-pricing-strategy.md), [`../../03-database/07-billing-usage-schema.md`](../../03-database/07-billing-usage-schema.md) |
| **Standards** | `/v1` · OpenAPI 3.1 SoT · Problem+JSON · `Idempotency-Key` · `X-Request-Id` · cursor pagination |

---

## 1. Purpose

Normative HTTP and in-process port contracts for Jobinn Billing. Controllers map transport ↔ application commands only; **no commercial logic in controllers**.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| BA-G1 | Public catalog parity with Phase 0 packaging matrix |
| BA-G2 | Org-scoped billing reads/writes with RBAC |
| BA-G3 | Stable `JOBINN-*` errors for quota/spend |
| BA-G4 | Stripe webhook endpoint verified before parse |

---

## 3. Scope

### In scope
Public `/v1` billing & pricing routes; internal Stripe webhook; in-process `EntitlementPort` / `MeteringPort`.

### Out of scope
SDK method names (Phase 6); tax APIs; partner billing.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| BA-R01 | All public routes under `/v1` | P0 |
| BA-R02 | Errors `application/problem+json` with `JOBINN-*` | P0 |
| BA-R03 | List endpoints cursor-paginated | P0 |
| BA-R04 | Plan-change & spend-limit accept `Idempotency-Key` | P0 |
| BA-R05 | Every response `X-Request-Id` | P0 |
| BA-R06 | Stripe webhook verifies HMAC/signature before schema parse | P0 |
| BA-R07 | Tenancy: path `org_id` must match auth context | P0 |

---

## 5. Architecture

```mermaid
flowchart LR
  C[Client] --> GW[Gateway]
  GW --> CTRL[BillingController]
  CTRL --> UC[UseCases]
  WH[Stripe] --> GW2[Webhook route]
  GW2 --> VER[Verify signature]
  VER --> UC
  UC --> DOM[Domain]
```

---

## 6. Common conventions

| Concern | Rule |
|---------|------|
| Auth | Bearer session/JWT (dashboard); API key where scoped; Stripe signing secret for webhook |
| Content-Type | `application/json` request; Problem+JSON errors |
| Money | Integer **cents** + `currency` ISO-4217 |
| IDs | Opaque string ids (`sub_…`, `inv_…`, `plan_…`) |
| Pagination | `?cursor=&limit=` default limit 25 max 100 |
| Rate limits | Standard rate-limit headers (P1-09) |

---

## 7. Public endpoints

### 7.1 `GET /v1/pricing/catalog`

Public (optional auth). Returns Free/Pro/Team/Enterprise matrix with indicative included quotas and feature flags (Pricing §19–§20).

**200 response (sketch):**

```json
{
  "object": "pricing_catalog",
  "plans": [
    {
      "id": "plan_free_v1",
      "tier": "free",
      "display_name": "Free",
      "prices": [{ "interval": "month", "amount_cents": 0, "currency": "usd" }],
      "included": { "executions": 25000, "concurrency": 5, "retention_days": 3, "seats": 1 },
      "overage": null,
      "features": { "workflows": "limited", "schedules": "limited" }
    }
  ]
}
```

### 7.2 `GET /v1/organizations/{org_id}/billing/subscription`

AuthZ: org member+. Returns subscription, plan_version, period, entitlements snapshot, spend_limit.

### 7.3 `POST /v1/organizations/{org_id}/billing/plan-change`

AuthZ: org admin. Headers: `Idempotency-Key` required.

```json
{ "target_plan_id": "plan_pro_v1", "billing_interval": "month" }
```

**Effects:** subscription update, audit, outbox `subscription.changed`, entitlement cache bust. May create Stripe Checkout session when live charging enabled (feature flag).

### 7.4 `PUT /v1/organizations/{org_id}/billing/spend-limit`

```json
{ "amount_cents": 5000, "currency": "usd", "mode": "hard_stop" }
```

Modes: `hard_stop` | `alert_only` (Team+ alert path via notifications).

### 7.5 `GET /v1/organizations/{org_id}/billing/usage`

Query: `period_start`, `period_end` (defaults current period). Returns executions used, included, overage units, compute bucket summary, seats.

### 7.6 `POST /v1/organizations/{org_id}/billing/preview`

Body: proposed plan or simulated usage. Returns projected invoice lines without charge (Pricing mental model).

### 7.7 `GET /v1/organizations/{org_id}/billing/invoices`

Cursor list of invoice stubs (`draft` | `open` | `paid` | `void` | `uncollectible`).

### 7.8 `GET /v1/organizations/{org_id}/billing/invoices/{invoice_id}`

Detail + line items.

---

## 8. Webhook endpoint

### `POST /v1/internal/billing/stripe/webhooks`

- **No** customer API key auth.
- Verify Stripe-Signature (or provider equivalent) **before** JSON parse (P1-09 §12.6).
- Dedupe by Stripe `event.id` → 200 on replay.
- Map to `ApplyStripeWebhook` command.
- On invalid signature → `401` `JOBINN-BILLING-STRIPE-SIGNATURE-INVALID` (no body leak).

---

## 9. In-process ports (normative)

```text
EntitlementPort.authorize(input: {
  organization_id, project_id?, dimension, units
}) -> AuthorizeResult { allow: boolean, code?, overage?: boolean, remaining?: number }

MeteringPort.record(input: {
  dedupe_key, organization_id, project_id?, dimension, units, attributes
}) -> RecordResult { inserted: boolean }
```

Queue/worker call these ports; HTTP is not required on hot path (ADR-BILL-001).

---

## 10. Error mapping

| Condition | Code | HTTP |
|-----------|------|------|
| Free/hard-cap exhausted | `JOBINN-QUOTA-EXCEEDED` | 402 |
| Spend limit hit | `JOBINN-SPEND-LIMIT-HIT` | 402 |
| Feature not on plan | `JOBINN-FEATURE-DISABLED` | 403 |
| Idempotency body mismatch | `JOBINN-CONFLICT-IDEMPOTENCY` | 409 |
| Validation | `JOBINN-VALIDATION-*` | 400 |
| Cross-tenant org_id | `JOBINN-FORBIDDEN` | 403 |
| Platform rate limit | `JOBINN-RATE_LIMIT-*` | 429 |

---

## 11. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| 402 for commercial deny | Always 429 | **402** | Distinguish rate limit vs plan |
| Public catalog unauthenticated | Auth-only | **Public** | Pricing page parity PR-08 |
| Internal webhook path prefix | Public `/v1/webhooks/stripe` | Either OK; **internal** prefix preferred | Reduce accidental discovery; still TLS |

---

## 12. Review Checklist

- [x] OpenAPI 3.1 includes all routes above
- [x] Problem+JSON examples for 402 quota
- [x] Idempotency semantics for plan-change & spend-limit
- [x] Stripe verify-before-parse documented in security section of OpenAPI
- [x] Cursor pagination on invoice list
- [x] Tenancy checks on every org-scoped route
- [x] In-process ports documented for enqueue/worker owners
- [x] No controller business logic implied

---

**End of JOBINN-P4-BILLING-API**
