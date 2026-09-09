# P3-07 — Billing & Usage Schema

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P3-07` |
| **Phase** | 3 — Database Design |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/07-pricing-strategy.md`](../00-product/07-pricing-strategy.md), [`../00-product/06-business-model.md`](../00-product/06-business-model.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md), [`06-metrics-logs-schema.md`](./06-metrics-logs-schema.md), [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md), [`../01-engineering/02-naming-conventions.md`](../01-engineering/02-naming-conventions.md) |
| **Blocks** | Phase 4 billing/entitlements services; Stripe webhooks; quota middleware |
| **Related** | P3-03 Identity/Orgs; P3-06 Usage counters; P3-08 Audit |
| **Quality bar** | Stripe customer ids · idempotent metering · Phase 0 dimension parity · invoice stubs |

---

## 1. Purpose

This document defines the **Postgres schema for Jobinn commercial truth**: `plans`, `subscriptions`, `entitlements`, `usage_records`, invoice stubs, and **Stripe customer / subscription ids**.

Metering dimensions align with Phase 0 [`07-pricing-strategy.md`](../00-product/07-pricing-strategy.md): executions (attempts), compute duration buckets, retention tier, seats (Team+), concurrency caps, feature gates (schedules/workflows/SSO).

**MVP posture (Phase 0):** full Stripe live charging may be beta-gated; **schema and idempotent usage writes must exist** so entitlements and hard caps work (Free) and Pro can turn on without redesign.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| BU-G1 | Plan catalog + org subscription is SoR in Postgres | Dashboard/API quota matches DB |
| BU-G2 | Entitlements derived from plan + overrides, cacheable | Hot-path authorize ≤ budget with cache |
| BU-G3 | Usage writes idempotent under at-least-once workers | No double-bill on retry |
| BU-G4 | Stripe ids stored; card PAN never stored | PCI out of scope (Phase 0) |
| BU-G5 | Invoice stubs ready for Growth automation | Line items reconstructible from usage |
| BU-G6 | Naming Phase 1 | `snake_case`; context `billing` |

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Catalog | `plans`, `plan_prices`, `plan_included_quotas`, `plan_overage_rates`, `plan_features` |
| Commercial | `subscriptions`, `subscription_items`, `entitlement_overrides`, `spend_limits` |
| Metering | `usage_records` (immutable-ish ledger) + link to P3-06 counters/rollups |
| Stripe | `stripe_customer_id`, `stripe_subscription_id`, webhook dedupe |
| Invoices | Stub tables `invoices`, `invoice_line_items` |
| Idempotency | `usage_record_dedupe` / shared with P3-06 |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Tax/VAT engine | Finance / Stripe Tax later |
| Partner marketplace billing | Future |
| Warehouse revenue recognition | Finance analytics |
| Seat SSO IdP pricing experiments UI | Product Growth |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| BU-R01 | Plans Free/Pro/Team/Enterprise templates versioned | P0 | Pricing §19 |
| BU-R02 | Subscription binds org → plan version + period | P0 | |
| BU-R03 | Entitlements expose quotas + feature flags | P0 | PR-08 |
| BU-R04 | Usage records for billable dimensions with idempotent inserts | P0 | Pricing P7; PR-01 |
| BU-R05 | Free forbids overage (hard cap) | P0 | PR-03 |
| BU-R06 | Pro/Team support overage + spend limits | P0 | PR-04 |
| BU-R07 | Store Stripe customer id on org billing profile | P0 | PCI avoidance |
| BU-R08 | Invoice stubs with status machine | P1 | Growth |
| BU-R09 | Grandfather pin: `plan_version` on subscription | P1 | Pricing grandfathering |
| BU-R10 | Meter execution = attempt entered running | P0 | Pricing §5.2 |
| BU-R11 | Workflow steps meter as executions when enabled | P1 | PR-07 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| BU-NFR-01 | Quota check on enqueue | Cached entitlements; fail closed on Free | 
| BU-NFR-02 | Usage write | Not on critical path of ACK if async allowed — **decision:** sync counter for Free hard-cap; async ledger OK for Pro with reconcile |
| BU-NFR-03 | Billing data retention | ≥ 13 months usage; invoices 7+ years stub policy later |
| BU-NFR-04 | Stripe webhook processing | Idempotent by `event_id` |

### 4.3 Decisions & alternatives

#### ADR-BU-001 — Usage SoR: counters vs ledger

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only P3-06 counters | Simple | Hard to dispute/explain line items | Reject sole |
| B. Only immutable `usage_records` ledger | Auditable | Hot upsert contention | Heavy alone |
| C. Counters for live quota + ledger/records for billing close | Best of both | Dual-write discipline | **Select** |

**Pattern:** Workers write idempotent **counter** (P3-06) and append **`usage_records`** with same `dedupe_key` (or project record from counter at period close). Prefer **one TX**: dedupe + counter + optional record stub.

#### ADR-BU-002 — Stripe as SoR for invoices?

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Stripe-only invoices | Less schema | Weak offline; hard entitlement sync | Reject sole |
| B. Postgres mirror + Stripe charge | Local UX + webhook sync | Sync complexity | **Select** |
| C. Fully custom CC | Control | PCI nightmare | Reject |

#### ADR-BU-003 — MVP billing automation

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Schema now, Stripe charge later | Matches MVP WON’T full billing | Manual beta ops | **Select** |
| B. Full Stripe from day 1 | Revenue | Slows core loop | Defer live charge |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Product["Product plane"]
    ENQ[enqueue / attempt]
  end

  subgraph Meter["Metering"]
    DEDUPE[usage_record_dedupe]
    CTR[usage_counters P3-06]
    REC[usage_records]
    ROLL[usage_rollups]
  end

  subgraph Commercial["Commercial plane"]
    PLAN[plans]
    SUB[subscriptions]
    ENT[entitlements view/cache]
    INV[invoices stubs]
    STRIPE[Stripe Customer/Sub]
  end

  ENQ --> DEDUPE --> CTR
  DEDUPE --> REC
  CTR --> ROLL
  PLAN --> SUB --> ENT
  ENT -->|authorize| ENQ
  ROLL --> INV
  SUB --> STRIPE
  INV --> STRIPE
```

### 5.1 Entitlement resolution order

1. Base `plans` + `plan_features` / quotas for `subscriptions.plan_id` + `plan_version`
2. Apply `entitlement_overrides` (Enterprise custom)
3. Apply `spend_limits` and period usage from counters/rollups
4. Cache in Redis short TTL — **Postgres remains SoR** (P2-12)

---

## 6. Folder Structure

```text
packages/
  domain-billing/
    src/
      plan.ts
      subscription.ts
      entitlement.ts
      usage-dimension.ts
      money.ts
  application-billing/
    src/ports/
      plan-repository.ts
      subscription-repository.ts
      entitlement-service.ts
      usage-record-repository.ts
      stripe-billing-port.ts
    src/commands/
      record-usage-handler.ts
      change-plan-handler.ts
  infra-billing-postgres/
    migrations/
      03xx_plans.sql
      03xy_subscriptions.sql
      03xz_usage_records.sql
      03ya_invoices_stubs.sql
      03yb_stripe_webhook_events.sql
  infra-billing-stripe/
    src/stripe-billing-adapter.ts

apps/
  api/src/routes/v1/billing.ts
  worker/src/billing/          # rollup + reconcile
```

---

## 7. Component Hierarchy

```text
Billing Context
├── PlanCatalog
│   ├── Plan (versioned)
│   ├── PlanPrice
│   ├── IncludedQuota
│   ├── OverageRate
│   └── PlanFeature
├── Subscription
│   ├── SubscriptionItem (seats, add-ons)
│   ├── SpendLimit
│   └── StripeLinkage
├── EntitlementService (read model)
├── Usage
│   ├── UsageRecord (ledger)
│   └── DedupeKey
└── Invoice (stub)
    └── InvoiceLineItem
```

---

## 8. Data Flow

### 8.1 Idempotent usage write

```mermaid
sequenceDiagram
  participant W as Worker
  participant PG as Postgres
  participant Cache as Entitlement Cache

  W->>PG: BEGIN
  W->>PG: INSERT usage_record_dedupe ON CONFLICT DO NOTHING
  alt inserted
    W->>PG: UPSERT usage_counters
    W->>PG: INSERT usage_records
    W->>PG: COMMIT
    W->>Cache: invalidate org usage (optional)
  else duplicate
    W->>PG: ROLLBACK/COMMIT no-op
  end
```

**Dedupe key examples:**

```text
usage:exec:{attempt_id}
usage:compute:{attempt_id}:{bucket}
usage:seat_day:{org_id}:{yyyy-mm-dd}:{user_id}   -- Team seat metering if daily
```

### 8.2 Free hard cap enqueue

1. Load entitlements (plan Free).
2. Read period `executions` counter.
3. If `remaining <= 0` → deny `quota_exceeded` (402/429).
4. Else allow enqueue; meter on attempt start (not merely enqueue) per Phase 0 definition — **note:** concurrency caps may still use enqueue-time checks.

**Decision clarification:** Billable execution counts when attempt enters **running**; enqueue-time Free caps may use conservative reserved count or dual counters (`enqueued_reserved` vs `executed`) — **selected for MVP:** meter on running; Free also enforces max in-flight + soft enqueue forecast from queue depth entitlements to limit unpaid backlog.

### 8.3 Stripe webhook

1. Persist `stripe_webhook_events` by `stripe_event_id` unique.
2. Update `subscriptions` / `invoices` status.
3. Audit log (P3-08).

---

## 9. Mermaid / ER

```mermaid
erDiagram
  plans ||--o{ plan_prices : prices
  plans ||--o{ plan_included_quotas : includes
  plans ||--o{ plan_overage_rates : overages
  plans ||--o{ plan_features : features
  organizations ||--o| billing_profiles : has
  organizations ||--o| subscriptions : subscribes
  plans ||--o{ subscriptions : chosen
  subscriptions ||--o{ subscription_items : items
  subscriptions ||--o{ spend_limits : guards
  organizations ||--o{ entitlement_overrides : custom
  organizations ||--o{ usage_records : incurs
  organizations ||--o{ invoices : billed
  invoices ||--o{ invoice_line_items : lines

  plans {
    text code PK
    int version
    text name
  }

  subscriptions {
    uuid id PK
    uuid organization_id
    text plan_code
    int plan_version
    text status
    text stripe_subscription_id
  }

  usage_records {
    uuid id PK
    text dimension
    bigint quantity
    text dedupe_key
  }

  invoices {
    uuid id PK
    text status
    text stripe_invoice_id
  }
```

---

## 10. Database

### 10.1 Metering dimensions (Phase 0 alignment)

| `dimension` value | Meaning | MVP |
|-------------------|---------|-----|
| `executions` | Attempts that entered running | Must |
| `compute_b_le_1s` | Duration bucket ≤1s | Should |
| `compute_b_le_10s` | ≤10s | Should |
| `compute_b_le_60s` | ≤60s | Should |
| `compute_b_le_15m` | ≤15m | Should |
| `compute_b_gt_15m` | &gt;15m | Should |
| `retention_tier_days` | Entitlement; storage charged via tier not raw bytes MVP | Must (as entitlement) |
| `seats` | Billable seats Team+ | Team |
| `concurrency` | Cap entitlement (not usually a usage sum) | Must (entitlement) |
| `projects` | Count entitlement | Should |
| `schedules` | Feature + count cap | Next |
| `workflows` | Feature gate; steps→executions | Deferred runtime |

### 10.2 Table: `plans`

```sql
CREATE TABLE plans (
  code                text NOT NULL,          -- free|pro|team|enterprise
  version             int NOT NULL,
  name                text NOT NULL,
  description         text NULL,
  is_public           boolean NOT NULL DEFAULT true,
  is_self_serve       boolean NOT NULL DEFAULT true,
  allows_overage      boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (code, version),
  CONSTRAINT plans_free_no_overage_chk CHECK (
    NOT (code = 'free' AND allows_overage = true)
  )
);
```

### 10.3 Table: `plan_prices`

```sql
CREATE TABLE plan_prices (
  id                  uuid PRIMARY KEY,
  plan_code           text NOT NULL,
  plan_version        int NOT NULL,
  currency            text NOT NULL DEFAULT 'usd',
  interval            text NOT NULL CHECK (interval IN ('month', 'year')),
  unit_amount_cents   int NOT NULL CHECK (unit_amount_cents >= 0),
  stripe_price_id     text NULL,
  effective_from      timestamptz NOT NULL DEFAULT now(),
  effective_to        timestamptz NULL,
  FOREIGN KEY (plan_code, plan_version) REFERENCES plans(code, version)
);
```

### 10.4 Table: `plan_included_quotas`

```sql
CREATE TABLE plan_included_quotas (
  plan_code           text NOT NULL,
  plan_version        int NOT NULL,
  dimension           text NOT NULL,
  quantity            bigint NOT NULL,       -- -1 = unlimited
  PRIMARY KEY (plan_code, plan_version, dimension),
  FOREIGN KEY (plan_code, plan_version) REFERENCES plans(code, version)
);
```

### 10.5 Table: `plan_overage_rates`

```sql
CREATE TABLE plan_overage_rates (
  plan_code           text NOT NULL,
  plan_version        int NOT NULL,
  dimension           text NOT NULL,
  unit_amount_micros  bigint NOT NULL,       -- USD micros per unit
  PRIMARY KEY (plan_code, plan_version, dimension),
  FOREIGN KEY (plan_code, plan_version) REFERENCES plans(code, version)
);
```

### 10.6 Table: `plan_features`

```sql
CREATE TABLE plan_features (
  plan_code           text NOT NULL,
  plan_version        int NOT NULL,
  feature_key         text NOT NULL,         -- schedules|workflows|sso|audit_export|...
  is_enabled          boolean NOT NULL DEFAULT false,
  limit_value         bigint NULL,           -- optional numeric cap
  PRIMARY KEY (plan_code, plan_version, feature_key),
  FOREIGN KEY (plan_code, plan_version) REFERENCES plans(code, version)
);
```

### 10.7 Table: `billing_profiles`

```sql
CREATE TABLE billing_profiles (
  organization_id         uuid PRIMARY KEY,
  billing_email           text NULL,
  company_name            text NULL,
  country                 text NULL,
  stripe_customer_id      text UNIQUE,
  tax_id                  text NULL,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);
```

### 10.8 Table: `subscriptions`

```sql
CREATE TABLE subscriptions (
  id                      uuid PRIMARY KEY,
  organization_id         uuid NOT NULL UNIQUE,  -- one active commercial sub per org MVP
  plan_code               text NOT NULL,
  plan_version            int NOT NULL,          -- grandfather pin
  status                  text NOT NULL CHECK (status IN (
                            'trialing', 'active', 'past_due', 'canceled', 'paused', 'incomplete'
                          )),
  current_period_start    timestamptz NOT NULL,
  current_period_end      timestamptz NOT NULL,
  cancel_at_period_end    boolean NOT NULL DEFAULT false,
  stripe_subscription_id  text UNIQUE,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (plan_code, plan_version) REFERENCES plans(code, version)
);

CREATE TABLE subscription_items (
  id                      uuid PRIMARY KEY,
  subscription_id         uuid NOT NULL REFERENCES subscriptions(id),
  item_type               text NOT NULL,         -- base|seat|addon_retention|addon_region
  quantity                int NOT NULL DEFAULT 1,
  stripe_subscription_item_id text NULL,
  unit_amount_cents       int NULL,
  metadata                jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE spend_limits (
  organization_id         uuid PRIMARY KEY,
  monthly_spend_cap_cents int NULL,              -- null = no cap
  overage_enabled         boolean NOT NULL DEFAULT true,
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE entitlement_overrides (
  id                      uuid PRIMARY KEY,
  organization_id         uuid NOT NULL,
  feature_key             text NULL,
  dimension               text NULL,
  quantity                bigint NULL,
  is_enabled              boolean NULL,
  reason                  text NULL,
  created_at              timestamptz NOT NULL DEFAULT now(),
  expires_at              timestamptz NULL
);

CREATE INDEX entitlement_overrides_org_idx
  ON entitlement_overrides (organization_id);
```

### 10.9 Table: `usage_records` (ledger)

```sql
CREATE TABLE usage_records (
  id                      uuid PRIMARY KEY,
  organization_id         uuid NOT NULL,
  project_id              uuid NULL,             -- null = org-level
  dimension               text NOT NULL,
  quantity                bigint NOT NULL CHECK (quantity > 0),
  occurred_at             timestamptz NOT NULL,
  billing_period_start    timestamptz NOT NULL,
  dedupe_key              text NOT NULL,
  resource_type           text NULL,             -- attempt|seat|addon
  resource_id             text NULL,
  metadata                jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT usage_records_dedupe_uq UNIQUE (organization_id, dedupe_key)
);

CREATE INDEX usage_records_org_period_idx
  ON usage_records (organization_id, billing_period_start, dimension);
```

```sql
CREATE TABLE usage_record_dedupe (
  organization_id         uuid NOT NULL,
  dedupe_key              text NOT NULL,
  usage_record_id         uuid NOT NULL,
  created_at              timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, dedupe_key)
);
```

> Prefer **one** dedupe table shared conceptually with P3-06 (`usage_counter_dedupe`); Phase 4 may unify into `billing_idempotency_keys` to avoid dual tables — **selected design:** single `usage_record_dedupe` driving both counter upsert and ledger insert in one handler.

### 10.10 Invoice stubs

```sql
CREATE TABLE invoices (
  id                      uuid PRIMARY KEY,
  organization_id         uuid NOT NULL,
  status                  text NOT NULL CHECK (status IN (
                            'draft', 'open', 'paid', 'void', 'uncollectible'
                          )),
  currency                text NOT NULL DEFAULT 'usd',
  period_start            timestamptz NOT NULL,
  period_end              timestamptz NOT NULL,
  subtotal_cents          int NOT NULL DEFAULT 0,
  total_cents             int NOT NULL DEFAULT 0,
  stripe_invoice_id       text UNIQUE,
  hosted_invoice_url      text NULL,
  pdf_blob_key            text NULL,             -- optional mirror
  created_at              timestamptz NOT NULL DEFAULT now(),
  finalized_at            timestamptz NULL,
  paid_at                 timestamptz NULL
);

CREATE TABLE invoice_line_items (
  id                      uuid PRIMARY KEY,
  invoice_id              uuid NOT NULL REFERENCES invoices(id),
  line_type               text NOT NULL,         -- subscription|overage|addon|credit
  dimension               text NULL,
  description             text NOT NULL,
  quantity                bigint NOT NULL DEFAULT 1,
  unit_amount_cents       int NOT NULL,
  amount_cents            int NOT NULL,
  metadata                jsonb NOT NULL DEFAULT '{}'::jsonb
);
```

### 10.11 Stripe webhook dedupe

```sql
CREATE TABLE stripe_webhook_events (
  stripe_event_id         text PRIMARY KEY,
  event_type              text NOT NULL,
  payload                 jsonb NOT NULL,        -- retain bounded; or store blob_key
  processed_at            timestamptz,
  created_at              timestamptz NOT NULL DEFAULT now()
);
```

**Security:** Prefer storing payload in object store + hash for large events; MVP jsonb OK with retention purge.

### 10.12 Retention hooks

| Data | Retention | Cite |
|------|-----------|------|
| `usage_records` / rollups | ≥ 13 months | Finance disputes |
| `invoices` | Long-term (7y stub policy Enterprise/finance) | Compliance roadmap |
| Stripe payloads | 30–90d then purge body | Minimize PCI-adjacent data |
| Entitlement cache | Ephemeral | — |

Enterprise custom retention SKUs affect **product log/job** retention (P3-06/P3-10), billed via subscription items — not by deleting commercial ledger early.

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY

export type UsageDimension =
  | 'executions'
  | 'compute_b_le_1s'
  | 'compute_b_le_10s'
  | 'compute_b_le_60s'
  | 'compute_b_le_15m'
  | 'compute_b_gt_15m'
  | 'seats';

export interface EntitlementService {
  authorize(
    orgId: string,
    check: { dimension?: UsageDimension; feature?: string; quantity?: number },
  ): Promise<{ allow: true } | { allow: false; code: string }>;
  getSnapshot(orgId: string): Promise<EntitlementSnapshot>;
}

export interface UsageRecordRepository {
  recordIdempotent(input: {
    organizationId: string;
    projectId?: string;
    dimension: UsageDimension;
    quantity: number;
    occurredAt: Date;
    billingPeriodStart: Date;
    dedupeKey: string;
    resourceType?: string;
    resourceId?: string;
  }): Promise<{ applied: boolean; recordId?: string }>;
}

export interface StripeBillingPort {
  ensureCustomer(orgId: string): Promise<{ stripeCustomerId: string }>;
  syncSubscription(orgId: string): Promise<void>;
}
```

---

## 12. API Design

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/v1/pricing/catalog` | Public plans |
| `GET` | `/v1/billing/subscription` | Current org sub |
| `POST` | `/v1/billing/checkout` | Stripe Checkout session (when live) |
| `POST` | `/v1/billing/portal` | Stripe Customer Portal |
| `GET` | `/v1/billing/usage?period=` | Dimension breakdown |
| `POST` | `/v1/billing/spend-limits` | Cap configuration |
| `GET` | `/v1/billing/invoices` | Stub list |
| `POST` | `/v1/internal/stripe/webhook` | Signed webhook |

Error codes: `quota_exceeded`, `spend_limit_exceeded`, `feature_not_entitled`, `seat_limit_exceeded` (Phase 0 pricing).

---

## 13. Events

| Domain | Wire type |
|--------|-----------|
| `UsageRecorded` | `jobinn.billing.usage.recorded.v1` (sample/aggregate — avoid per-attempt outbox flood) |
| `QuotaWarning` | `jobinn.billing.quota.warning.v1` |
| `SpendLimitHit` | `jobinn.billing.spend_limit.hit.v1` |
| `SubscriptionChanged` | `jobinn.billing.subscription.changed.v1` |
| `InvoiceFinalized` | `jobinn.billing.invoice.finalized.v1` |

Quota warnings should be **threshold transitions** (80/100), not every increment.

---

## 14. Security

| Control | Detail |
|---------|--------|
| No card data in Jobinn DB | Stripe Customer/PaymentMethod only |
| Webhook signature verify | Stripe signing secret |
| Entitlement overrides | Org Owner / Billing roles; audited |
| Tenant isolation | All billing tables keyed by `organization_id` |
| Promo abuse | Rate-limit (future `promotions` table) |
| Metadata | Do not put secrets in `usage_records.metadata` |

---

## 15. Performance

| Concern | Design |
|---------|--------|
| Hot authorize | Entitlement snapshot cache (org-level) |
| Usage write | Single TX dedupe+counter; batch rollups offline |
| Catalog | Immutable versions; CDN for public catalog API |
| Avoid | Per-enqueue Stripe API calls |

---

## 16. Testing

| Case | Expected |
|------|----------|
| Duplicate `dedupe_key` | One ledger row; counter +1 once |
| Free at execution cap | Authorize deny |
| Pro overage | Allow; invoice line at close |
| Spend cap $0 overage | Deny after included |
| Plan version grandfather | Org keeps `plan_version` after catalog bump |
| Workflow 3 steps × 2 attempts | 6 `executions` when workflows on |
| Stripe webhook replay | Second delivery no-op |
| Cross-org usage read | Denied |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| GB-seconds compute | Replace buckets; migration of rates |
| Region multipliers | `subscription_items` region add-ons |
| Credits / promotions | New tables |
| Multi-currency | `plan_prices` already currency-ready |
| Marketplace / AWS billing | External account maps |
| Commitment contracts Enterprise | `contracts` table |

---

## 18. Implementation Order

1. Seed `plans` v1 (Free/Pro/Team) + quotas/features matching Phase 0 indicative packaging.
2. `billing_profiles` + `subscriptions` for every org (default Free).
3. Entitlement service + enqueue/attempt authorize hooks.
4. Idempotent usage writer wired from worker attempt start/finish (P3-06 counters).
5. Spend limits + quota warning events.
6. Stripe customer create + webhook dedupe (beta).
7. Invoice stub generation job (draft from rollups).
8. Customer portal / checkout when monetization GA.
9. Enterprise overrides + grandfather tooling.

---

## 19. Review Checklist

- [x] Dimensions align with Phase 0 pricing (executions, compute buckets, retention, seats, concurrency, features)
- [x] Free hard-cap / no overage enforced in plan constraints
- [x] `subscriptions.plan_version` supports grandfathering
- [x] Stripe customer & subscription ids on profile/subscription — no PAN storage
- [x] Idempotent usage writes via `dedupe_key` UNIQUE per org
- [x] `usage_records` + P3-06 counters dual-pattern decided (ADR-BU-001)
- [x] Invoice + line item stubs present
- [x] Entitlement overrides + spend limits modeled
- [x] Webhook event idempotency table present
- [x] Retention for commercial vs product data distinguished (Enterprise cite)
- [x] Phase 1 naming and tenant columns applied
- [x] MVP automation deferral explicit (schema ready, live charge gated)
- [x] Decisions include alternatives + tradeoffs
