# Phase 12 Prompt Pack — Billing · Notifications · Metrics (MVP Slices)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-09` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect |
| **Module auth phrase** | `Implement billing-notifications-metrics` |
| **Sub-phrases (optional sequencing)** | `Implement billing` · `Implement notifications` · `Implement metrics` |
| **Depends on** | Packs `01`–`07` (identity, queue, worker); P0 pricing; P3 billing/metrics schemas |
| **Blocks** | Dashboard billing/usage cards; Stripe live charge; webhook UX polish |
| **Quality bar** | Entitlements fail-closed · signed webhooks · product≠ops metrics · PC-01 not mysterious |

---

## Gate (binding)

> Implement strictly per `/docs/04-backend/billing/`, `/docs/04-backend/notifications/`, `/docs/04-backend/metrics/`, `/docs/03-database/07-billing-usage-schema.md`, `/docs/03-database/06-metrics-logs-schema.md`, `/docs/02-architecture/02-control-plane.md`, `/docs/02-architecture/13-metrics-monitoring.md`, `/docs/00-product/07-pricing-strategy.md`, and Phase 1 API/error/security/testing standards; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until a human says:** `Implement billing-notifications-metrics`  
(or a listed sub-phrase for a single service slice).

Prepend [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md).

---

## 1. Purpose

Paste-ready prompts for **three coupled MVP slices**:

1. **Billing** — plan catalog, entitlements authorize, metering ledger (Stripe ids OK; live charge may remain beta-gated per P4).
2. **Notifications** — outbound signed webhooks + email alert subset; central outbox consumer.
3. **Metrics (product)** — Postgres product facts for dashboard timelines/usage — **not** Prometheus-as-billing (P2-13 boundary).

North-star: `await jobs.enqueue(...)` (**PC-01**) must fail closed with clear `JOBINN-*` quota errors — never silent or mysterious.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| BNM-G1 | Free hard-cap authorize on enqueue path | Denied with documented error code |
| BNM-G2 | Idempotent metering (`dedupe_key`) | Dual-write counters + ledger safe under at-least-once |
| BNM-G3 | HMAC webhooks per P1-09 §12.6 | Verifiable `Jobinn-Signature` |
| BNM-G4 | Product metrics APIs from P3-06 | No Prom SoR for invoices |
| BNM-G5 | Thin controllers; thick use-cases | P4 quality bar |

---

## 3. Scope

### 3.1 MVP in scope

| Slice | Include |
|-------|---------|
| Billing | Catalog Free/Pro/Team/Enterprise templates; subscriptions; entitlement view; usage_records + counters; Stripe customer/subscription id storage; inbound Stripe webhook verify+dedupe; invoice stubs optional P1 |
| Notifications | Webhook endpoint CRUD; delivery worker; HMAC signing; consume job failure + spend/usage events; email port stub; SSRF guards |
| Metrics | Usage summary reads; job timeline bounded API; rollup worker; export stub OK |

### 3.2 Out of scope (do not invent)

| Topic | Cite |
|-------|------|
| Tax/VAT engine | Billing non-goals |
| SMS/Slack adapters | Notifications Growth |
| Grafana provisioning / PromQL product API | P2-13 / metrics README |
| Warehouse SJC/TTFV SoR | Phase 0 success-metrics path |
| Exactly-once HTTP delivery claims | Forbidden |

---

## 4. Doc Citations

| Slice | Paths |
|-------|-------|
| Billing | `/docs/04-backend/billing/README.md`, `api.md`, `events.md`, `repositories.md`, `tests.md` |
| Notifications | `/docs/04-backend/notifications/README.md`, `api.md`, `events.md`, `tests.md` |
| Metrics | `/docs/04-backend/metrics/README.md`, `api.md`, `events.md`, `tests.md` |
| Schema | `/docs/03-database/07-billing-usage-schema.md`, `06-metrics-logs-schema.md`, `08-audit-events-schema.md` |
| Pricing / MVP | `/docs/00-product/07-pricing-strategy.md`, `10-mvp-scope.md` |
| Ops vs product | `/docs/02-architecture/13-metrics-monitoring.md` |
| HMAC | `/docs/01-engineering/09-api-standards.md` §12.6 |
| Tenancy | PC-07 via `/docs/00-product/00-index.md`, P3 tenancy |

---

## 5. Recommended Internal Order

```text
A. Billing entitlements + metering ports (blocks fair enqueue)
B. Wire authorize into queue enqueue application (cite queue pack — do not fork)
C. Notifications ingress consumer + webhook delivery
D. Metrics read APIs + timeline bounds
E. Stripe inbound webhook (verify) — live charge still flaggable
```

```mermaid
flowchart LR
  Enq[Enqueue use-case] --> Authz[Billing Authorize]
  Authz -->|ok| Persist[Job persist]
  Worker[Attempt RUNNING] --> Meter[Billing Meter]
  Meter --> Outbox[Outbox events]
  Outbox --> Ntf[Notifications]
  Worker --> TL[Timeline writers]
  TL --> Met[Metrics reads]
```

---

## 6. Pipeline Stage Prompts

### Stage 1 — Architecture

```text
Implement strictly per /docs/04-backend/billing/README.md, /docs/04-backend/notifications/README.md, /docs/04-backend/metrics/README.md, /docs/02-architecture/13-metrics-monitoring.md, /docs/00-product/07-pricing-strategy.md; gap → RFC — do not invent.

Module: billing-notifications-metrics. Authorized phrase required.

Architecture plan only (no code):
1. Draw entitlement authorize on enqueue vs metering on RUNNING (billing README).
2. Draw notifications as central outbox consumer — forbid per-service customer webhook HTTP.
3. Draw product metrics PG reads vs P2-13 OTel ops stack — invoices never from Prometheus.
4. List ports: EntitlementPort, UsageLedgerPort, StripeWebhookPort, WebhookDeliveryPort, EmailPort, TimelineQueryPort.
5. Confirm PC-01: quota denial is explicit JOBINN-* Problem+JSON.
6. Cite all /docs paths. Stop.
```

### Stage 2 — Folder Structure

```text
Implement strictly per each service README Folder Structure + /docs/01-engineering/03-folder-structures.md; gap → RFC — do not invent.

Scaffold packages/apps modules only:
- domain/application/infra for billing, notifications, metrics as named in P4
- workers: metering consumer, webhook delivery, metrics rollup
- apps/api modules: billing, webhooks management, metrics reads
No Stripe SDK calls yet. No hardcoded plan limits — config/catalog tables per P3.
```

### Stage 3 — Interfaces

```text
Implement strictly per billing/notifications/metrics Interfaces + api.md companions; gap → RFC — do not invent.

Define ports and DTO contracts ONLY:
- AuthorizeEnqueueCommand / result (allow | deny+code)
- RecordUsageCommand with dedupe_key
- WebhookEndpoint CRUD DTOs; Jobinn-Signature header contract
- UsageSummaryQuery, JobTimelineQuery with bound caps from P3-06
Map error codes to JOBINN-* from docs. Do not invent “soft quota warning only” for Free hard-cap.
```

### Stage 4 — Entities

```text
Implement strictly per P3-07 / P3-06 + service READMEs; gap → RFC — do not invent.

Domain entities: PlanTemplate/PlanVersion, Subscription, EntitlementSnapshot, UsageRecord, WebhookEndpoint, DeliveryAttempt, JobTimelineEvent metadata (no raw log bodies in PG — ML-R02).
Invariants: Free forbids overage; Pro/Team spend limits; billable execution = attempt entered RUNNING.
```

### Stage 5 — Repositories

```text
Implement strictly per billing/repositories.md + P3 schemas; gap → RFC — do not invent.

Postgres adapters:
- usage_counters + usage_records dual-write semantics (ADR-BU-001)
- Idempotent insert on dedupe_key
- Webhook endpoints + delivery due queue rows
- Timeline query with hard bound + overflow object refs
Tenant isolation on every query (PC-07). Audit commercial mutations (P3-08).
```

### Stage 6 — Services

```text
Implement strictly per service READMEs application layers + events.md; gap → RFC — do not invent.

Implement use-cases:
Billing: Authorize, RecordUsage, ApplyStripeEvent, ListCatalog, SetSpendLimit
Notifications: RegisterEndpoint, RotateSecret, DeliverDue, ReplayDLQ, Preference updates
Metrics: GetUsageSummary, GetJobTimeline, CompactRollups, ExportUsage (stub OK if api.md allows)
Signing: HMAC-SHA256 over timestamp.payload; dual-secret grace on rotate.
SSRF: block link-local/metadata; HTTPS-only prod.
Do not implement marketing ESP or Slack.
```

### Stage 7 — Controllers

```text
Implement strictly per */api.md + /docs/01-engineering/09-api-standards.md; gap → RFC — do not invent.

HTTP transport only for documented /v1 routes:
- Billing catalog/subscription/entitlements/invoices stubs
- Stripe webhook ingress (verify signature BEFORE parse; dedupe event_id)
- Notifications webhook endpoint management
- Metrics usage + timeline reads
Idempotency-Key where api.md requires. Problem+JSON. Zero BL in controllers.
Secrets: never return raw webhook signing secret except show-once create/rotate.
```

### Stage 8 — Tests

```text
Implement strictly per billing/tests.md, notifications/tests.md, metrics/tests.md + /docs/09-testing/; gap → RFC — do not invent.

Required suites:
- Free hard-cap deny on N+1 enqueue authorize
- Duplicate dedupe_key does not double-bill
- Stripe webhook replay idempotent
- Webhook signature verify vectors (P1-09)
- SSRF URL rejection
- Timeline bound enforcement
- Tenancy: org A cannot read org B usage/webhooks/timeline
Use FakeClock for delivery backoff. No Prom mocking as billing SoR.
```

### Stage 9 — Implementation

```text
Implement strictly per cited docs; gap → RFC — do not invent.

Wire DI:
- Queue enqueue application calls EntitlementPort (do not duplicate quota math in queue domain)
- Worker marks RUNNING → metering port
- Outbox relay → notifications ingress
- Config for Stripe keys, HMAC secrets, email provider via Secrets — never commit secrets
Feature-flag live Stripe charging if P4 says beta-gated; metering+entitlements still ship.
OTel RED for these services; product facts stay in PG.
```

### Stage 10 — Review

```text
Review against each P4 service Review Checklist + this DoD.
Confirm product vs ops metrics boundary; PC-01 quota clarity; webhook signing; no raw logs in PG.
List must-fix / RFC. Do not refactor yet.
```

### Stage 11 — Refactor

```text
Apply must-fix only. No scope creep (no SIEM product, no tax engine). Re-run tests. Keep OpenAPI stable.
```

---

## 7. Acceptance / Definition of Done

- [x] Authorize path integrated with enqueue; Free hard-cap correct
- [x] Metering idempotent under duplicate workers
- [x] Stripe inbound verify + event_id dedupe
- [x] Outbound webhooks signed; SDK/docs verify sample still matches P1-09
- [x] Notifications is sole customer webhook sender
- [x] Metrics APIs serve P3-06 facts; invoices never from Prometheus
- [x] Timeline bounds enforced; no raw log bodies in primary PG
- [x] Controllers thin; secrets show-once
- [x] Cross-tenant negatives green
- [x] No hardcoded plan limits/URLs/keys

---

## 8. Review Checklist (pack)

- [x] Gate line on every stage
- [x] Three slices scoped with MVP cuts
- [x] Cites P4 billing/notifications/metrics + P3 + P0 pricing + P2-13
- [x] PC-01 quota UX called out
- [x] Pipeline complete
- [x] Sub-phrases documented
- [x] Hold phrase present
- [x] Docs-only (no app code in this file)

---

## 9. Explicit Hold

**Do not implement until a human says:** `Implement billing-notifications-metrics`  
(or `Implement billing` / `Implement notifications` / `Implement metrics`).

---


---

## 11. Architecture Snapshot

```mermaid
flowchart TB
  Enq[EnqueueJob] --> Authz{EntitlementPort}
  Authz -->|deny Free cap| Err[JOBINN-* Problem+JSON]
  Authz -->|allow| Commit[Job TX]
  Run[Attempt RUNNING] --> Meter[RecordUsage dedupe_key]
  Meter --> Ledger[(usage_records)]
  Meter --> Counters[(usage_counters)]
  Outbox[Outbox events] --> NIn[Notifications ingress]
  NIn --> WH[Signed webhook POST]
  NIn --> Email[EmailPort]
  TL[Timeline writers] --> PG[(job_timeline_events)]
  Dash[Dashboard] --> MetAPI[Metrics read APIs]
  MetAPI --> PG
  Stripe[Stripe webhooks] --> Bill[Billing ApplyStripeEvent]
```

**Boundary locks:** billable facts come from Billing ledger; ops RED/USE comes from P2-13 OTel; customer webhooks come only from Notifications; Stripe inbound verify belongs to Billing; raw log bodies do not live in primary PG.

---

## 12. Anti-Patterns

| Anti-pattern | Reject because |
|--------------|----------------|
| Soft-allow Free overage “for DX” | PR-03 / BILL-R05 hard-cap |
| Double-count retries as one execution | Pricing says RUNNING attempt meters |
| PromQL invoices | MET-G2 / metrics README |
| Per-service customer webhook senders | NTF-G6 central consumer |
| Logging webhook signing secrets | NTF-G5 |
| Storing raw log bodies in PG | ML-R02 |
| Inventing Slack/SMS in MVP | Non-goals |
| Calling Stripe on every enqueue | P2 control-plane reject |

---

## 13. MVP Slice Cut Lines

### Billing MUST
- Plan catalog + subscription binding
- Entitlement authorize for enqueue
- Metering with `dedupe_key`
- Stripe customer/subscription id storage
- Inbound webhook verify + dedupe `event_id`

### Billing MAY defer
- Live card charging / tax
- Fancy invoice PDFs

### Notifications MUST
- Endpoint CRUD + HMAC sign + delivery worker + SSRF guards
- Consume job failure + spend/usage events

### Metrics MUST
- Usage summary API
- Bounded job timeline API
- Rollup worker skeleton

### Metrics MUST NOT
- Loki LogQL proxy as product SoR
- Warehouse SJC pipeline as this service

---

## 14. Traceability

| Requirement | Doc |
|-------------|-----|
| Billable = RUNNING | billing README + pricing |
| Free hard-cap | pricing PR-03 |
| HMAC scheme | P1-09 §12.6 |
| PG not Prom | metrics README + P3-06 |
| PC-07 tenancy | all three services |
| Audit commercial mutations | P3-08 |

---

## 15. Expanded Stage Notes

When implementing Stage 6 Services, enforce this order inside the PR series:
1. `AuthorizeEnqueue` pure use-case + cache port.
2. Wire authorize into queue `EnqueueJob` application — never copy quota math into domain-jobs.
3. `RecordUsage` from worker attempt transition.
4. Notifications consumer registration for named events only.
5. Metrics read path + timeline bound enforcement.
6. Stripe ApplyEvent idempotent handler.

Every step starts with failing tests from Stage 8.

---

## 16. Paste-Ready Session Opener

```text
GATE: Implement strictly per /docs/04-backend/billing/** , /docs/04-backend/notifications/** , /docs/04-backend/metrics/** , /docs/03-database/07-billing-usage-schema.md , /docs/03-database/06-metrics-logs-schema.md , /docs/02-architecture/13-metrics-monitoring.md , /docs/00-product/07-pricing-strategy.md ; gap → RFC — do not invent.

I authorize: Implement billing-notifications-metrics
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/09-billing-notifications-metrics.md

PC-01: quota denial must be explicit JOBINN-* — never mysterious.
Product metrics ≠ Prometheus billing.

Start Stage 1 — Architecture only.
```

---

## 17. Acceptance Scenarios

1. Free org at cap denies enqueue with exact documented code.
2. Duplicate metering event same `dedupe_key` creates one ledger row.
3. Stripe replay same `event_id` does not double apply.
4. Webhook signature fixture verifies; tampered body fails.
5. SSRF to `169.254.169.254` rejected.
6. Timeline request beyond bound returns overflow ref / bounded result.
7. Org B cannot read Org A usage or webhooks.

---


---

## 18. Review Questions For Human Approvers

Before saying `Implement billing-notifications-metrics`, answer:
1. Is Free hard-cap behavior and the user-facing error code already approved in pricing + API docs?
2. Is live Stripe charging required for this milestone, or is metering + entitlements enough for beta?
3. Which notifications channels are truly MVP: signed webhooks only, or webhooks + email alerts?
4. Is the dashboard consuming product metrics only, without asking for Prometheus business queries?
5. Are webhook payload schemas frozen enough for SDK verifier examples?

If any answer is “not sure,” pause and patch the owning phase docs first.

---

## 19. Recommended PR Breakdown

| PR | Scope |
|----|-------|
| PR-1 | billing domain + authorize port + tests |
| PR-2 | queue integration to entitlement check |
| PR-3 | metering ledger/counters + worker hook |
| PR-4 | notifications endpoint CRUD + signer/verifier fixtures |
| PR-5 | delivery worker + retries + DLQ |
| PR-6 | metrics reads + timeline bounds |
| PR-7 | stripe inbound verify + event apply |

Keep each PR tied to one or two stage outputs from this pack.

---

## 20. RFC Triggers

Open an RFC instead of improvising when:
- pricing docs do not pin the exact enforcement response semantics,
- Stripe live-charge timing conflicts with beta scope,
- an event payload needed by Notifications is absent from `events.md`,
- dashboard wants a metric dimension not defined in P3-06/P3-07,
- a webhook consumer contract requires versioning that docs do not yet define.


## 10. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B commercial + observe slices |
