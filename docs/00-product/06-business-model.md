# Jobinn Business Model

**Document ID:** `00-product/06-business-model`  
**Product:** Jobinn — the easiest background job platform for developers  
**North-star DX:** `await jobs.enqueue(...)`  
**Status:** Draft for Phase 0 product sign-off  
**Audience:** Founders, product, GTM, finance, engineering leadership  
**Related docs:** [`07-pricing-strategy.md`](./07-pricing-strategy.md), [`08-competitor-analysis.md`](./08-competitor-analysis.md), [`09-feature-matrix.md`](./09-feature-matrix.md), [`docs/README.md`](../README.md)

---

## 1. Purpose

This document defines how Jobinn creates, delivers, and captures value as a durable background-work platform. It is the commercial counterpart to the product vision: developers should enqueue work with a single call; Jobinn schedules, retries, observes, and scales.

The business model must:

- Support a product-led growth (PLG) motion that converts developers without a sales call.
- Scale into a sales-assisted and enterprise motion without rewriting packaging or metering.
- Remain credible against Trigger.dev, Inngest, BullMQ Cloud, Temporal Cloud, AWS SQS+Lambda, Sidekiq, Celery, Cloudflare Queues, and adjacent orchestration/queue products.
- Encode unit economics early enough that architecture (Phase 2+), billing (Phase 4/11), and packaging decisions do not paint the company into a corner.

This is **documentation only**. No implementation code. Commercial decisions here constrain later metering, entitlements, and enterprise contract design.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G1 | Make Jobinn the default “enqueue and forget” layer for modern TypeScript/Node teams | Time-to-first-job &lt; 5 minutes; activation rate &gt; 40% of signups |
| G2 | Achieve PLG-native revenue with predictable expansion | Net revenue retention (NRR) ≥ 120% by Growth stage |
| G3 | Keep gross margins compatible with infra SaaS | Blended COGS ≤ 35% of revenue at scale; target ≥ 70% gross margin |
| G4 | Land enterprise without abandoning DX simplicity | Enterprise ACV growth without forcing all customers onto sales-only SKUs |
| G5 | Build optionality for marketplace / partner ecosystem | Partner-sourced pipeline ≥ 15% of new ARR by Year 3 (aspirational) |
| G6 | Avoid “cheap compute commodity” positioning | Price on outcomes (reliable executions + observability + DX), not raw vCPU alone |

### Non-goals (business)

- Competing primarily on lowest $/million executions vs hyperscalers.
- Becoming a general-purpose workflow BPM suite before core job reliability is excellent.
- Monetizing primarily via ads, data resale, or opaque marketplace take-rates early.

---

## 3. Scope

### In scope

- Business Model Canvas (BMC) and extended SaaS canvas.
- Value proposition vs competitive alternatives.
- Revenue streams, pricing motion linkage, cost structure, unit economics.
- Go-to-market: PLG, sales-assist, channels, partners.
- Marketplace / ecosystem phases (later).
- Value-exchange diagrams, risk register, implementation order for commercial systems.
- Interfaces between product entitlements and billing (conceptual).

### Out of scope

- Exact Stripe price IDs, tax engine configuration, or ledger schema (later phases).
- Legal entity structure, fundraising terms, or cap table.
- Implementation of metering pipelines (referenced only as requirements).

---

## 4. Requirements

### 4.1 Functional (commercial)

| ID | Requirement | Priority |
|----|-------------|----------|
| BR-01 | Support Free → Pro → Team → Enterprise packaging with clear upgrade paths | Must |
| BR-02 | Meter primary usage dimensions without surprising customers | Must |
| BR-03 | Allow self-serve upgrade/downgrade with prorations | Must |
| BR-04 | Support sales-assisted quotes, annual contracts, and custom entitlements | Must (Enterprise) |
| BR-05 | Attribute revenue to channel (organic, content, partner, sales) | Should |
| BR-06 | Expose usage forecasts and spend alerts to customers | Should |
| BR-07 | Support partner / reseller discount and referral credits later | Could |
| BR-08 | Marketplace listing revenue share later | Won’t (MVP) |

### 4.2 Non-functional (commercial systems)

| ID | Requirement | Notes |
|----|-------------|-------|
| BR-N1 | Billing accuracy ≥ 99.9% of metered events | Auditability required |
| BR-N2 | Entitlement checks fail closed for paid features, fail open only for Free-tier safety paths documented | Security + trust |
| BR-N3 | Multi-currency and tax readiness by Enterprise launch | Stripe Tax or equivalent |
| BR-N4 | Idempotent invoice generation | Prevent double charge on retries |

### 4.3 Decision: primary monetization thesis

**Selected:** Usage-anchored SaaS with platform fees (base subscription) + metered executions/compute + enterprise add-ons.

**Alternatives considered:**

| Alternative | Pros | Cons | Why not primary |
|-------------|------|------|-----------------|
| Pure seat-based | Familiar to B2B buyers | Misaligned with infra value; seats ≠ load | Seats are secondary |
| Pure usage, no base | Low friction | Spiky revenue; support cost underpriced | Need platform fee for support/SLA |
| Pure compute (serverless) | Maps to COGS | Commoditizes vs Cloudflare/AWS | DX + durability must be priced |
| Open-core + paid cloud | Community love | Fragmentation; support burden | Possible later; not Year-1 thesis |
| Marketplace-first | Network effects | Premature without demand density | Phase 3+ ecosystem |

**Tradeoff:** Platform fee + usage can feel “double billed.” Mitigation: Free tier generous enough for hobby; Pro includes substantial included executions; overage transparent.

---

## 5. Architecture (Commercial Architecture)

Jobinn’s commercial architecture separates **value creation** (product), **value delivery** (cloud runtime + DX), and **value capture** (billing + packaging).

```mermaid
flowchart TB
  subgraph ValueCreation["Value Creation"]
    DX["DX: await jobs.enqueue(...)"]
    REL["Reliability: retries, durability, schedules"]
    OBS["Observability: logs, metrics, traces"]
    ORG["Collaboration: orgs, RBAC, audit"]
  end

  subgraph ValueDelivery["Value Delivery"]
    CLOUD["Jobinn Cloud control plane"]
    RUN["Managed workers / queue fabric"]
    SDK["SDK + CLI"]
    DASH["Dashboard"]
  end

  subgraph ValueCapture["Value Capture"]
    PACK["Packaging & entitlements"]
    METER["Usage metering"]
    BILL["Billing & invoicing"]
    ENT["Enterprise contracts"]
  end

  DX --> CLOUD
  REL --> RUN
  OBS --> DASH
  ORG --> DASH
  SDK --> CLOUD
  CLOUD --> METER
  RUN --> METER
  METER --> BILL
  PACK --> BILL
  ENT --> BILL
```

### 5.1 Business Model Canvas (Osterwalder)

| Block | Jobinn content |
|-------|----------------|
| **Customer segments** | (1) Indie / hobby developers; (2) Startup engineering teams (5–50 engineers); (3) Mid-market platform/backend teams; (4) Enterprise platforms needing compliance, VPC, multi-region |
| **Value propositions** | Easiest durable jobs DX; automatic retries/schedules/observability; cloud without operating Redis/Bull/Celery; progressive power (queues → workflows → durable execution) |
| **Channels** | Docs/SEO, GitHub, Twitter/X/Discord, content (“jobs done right”), partner marketplaces, outbound for Enterprise |
| **Customer relationships** | Self-serve PLG + community; success engineering for Team+; named AE/CSM for Enterprise |
| **Revenue streams** | Subscriptions (Pro/Team), usage overages, Enterprise contracts, add-ons (SSO, dedicated regions, support tiers); later marketplace |
| **Key resources** | Brand/DX reputation, control plane IP, reliability SLOs, docs, SDK quality, brand trust |
| **Key activities** | Product R&D, reliability ops, developer education, billing/entitlements, security/compliance |
| **Key partnerships** | Cloud providers, observability vendors, agency/consultancies, framework ecosystems (Next.js, Nest, Remix), future marketplace authors |
| **Cost structure** | Compute/storage/egress, engineering, SRE, support, compliance, GTM, payment processing |

### 5.2 Extended SaaS canvas notes

- **Activation metric:** First successful job run + dashboard view within 24h.
- **Aha moment:** Failed job auto-retried and visible in UI without custom retry code.
- **Expansion levers:** More environments, more seats (Team), more volume, workflows, multi-region, SSO.
- **Contraction risks:** Sudden traffic spikes → bill shock; poor local-dev parity; lock-in fear.

---

## 6. Folder Structure (Commercial Documentation & Systems Ownership)

Conceptual ownership map for later implementation phases (not code):

```text
/docs/00-product/                 # Vision, ICP, business, pricing, competitors
/docs/04-backend/billing/         # Metering services, invoices, webhooks (later)
/docs/04-backend/entitlements/    # Plan gates, feature flags (later)
/docs/11-enterprise/              # Contracts, SSO, DPA, private networking (later)
/docs/08-devops/                  # Cost observability, FinOps (later)
```

| Artifact | Owner | Consumed by |
|----------|-------|-------------|
| Business model (this doc) | Product + Founders | Pricing, architecture cost models |
| Pricing strategy | Product + Finance | Billing services, dashboard |
| Competitor analysis | Product + Marketing | Positioning, sales battlecards |
| Feature matrix | Product + Eng | Roadmap prioritization |

---

## 7. Component Hierarchy (GTM & Commercial Components)

```text
Commercial System
├── Packaging
│   ├── Plans (Free, Pro, Team, Enterprise)
│   ├── Add-ons (SSO, extra retention, dedicated region)
│   └── Entitlement catalog
├── Metering
│   ├── Execution counters
│   ├── Compute-seconds / GB-seconds
│   ├── Retention days
│   ├── Seats
│   └── Region multipliers
├── Billing
│   ├── Subscription lifecycle
│   ├── Overage invoicing
│   ├── Credits & referrals
│   └── Enterprise invoices / PO
├── Growth
│   ├── PLG funnel
│   ├── In-product upgrade nudges
│   └── Community / content
└── Sales
    ├── Sales-assist playbooks
    ├── AE + SE motion
    └── Partner / channel desk
```

---

## 8. Data Flow (Money & Value)

### 8.1 Customer → value → revenue

1. Developer discovers Jobinn (docs, GitHub, comparison article).
2. Signs up Free; creates project; installs SDK; enqueues first job.
3. Platform executes job; meters usage; stores logs/metrics per retention policy.
4. Usage approaches Free limits → in-product upgrade prompt.
5. Customer upgrades to Pro/Team via self-serve checkout.
6. Continued usage generates overages or plan expansion.
7. Enterprise prospect hits Team limits / needs SSO → sales-assist → contract.

### 8.2 Mermaid: commercial data flow

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant Dash as Dashboard
  participant API as Control Plane API
  participant Meter as Metering
  participant Bill as Billing
  participant Sales as Sales Assist

  Dev->>Dash: Sign up (Free)
  Dev->>API: enqueue(job)
  API->>Meter: Record execution + compute
  Meter-->>Dash: Usage widgets
  Meter->>Bill: Aggregate period usage
  alt Under Free limits
    Bill-->>Dev: $0 invoice
  else Needs paid features / volume
    Dash->>Dev: Upgrade CTA
    Dev->>Bill: Checkout Pro/Team
  else Enterprise requirements
    Dash->>Sales: Request demo / quote
    Sales->>Bill: Custom contract + entitlements
  end
```

---

## 9. Sequence Diagrams

### 9.1 PLG conversion sequence

```mermaid
sequenceDiagram
  participant U as User
  participant M as Marketing Site
  participant A as Auth
  participant P as Product
  participant B as Billing

  U->>M: Land on docs / “vs Trigger.dev”
  U->>A: OAuth / email signup
  A->>P: Create org + sandbox project
  U->>P: First enqueue success
  P->>U: Activation email + dashboard tour
  P->>U: Soft limit warning at 80%
  U->>B: Upgrade to Pro
  B->>P: Entitlements expanded
```

### 9.2 Sales-assist expansion sequence

```mermaid
sequenceDiagram
  participant Champ as Champion Engineer
  participant Admin as Billing Admin
  participant AE as Account Executive
  participant SE as Solutions Engineer
  participant Legal as Customer Legal
  participant Jobinn as Jobinn Enterprise Desk

  Champ->>Admin: Request SSO / higher limits
  Admin->>Jobinn: Contact sales
  AE->>Champ: Discovery call
  SE->>Champ: Architecture review / PoC
  AE->>Legal: MSA + DPA + security pack
  Legal-->>AE: Redlines
  AE->>Admin: Quote + order form
  Admin->>Jobinn: Signed contract
  Jobinn->>Admin: Entitlements provisioned
```

---

## 10. Mermaid Diagrams (Value Exchange & Motions)

### 10.1 Value exchange map

```mermaid
flowchart LR
  subgraph Customers
    IND[Indie Dev]
    ST[Startup Team]
    ENT[Enterprise]
  end

  subgraph Jobinn
    PLAT[Reliable job platform]
    DX2[SDK / CLI / Docs]
    SUP[Support / SLA]
  end

  subgraph Money
    SUB[Subscription $]
    USE[Usage $]
    ACV[Enterprise ACV]
  end

  IND -->|time + feedback| PLAT
  ST -->|adoption + expansion| PLAT
  ENT -->|procurement + compliance needs| SUP
  PLAT --> DX2
  IND -->|optional Pro| SUB
  ST -->|Pro/Team + overage| SUB
  ST --> USE
  ENT --> ACV
  SUB --> Jobinn
  USE --> Jobinn
  ACV --> Jobinn
  Jobinn -->|features + reliability| Customers
```

### 10.2 PLG + sales-assist hybrid motion

```mermaid
flowchart TB
  ACQ[Acquisition: SEO, GitHub, content, community]
  ACT[Activation: first job &lt; 5 min]
  RET[Retention: reliability + observability]
  REV[Revenue: Free→Pro→Team]
  EXP[Expansion: volume, seats, workflows, regions]
  SA[Sales-assist trigger: SSO, VPC, custom SLA, security review]
  ENT2[Enterprise close]

  ACQ --> ACT --> RET --> REV --> EXP
  EXP --> SA --> ENT2
  RET -.->|champion love| SA
```

### 10.3 Partner / channel value exchange (Phase later)

```mermaid
flowchart LR
  PART[Agency / Cloud Partner]
  CUST[End Customer]
  JOB[Jobinn]

  PART -->|implements Jobinn for client| CUST
  CUST -->|pays subscription| JOB
  JOB -->|referral fee / co-sell MDF| PART
  PART -->|pipeline + credibility| JOB
  JOB -->|training + partner portal| PART
```

---

## 11. Database (Commercial Data Concepts)

Logical entities (implementation deferred to Phase 3/4):

| Entity | Purpose | Key attributes (conceptual) |
|--------|---------|-----------------------------|
| Organization | Billing & tenancy boundary | plan_id, billing_email, status |
| Subscription | Plan attachment | interval, seats, included_quotas |
| UsageRecord | Metered events | dimension, quantity, period, project_id |
| Invoice | Charge artifact | amount, currency, line_items |
| Entitlement | Feature gate | feature_key, limit, overage_policy |
| Contract | Enterprise agreement | ACV, term, custom_sla, regions |
| PartnerAccount | Channel | tier, discount_pct, referral_code |
| CreditLedger | Promos / referrals | balance, reason, expiry |

**Decision:** Organization is the billing account; projects inherit entitlements.  
**Alternative:** Per-project billing — rejected for MVP due to invoice sprawl and UX friction.  
**Tradeoff:** Multi-project cost allocation needs internal tags/reports later.

---

## 12. Interfaces

### 12.1 Entitlement interface (conceptual)

```text
EntitlementService.check(orgId, featureKey) -> { allowed, remaining, reason }
EntitlementService.consume(orgId, dimension, quantity, context) -> { ok, overage }
BillingService.getForecast(orgId, period) -> { projected_spend, confidence }
```

### 12.2 Packaging interface to product

| Feature key (examples) | Free | Pro | Team | Enterprise |
|------------------------|------|-----|------|------------|
| `jobs.enqueue` | Yes (quota) | Yes | Yes | Yes |
| `workflows.basic` | Limited | Yes | Yes | Yes |
| `sso.saml` | No | No | Add-on / No | Yes |
| `retention.days` | 3 | 14 | 30 | Custom |
| `regions.multi` | No | No | Limited | Yes |
| `audit.log.export` | No | No | Yes | Yes |
| `support.sla` | Community | Email | Priority | Custom |

### 12.3 Events (commercial)

| Event | Emitter | Consumers |
|-------|---------|-----------|
| `usage.threshold.crossed` | Metering | Dashboard, email, Slack webhook |
| `subscription.upgraded` | Billing | Entitlements, analytics |
| `subscription.canceled` | Billing | Entitlements, CS |
| `invoice.payment_failed` | Billing | Dunning, product soft-lock policy |
| `enterprise.contract.signed` | Sales ops | Provisioning |

---

## 13. API Design (Commercial / Billing Surface — Conceptual)

Public/product-facing (documented for later Phase 4):

| Endpoint (conceptual) | Purpose |
|-----------------------|---------|
| `GET /v1/billing/usage` | Current period usage by dimension |
| `GET /v1/billing/subscription` | Plan + renew date |
| `POST /v1/billing/checkout-session` | Self-serve upgrade |
| `POST /v1/billing/portal-session` | Stripe customer portal |
| `GET /v1/entitlements` | Effective feature limits |
| `POST /v1/enterprise/contact` | Sales-assist lead capture |

Internal:

| Endpoint / job | Purpose |
|----------------|---------|
| Usage rollup cron | Aggregate raw events → invoice lines |
| Dunning worker | Retry failed payments |
| Entitlement sync | Push plan changes to edge caches |

---

## 14. Events (Domain — Commercial)

See §12.3. Additional domain rules:

- **Idempotency:** Metering events carry `idempotency_key` (job attempt id + dimension).
- **Ordering:** Subscription changes apply before next entitlement check; brief eventual consistency window documented (&lt; 60s target).
- **Outbox:** Billing webhooks from Stripe ingested via outbox-safe processors (Phase 4).

---

## 15. Security

| Concern | Control |
|---------|---------|
| Billing data | PCI via Stripe; Jobinn never stores raw card data |
| Usage tampering | Server-side metering only; client-reported metrics are informational |
| Privilege escalation | Entitlement checks on control plane, not only UI |
| Partner discounts | Signed partner tokens; audit trail |
| Enterprise contracts | Least-privilege provisioning; break-glass admin audited |
| PII in invoices | Minimize; GDPR/CCPA deletion flows respect billing retention law |

**Decision:** Fail closed on paid feature access when entitlement service unavailable for &gt; N seconds; Free-tier enqueue may degrade with cached last-known quotas.  
**Tradeoff:** Availability vs revenue leakage — favor short cache TTL + alerts.

---

## 16. Performance

| Area | Target | Rationale |
|------|--------|-----------|
| Entitlement check latency | p99 &lt; 20ms (cached) | Must not slow `enqueue` |
| Usage ingest | Async; at-least-once | Protect API path |
| Invoice generation | &lt; 15 min after period close | Customer trust |
| Spend alert delivery | &lt; 5 min from threshold | Prevent bill shock |

**Cost performance (FinOps):** Per-execution COGS model must be updated quarterly; architecture chooses storage/compute that preserves ≥70% gross margin at Pro blended ARPU.

---

## 17. Testing

| Test type | What to validate |
|-----------|------------------|
| Unit | Quota math, proration rules, overage calculation |
| Contract | Stripe webhook signature + state machine |
| Integration | Upgrade → entitlement expand → enqueue succeeds |
| Load | Metering ingest under 10× spike |
| Chaos | Entitlement cache stale / billing outage behaviors |
| Acceptance | Free user cannot access SSO; Enterprise provision works |
| Finance QA | Sample invoices reconcile to raw usage within tolerance |

---

## 18. Revenue Streams (Detail)

### 18.1 Primary streams

| Stream | Description | Stage |
|--------|-------------|-------|
| Pro subscriptions | Self-serve monthly/annual | MVP+ |
| Team subscriptions | Higher limits, seats, collaboration | Growth |
| Usage overages | Executions / compute beyond included | MVP+ |
| Enterprise contracts | Platform fee + commit + add-ons | Growth/Enterprise |
| Support / SLA tiers | Packaged into Team/Enterprise | Growth |
| Private / dedicated region | Multiplier or fixed add-on | Enterprise |
| Extended retention / export | Add-on | Growth |
| Marketplace (templates, connectors) | Rev-share | Future |
| Professional services / migration | Optional, not core | Opportunistic |
| Training / certification | Partner enablement | Future |

### 18.2 Decision: overages vs hard caps

**Selected:** Soft caps with configurable overage for Pro/Team; hard caps on Free; Enterprise commits with burndown.

**Alternatives:** Always hard cap (poor DX); unlimited with fair use (legal ambiguity).  
**Tradeoff:** Overage requires excellent spend controls (alerts, kill switches).

---

## 19. Cost Structure

| Cost category | Drivers | Notes |
|---------------|---------|-------|
| Compute | Worker execution, control plane | Dominant COGS |
| Storage | Job payloads, logs, metrics | Retention tiers control |
| Network egress | Logs download, multi-region | Watch carefully |
| Datastores | Queues, Postgres, Redis/equivalent | Ops complexity |
| Observability vendor | Traces/metrics | Can pass through or absorb |
| Engineering / product | R&D | OpEx |
| SRE / on-call | SLO commitments | Scales with Enterprise |
| Support | Tickets, Discord, email | Plan-tiered |
| Compliance | SOC2, ISO, pen tests | Enterprise unlock |
| GTM | Content, ads, events, AE commissions | CAC |
| Payment processing | Stripe fees ~2.9% + fixed | Model into unit economics |
| Credits / free tier | Acquisition COGS | Cap abuse |

### 19.1 Decision: shared multi-tenant first

**Selected:** Multi-tenant control plane + pooled workers for Free/Pro/Team; dedicated options for Enterprise.

**Alternative:** Dedicated-by-default — higher COGS, slower PLG.  
**Tradeoff:** Noisy neighbor mitigation required (rate limits, isolation).

---

## 20. Unit Economics

### 20.1 Core definitions

| Metric | Definition |
|--------|------------|
| ARPU | Average revenue per paying org / month |
| ACPUE | Average COGS per execution (blended) |
| Gross margin | (Revenue − COGS) / Revenue |
| LTV | ARPU × gross margin × lifetime months |
| CAC | Fully loaded acquisition cost per paying org |
| LTV:CAC | Target ≥ 3:1 after Growth stage |
| Payback | Months to recover CAC; target ≤ 12 |
| Magic number | Net new ARR / prior quarter S&M spend |

### 20.2 Illustrative model (planning assumptions — not forecasts)

> Numbers are **planning hypotheses** for architecture/pricing constraints. Revalidate with real metering before public pricing launch.

| Plan | Assumed ARPU | Assumed COGS % | Gross margin | Notes |
|------|--------------|----------------|--------------|-------|
| Free | $0 | N/A (acq cost) | N/A | Cap executions + retention |
| Pro | $29–$79 | 25–40% | 60–75% | Volume sensitive |
| Team | $199–$499 | 20–35% | 65–80% | Seats + included usage |
| Enterprise | $2k–$15k+/mo | 15–30% | 70–85% | Commit + dedicated options |

### 20.3 Execution-level sketch

Assume blended ACPUE = $0.00002–$0.00008 depending on duration/memory.

| Included executions / mo | If charged at $0.0001 each | Implied value inclusion |
|--------------------------|----------------------------|-------------------------|
| 50k (Free-ish) | $5 | Acquisition subsidy |
| 500k (Pro) | $50 | Aligns with ~$49 Pro |
| 5M (Team) | $500 | Aligns with Team list |

**Decision:** Include generous executions in base price; price overages above marginal COGS × safety factor (e.g., 3–5×) while remaining competitive with Inngest/Trigger.dev.

**Anti-pattern:** Pricing overages below COGS to “win logos” — destroys margin on power users.

### 20.4 Free tier subsidy policy

| Rule | Policy |
|------|--------|
| Purpose | Education + activation, not production free hosting for unicorns |
| Abuse controls | Fair use, concurrency caps, email verification, anomaly detection |
| Conversion | Soft nudges at 80/100%; clear upgrade value (retention, concurrency, workflows) |
| Cutoff | Hard stop on Free; no silent overages |

---

## 21. Go-to-Market Motion

### 21.1 PLG (primary)

| Stage | Tactics |
|-------|---------|
| Awareness | Comparison pages, migration guides (BullMQ, Sidekiq, Celery, Inngest, Trigger.dev), open examples |
| Acquisition | GitHub stars, templates, `npx`/`npm` quickstart |
| Activation | Guided first job; local + cloud parity story |
| Retention | Reliability + beautiful dashboard; failure insights |
| Revenue | Usage-based upgrade moments; annual discount |
| Expansion | New projects, environments, Team seats, workflow adoption |

### 21.2 Sales-assist (secondary, triggered)

Triggers:

- SSO / SCIM request
- Security questionnaire / BAAs / DPA customization
- Spend forecast &gt; threshold (e.g., $1k/mo)
- Multi-region / VPC / private link
- Procurement requires MSA

Motion: AE + SE; PoC in customer account; ROI calculator (ops hours saved vs DIY BullMQ/Celery).

### 21.3 Decision: no pure sales-led for SMB

**Selected:** Self-serve always available up through Team.  
**Alternative:** Gate Team behind sales — rejected (slows PLG, fights DX brand).

---

## 22. Marketplace & Ecosystem (Later)

### Phase A — Content ecosystem (now–Growth)

- Official templates, example repos, community Discord.
- No paid marketplace.

### Phase B — Partner directory (Growth)

- Agencies certified on Jobinn.
- Referral codes; tracked attribution.

### Phase C — Marketplace (Future)

- Job templates, connectors (email, Stripe webhooks, DLQ helpers), workflow packs.
- Rev-share (e.g., 20% platform / 80% author) — finalize later.
- Security review for published connectors mandatory.

**Decision:** Do not build marketplace until ≥ N paying orgs and clear connector demand.  
**Tradeoff:** Delay network effects vs avoid empty-marketplace embarrassment.

---

## 23. Partner Channels

| Channel | Role | Economics |
|---------|------|-----------|
| Cloud marketplaces (AWS/GCP/Azure) | Procurement convenience | List price − marketplace fee |
| Vercel / framework partners | Co-marketing | MDF + referrals |
| Observability partners | Joint integrations | Co-sell |
| Agencies / freelance networks | Implementation | Referral % |
| Educators / course creators | Awareness | Affiliate credits |
| Open-source adjacent (BullMQ, etc.) | Interop narrative | Careful positioning — complement not attack maintainers unfairly |

---

## 24. Competitive Business Positioning (Summary)

| Competitor class | Their business posture | Jobinn response |
|------------------|------------------------|-----------------|
| Trigger.dev / Inngest | DX-forward cloud jobs/workflows | Match DX; differentiate on simplicity of mental model + packaging clarity |
| Temporal Cloud | Durable execution premium | Simpler path for “jobs first,” graduate to durable workflows |
| AWS SQS+Lambda / Step Functions | Infinite scale, complex DX | Abstract cloud complexity; opinionated defaults |
| BullMQ Cloud / DIY Redis | Infra familiarity | Eliminate ops tax; managed observability |
| Sidekiq / Celery | Language-ecosystem incumbents | Win polyglot via SDK later; first dominate Node/TS |
| Cloudflare Queues | Edge + cheap compute | Better job semantics, retries, dashboard depth |

Deep teardown: [`08-competitor-analysis.md`](./08-competitor-analysis.md). Pricing: [`07-pricing-strategy.md`](./07-pricing-strategy.md).

---

## 25. Risk Register (Business)

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Bill shock churn | Med | High | Alerts, forecasts, hard caps option |
| Hyperscaler feature bundling | Med | High | Superior DX + independent reliability story |
| Free tier abuse | High | Med | Caps, fraud systems |
| Underpriced power users | Med | High | Overage + commits; account reviews |
| Enterprise sales cycle cash lag | Med | Med | PLG cashflow backbone |
| Marketplace distraction | Med | Med | Explicit phase gates |
| Open-source DIY preference | High | Med | Migration tools + ROI content |

---

## 26. Future Expansion

- Usage credits marketplace for agencies.
- Committed-use discounts (CUD) like cloud vendors.
- Multi-product: “Jobinn Observability” pack, “Jobinn Workflows” SKU split if needed.
- Regional pricing for emerging markets (careful with arbitrage).
- Carbon-aware scheduling as premium differentiator (experimental).

---

## 27. Implementation Order (Commercial)

1. Define packaging dimensions and entitlement catalog (with Pricing doc).
2. Instrument metering events in architecture (even before billing UI).
3. Stripe subscriptions for Pro/Team self-serve.
4. Usage dashboards + threshold alerts.
5. Overage invoicing + annual plans.
6. Sales-assist CRM pipeline + quote→provision flow.
7. Enterprise contracts, SSO entitlements, custom invoices.
8. Partner referral attribution.
9. Marketplace (only after gates).

---

## 28. Review Checklist

- [ ] BMC complete and aligned with north-star DX
- [ ] Monetization thesis selected with alternatives/tradeoffs
- [ ] Revenue streams staged (MVP / Growth / Future)
- [ ] Cost structure and margin targets explicit
- [ ] Unit economics definitions + illustrative model present
- [ ] PLG + sales-assist hybrid documented with triggers
- [ ] Marketplace deferred with clear gates
- [ ] Partner channels sketched without over-commitment
- [ ] Value-exchange and motion Mermaid diagrams included
- [ ] Security/performance/testing for commercial systems covered
- [ ] Interfaces between entitlements and product defined conceptually
- [ ] Cross-links to pricing, competitors, feature matrix valid
- [ ] No implementation code included
- [ ] Decisions include alternatives and rationale

---

## Document Control

| Version | Date | Author role | Notes |
|---------|------|-------------|-------|
| 0.1 | 2026-09-09 | Principal PM / Architect | Initial business model for Phase 0 |
