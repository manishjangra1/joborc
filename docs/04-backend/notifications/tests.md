# Notifications Service — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-NOTIFICATIONS-TESTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`api.md`](./api.md), [`../../01-engineering/11-testing-standards.md`](../../01-engineering/11-testing-standards.md), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md) |

---

## 1. Purpose

Test matrix for webhook signing, SSRF guards, delivery retries, email port fakes, tenancy, and contract tests.

---

## 2. Goals

Correct signatures; no SSRF; idempotent deliveries; secret not re-readable.

---

## 3. Scope

Unit/integration/contract/e2e smoke. Provider live sends not in PR CI.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| NT-R01 | Signer golden vectors |
| NT-R02 | SSRF blocklist tests |
| NT-R03 | Retry classification tests |
| NT-R04 | Tenancy on endpoint APIs |

---

## 5. Architecture

```mermaid
flowchart TB
  U[Signer unit] --> S[Signer]
  I[Delivery integration] --> HTTP[Mock customer server]
  I --> PG[(Postgres)]
```

---

## 6. Cases

| Layer | Case | Expect |
|-------|------|--------|
| Unit | HMAC matches documented vector | pass |
| Unit | Skew beyond tolerance rejected by verify helper | fail verify |
| Unit | Rotation accepts either secret | pass |
| Unit | SSRF: `169.254.169.254` rejected | `JOBORC-WEBHOOK-URL-INVALID` |
| Integration | 500 then 200 | retries then success |
| Integration | Duplicate event_id+endpoint | single successful delivery record outcome |
| Integration | 410 | endpoint disabled |
| Contract | Create returns secret; GET does not | |
| E2E | Billing spend_limit.hit → signed POST received | mock sink |

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| Mock HTTP sink in CI | Real ngrok | Deterministic |
| Email fakes | Live SES | No flaky provider |

---

## 8. Review Checklist

- [x] Golden signature vectors committed
- [x] SSRF cases mandatory
- [x] Secret once-only contract test
- [x] Tenancy isolation
- [x] Retry/DLQ behavior covered
- [x] No live email in PR CI

---

**End of JOBORC-P4-NOTIFICATIONS-TESTS**
