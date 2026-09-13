# JobOrc Pricing Strategy

**Document ID:** `00-product/07-pricing-strategy`  
**Product:** JobOrc — the easiest background job platform for developers  
**North-star DX:** `await jobs.enqueue(...)`  
**Status:** Draft for Phase 0 product sign-off  
**Audience:** Product, finance, growth, engineering (billing/entitlements), sales  
**Related docs:** [`06-business-model.md`](./06-business-model.md), [`08-competitor-analysis.md`](./08-competitor-analysis.md), [`09-feature-matrix.md`](./09-feature-matrix.md)

---

## 1. Purpose

This document defines JobOrc’s pricing philosophy, metering dimensions, plan packaging, overage rules, fair-use policy, grandfathering, competitive posture, and experimentation framework.

Pricing must reinforce the product promise: durable background work feels as easy as a function call, and bills feel as predictable as a well-designed cloud product (Stripe-like clarity, Vercel-like upgrade moments—not AWS bill shock).

Constraints inherited from [`06-business-model.md`](./06-business-model.md):

- Platform fee + metered usage (not seats-only).
- PLG self-serve through Team; Enterprise sales-assist.
- Target gross margin ≥ 70% at scale; never sell below COGS structurally.

---

## 2. Goals

| Goal ID | Goal | Metric |
|---------|------|--------|
| P1 | Developers understand the bill in &lt; 2 minutes | Qualitative usability + support ticket rate |
| P2 | Free tier converts without trapping production abuse | Free→Paid conversion 2–5%+; abuse rate controlled |
| P3 | Pro is the obvious default for indie/startup production | Pro share of paid orgs ≥ 60% early |
| P4 | Team unlocks collaboration & higher limits, not artificial feature hostage | Seat expansion + NRR |
| P5 | Enterprise pricing is flexible without shadow SKUs exploding | &lt; 20 entitlement keys initially |
| P6 | Competitive vs Trigger.dev / Inngest / BullMQ Cloud on value, not race-to-bottom | Win rate on price objections |
| P7 | Architecture can meter chosen dimensions cheaply | Metering COGS &lt; 2% of revenue |

---

## 3. Scope

### In scope

- Philosophy and principles.
- Metering dimensions and formulas.
- Free / Pro / Team / Enterprise packaging matrix.
- Overage, fair use, credits, annual discounts, grandfathering.
- Competitive pricing comparison tables (indicative).
- Experiments and anti-patterns.
- Mermaid packaging diagrams.
- Interfaces for entitlements and billing.
- Security, performance, testing of pricing systems.
- Implementation order and review checklist.

### Out of scope

- Final public dollar amounts locked forever (launch prices will be validated; this doc sets structure + provisional list prices).
- Tax/VAT configuration details.
- Implementation code.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| PR-01 | Single primary mental model: “jobs run; you pay for runs + heavy compute + retention” | Must |
| PR-02 | Every paid plan includes a meaningful execution allowance | Must |
| PR-03 | Free plan hard-caps; never silent charges | Must |
| PR-04 | Pro/Team default to overage-on with spend limits configurable | Must |
| PR-05 | Seat metering only where collaboration value is real (Team+) | Must |
| PR-06 | Region multipliers explicit for multi-region | Should |
| PR-07 | Workflows not double-charged confusingly vs step executions | Must |
| PR-08 | Public pricing page parity with entitlements service | Must |
| PR-09 | Grandfathering policy documented before first price change | Should |
| PR-10 | Experiment framework with guardrails | Should |

### Decision: provisional list prices are labeled “indicative”

Public launch may adjust ±30% after willingness-to-pay research. Structure (dimensions + tiers) is more durable than absolute numbers.

---

## 5. Architecture (Pricing System Architecture)

```mermaid
flowchart TB
  subgraph ProductUsage["Product Usage"]
    ENQ[enqueue / schedule / workflow step]
    RUN[worker execution]
    LOG[logs & metrics retained]
  end

  subgraph MeteringPlane["Metering Plane"]
    RAW[Raw usage events]
    AGG[Period aggregations]
    QUOTA[Quota & spend guards]
  end

  subgraph CommercialPlane["Commercial Plane"]
    PLAN[Plan catalog]
    ENT[Entitlements]
    PRICE[Price book]
    INV[Invoices]
  end

  ENQ --> RAW
  RUN --> RAW
  LOG --> RAW
  RAW --> AGG
  AGG --> QUOTA
  QUOTA --> ENT
  PLAN --> ENT
  PRICE --> INV
  AGG --> INV
  ENT --> ProductUsage
```

### 5.1 Principles (Pricing Philosophy)

1. **Value-aligned:** Charge for outcomes customers recognize (executions, durability, retention, collaboration), not opaque “platform units.”
2. **Predictable:** Included allowances + visible overage rates + hard spend caps.
3. **Progressive disclosure:** Free teaches; Pro ships; Team collaborates; Enterprise complies.
4. **No hostage features:** Security basics (API keys, audit of critical actions) available appropriately; SSO/SAML is Enterprise-grade for good reason, not arbitrary.
5. **Margin-aware:** Every dimension maps to a COGS driver.
6. **DX-safe:** Pricing must not force awkward API shapes (e.g., avoiding “batch everything to save money” hacks that break semantics).
7. **Honest comparisons:** Publish how JobOrc counts an “execution” vs competitors.

### 5.2 Decision: what is an “execution”?

**Selected definition:** One billable execution = one successful or failed **attempt** of a job or workflow step that entered a running state (including retries as separate attempts), excluding pure debounce/cancel-before-run.

**Alternatives:**

| Definition | Pros | Cons |
|------------|------|------|
| Per job (all retries free) | Simple | Encourages infinite retry abuse |
| Per attempt | Aligns with COGS | Customers fear retries |
| Per successful completion only | Marketing friendly | Failed work still costs us |
| Wall-clock compute only | Precise COGS | Harder mental model |

**Mitigation for retry fear:** Retry storm detection; default max attempts; dashboard shows attempt costs; Free hard caps.

**Workflows:** Each step attempt meters as an execution; parent workflow orchestration overhead may include a small “workflow run” fee later—**Won’t** for MVP to avoid double-think. Revisit if orchestration COGS is material.

---

## 6. Folder Structure (Pricing Artifacts)

```text
/docs/00-product/07-pricing-strategy.md    # This document
/docs/00-product/06-business-model.md      # Monetization thesis
/docs/04-backend/billing/                  # Later: metering & invoices
/docs/04-backend/entitlements/             # Later: plan gates
/docs/11-enterprise/commercial/            # Later: MSA price schedules
```

---

## 7. Component Hierarchy (Price Book)

```text
Price Book
├── Plans
│   ├── Free
│   ├── Pro
│   ├── Team
│   └── Enterprise (custom)
├── Dimensions
│   ├── Executions (attempts)
│   ├── Compute (GB-seconds or equivalent)
│   ├── Retention (log/metrics days)
│   ├── Seats (Team+)
│   ├── Regions (active regions)
│   ├── Workflows (feature gate; metering via steps)
│   ├── Concurrency
│   └── Support SLA
├── Add-ons
│   ├── Extra retention
│   ├── SSO (if not in Enterprise)
│   ├── Dedicated / private networking
│   └── Audit export / SIEM
└── Policies
    ├── Fair use
    ├── Overage
    ├── Credits
    └── Grandfathering
```

---

## 8. Data Flow

1. Job attempt starts → emit `usage.execution` (+ compute start).
2. Attempt ends → emit compute duration/memory.
3. Logs stored → retention dimension charged by stored bytes × days (or simplified “retention tier”).
4. Aggregator rolls up to billing period.
5. Quota guard compares to included amounts + spend cap.
6. Invoice lines: base subscription + overages + add-ons.

```mermaid
flowchart LR
  A[Attempt lifecycle] --> B[Usage events]
  B --> C[Aggregator]
  C --> D{Within included?}
  D -->|Yes| E[No overage line]
  D -->|No| F[Overage line item]
  C --> G[Spend cap check]
  G -->|Exceeded| H[Block or notify per policy]
  F --> I[Invoice]
  E --> I
```

---

## 9. Sequence Diagrams

### 9.1 Soft limit → overage

```mermaid
sequenceDiagram
  participant SDK
  participant API
  participant Quota
  participant Meter
  participant Notify

  SDK->>API: enqueue
  API->>Quota: check concurrency + spend cap
  Quota-->>API: allow
  API->>Meter: record execution start
  Note over Meter: Period usage hits 100% included
  Meter->>Notify: threshold 100%
  Notify-->>SDK: Dashboard banner / webhook
  API->>Meter: subsequent executions → overage flag
```

### 9.2 Free hard cap

```mermaid
sequenceDiagram
  participant SDK
  participant API
  participant Quota

  SDK->>API: enqueue
  API->>Quota: check Free remaining
  Quota-->>API: remaining = 0
  API-->>SDK: 402 / 429 with upgrade URL
```

---

## 10. Mermaid (Packaging)

```mermaid
flowchart TB
  FREE[Free<br/>Learn & prototype<br/>Hard caps]
  PRO[Pro<br/>Ship to production<br/>Overage + spend caps]
  TEAM[Team<br/>Collaborate<br/>Seats + higher limits]
  ENT[Enterprise<br/>Compliance & scale<br/>Custom commit]

  FREE -->|hits caps / needs retention| PRO
  PRO -->|needs SSO path / seats / shared ownership| TEAM
  TEAM -->|security review / multi-region / MSA| ENT
  PRO -.->|high volume alone| ENT
```

```mermaid
quadrantChart
    title Packaging emphasis
    x-axis Low volume --> High volume
    y-axis Individual --> Organization
    quadrant-1 Team / Enterprise
    quadrant-2 Enterprise
    quadrant-3 Free
    quadrant-4 Pro
    Free: [0.2, 0.25]
    Pro: [0.55, 0.35]
    Team: [0.6, 0.7]
    Enterprise: [0.85, 0.85]
```

---

## 11. Database (Pricing Catalog Concepts)

| Entity | Purpose |
|--------|---------|
| Plan | Free/Pro/Team/Enterprise template |
| PricePoint | Currency + interval + amount |
| IncludedQuota | Dimension → quantity |
| OverageRate | Dimension → unit price |
| AddOn | Optional SKU |
| EntitlementOverride | Enterprise custom |
| SpendLimit | Customer-configured guard |
| Promotion | Coupons / startup credits |
| GrandfatherRecord | Plan version pinned to org |

---

## 12. Interfaces

```text
PriceBook.getPlan(planId) -> PlanDefinition
Quota.remaining(orgId, dimension) -> number | "unlimited"
Quota.authorize(orgId, dimension, qty, opts) -> Allow | Deny(reason)
SpendPolicy.authorize(orgId, estimatedCost) -> Allow | Deny
InvoicePreview(orgId, period) -> LineItem[]
```

### Validation rules

| Rule | Detail |
|------|--------|
| Non-negative quotas | Included amounts ≥ 0 |
| Overage requires rate | If overage enabled, rate must exist |
| Free forbids overage | Enforced in catalog |
| Seat minimum | Team seats ≥ 1 (or ≥ 3 if packaging chooses) |
| Currency consistency | Invoice currency matches subscription |

### Error codes (conceptual)

| Code | Meaning |
|------|---------|
| `quota_exceeded` | Free hard cap or hard-cap mode |
| `spend_limit_exceeded` | Customer guardrail |
| `feature_not_entitled` | Plan lacks feature |
| `seat_limit_exceeded` | Team seats full |
| `region_not_entitled` | Region not purchased |

---

## 13. API Design (Conceptual)

| API | Notes |
|-----|-------|
| `GET /v1/pricing/catalog` | Public plan matrix |
| `GET /v1/billing/usage?period=` | Dimension breakdown |
| `POST /v1/billing/spend-limits` | Set hard monthly $ cap |
| `POST /v1/billing/preview` | Preview upgrade / overage |
| `GET /v1/billing/invoices` | History |

---

## 14. Events

| Event | Use |
|-------|-----|
| `quota.warning.80` | Email/Slack |
| `quota.warning.100` | Upgrade CTA |
| `spend_limit.hit` | Pause overage or block |
| `plan.version.grandfathered` | Support visibility |
| `price_experiment.exposure` | Analytics |

---

## 15. Security

- Prevent clients from choosing cheaper metering paths via API abuse (server-side classification of execution vs workflow step).
- Promo code brute-force rate limits.
- Partner discount codes scoped and audited.
- Enterprise custom rates visible only to org admins.
- Do not leak other tenants’ pricing experiments.

---

## 16. Performance

- Hot-path quota checks cached (org entitlements) with short TTL.
- Heavy aggregation offline.
- Pricing catalog CDN-cached for marketing site.

---

## 17. Testing

| Case | Expected |
|------|----------|
| Free at limit | Enqueue denied |
| Pro overage | Allowed; line item appears |
| Spend cap $0 overage | Denied after included |
| Mid-cycle upgrade | Proration correct |
| Annual discount | 15–20% applied once |
| Grandfathered org | Old rates after global change |
| Workflow 3 steps × 2 attempts | 6 executions metered |
| Seat invite beyond limit | Blocked |

---

## 18. Metering Dimensions (Deep Dive)

| Dimension | What it meters | COGS driver | Customer intuition | MVP? |
|-----------|----------------|-------------|--------------------|------|
| **Executions** | Job/step attempts | Compute scheduling + runtime | “How many times did work run?” | Must |
| **Compute** | GB-seconds (or vCPU-seconds) | Workers | “Long/heavy jobs cost more” | Should (MVP light: duration buckets) |
| **Retention** | Days logs/metrics kept | Storage | “How long can I debug?” | Must |
| **Seats** | Billable members in org | Support + collaboration features | “Who can access dashboard?” | Team+ |
| **Regions** | Active deployment regions | Multi-region infra | “Where do jobs run?” | Growth |
| **Workflows** | Feature entitlement; steps→executions | Orchestration | “Can I chain jobs?” | Must (feature), meter via steps |
| **Concurrency** | Max in-flight executions | Capacity reservation | “How parallel?” | Must |
| **Projects / Environments** | Count of projects/envs | Control plane | “Staging vs prod” | Should |
| **Egress** | Log download / payload out | Network | Advanced | Could |
| **Support SLA** | Response time class | People | Enterprise | Enterprise |

### 18.1 Decision: MVP metering set

**Selected MVP:** Executions + concurrency caps + retention tier + seats (Team) + feature gates.  
**Compute:** Start with **duration buckets** (e.g., ≤1s, ≤10s, ≤60s, ≤15m) rather than full GB-seconds to ship faster—document migration path to GB-seconds.  
**Alternative:** Full GB-seconds at MVP — more accurate, slower.  
**Tradeoff:** Buckets are coarser; communicate clearly on pricing page.

### 18.2 Formula sketches

```text
billable_executions = count(attempts where state entered RUNNING)

compute_units_mvp = sum(bucket_weight(attempt.duration))

overage_exec = max(0, billable_executions - included_executions) * rate_exec

subscription = base_plan_price * interval_factor + seats * seat_price
+ addons + overage_exec + overage_compute + retention_addon
```

---

## 19. Plan Packaging (Indicative)

> **Indicative USD list prices** for planning. Validate before public launch. Annual = ~2 months free (≈16.7% off) or explicit 20% off.

### 19.1 Free

| Attribute | Value |
|-----------|-------|
| Price | $0 |
| Included executions | 10,000–50,000 / mo (pick one at launch; propose **25,000**) |
| Concurrency | 2–5 |
| Retention | 1–3 days |
| Projects | 1–2 |
| Schedules | Limited (e.g., 5) |
| Workflows | Basic only / limited steps |
| Seats | 1 |
| Support | Community / docs |
| Overage | **None** (hard cap) |
| Branding | “Powered by JobOrc” optional later — **Won’t** force early |
| Purpose | Learning, demos, tiny hobby |

### 19.2 Pro — indicative $49 / mo ($470 / yr)

| Attribute | Value |
|-----------|-------|
| Included executions | 500,000 / mo |
| Overage | $0.00008–$0.00012 / execution (indicative) |
| Compute buckets | Included soft; overage rates published |
| Concurrency | 50–100 |
| Retention | 14 days (addon to 30) |
| Projects / envs | Generous (e.g., 10) |
| Schedules | High / unlimited fair use |
| Workflows | Yes |
| Seats | 1–3 included (solo + occasional collaborator) |
| Support | Email |
| Spend limits | Configurable |
| SSO | No |

**Decision:** Pro priced as “production for startups,” not toy.  
**Alternative:** $29 Pro — higher conversion, worse margin / support load. Revisit via experiment.

### 19.3 Team — indicative $299 / mo ($2,990 / yr)

| Attribute | Value |
|-----------|-------|
| Base includes | Everything in Pro at higher quotas |
| Included executions | 3,000,000 / mo |
| Seats | 5 included; +$15–$25 / seat / mo |
| Retention | 30 days |
| Concurrency | 250–500 |
| Roles / RBAC | Yes |
| Audit log | Yes (retention limited) |
| Shared queues visibility | Yes |
| Priority support | Yes (business hours) |
| SSO | Add-on or Enterprise-only — **Decision:** SAML SSO = Enterprise; Team gets Google/GitHub org SSO if cheap |
| Environments | Prod/stage/dev first-class |

### 19.4 Enterprise — custom (indicative floor $2,000 / mo or $24k / yr commit)

| Attribute | Value |
|-----------|-------|
| Pricing | Commit + usage burndown + platform fee |
| Executions | Custom included; volume discounts |
| Regions | Multi-region; data residency options |
| Networking | Private link / VPC peering options |
| Security | SAML/SCIM, SIEM export, custom retention |
| SLA | Custom uptime + support response |
| MSA / DPA / security pack | Yes |
| Dedicated success | CSM optional by ACV |
| On-prem / self-host | **Won’t** early; evaluate later as SKU |

---

## 20. Packaging Matrix (Features × Plans)

| Capability | Free | Pro | Team | Enterprise |
|------------|------|-----|------|------------|
| `jobs.enqueue` | Quota | Yes | Yes | Yes |
| Schedules / cron | Limited | Yes | Yes | Yes |
| Retries / backoff | Yes | Yes | Yes | Yes |
| Priority queues | No / limited | Yes | Yes | Yes |
| Rate limits | Basic | Yes | Yes | Yes |
| Workflows | Limited | Yes | Yes | Yes |
| Durable execution primitives | No | Partial | Yes | Yes |
| Dashboard | Basic | Full | Full | Full + admin |
| Metrics / logs | Short retention | 14d | 30d | Custom |
| SDK | Yes | Yes | Yes | Yes |
| CLI | Yes | Yes | Yes | Yes |
| Org members | 1 | ≤3 | Seats | Unlimited* |
| RBAC | — | Basic | Yes | Advanced |
| SSO SAML | No | No | No | Yes |
| SCIM | No | No | No | Yes |
| Multi-region | No | No | Limited | Yes |
| Audit export | No | No | Yes | Yes |
| HIPAA / BAA | No | No | No | Optional |
| SLA | Best effort | Best effort | Priority | Custom |
| Overage | No | Yes | Yes | Commit |

\*Subject to contract and fair use.

---

## 21. Overage & Fair Use

### 21.1 Overage policy

| Plan | Default | Customer controls |
|------|---------|-------------------|
| Free | Hard cap | Upgrade |
| Pro | Overage on | Spend limit, hard-cap toggle |
| Team | Overage on | Spend limit, hard-cap toggle, admin alerts |
| Enterprise | Commit burndown; pre-negotiated overage | Custom |

### 21.2 Fair use (qualitative + enforceable)

Prohibited / constrained:

- Cryptomining, abuse, malware distribution.
- Extremely high enqueue with zero runtime (metadata spam)—metered and rate-limited.
- Using Free as CDN / unlimited cron for commercial SaaS at scale.
- Shared Free accounts across many production companies.

**Decision:** Publish fair-use examples; enforce with rate limits + human review for edge cases.  
**Alternative:** Pure contractual fair use without technical caps — insufficient for Free.

### 21.3 Credits

| Credit type | Use |
|-------------|-----|
| Startup program | 3–12 months Pro credits |
| Migration credit | Switch from competitor |
| Referral | Both sides credit |
| Incident goodwill | Outage compensation |
| Experiment coupons | Time-boxed |

Credits apply to subscription first, then overage.

---

## 22. Grandfathering

| Change type | Policy |
|-------------|--------|
| Price increase on existing plan | 60–90 day notice; optional grandfather 6–12 months |
| Quota decrease | Avoid; if needed, grandfather until renewal |
| Feature move to higher tier | Grandfather existing users ≥ 12 months when possible |
| Dimension definition change (what counts as execution) | Version metering; show dual estimate during transition |
| Plan retirement | Migrate path + incentive |

**Decision:** Store `price_book_version` on subscription.  
**Tradeoff:** Operational complexity vs trust.

---

## 23. Competitive Pricing Comparison (Indicative)

> Competitor prices change frequently. Treat as **posture** comparison for strategy, not a live price scraper. Re-verify before launch marketing claims.

### 23.1 Posture table

| Vendor | Primary model | Free tier posture | Paid entry posture | Enterprise | JobOrc implication |
|--------|---------------|-------------------|--------------------|------------|--------------------|
| Trigger.dev | Usage + cloud | Generous DX-led free | Mid-market cloud jobs | Yes | Match clarity; compete on simplicity + packaging |
| Inngest | Events/steps usage | Free with limits | Usage-heavy | Yes | Explain execution vs event counting clearly |
| Temporal Cloud | Actions / storage | Limited trial | Premium durable exec | Strong | Stay cheaper/simpler for job-centric workloads |
| AWS SQS+Lambda | Pay-per-use à la carte | Always free tiers piecemeal | Very cheap at scale | Native | Compete on total cost of ownership + DX, not raw invoke $ |
| Google Cloud Tasks | Ops + downstream compute | GCP free tier | Cheap ops | Native | Same TCO story |
| Azure Queue/Functions | À la carte | Free tier pieces | Cheap | Native | Same |
| Cloudflare Queues + Workers | Requests / CPU | Generous edge free | Low $ | Yes | Compete on job semantics + observability depth |
| BullMQ Cloud | Hosted Redis/jobs | Limited | Infra-ish pricing | Possible | Compete on full platform (workflows, DX) |
| Sidekiq (OSS + Pro/Ent) | License seats | OSS free | Sidekiq Pro license | Enterprise gem | Compete vs Ruby ops burden; not license $ alone |
| Celery DIY | Engineering time | OSS | Hidden ops cost | — | Price against eng hours |
| QStash (Upstash) | Messages | Free tier | Simple usage | — | Compete on deeper job platform |
| Render Cron / Railway | Platform add-on | With host plans | Bundled | — | Compete when jobs outgrow cron |

### 23.2 TCO narrative table (qualitative)

| Approach | Cash $ | Eng ops hours | Reliability tooling | Hiring specialization |
|----------|--------|---------------|---------------------|------------------------|
| DIY BullMQ/Celery/Sidekiq | Low software $ | High | Build yourself | Queue experts |
| Hyperscaler glue | Low–med | Med–high | CloudWatch etc. | Cloud architects |
| Temporal | Med–high | Med | Excellent for workflows | Workflow expertise |
| JobOrc | Med | Low | Included | Minimal |

JobOrc prices for **TCO win**, not always lowest invoice line.

### 23.3 Packaging comparison (simplified)

| Capability priced | JobOrc | Trigger-like | Inngest-like | Temporal Cloud | SQS+Lambda |
|-------------------|--------|--------------|--------------|----------------|------------|
| DX simplicity | Primary | Primary | Primary | Secondary | Low |
| Durable workflows | Growth path | Strong | Strong | Primary | Step Functions extra |
| Observability included | Yes | Yes | Yes | Partial + tools | DIY |
| Predictable invoice | Goal | Mixed | Mixed | Mixed | Often poor |
| Multi-language | Roadmap | TS-forward | TS-forward | Strong | Strong |

---

## 24. Pricing Experiments

| Experiment | Hypothesis | Guardrail |
|------------|------------|-----------|
| Pro $39 vs $49 vs $59 | Elasticity of entry ARPU | Monitor margin + support load |
| Free 10k vs 25k vs 50k exec | Activation vs abuse | Abuse rate, conversion |
| Annual 15% vs 20% | Cash collection | Churn of monthly |
| Seat price $15 vs $25 | Team expansion | Attachment rate |
| Hard-cap default vs overage default on Pro | Bill shock vs surprise blocks | Support tickets, churn reason codes |
| Compute buckets vs flat execution-only | Willingness for heavy jobs | Power-user churn |

**Rules:** One primary experiment at a time for Free/Pro; Enterprise custom excluded; always log `price_experiment.exposure`; never experiment on metering honesty (counting definitions).

---

## 25. Anti-Patterns (Do Not Do)

| Anti-pattern | Why harmful |
|--------------|-------------|
| Hidden dimensions | Destroys trust |
| Punitive retry billing without defaults | Fear-driven under-use |
| Moving core reliability features behind Enterprise only | Hurts PLG brand |
| Unlimited free compute | Bankruptcy via abuse |
| Per-seat for Pro solo developers | Friction |
| Fourteen overlapping SKUs | Sales & eng complexity |
| Pricing that forces batching hacks | Corrupts job semantics |
| Lifetime deals | Unmodeled COGS liability |
| Discounting below COGS for logos | Margin death spiral |
| Different execution definitions in marketing vs billing | Legal/trust risk |

---

## 26. Future Expansion

- GB-second precise compute metering.
- Reserved concurrency purchases.
- Committed use discounts (1-year / 3-year).
- Regional price localization.
- Marketplace rev-share SKUs.
- Carbon-based scheduling premium (experimental).
- Separate Workflows SKU only if packaging confusion demands.

---

## 27. Implementation Order

1. Freeze dimension definitions + execution counting RFC.
2. Entitlement catalog + plan matrix in docs → config.
3. Metering events in architecture design (Phase 2/4).
4. Stripe Products/Prices for Free/Pro/Team.
5. Usage dashboard + 80/100% alerts.
6. Overage + spend limits.
7. Annual plans + startup credits.
8. Team seats metering.
9. Enterprise quotes + overrides.
10. Grandfathering versioning before first price change.
11. Experiment framework.

---

## 28. Review Checklist

- [ ] Philosophy principles explicit and aligned with DX
- [ ] Execution definition decided with alternatives
- [ ] MVP metering set chosen with tradeoffs
- [ ] Free/Pro/Team/Enterprise matrix complete
- [ ] Overage vs hard-cap rules clear
- [ ] Fair use enforceable, not hand-wavy only
- [ ] Grandfathering policy present
- [ ] Competitive posture tables included (with caveat)
- [ ] Experiments + anti-patterns documented
- [ ] Mermaid packaging diagrams present
- [ ] Interfaces/errors/security/performance/testing covered
- [ ] Indicative prices labeled as non-final
- [ ] Cross-links to business model & competitors
- [ ] No implementation code
- [ ] Implementation order sequenced

---

## Document Control

| Version | Date | Author role | Notes |
|---------|------|-------------|-------|
| 0.1 | 2026-09-09 | Principal PM / Architect | Initial pricing strategy for Phase 0 |
