# Value Proposition — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P0-05` |
| **Phase** | 0 — Product Vision & Foundation |
| **Status** | Draft complete |
| **Owner** | Product |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-product-vision.md`](./01-product-vision.md), [`02-problem-statement.md`](./02-problem-statement.md), [`03-customer-personas.md`](./03-customer-personas.md), [`04-product-positioning.md`](./04-product-positioning.md) |
| **Blocks** | Pricing narrative, Phase 10 claim tests, GTM ROI calculator |

---

## 1. Purpose

This document turns Jobinn’s vision and positioning into **falsifiable value propositions**: who gets what value, how life changes before/after, how ROI is modeled, what differentiates us (as hypotheses), and what proof we must produce before marketing claims go public.

If Positioning answers “how we speak,” Value answers “why a buyer pays — and how we know we’re not lying.”

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| GVa-1 | Map value props to personas P1–P8 |
| GVa-2 | Provide before/after narratives tied to FM-* failure modes |
| GVa-3 | Publish an ROI model with explicit assumptions |
| GVa-4 | List differentiation hypotheses and kill criteria |
| GVa-5 | Define proof requirements for every public claim class |

---

## 3. Scope

### In scope

Value props, ROI, differentiation hypotheses, proof matrix, value chain, packaging implications (not final prices), testing of claims.

### Out of scope

Final price points, discounting policy, accounting revenue recognition, implementation of billing meters (Phase 4).

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| RVa-01 | Persona-specific value tables |
| RVa-02 | Before/after for ≥4 journeys |
| RVa-03 | ROI model with sensitivity notes |
| RVa-04 | Differentiation hypotheses with metrics |
| RVa-05 | Proof requirements matrix |
| RVa-06 | Mermaid value chain |
| RVa-07 | Alternatives for monetizable value metrics |

---

## 5. Architecture (Value System View)

```mermaid
flowchart TB
  PAIN[Problem FM-* + ops tax] --> RELIEF[Jobinn capabilities]
  RELIEF --> OUT[Outcomes]
  OUT --> VAL[Economic + emotional value]
  VAL --> PAY[Willingness to pay]
  PAY --> PACK[Packaging / entitlements]
  OUT --> PROOF[Evidence]
  PROOF --> TRUST[Claim authorization]
  TRUST --> MSG[Public messaging]
```

### 5.1 Decision: value metric primary = eng-time + incident risk, secondary = infra spend

| Primary value metric | Pros | Cons | Decision |
|----------------------|------|------|----------|
| Infra $ saved vs Redis | Easy to show | Often small; loses deals | Secondary only |
| Eng hours returned | Matches true TCO | Harder to measure | **Primary** |
| Revenue lift from faster features | Compelling | Attribution fuzzy | Complementary story |
| Risk reduction (incidents) | CFO/CTO relevant | Needs baselines | **Co-primary** |

---

## 6. Core Value Proposition (Universal)

> **Jobinn returns engineering time and reduces operational risk** by making durable background work a productized platform capability — so teams ship async features with `await jobs.enqueue(...)` instead of building and babysitting queues, workers, retries, schedulers, and dashboards.

### Supporting value legs

| Leg | Value |
|-----|-------|
| Speed | Minutes to first reliable job |
| Reliability | Retries, durability, fewer silent failures |
| Visibility | Debug async like sync |
| Leverage | One pattern across squads |
| Control | Rate limits, priority, org governance |
| Growth path | Workflows + enterprise without replatform |

---

## 7. Value Props by Persona

### 7.1 Summary matrix

| Persona | Primary value | Secondary value | Monetization hook |
|---------|---------------|-----------------|-------------------|
| P1 Indie | Ship faster alone | Sleep at night | Self-serve subscription |
| P2 Backend | Less heroics | Shared patterns | Team plan seats/usage |
| P3 Staff | Correct semantics | Future-proof path | Influence on std platform |
| P4 Platform | Paved road leverage | Decommission DIY fleets | Org enterprise plan |
| P5 SRE | Load control + signal | Less toil | Platform reliability story |
| P6 CTO | Velocity + risk | Headcount avoidance | Annual contract |
| P7 Architect | Control + compliance path | Standardization | Enterprise agreement |
| P8 Agency | Delivery margin | Clean handoff | Per-project orgs |

### 7.2 Detailed persona value tables

#### P1 — Indie Hacker

| Dimension | Detail |
|-----------|--------|
| Value prop | “Add production-grade jobs without becoming your own platform team.” |
| Tangible | Hours/week not spent on Redis/workers |
| Emotional | Confidence at launch |
| Proof | TTFRJ demo; retry visibility |
| Risk if unmet | Churn to free DIY |

#### P2 — Startup Backend Eng

| Dimension | Detail |
|-----------|--------|
| Value prop | “One enqueue pattern; org-wide defaults; shareable job debugging.” |
| Tangible | Reduced interrupts; faster MTTR |
| Emotional | Stop being the jobs firefighter |
| Proof | Squads adopt same SDK; support uses dashboard links |
| Risk if unmet | Shadow DIY persists |

#### P3 — Staff Engineer

| Dimension | Detail |
|-----------|--------|
| Value prop | “Semantics you can stake an ADR on, with a durable execution upside.” |
| Tangible | Fewer conflicting queue standards |
| Emotional | Professional pride / reduced regret |
| Proof | Public delivery semantics; workflow roadmap integrity |
| Risk if unmet | Temporal-only decision |

#### P4 — Platform Engineer

| Dimension | Detail |
|-----------|--------|
| Value prop | “A paved road that squads actually like, with governance hooks.” |
| Tangible | Internal platform FTE avoided |
| Emotional | Political win |
| Proof | Pilot migration; quota/RBAC demo |
| Risk if unmet | Build internal thin wrapper forever |

#### P5 — DevOps / SRE

| Dimension | Detail |
|-----------|--------|
| Value prop | “Async systems you can operate under stress.” |
| Tangible | Pause/rate-limit; curated metrics; fewer pages |
| Emotional | Sense of control |
| Proof | Game-day load shed |
| Risk if unmet | Veto |

#### P6 — CTO

| Dimension | Detail |
|-----------|--------|
| Value prop | “Buy back roadmap by deleting queue ops as a product line.” |
| Tangible | Eng-weeks + fewer Sev2s |
| Emotional | Lower anxiety vs board velocity asks |
| Proof | ROI model + champion demo |
| Risk if unmet | “Hire one senior instead” |

#### P7 — Enterprise Architect

| Dimension | Detail |
|-----------|--------|
| Value prop | “Reference architecture for background work with control plane.” |
| Tangible | Reduced snowflake systems; auditability |
| Emotional | Audit confidence |
| Proof | Security pack; tenancy whitepaper |
| Risk if unmet | Never clears architecture board |

#### P8 — Agency Tech Lead

| Dimension | Detail |
|-----------|--------|
| Value prop | “Repeatable async stack across clients; hand off a UI they can use.” |
| Tangible | Higher project margin; less post-launch support |
| Emotional | Less dread at launch week |
| Proof | Multi-project setup time |
| Risk if unmet | Keep copying Bull boilerplates |

---

## 8. Before / After Narratives

### 8.1 Indie webhook reliability

| Before | After |
|--------|-------|
| Serverless function + best-effort retry | `enqueue` with durable attempts |
| Logs scattered in host platform | Job timeline with attempt history |
| Fear of duplicate side effects | Idempotency key guidance + tooling |
| Weekend lost to Redis | Weekend spent on product |

### 8.2 Startup multi-squad chaos

| Before | After |
|--------|-------|
| 3 libraries, 3 retry policies | One SDK + org defaults |
| Tribal knowledge wiki | Dashboard + docs as source of truth |
| Cron double-fires in HA | Platform scheduler semantics |
| Platform eng backlog for “job service” | Buy paved road |

### 8.3 SRE overload event

| Before | After |
|--------|-------|
| Thundering herd retries | Jitter + concurrency caps |
| No safe pause | Queue pause / cancel APIs |
| Metrics soup | Job SLIs out of the box |
| Blameless postmortem still painful | Clear attempt model accelerates learning |

### 8.4 Enterprise consolidation

| Before | After |
|--------|-------|
| BU-specific queues | Standard Jobinn orgs/projects |
| No replay audit | Audited replay |
| Unclear subprocessors | Transparent trust center path |
| Multi-year internal build | Phased vendor adoption |

```mermaid
flowchart LR
  B1[Before: own Mid+Infra] --> C[Switch decision]
  C --> A1[After: own App layer]
  A1 --> V1[More features]
  A1 --> V2[Fewer incidents]
  A1 --> V3[Clearer ops]
```

---

## 9. ROI Model

### 9.1 Formula (planning)

\[
ROI = \frac{(E_{hours\_returned} \times R_{loaded}) + I_{incident\_reduction} + F_{feature\_acceleration} - S_{subscription} - M_{migration}}{S_{subscription} + M_{migration}}
\]

Where:

| Symbol | Meaning |
|--------|---------|
| \(E\) | Eng hours not spent on build/run of DIY jobs infra |
| \(R\) | Loaded hourly rate |
| \(I\) | Expected annual incident cost reduction |
| \(F\) | Optional valued acceleration (conservative; often set 0 in hard ROI) |
| \(S\) | Jobinn annual subscription / usage spend |
| \(M\) | One-time migration / change management cost |

### 9.2 Worked example — Series A startup (illustrative)

| Input | Value | Source |
|-------|-------|--------|
| DIY run hours / week | 6 | Problem assumptions |
| Weeks / year | 52 | Calendar |
| Hourly loaded | $90 | Problem assumptions |
| Annual eng run cost | \(6 \times 52 \times 90 = $28,080\) | Calc |
| Build amortization year-1 residual | $8,000 | Assumption |
| Incident reduction | $20,000 | 1–2 Sev2s avoided mid band |
| Jobinn annual spend (hypothesis) | $6,000 | Placeholder — not final pricing |
| Migration | $4,000 | 1–2 weeks champion time |
| **Net benefit** | \(28080 + 8000 + 20000 - 6000 - 4000 = $46,080\) | |
| **ROI** | \(46080 / 10000 ≈ 4.6×\) | Year 1 |

### 9.3 Sensitivity

| If this changes… | ROI impact |
|------------------|------------|
| DIY already fully automated & stable | ROI collapses — Jobinn must win on workflows/DX only |
| Incident rate high | ROI expands strongly |
| Jobinn usage far above envelope | Need pricing predictability features |
| Migration of all legacy jobs forced day one | \(M\) spikes; sell strangler adoption |

### 9.4 Agency ROI variant

Value = (hours not spent per client × clients) + reduced support retainers − Jobinn costs. Agencies often see ROI even when per-client infra $ is small because **repeatability** multiplies.

### 9.5 Enterprise ROI variant

Include avoided internal platform headcount (0.5–2 FTE) and risk reduction from standardization. Security questionnaire time saved is real but usually not the headline number.

---

## 10. Differentiation Hypotheses

These are **hypotheses**, not etched truths. Each has a metric and a kill criterion.

| ID | Hypothesis | Metric | Kill if |
|----|------------|--------|---------|
| DH-1 | Enqueue-first onboarding activates faster than workflow-first peers | TTFRJ distribution | Median TTFRJ not top-tier in tests |
| DH-2 | Ops controls (pause, rate limit, attempt model) win SRE vetoes | P5 pilot NPS / veto rate | SRE still blocks |
| DH-3 | Progressive durable depth retains customers climbing complexity | % users adopting schedules then workflows | Users churn to Temporal at first workflow need |
| DH-4 | Docs/semantics quality converts Staff eng champions | P3 qualitative score | ADR rejects for vagueness |
| DH-5 | Honest guarantee language increases trust vs hype competitors | Security win rate | Lost deals cite “marketing fluff” |
| DH-6 | Org paved-road features beat “SDK-only” vendors in mid-market | P4 expansion revenue | Orgs remain single-user toys |

### Competitive differentiation map

```mermaid
flowchart TB
  subgraph Differentiating
    D1[Enqueue DX sharpness]
    D2[Ops productization]
    D3[Progressive durability]
    D4[Trust / tenancy narrative]
  end
  subgraph Table stakes
    T1[Retries]
    T2[Dashboard]
    T3[Cloud host]
  end
  Differentiating --> Win[Win deals]
  Table stakes --> Play[Stay in category]
```

---

## 11. Proof Requirements

No public claim without a proof path.

| Claim class | Example claim | Required proof | Owner phase |
|-------------|---------------|----------------|-------------|
| DX ease | “Minutes to first job” | Timed study recording + script | Phase 6/7 + Research |
| Durability | “Survives worker death” | Chaos test in Phase 10 | Phase 10 |
| Retry quality | “Automatic safe retries” | Fault injection suite | Phase 10 |
| Observability | “Find failures fast” | Blind MTTR drill | Phase 6 + 10 |
| Tenancy | “No cross-tenant access” | Adversarial tests | Phase 10/11 |
| Scheduler | “No double-fire under HA” | Concurrency test | Phase 10 |
| Scale | “Handles growth without re-arch” | Load test report | Phase 9/10 |
| ROI | “Pays for itself in eng time” | Customer case study with hours | GTM post-pilot |
| Security cert | “SOC 2” | Auditor report | Phase 11 |
| SLO | “p99 enqueue < X” | Production telemetry | After launch |

**Rule:** Website may use softer language (“designed to…”) until proof exists; docs for Staff eng must be exact.

---

## 12. Value Chain (Mermaid)

```mermaid
flowchart LR
  subgraph Inputs
    DEV[Developer intent]
    PAYL[Payload / schedule]
  end

  subgraph Jobinn Platform
    ENQ[Enqueue API/SDK]
    DUR[Durable log of jobs]
    EXE[Managed execution]
    GOV[Limits / priority / auth]
    OBS[Metrics / logs / UI]
  end

  subgraph Outcomes
    FEAT[Features shipped faster]
    REL[Higher reliability]
    OPS[Lower ops toil]
    GOV2[Better governance]
  end

  subgraph Value
    TIME[Eng time returned]
    RISK[Risk reduced]
    MONEY[Willingness to pay]
  end

  DEV --> ENQ
  PAYL --> ENQ --> DUR --> EXE
  GOV --> EXE
  EXE --> OBS
  EXE --> FEAT
  EXE --> REL
  OBS --> OPS
  GOV --> GOV2
  FEAT --> TIME
  OPS --> TIME
  REL --> RISK
  GOV2 --> RISK
  TIME --> MONEY
  RISK --> MONEY
```

---

## 13. Data Flow — Claim to Evidence Loop

```mermaid
sequenceDiagram
  participant PM as Product
  participant Mkt as Messaging
  participant Eng as Engineering
  participant QA as Phase 10 Testing
  participant Cust as Customer

  PM->>Mkt: Draft claim from value prop
  Mkt->>PM: Request proof ID
  PM->>Eng: Capability requirement
  Eng->>QA: Test plan for claim
  QA-->>PM: Pass/fail evidence pack
  alt Pass
    PM->>Mkt: Authorize claim tier
    Mkt->>Cust: Public message
  else Fail
    PM->>Mkt: Soften or remove claim
  end
  Cust-->>PM: Case study hours / NPS
```

---

## 14. Interfaces (Value Contracts)

| ID | Contract | Description |
|----|----------|-------------|
| VAL-CORE | Universal value prop sentence | Locked wording |
| VAL-P1…P8 | Persona value props | GTM + UX |
| VAL-ROI | ROI formula + assumption table | Sales calculator |
| VAL-DH* | Differentiation hypotheses | Roadmap experiments |
| VAL-PROOF | Proof matrix | Claim gating |
| PC-06 | Cross-link to Phase 0 index | Testing alignment |

---

## 15. Packaging Implications (Non-binding)

| Package hypothesis | Value emphasized | Personas |
|--------------------|------------------|----------|
| Free / trial | DX activation | P1, P2 |
| Pro usage | Reliability + observe | P1–P3, P8 |
| Team / Org | Defaults, seats, envs | P2–P4 |
| Enterprise | SSO, audit, SLA, support | P4–P7 |

Packaging must not fragment the product into separate brands (see Vision).

---

## 16. Security Value

Security is a **value prop**, especially for P4/P5/P7:

| Value | Expression |
|-------|------------|
| Reduced breach surface vs shared DIY Redis | Isolation story |
| Controlled replay | Audit |
| Secret hygiene | Platform patterns |
| Procurement speed | Trust center |

Quantify later as “hours saved in security review” once questionnaire baselines exist.

---

## 17. Performance Value

| Value | Buyer language |
|-------|----------------|
| Predictable enqueue DX | “Doesn’t feel slow” |
| Controlled concurrency | “Won’t melt Stripe/Twilio” |
| Scale without redesign | “Won’t rebuild at 10×” |

Tie performance claims to proof matrix; never lead marketing with unverified QPS.

---

## 18. Testing (Validating Value Claims)

| Test | Maps to | Cadence |
|------|---------|---------|
| TTFRJ usability | VAL DX claims | Pre-launch; quarterly |
| Chaos worker kill | Durability | CI + staging game days |
| Load shed game day | P5 value | Pre-enterprise |
| ROI interviews | VAL-ROI | Post-pilot |
| Differentiation A/B onboarding | DH-1 | Growth experiments |
| Win/loss vs Trigger/Inngest/Temporal | DH-* | Ongoing |

---

## 19. Future Expansion

| Expansion | Value angle |
|-----------|-------------|
| Language SDKs | Expand TAM without new value category |
| Templates | Reduce TTFRJ further |
| AI diagnosis | Reduce MTTR (assistive) |
| Multi-region | Enterprise risk value |
| Self-host | Unlock AP6 anti-persona carefully |

---

## 20. Implementation Order

1. Freeze VAL-CORE and persona value tables  
2. Instrument TTFRJ and activation in product analytics plans (Phase 2/9)  
3. Build proof harnesses in Phase 10 for durability/retry/tenancy  
4. Authorize homepage claims only with proof IDs  
5. Create ROI calculator for P6 using Problem assumptions  
6. Revisit DH-* quarterly; kill failing hypotheses  

---

## 21. Alternatives Considered

| Value narrative | Why weak | Decision |
|-----------------|----------|----------|
| “Cheapest queue” | Race to bottom vs cloud | Reject |
| “Most features” | Checklist trap | Reject |
| “AI-native jobs” | Hype; unstable category | Reject as primary |
| “Eng time + risk reduction with DX wedge” | Harder to say; true | **Select** |

---

## 22. Review Checklist

- [x] Purpose / Goals / Scope / Requirements  
- [x] Universal + per-persona value props  
- [x] Before/after narratives  
- [x] ROI model + worked example + sensitivity  
- [x] Differentiation hypotheses with kill criteria  
- [x] Proof requirements matrix  
- [x] Value chain Mermaid + claim evidence loop  
- [x] Security/Performance value  
- [x] Testing / Future / Order / Alternatives  
- [ ] Real customer hours validating ROI inputs  
- [ ] Sign-off Product + GTM + Architecture  
- [ ] Cross-check messaging with Positioning pillars M1–M5  

---

## 23. Related Documents

- [`00-index.md`](./00-index.md) — Phase exit criteria  
- [`02-problem-statement.md`](./02-problem-statement.md) — Cost assumptions  
- [`03-customer-personas.md`](./03-customer-personas.md) — Actors  
- [`04-product-positioning.md`](./04-product-positioning.md) — Message frame  
- [`01-product-vision.md`](./01-product-vision.md) — North star  

---

## Appendix A — Claim Authorization Tiers

| Tier | Allowed surfaces | Evidence bar |
|------|------------------|--------------|
| T0 Internal only | Slack, drafts | None |
| T1 Soft public | “Designed to / aims to” | Design intent in docs |
| T2 Hard public | Absolute product claims | Phase 10 pass + owner sign-off |
| T3 Contractual | SLA / security exhibits | Legal + prod telemetry / certs |

---

## Appendix B — Mapping Value → Vision Pillars

| Value leg | Vision pillars |
|-----------|----------------|
| Speed | SDK, CLI, Dashboard |
| Reliability | Queues, Workers, Retry, Scheduler |
| Visibility | Metrics, Logs, Dashboard |
| Leverage | Orgs, Auth, defaults |
| Control | Rate limit, Priority, Enterprise |
| Growth path | Workflows, Multi-region, Billing maturity |
