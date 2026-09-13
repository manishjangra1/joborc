# Billing Service — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-BILLING-TESTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer |
| **Depends on** | [`README.md`](./README.md), [`api.md`](./api.md), [`events.md`](./events.md), [`../../01-engineering/11-testing-standards.md`](../../01-engineering/11-testing-standards.md), [`../../00-product/07-pricing-strategy.md`](../../00-product/07-pricing-strategy.md) |

---

## 1. Purpose

Test matrix for Billing: domain units, repository integration, OpenAPI/AsyncAPI contracts, critical e2e with enqueue quota behavior. Aligns Phase 1 testing pyramid and Phase 0 pricing scenarios (§ testing in pricing doc).

---

## 2. Goals

| ID | Goal |
|----|------|
| BT-G1 | Free hard-cap never silently charges or allows overage |
| BT-G2 | Dedupe prevents double-bill under retry |
| BT-G3 | Tenancy isolation on all billing reads |
| BT-G4 | Stripe signature failures never apply |

---

## 3. Scope

Unit / integration / contract / e2e for billing package. Load/chaos Phase 10.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| BT-R01 | Domain authorize matrix covered by pure unit tests |
| BT-R02 | Usage atomic write integration with Postgres |
| BT-R03 | OpenAPI contract suite for `/v1` billing routes |
| BT-R04 | Cross-tenant access returns 403 |
| BT-R05 | Deterministic clocks for period close tests |

---

## 5. Architecture (test seams)

```mermaid
flowchart TB
  U[Domain unit tests] --> DOM[domain-billing]
  I[Integration] --> PG[(Testcontainers Postgres)]
  I --> RD[(Redis test)]
  C[Contract] --> OAS[OpenAPI]
  E2E[E2E] --> API[API] --> ENQ[Enqueue]
```

---

## 6. Unit tests (domain)

| Case | Expect |
|------|--------|
| Free remaining &gt; 0 | allow |
| Free remaining = 0 | deny `JOBORC-QUOTA-EXCEEDED` |
| Pro within included | allow overage=false |
| Pro past included overage-on | allow overage=true |
| Pro spend hard_stop hit | deny `JOBORC-SPEND-LIMIT-HIT` |
| Feature workflows disabled | deny `JOBORC-FEATURE-DISABLED` |
| Execution definition: only RUNNING counts | helper pure function |
| Workflow 3 steps × 2 attempts | 6 executions (Pricing scenario) |
| Seat limit Team full | `JOBORC` seat exceeded code |
| Grandfather plan_version pin | change respects pin rules |

---

## 7. Integration tests

| Case | Expect |
|------|--------|
| `recordUsageAtomic` twice same dedupe | second inserted=false; counter +1 once |
| ChangePlan TX | subscription + audit + outbox row |
| Cache invalidate after plan change | next authorize loads fresh |
| Stripe dedupe | second event id no-op 200 path |
| Invoice stub from rollups | line items match formula sketch |
| Fail closed Free when counter read errors | deny |

---

## 8. Contract tests

| Case | Expect |
|------|--------|
| Catalog schema | matches OpenAPI |
| Plan-change without Idempotency-Key | 400 validation |
| Plan-change replay same key/body | same result |
| Plan-change same key different body | 409 `JOBORC-CONFLICT-IDEMPOTENCY` |
| Quota deny Problem+JSON | 402 + code |
| Webhook invalid signature | 401 |

---

## 9. E2E critical paths

| Path | Steps |
|------|-------|
| Free at limit | Seed Free org at cap → enqueue → 402 → upgrade plan → enqueue 201 |
| Pro overage | Seed near cap → enqueue → 201 → usage shows overage |
| Spend cap | Set spend 0 overage → deny after included |
| Stripe link | Signed webhook fixture → customer linked → GET subscription shows id |

---

## 10. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Stripe tests with signed fixtures | Live Stripe in CI | **Fixtures + recorded payloads** | Deterministic; no network flakiness |
| E2E quota via real enqueue | Billing-only e2e | **Include enqueue** | Protects north-star DX |

---

## 11. Review Checklist

- [x] Free hard-cap unit + e2e present
- [x] Dedupe integration present
- [x] Tenancy tests mandatory on org routes
- [x] OpenAPI contract in CI
- [x] Stripe signature negative test
- [x] Deterministic time for period boundaries
- [x] No known-flaky Stripe network calls in PR CI
- [x] Pricing doc scenarios mapped (§ Pricing testing table)

---

**End of JOBORC-P4-BILLING-TESTS**
