# Billing Service — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-BILLING` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer (Commercial / Entitlements) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../00-product/07-pricing-strategy.md`](../../00-product/07-pricing-strategy.md), [`../../00-product/06-business-model.md`](../../00-product/06-business-model.md), [`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md), [`../../01-engineering/11-testing-standards.md`](../../01-engineering/11-testing-standards.md), [`../../02-architecture/02-control-plane.md`](../../02-architecture/02-control-plane.md), [`../../02-architecture/04-service-communication.md`](../../02-architecture/04-service-communication.md), [`../../02-architecture/13-metrics-monitoring.md`](../../02-architecture/13-metrics-monitoring.md), [`../../03-database/07-billing-usage-schema.md`](../../03-database/07-billing-usage-schema.md), [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md), [`../../03-database/08-audit-events-schema.md`](../../03-database/08-audit-events-schema.md) |
| **Blocks** | Quota middleware on enqueue; dashboard billing UI; Stripe live charge path; Phase 6 SDK billing helpers |
| **Companions** | [`api.md`](./api.md) · [`events.md`](./events.md) · [`repositories.md`](./repositories.md) · [`tests.md`](./tests.md) |
| **Quality bar** | Stripe-like clarity · Phase 0 pricing parity · idempotent metering · thin controllers |

---

## 1. Purpose

This document is the **engineering specification for JobOrc’s Billing service** (commercial + entitlements + metering application layer). It translates Phase 0 pricing philosophy and Phase 3 billing/usage schema into implementable responsibilities, ports, workers, APIs, events, retries, metrics, logs, security, and an ordered build plan.

JobOrc’s north-star DX remains:

```text
await jobs.enqueue(...)
```

Billing must **never** make that call mysterious. Free orgs must fail closed with a clear `JOBORC-*` quota error (Phase 1 error standards). Pro/Team orgs must see predictable allowances, optional overage, and configurable spend limits (Phase 0 PR-03 / PR-04). Controllers remain transport-only; **domain and application use-cases own all commercial rules**.

**Documentation only** — no application code in this phase.

### Companion file pattern

| File | Owns |
|------|------|
| `README.md` (this) | Responsibilities, architecture, decisions, workers, security, implementation order |
| `api.md` | HTTP routes, request/response shapes, Problem+JSON codes |
| `events.md` | Outbox / AsyncAPI event contracts |
| `repositories.md` | Persistence ports and query semantics over P3-07 tables |
| `tests.md` | Unit / integration / contract / e2e matrix |

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| BILL-G1 | Entitlements authorize enqueue within latency budget | Cached authorize p99 within control-plane budget; Free hard-cap correct |
| BILL-G2 | Metering matches Phase 0 execution definition | Attempt entering RUNNING → one billable execution; retries separate |
| BILL-G3 | Idempotent usage under at-least-once workers | Duplicate `dedupe_key` never double-bills |
| BILL-G4 | Plan catalog parity with public pricing page | Catalog API == Phase 0 packaging matrix |
| BILL-G5 | Stripe ids stored; PAN never stored | PCI out of scope; webhook dedupe by `event_id` |
| BILL-G6 | Invoice stubs reconstructible from usage | Period close produces line items from rollups |
| BILL-G7 | Audit of commercial mutations | Plan change / spend limit / Stripe link → `audit_logs` (P3-08) |
| BILL-G8 | Metering COGS stays cheap | Aligns Phase 0 pricing P7 (&lt; 2% revenue target) |

### 2.1 Non-goals

- Tax/VAT engine configuration (Stripe Tax later).
- Partner marketplace billing.
- Customer APM / warehouse revenue recognition.
- Full live Stripe charging as MVP day-1 blocker — **schema + entitlements + metering ship first**; live charge may be beta-gated (P3-07 ADR-BU-003).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Plan catalog | Free / Pro / Team / Enterprise templates + versioning |
| Subscriptions | Org → plan version + period + grandfather pin |
| Entitlements | Quotas, feature gates, concurrency, retention tier, seats |
| Metering | `usage_counters` (P3-06) + `usage_records` ledger (P3-07) |
| Quota authorize | Sync hard-cap for Free; Pro/Team overage + spend limits |
| Stripe adapter | Customer/subscription ids, inbound webhook verify + apply |
| Invoices | Stub generation from rollups; mirror Stripe when live |
| Spend limits | Configurable; `spend_limit.hit` side effects |
| Audit | Commercial mutations per P3-08 AE-R01 |
| Ops metrics | Billing-service RED/USE via OTel (not product billing facts) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Physical DDL | [`../../03-database/07-billing-usage-schema.md`](../../03-database/07-billing-usage-schema.md) |
| Ops PromQL catalog | P2-13 / Phase 8 |
| Email/webhook delivery | [`../notifications/`](../notifications/) |
| Product analytics SJC/TTFV | Phase 0 `14-success-metrics` + metrics service product path |
| Seat SSO IdP pricing UI experiments | Product Growth |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| BILL-R01 | Plan templates Free/Pro/Team/Enterprise versioned in Postgres | P0 | Pricing §19; P3-07 BU-R01 |
| BILL-R02 | Subscription binds `organization_id` → `plan_version` + billing period | P0 | BU-R02 |
| BILL-R03 | Entitlement view exposes quotas + feature flags for authorize | P0 | PR-08; BU-R03 |
| BILL-R04 | Billable execution = attempt entered RUNNING (retries separate) | P0 | Pricing §5.2; BU-R10 |
| BILL-R05 | Free forbids overage; enqueue denied at hard cap | P0 | PR-03; BU-R05 |
| BILL-R06 | Pro/Team default overage-on with configurable spend limits | P0 | PR-04; BU-R06 |
| BILL-R07 | Usage writes idempotent via `dedupe_key` | P0 | BU-R04; BU-G3 |
| BILL-R08 | Dual-write pattern: live counters + billing ledger | P0 | ADR-BU-001 |
| BILL-R09 | Store Stripe customer/subscription ids; never card PAN | P0 | BU-R07 |
| BILL-R10 | Stripe inbound webhooks verified before parse; dedupe `event_id` | P0 | P1-09 §12.6; BU-NFR-04 |
| BILL-R11 | Invoice stubs with status machine; line items from rollups | P1 | BU-R08 |
| BILL-R12 | Grandfather pin via `plan_version` on subscription | P1 | Pricing grandfathering; BU-R09 |
| BILL-R13 | Workflow step attempts meter as executions when workflows enabled | P1 | PR-07; BU-R11 |
| BILL-R14 | Commercial mutations append audit rows | P0 | P3-08 AE-R01 |
| BILL-R15 | Public REST under `/v1`; Problem+JSON + `JOBORC-*` | P0 | P1-09; P1-06 |
| BILL-R16 | Mutations accept `Idempotency-Key` where create/apply | P0 | FR-API-04 |
| BILL-R17 | Seat metering only Team+ | P0 | PR-05 |
| BILL-R18 | Compute metering MVP uses duration buckets, not full GB-seconds | P1 | Pricing §18.1 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| BILL-NFR-01 | Entitlement authorize (cached hit) | ≤ few ms local; fail closed Free on cache miss if SoR down | BU-NFR-01 |
| BILL-NFR-02 | Free hard-cap counter path | Sync with enqueue authorize | BU-NFR-02 |
| BILL-NFR-03 | Pro ledger append | Async OK with reconcile; counters sync for spend guard | BU-NFR-02 |
| BILL-NFR-04 | Usage retention | ≥ 13 months usage; invoices 7+ years stub policy | BU-NFR-03 |
| BILL-NFR-05 | Controllers thin | Zero commercial logic in HTTP adapters | P1 Clean Architecture |
| BILL-NFR-06 | Trace propagation | W3C `traceparent`; `X-Request-Id` | P1-09 |
| BILL-NFR-07 | Cardinality | No `job_id` on Prom labels for billing ops metrics | P2-13 MM-R06 |

---

## 5. Architecture

### 5.1 Service placement

Billing is a **control-plane** package (modular monorepo). It may deploy co-located with the API process for MVP or as a separate deployable behind the same gateway. Hot-path **authorize** is an in-process port called from queue/enqueue use-cases — not a remote hop on every enqueue if co-located.

```mermaid
flowchart TB
  subgraph Clients["Clients"]
    SDK[SDK / CLI]
    DASH[Dashboard]
    STRIPE[Stripe webhooks]
  end

  subgraph Edge["Edge"]
    GW[API Gateway /v1]
  end

  subgraph Billing["Billing application"]
    API[HTTP adapters — thin]
    UC[Use-cases]
    DOM[Domain: Plan, Subscription, Entitlement, Meter]
    ENT[EntitlementCache]
    METER[MeteringWriter]
    CLOSE[PeriodCloser]
    WH[StripeWebhookHandler]
  end

  subgraph Ports["Ports"]
    PLANR[PlanRepository]
    SUBR[SubscriptionRepository]
    USAGER[UsageRepository]
    INVR[InvoiceRepository]
    OUTBOX[OutboxPublisher]
    AUDIT[AuditWriter]
    CACHE[Cache / Redis]
    STRIPEP[StripePort]
  end

  subgraph Stores["Stores"]
    PG[(Postgres P3-07 / P3-06)]
    RD[(Redis)]
    STR[(Stripe)]
  end

  SDK & DASH --> GW --> API --> UC --> DOM
  STRIPE --> GW --> WH --> UC
  UC --> ENT & METER & CLOSE
  DOM --> PLANR & SUBR & USAGER & INVR
  UC --> OUTBOX & AUDIT & STRIPEP
  ENT --> CACHE
  PLANR & SUBR & USAGER & INVR & OUTBOX & AUDIT --> PG
  CACHE --> RD
  STRIPEP --> STR
```

### 5.2 Metering plane vs commercial plane

Aligns Phase 0 pricing architecture (§5) and P3-07:

| Plane | Responsibility | SoR |
|-------|----------------|-----|
| Product usage emitters | Attempt start, duration bucket, seats change | Job / org contexts emit; billing consumes |
| Metering | Dedupe, counters, records, rollups | Postgres |
| Commercial | Plans, subscriptions, entitlements, invoices, Stripe | Postgres + Stripe mirror |

### 5.3 Authorize on enqueue (sequence)

```mermaid
sequenceDiagram
  participant SDK
  participant Enqueue as EnqueueUseCase
  participant AuthZ as EntitlementAuthorize
  participant Cache as EntitlementCache
  participant PG as Postgres
  participant Meter as MeteringWriter

  SDK->>Enqueue: enqueue job
  Enqueue->>AuthZ: authorize(org, project, dimension=execution)
  AuthZ->>Cache: get entitlements
  alt cache miss
    Cache->>PG: load subscription + quotas
    PG-->>Cache: EntitlementSnapshot
  end
  AuthZ->>AuthZ: check remaining / overage / spend
  alt Free hard cap exceeded
    AuthZ-->>Enqueue: deny JOBORC-QUOTA-EXCEEDED
    Enqueue-->>SDK: 429/402 Problem+JSON
  else allowed
    AuthZ-->>Enqueue: allow (+ overage flag)
    Enqueue->>PG: persist job + outbox
    Note over Meter: Metering on RUNNING, not enqueue
    Enqueue-->>SDK: 201 job
  end
```

**Decision:** Meter **executions at attempt RUNNING**, not at enqueue (Pricing §5.2). Authorize at enqueue against remaining allowance / hard cap so Free cannot flood the queue.

### 5.4 Usage record path (attempt start)

```mermaid
sequenceDiagram
  participant WRK as WorkerRuntime
  participant Meter as MeteringWriter
  participant PG as Postgres

  WRK->>Meter: recordExecution(attempt_id, org_id, dedupe_key)
  Meter->>PG: BEGIN
  Meter->>PG: INSERT usage_record_dedupe ON CONFLICT DO NOTHING
  alt inserted
    Meter->>PG: UPSERT usage_counters
    Meter->>PG: INSERT usage_records
    Meter->>PG: COMMIT
  else conflict
    Meter->>PG: ROLLBACK / no-op
  end
```

---

## 6. Folder Structure (illustrative)

Aligned with Phase 1 folder structures; names illustrative until monorepo freeze:

```text
packages/
  domain-billing/           # Plan, Subscription, Entitlement, UsageRecord — no I/O
  app-billing/              # Use-cases: Authorize, Meter, ClosePeriod, ApplyStripeEvent
  infra-billing-pg/         # Repositories over P3-07 / P3-06
  infra-billing-stripe/     # StripePort adapter
  infra-billing-redis/      # EntitlementCache
apps/
  api/src/.../billing/      # Thin HTTP controllers / OpenAPI handlers
workers/
  billing-period-closer/    # Cron: rollups → invoice stubs
  billing-reconciler/       # Counter vs ledger reconcile
```

**Rule:** Domain never imports Stripe SDK, Redis, or SQL. Controllers never contain overage math.

---

## 7. Domain Model

### 7.1 Aggregates / entities

| Concept | Description |
|---------|-------------|
| `Plan` | Versioned catalog entry (Free/Pro/Team/Enterprise template) |
| `PlanPrice` | Interval price book row |
| `PlanIncludedQuota` | Included executions, concurrency, retention days, seats, schedules |
| `PlanOverageRate` | Per-dimension overage rates (null/forbidden on Free) |
| `PlanFeature` | Feature gates (workflows, priority queues, audit export, …) |
| `Subscription` | Org commercial state: plan_version, period, status, grandfather pin |
| `SpendLimit` | Soft/hard spend cap for overage |
| `EntitlementSnapshot` | Derived, cacheable authorize view |
| `UsageCounter` | Live quota counters (P3-06) |
| `UsageRecord` | Immutable-ish ledger line (P3-07) |
| `Invoice` / `InvoiceLineItem` | Stub invoice aggregate |
| `StripeLink` | `stripe_customer_id`, `stripe_subscription_id` on billing profile |

### 7.2 Execution definition (binding)

From Phase 0 Pricing §5.2:

> One billable execution = one successful or failed **attempt** of a job or workflow step that entered a **running** state (including retries as separate attempts), excluding pure debounce/cancel-before-run.

Workflows: each step attempt meters as an execution; no separate parent “workflow run” fee in MVP (PR-07).

### 7.3 Formula sketches (Pricing §18.2)

```text
billable_executions = count(attempts where state entered RUNNING)
compute_units_mvp   = sum(bucket_weight(attempt.duration))
overage_exec        = max(0, billable_executions - included) * rate_exec
subscription_total  = base + seats*seat_price + addons + overages
```

### 7.4 Indicative plan anchors (not final public prices)

Cite Pricing §19 — structure durable; dollars indicative:

| Plan | Indicative | Included exec (propose) | Overage | Seats |
|------|------------|-------------------------|---------|-------|
| Free | $0 | 25,000 / mo | **None** hard cap | 1 |
| Pro | ~$49 / mo | 500,000 / mo | published rate | 1–3 |
| Team | ~$299 / mo | 3,000,000 / mo | published rate | 5 + add-on |
| Enterprise | custom | commit | negotiated | contract |

---

## 8. Responsibilities

| Responsibility | Owner in Billing | Not owner |
|----------------|------------------|-----------|
| Catalog CRUD (internal/admin) | Billing | Product marketing CMS |
| Subscription create/change | Billing | Auth identity |
| Entitlement authorize API (port) | Billing | Queue domain (calls port) |
| Usage meter writes | Billing MeteringWriter | Worker (emits intent only) |
| Period close / invoice stub | Billing closer worker | Finance warehouse |
| Stripe webhook apply | Billing | Notifications (may alert after) |
| Customer email “you hit 80%” | Emits event → Notifications | Billing does not send SMTP |
| Audit commercial change | Billing writes audit via port | Audit schema ownership P3-08 |

---

## 9. Commands (application use-cases)

| Command | Input | Outcome |
|---------|-------|---------|
| `GetCatalog` | optional locale | Public plan matrix |
| `GetSubscription` | org_id | Current sub + entitlements |
| `ChangePlan` | org_id, target_plan_version, Idempotency-Key | Sub updated; audit; outbox; cache bust |
| `SetSpendLimit` | org_id, amount_cents, mode | SpendLimit upsert; audit |
| `AuthorizeUsage` | org_id, project_id, dimension, units | Allow / Deny with code |
| `RecordUsage` | dedupe_key, dimension, units, attrs | Counter + record or no-op |
| `PreviewInvoice` | org_id, period | Preview lines without charging |
| `CloseBillingPeriod` | period_id | Rollups → invoice stub |
| `ApplyStripeWebhook` | raw body + signature | Verified apply; dedupe |
| `LinkStripeCustomer` | org_id, stripe_customer_id | Billing profile update |
| `InvalidateEntitlementCache` | org_id | Cache bust |

Controllers map HTTP → these commands only.

---

## 10. Entitlement authorize semantics

### 10.1 Decision matrix

| Plan | At included exhaustion | Spend limit hit |
|------|------------------------|-----------------|
| Free | Deny `JOBORC-QUOTA-EXCEEDED` | N/A |
| Pro/Team overage-on | Allow; mark overage | Deny or pause overage per config (`spend_limit.hit`) |
| Pro/Team hard-cap toggle | Deny like Free | — |
| Enterprise | Commit burndown rules | Contractual |

### 10.2 `EntitlementSnapshot` fields (cacheable)

| Field | Source | Used by |
|-------|--------|---------|
| `plan_tier` / `plan_version` | Subscription | Deny messaging; metrics label (tier only) |
| `included_executions` | PlanIncludedQuota | Remaining math |
| `overage_enabled` | Plan + customer toggle | Allow path |
| `overage_rate_exec_micros` | PlanOverageRate | Preview / spend projection |
| `spend_limit_cents` / `spend_mode` | SpendLimit | Hard stop vs alert |
| `max_concurrency` | PlanIncludedQuota | Concurrency gate |
| `retention_days` | PlanIncludedQuota | Informs storage retention config |
| `seats_included` / `seats_used` | Plan + org members | Team+ seat gate |
| `features` map | PlanFeature | `JOBORC-FEATURE-DISABLED` |
| `period_start` / `period_end` | Subscription | Counter keying |
| `grandfather_pin` | Subscription | Plan-change rules |

Snapshots are **derived**, not a separate SoR table (optional materialized view allowed). Always rebuildable from P3-07 rows.

### 10.3 Cache

| Aspect | Policy |
|--------|--------|
| Key | `entitlements:org:{org_id}` |
| TTL | Short (e.g. 30–60s) + explicit bust on plan/spend change |
| Stampede | Singleflight load |
| Failure | Free: **fail closed**. Paid: fail closed on unknown remaining if counters unavailable for hard-cap mode; overage-on may degrade with alert |

### 10.4 Concurrency & feature gates

Authorize also enforces max in-flight concurrency and feature flags (schedules, workflows) per packaging matrix (Pricing §20). Concurrency may use Redis live counters (ephemeral) with Postgres entitlement as the **configured max** — Redis is not long-term quota SoR (P2-12 ownership matrix).

### 10.5 Period close & invoice stubs

```mermaid
flowchart LR
  CTR[usage_counters] --> ROLL[usage_rollups]
  REC[usage_records] --> ROLL
  ROLL --> CLOSE[CloseBillingPeriod]
  CLOSE --> INV[invoices + line_items]
  INV --> STRIPE[Stripe invoice create — feature-flagged]
  CLOSE --> EVT[invoice.finalized outbox]
```

**Algorithm (normative sketch):**

1. Select orgs with `period_end <= now` and subscription `active|past_due`.
2. Ensure rollups for period are complete (compactor lag check).
3. Compute line items: base subscription + seat add-ons + execution overage + compute bucket overage + retention add-on (Pricing §18.2).
4. Insert `invoices` stub `draft` → `open` / `finalized`; emit `joborc.billing.invoice.finalized.v1`.
5. If live Stripe enabled: create Stripe invoice/items idempotently keyed by `invoice_id`; mirror status via webhooks.
6. Advance subscription period markers; reset or rotate counter period keys.

Free orgs still get **usage summaries** but no chargeable invoice (or $0 stub for UX consistency — **decision:** emit $0 finalized stub optional; dashboard may show “No invoice on Free”).

---


## 11. Workers

| Worker | Trigger | Work | Idempotency |
|--------|---------|------|-------------|
| `billing-period-closer` | Cron (hourly/daily) | Aggregate rollups → invoice stubs | Period id + version |
| `billing-reconciler` | Cron | Counter vs ledger drift report/fix | Dedupe report keys |
| `billing-spend-watcher` | Counter thresholds | Emit `spend_limit.approaching` / `.hit` | Threshold watermark |
| `stripe-webhook-retry` | Failed apply DLQ | Re-apply after fix | Stripe `event_id` |

Workers use the same domain commands; no SQL in worker entrypoints beyond adapters.

### 11.1 Retry

| Failure | Policy |
|---------|--------|
| Transient PG/Redis | Exponential backoff + jitter; classify InfrastructureError retryable (P1-06) |
| Stripe 5xx | Retry with `Retry-After` |
| Stripe signature invalid | **Non-retryable**; alert |
| Domain invariant (Free overage rate present) | Non-retryable; page on-call |
| Period close partial | Resume from last successful org cursor |

---

## 12. Metrics (ops)

Billing **ops** metrics follow P2-13 RED/USE — distinct from product usage facts in Postgres:

| Metric | Type | Labels (bounded) |
|--------|------|------------------|
| `billing_authorize_total` | counter | `result=allow\|deny`, `plan_tier` |
| `billing_authorize_duration_ms` | histogram | `cache=hit\|miss` |
| `billing_usage_write_total` | counter | `result=inserted\|duplicate\|error` |
| `billing_stripe_webhook_total` | counter | `type_family`, `result` |
| `billing_period_close_lag_seconds` | gauge | — |
| `billing_entitlement_cache_hit_ratio` | gauge | — |

**Forbidden labels:** `job_id`, `organization_id` (high cardinality), raw Stripe event ids as Prom labels.

Product-facing usage charts read Postgres rollups via Metrics service / dashboard BFF — not Prometheus (P3-06 ADR-ML-001).

---

## 13. Logs

Structured JSON per Phase 1 logging standards. Include `request_id`, `trace_id`, `organization_id`, `subscription_id` when present. **Never** log Stripe webhook raw bodies with secrets, card data, or full entitlement dumps at info level. Metering duplicates log at debug only.

Audit commercial changes in `audit_logs` (P3-08), not only application logs.

---

## 14. Security

| Control | Requirement |
|---------|-------------|
| AuthN | Session/JWT for dashboard; API keys for programmatic catalog/subscription read where scoped; Stripe webhook signature verify **before** JSON parse (P1-09 §12.6) |
| AuthZ | Org admin for plan change / spend limit; member read for usage summary |
| Tenancy | Every query scoped by `organization_id` |
| PCI | No PAN/CVV storage; Stripe Elements / Checkout only |
| Secrets | Stripe webhook secret in Secrets Manager / IRSA pattern (P2-14) |
| Idempotency | `Idempotency-Key` on plan change & spend limit set |
| Errors | Problem+JSON; no SQL/driver leakage (P1-06) |

---

## 15. Performance

| Path | Budget guidance |
|------|-----------------|
| Authorize cache hit | Must not dominate enqueue p99 (NFR-01) |
| Usage write | One TX; conflict no-op cheap |
| Period close | Batched by org; off peak; throttle vs enqueue |
| Catalog GET | Cacheable at edge CDN for public catalog |

---

## 16. APIs (summary)

Full contract: [`api.md`](./api.md). Normative standards: P1-09 (`/v1`, cursor pagination, `X-Request-Id`, rate-limit headers, OpenAPI SoT).

| Method | Path | Notes |
|--------|------|-------|
| GET | `/v1/pricing/catalog` | Public plan matrix |
| GET | `/v1/organizations/{org_id}/billing/subscription` | Current sub + entitlements |
| POST | `/v1/organizations/{org_id}/billing/plan-change` | Idempotent |
| PUT | `/v1/organizations/{org_id}/billing/spend-limit` | Idempotent |
| GET | `/v1/organizations/{org_id}/billing/usage` | Period usage summary |
| POST | `/v1/organizations/{org_id}/billing/preview` | Upgrade/overage preview |
| GET | `/v1/organizations/{org_id}/billing/invoices` | Cursor list |
| GET | `/v1/organizations/{org_id}/billing/invoices/{invoice_id}` | Detail |
| POST | `/v1/internal/billing/stripe/webhooks` | Inbound Stripe (signature) |

Internal port (in-process): `EntitlementPort.authorize(...)`, `MeteringPort.record(...)`.

---

## 17. Events (summary)

Full contract: [`events.md`](./events.md). Naming: `joborc.billing.<entity>.<event>.vN` (Phase 1 naming conventions).

| Event | When |
|-------|------|
| `joborc.billing.subscription.changed.v1` | Plan/status change |
| `joborc.billing.spend_limit.updated.v1` | Spend limit change |
| `joborc.billing.spend_limit.approaching.v1` | Threshold (e.g. 80%) |
| `joborc.billing.spend_limit.hit.v1` | Cap reached |
| `joborc.billing.usage.threshold.v1` | Included usage watermark |
| `joborc.billing.invoice.finalized.v1` | Stub/live invoice ready |
| `joborc.billing.stripe.customer_linked.v1` | Stripe link |
| `joborc.audit…` companion | Via AuditWriter for security-relevant |

Outbox in same TX as subscription mutations (P2-12 ST-R06; P3-08 AE-R04).

---

## 18. Repositories (summary)

Full port list: [`repositories.md`](./repositories.md). Tables owned per P3-07 / related P3-06 counters.

---

## 19. Error catalog (billing-specific)

Maps to P1-06 taxonomy + Problem+JSON:

| Code | HTTP | Retryable | Meaning |
|------|------|-----------|---------|
| `JOBORC-QUOTA-EXCEEDED` | 429 or 402 (choose one consistently — **decision:** **402** for commercial hard-cap; **429** for rate limit distinct) | false | Free/hard-cap exhausted |
| `JOBORC-SPEND-LIMIT-HIT` | 402 | false | Overage paused |
| `JOBORC-FEATURE-DISABLED` | 403 | false | Plan feature gate |
| `JOBORC-BILLING-SUBSCRIPTION-INVALID` | 409 | false | Bad state transition |
| `JOBORC-BILLING-STRIPE-SIGNATURE-INVALID` | 401 | false | Webhook verify fail |
| `JOBORC-BILLING-STRIPE-EVENT-DUPLICATE` | 200 | — | Idempotent ACK |
| `JOBORC-CONFLICT-IDEMPOTENCY` | 409 | false | Body mismatch same key |
| `JOBORC-VALIDATION-*` | 400 | false | Schema |
| `JOBORC-UNAUTHORIZED` / `FORBIDDEN` | 401/403 | false | AuthZ |

**Decision — HTTP for quota:** Use **402 Payment Required** for commercial quota/spend denials so clients can distinguish platform rate limits (429 `JOBORC-RATE_LIMIT-*`) from plan exhaustion. Document in OpenAPI and SDK.

---

## 20. Integration with other services

| Peer | Interaction |
|------|-------------|
| Queue / enqueue | Calls `EntitlementPort.authorize` before persist |
| Worker runtime | Calls `MeteringPort.record` on RUNNING (+ duration bucket on complete) |
| Organizations | Seat count changes → seat usage dimension Team+ |
| Notifications | Consumes spend/usage threshold events → email/webhook |
| Metrics service | Reads rollups for product usage export; does not own billing ledger |
| Audit | Commercial mutations write `audit_logs` |
| Storage | Retention tier entitlement informs GC policy config (not blob I/O) |

---

## 21. Future Expansion

| Item | When |
|------|------|
| Live Stripe invoicing automation | Growth / post-beta |
| GB-seconds compute replacing buckets | When COGS precision needed |
| Region multipliers | Multi-region GA (Pricing PR-06) |
| Marketplace / partner billing | Future |
| Customer usage export API enhancements | Enterprise |
| Entitlements as separate deployable | If scale demands |

---

## 22. Implementation Order

1. Domain entities + entitlement authorize pure functions (Free hard-cap, overage, spend).
2. Postgres repositories for plans/subscriptions/entitlement load (P3-07).
3. EntitlementCache (Redis) + bust hooks.
4. Wire authorize into enqueue use-case (fail closed Free).
5. MeteringWriter dual-write with dedupe (P3-06 counters + P3-07 records).
6. Wire meter on attempt RUNNING from worker-runtime.
7. Public catalog + subscription GET APIs (OpenAPI).
8. Plan change + spend limit + audit + outbox events.
9. Stripe customer link + webhook verify/dedupe/apply (charge may feature-flag).
10. Period closer → invoice stubs.
11. Reconciler + ops dashboards (Grafana panels).
12. Notifications consumers for threshold events.

---

## 23. Decisions & Tradeoffs

### ADR-BILL-001 — Co-locate authorize vs remote billing service

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Remote billing RPC every enqueue | Clear deploy boundary | Latency + failure domain on hot path | Reject MVP |
| B. In-process port / shared package | Meets NFR-01; simple | Must keep package boundaries clean | **Select MVP** |
| C. Edge-only Redis counters without PG | Fast | Violates SoR; drift | Reject |

### ADR-BILL-002 — Meter at enqueue vs RUNNING

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Meter enqueue | Simple | Charges cancelled/never-run work | Reject |
| B. Meter RUNNING attempt | Matches Pricing §5.2 / COGS | Need authorize separate from meter | **Select** |

### ADR-BILL-003 — Sync vs async usage ledger

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fully sync ledger on hot path | Strong consistency | Latency | Reject sole for Pro |
| B. Counters sync Free; Pro ledger async | Matches P3-07 BU-NFR-02 | Reconcile needed | **Select** |
| C. Fully async including Free | Fast | Free abuse window | Reject |

### ADR-BILL-004 — Stripe as invoice SoR

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Stripe-only | Less schema | Weak offline UX | Reject sole |
| B. Postgres mirror + Stripe charge | Local UX + webhook sync | Sync complexity | **Select** (P3-07 ADR-BU-002) |

### ADR-BILL-005 — MVP live charging

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Schema + entitlements first; charge beta-gated | Protects core loop schedule | Manual ops briefly | **Select** (ADR-BU-003) |
| B. Full Stripe day 1 | Revenue | Slows enqueue reliability work | Defer |

---

## 24. Testing (summary)

See [`tests.md`](./tests.md). Mandatory: Free hard-cap denial, Pro overage allow, spend cap deny, dedupe no double-bill, Stripe signature failure, idempotent plan change, tenancy isolation on all reads. Align Phase 1 testing standards pyramid.

---

## 25. Review Checklist

- [x] Phase 0 pricing dimensions and Free hard-cap / Pro overage rules cited and implemented in authorize matrix
- [x] Execution definition matches Pricing §5.2 (RUNNING attempt)
- [x] P3-07 tables and ADR-BU-001 dual-write respected
- [x] P3-06 counters used for live quota; Prometheus not used as billing SoR
- [x] P3-08 audit on commercial mutations
- [x] P1-09 `/v1`, OpenAPI, Idempotency-Key, webhook verify-before-parse
- [x] P1-06 Problem+JSON + stable `JOBORC-*` codes; 402 vs 429 distinction
- [x] Controllers thin; domain owns commercial math
- [x] Entitlement cache bust on plan/spend change
- [x] Stripe PAN never stored; webhook `event_id` dedupe
- [x] Outbox same TX as subscription mutations
- [x] Ops metric labels cardinality-safe (P2-13)
- [x] Notifications only via events (no SMTP in billing)
- [x] Companion files `api.md` / `events.md` / `repositories.md` / `tests.md` consistent
- [x] Implementation order agreed with queue + worker-runtime owners
- [x] Grandfather `plan_version` pin documented
- [x] Invoice stubs reconstructible from rollups
- [x] Fail-closed Free authorize on dependency failure
- [x] Seat metering Team+ only
- [x] Compute buckets MVP path documented vs future GB-seconds

---

**End of JOBORC-P4-BILLING README**
