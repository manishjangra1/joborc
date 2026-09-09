# Customer Personas — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P0-03` |
| **Phase** | 0 — Product Vision & Foundation |
| **Status** | Draft complete |
| **Owner** | Product |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-product-vision.md`](./01-product-vision.md), [`02-problem-statement.md`](./02-problem-statement.md) |
| **Blocks** | Positioning, Value, UX IA, Enterprise messaging |

---

## 1. Purpose

This document defines **who Jobinn is for**, how each persona experiences the problem space, what jobs-to-be-done (JTBD) they hire Jobinn to perform, and what triggers purchase or rejection.

Personas are product contracts: dashboard information architecture, SDK examples, pricing pages, and enterprise packs must name these actors explicitly. Inventing a new “primary user” in Phase 6 without updating this document is a process failure.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| GPe-1 | Document ≥8 primary personas at senior PM depth |
| GPe-2 | Separate user / buyer / influencer roles |
| GPe-3 | Define anti-personas to prevent roadmap hijacking |
| GPe-4 | Provide journey maps usable in UX research |
| GPe-5 | Map personas → product pillars and proof needs |

---

## 3. Scope

### 3.1 In scope

Eight primary personas, anti-personas, buying center dynamics, journey maps, capability affinity, research plan.

### 3.2 Out of scope

Pixel-level UI for each persona; finalized pricing tiers (hypothesis only); HR demographic stereotyping beyond role-relevant context.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| RPe-01 | Each persona includes: snapshot, context, goals, JTBD, pains, gains, tools today, buying triggers, objections, success metrics, Jobinn moments-of-truth |
| RPe-02 | Explicit user vs economic buyer tags |
| RPe-03 | Anti-personas with “do not build for” rationale |
| RPe-04 | ≥2 Mermaid journey maps |
| RPe-05 | Persona → pillar affinity matrix |

---

## 5. Architecture (Persona System View)

```mermaid
flowchart TB
  subgraph Users["Hands-on users"]
    IH[Indie Hacker]
    BE[Startup Backend Eng]
    SE[Staff Engineer]
    DE[DevOps / SRE]
  end

  subgraph Buyers["Economic / strategic buyers"]
    CTO[CTO / VP Eng]
    EA[Enterprise Architect]
  end

  subgraph Influencers["Strong influencers"]
    PE[Platform Engineer]
    AG[Agency Tech Lead]
  end

  IH --> ACT[Activation: enqueue]
  BE --> ACT
  SE --> STD[Standards & patterns]
  PE --> STD
  DE --> OPS[Ops controls]
  CTO --> BUD[Budget + risk]
  EA --> RISK[Risk + compliance]
  AG --> DEL[Client delivery speed]
  ACT --> JOBINN[Jobinn]
  STD --> JOBINN
  OPS --> JOBINN
  BUD --> JOBINN
  RISK --> JOBINN
  DEL --> JOBINN
```

### 5.1 Decision: role-based personas over company-size-only segments

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| SMB / Mid / Ent only | Simple GTM | Ignores who feels pain | Reject as sole model |
| Role-based + company context | Matches product usage | More docs | **Select** |
| Industry verticals first | Nice stories | Premature | Later addenda |

---

## 6. Persona Summary Matrix

| ID | Persona | Primary role | Buyer type | Beachhead priority |
|----|---------|--------------|------------|--------------------|
| P1 | Indie Hacker | User + Buyer | Economic + user | P0 |
| P2 | Startup Backend Engineer | User | Influencer / champion | P0 |
| P3 | Staff Engineer | User + standards | Strong influencer | P0 |
| P4 | Platform Engineer | User + buyer influencer | Champion in mid/ent | P1 |
| P5 | DevOps / SRE | User (ops) | Influencer / veto | P1 |
| P6 | CTO / VP Engineering | Buyer | Economic | P0 |
| P7 | Enterprise Architect | Buyer / gate | Economic + risk | P2 (later) |
| P8 | Agency Tech Lead | User + Buyer | Economic for client stacks | P1 |

---

## 7. Persona P1 — Indie Hacker / Solo Founder

### 7.1 Snapshot

| Field | Detail |
|-------|--------|
| **Name (archetype)** | Alex, “ships alone” |
| **Company** | 0–2 people, early revenue or pre-revenue |
| **Stack** | Next.js / Node, Postgres, Stripe, Vercel/Fly |
| **Job volume** | Hundreds–tens of thousands jobs/month |
| **Sophistication** | High product taste; medium distributed-systems depth |

### 7.2 Context & goals

Alex needs async work (emails, webhooks, video, AI calls) without becoming a platform engineer. Goal: **maximum product progress per weekend**.

### 7.3 Jobs-to-be-done

| JTBD | Situation | Motivation | Outcome |
|------|-----------|------------|---------|
| JTBD-1 | When I add a feature that can’t finish in a request | I want to enqueue work in one call | So I ship today, not next week |
| JTBD-2 | When something fails at 2am | I want automatic retries + a UI | So I don’t babysit Redis |
| JTBD-3 | When I’m ready to charge money | I want predictable job cost | So margins aren’t a mystery |

### 7.4 Pains & gains

| Pains | Gains Jobinn should deliver |
|-------|----------------------------|
| Redis + worker babysitting | Zero broker ownership |
| Fear of duplicate charges | Clear idempotency patterns |
| Opaque failures | Dashboard timeline |
| Tutorial hell | Copy-paste SDK success |

### 7.5 Tools today

BullMQ, Inngest free tier, Trigger.dev, Vercel cron + hope, `setTimeout` in serverless (anti-pattern).

### 7.6 Buying triggers

- First production incident from jobs  
- Hitting serverless timeout walls  
- Stripe webhook reliability anxiety  
- Seeing a 5-minute Jobinn quickstart that works  

### 7.7 Objections

| Objection | Response direction |
|-----------|--------------------|
| “I can use free Redis” | TCO + incident cost (Problem doc) |
| “Vendor lock-in” | Portable job naming + export story roadmap |
| “Cost at scale” | Transparent usage + caps |

### 7.8 Success metrics

TTFRJ < 15 min; first paid conversion after reliable webhook/email job; NPS ≥ 50 among weekly users.

### 7.9 Moments of truth

1. Docs quickstart works on first try  
2. Forced failure shows retry in UI  
3. First month invoice feels fair  

---

## 8. Persona P2 — Startup Backend Engineer

### 8.1 Snapshot

| Field | Detail |
|-------|--------|
| **Archetype** | Jordan, “owns the jobs wiki” |
| **Company** | 5–40 eng, Series A–B |
| **Stack** | Node/TS or mixed; k8s or PaaS |
| **Role** | Implements features; informal jobs owner |

### 8.2 JTBD

| JTBD | Outcome |
|------|---------|
| Ship features with async steps without waiting on platform team | Autonomy |
| Standardize how squads enqueue work | Fewer incidents |
| Debug customer issues involving delayed side effects | Faster MTTR |

### 8.3 Pains & gains

| Pains | Gains |
|-------|-------|
| Inherited queue chaos | One SDK pattern |
| On-call for workers | Platform-managed execution |
| Inconsistent retry policies | Org-level defaults |
| Hard to explain status to support | Shareable job links in dashboard |

### 8.4 Buying triggers

- Eng lead asks “why are we on-call for Redis?”  
- Second squad copies bad patterns  
- Migration to TypeScript monorepo creates chance to reset  

### 8.5 Objections

“Migration cost,” “we already built dashboards,” “security review queue.”

### 8.6 Champion behavior

Jordan runs a spike, posts Slack demo, becomes internal seller to CTO (P6).

---

## 9. Persona P3 — Staff Engineer

### 9.1 Snapshot

| Field | Detail |
|-------|--------|
| **Archetype** | Sam, “sets the technical bar” |
| **Company** | 30–200 eng |
| **Power** | Can block or bless vendors; writes ADRs |

### 9.2 JTBD

| JTBD | Outcome |
|------|---------|
| Choose a substrate that won’t embarrass us in 3 years | Strategic correctness |
| Encode idempotency, versioning, observability standards | Org leverage |
| Avoid building an internal Temporal unless necessary | Focus |

### 9.3 Pains & gains

| Pains | Gains |
|-------|-------|
| Proliferation of queue libs | Unified mental model |
| Lack of durable workflows | Path to workflows on same platform |
| Weak SLOs around async | Metrics + error budgets hooks |
| Fear of toy abstractions | Escape hatches, clear semantics |

### 9.4 Buying triggers

Architecture review; postmortem mandating “platform decision”; evaluating Temporal vs lighter DX.

### 9.5 Objections

Delivery guarantees, poison pill handling, multi-region, testing story, open standards.

### 9.6 Design implication

Docs must include **semantics**, not only tutorials. Staff eng is where “Vercel/Stripe-quality docs” are judged.

---

## 10. Persona P4 — Platform Engineer

### 10.1 Snapshot

| Field | Detail |
|-------|--------|
| **Archetype** | Riley, “paved road builder” |
| **Company** | 80–1000+ eng |
| **Mandate** | Reduce duplicated infra; raise reliability floor |

### 10.2 JTBD

| JTBD | Outcome |
|------|---------|
| Offer a paved road for background jobs | Squads self-serve safely |
| Enforce quotas, auth, observability baselines | Governance without tickets |
| Show leadership reduced build/run cost | Political capital |

### 10.3 Pains & gains

| Pains | Gains |
|-------|-------|
| Every squad’s pet queue | Central Jobinn org + projects |
| Ticket ops for Redis ACL | API keys + RBAC |
| No inventory of jobs | Searchable catalog / metrics |
| Build-vs-buy pressure | Faster buy with control plane |

### 10.4 Buying triggers

Internal platform roadmap planning; headcount denial for “build job platform”; audit of shadow IT queues.

### 10.5 Objections

Data residency, SSO/SCIM, private networking, SLA, support tiers, migration tooling.

### 10.6 Design implication

Organizations, environments, audit, and policy controls are not “enterprise phase cosmetics” — they are why Riley buys.

---

## 11. Persona P5 — DevOps / SRE

### 11.1 Snapshot

| Field | Detail |
|-------|--------|
| **Archetype** | Casey, “paged for backlog depth” |
| **Mindset** | SLIs/SLOs, toil reduction, blast radius |

### 11.2 JTBD

| JTBD | Outcome |
|------|---------|
| Regain control during overload | Pause / rate limit / shed load |
| See async health beside request health | Unified ops picture |
| Reduce toil of worker deploys | Managed runtime or clear contract |

### 11.3 Pains & gains

| Pains | Gains |
|-------|-------|
| Thundering herd retries | Jitter + global governors |
| No kill switch | Queue pause / cancel APIs |
| Metrics cardinality chaos | Curated job metrics |
| Blame games app vs infra | Clear lease/attempt model |

### 11.4 Buying triggers

SEV tied to retries; capacity planning failure; desire to delete custom exporters.

### 11.5 Veto power

Casey can block vendors with weak status pages, no audit, or opaque autoscaling.

### 11.6 Design implication

Ops console excellence; runbooks; export to OTel; explicit failure semantics.

---

## 12. Persona P6 — CTO / VP Engineering

### 12.1 Snapshot

| Field | Detail |
|-------|--------|
| **Archetype** | Morgan, “buys risk reduction” |
| **Buyer type** | Economic buyer for startups → mid-market |

### 12.2 JTBD

| JTBD | Outcome |
|------|---------|
| Increase feature velocity | Less infra distraction |
| Reduce operational risk | Fewer Sev2s from jobs |
| Keep burn sensible | Predictable SaaS vs headcount |

### 12.3 Pains & gains

| Pains | Gains |
|-------|-------|
| Roadmap stolen by infra | Outsourced mid-layer |
| Hiring difficulty for distributed systems | Product eng ship async safely |
| Vendor sprawl anxiety | One async platform bet |

### 12.4 Buying triggers

Board pressure on velocity; painful postmortem; competitor ships faster; champion demo from P2/P3.

### 12.5 Objections

Lock-in, security questionnaire length, price vs Redis, “can’t we assign one senior to build it?”

### 12.6 Message that works

ROI in eng-weeks + incident reduction + DX activation story — not broker feature matrices.

---

## 13. Persona P7 — Enterprise Architect

### 13.1 Snapshot

| Field | Detail |
|-------|--------|
| **Archetype** | Taylor, “controls the reference architecture” |
| **Company** | Large enterprise / regulated |
| **Buyer type** | Gate + economic influencer |

### 13.2 JTBD

| JTBD | Outcome |
|------|---------|
| Ensure async platform meets controls | Compliance confidence |
| Standardize across BUs | Reduced shadow IT |
| Plan multi-region / DR | Resilience narrative |

### 13.3 Pains & gains

| Pains | Gains |
|-------|-------|
| Dozens of queue snowflakes | Reference pattern on Jobinn |
| Incomplete audit trails | Immutable audit of replay/cancel |
| Unclear data flows | Documented tenancy + retention |
| Vendor risk | DPA, SOC2, SSO/SCIM, support |

### 13.4 Buying triggers

Transformation program; cloud center-of-excellence mandate; audit findings on job systems.

### 13.5 Objections

Residency, private link, bring-your-own-key, subprocessors, exit strategy, uptime history.

### 13.6 Design implication

Enterprise pack is a **product surface**, not a PDF. Still: do not let P7 dictate beachhead DX.

---

## 14. Persona P8 — Agency Tech Lead

### 14.1 Snapshot

| Field | Detail |
|-------|--------|
| **Archetype** | Jamie, “delivers client MVPs” |
| **Company** | Agency / consultancy |
| **Constraint** | Fixed bid / timeline; many codebases |

### 14.2 JTBD

| JTBD | Outcome |
|------|---------|
| Stand up reliable async per client fast | Margin protection |
| Hand off something clients can operate | Reduced support burden |
| Avoid maintaining Redis per client | Operational leverage |

### 14.3 Pains & gains

| Pains | Gains |
|-------|-------|
| N Redis/Bull snowflakes | One SDK muscle memory |
| Client on-call escalations | Dashboard for client admins |
| Scope creep into infra | Jobinn as line item |

### 14.4 Buying triggers

Fixed-bid project with webhooks/AI; prior project burned by queue ops; need multi-tenant client separation.

### 14.5 Objections

Per-client billing complexity; data isolation proof; who owns the Jobinn org after handoff.

### 14.6 Design implication

Clear org/project model; partner-friendly docs; transferable ownership flows.

---

## 15. Anti-Personas

| Anti-persona | Why not primary | What to do instead |
|--------------|-----------------|--------------------|
| **AP1: Kafka purist building event-driven enterprise bus** | Wrong category; will demand log semantics Jobinn shouldn’t fake | Partner/connector story later; don’t reshape core DX |
| **AP2: Team that wants free forever at massive scale** | Misaligned economics | Generous free tier with clear limits; don’t promise infinity |
| **AP3: Engineer who enjoys operating Redis** | Not a buyer of outsourcing | Ignore; don’t optimize for them |
| **AP4: No-code only ops with zero developers** | SDK-first product | Possible future templates; not beachhead |
| **AP5: Hard-realtime trading / HFT** | Latency category mismatch | Explicit non-goal |
| **AP6: Fully air-gapped with no SaaS path and no self-host yet** | Can’t serve until self-host | Park until enterprise expansion |
| **AP7: “Build agents platform” hype buyer** | Distracts from jobs/durable execution | Optional patterns docs only |

**Decision:** Anti-personas protect the roadmap from charismatic edge demand that breaks enqueue-first simplicity.

---

## 16. Buying Center Dynamics

```mermaid
flowchart LR
  CH[Champion P2/P3] --> EVAL[Evaluation]
  PE[P4 Platform] --> EVAL
  DE[P5 SRE] --> RISK[Risk review]
  EVAL --> RISK
  RISK --> CTO[P6 CTO budget]
  CTO --> SEC[Security questionnaire]
  SEC --> EA[P7 Architect if enterprise]
  EA --> PROC[Procurement]
  PROC --> WIN[Win]
  EVAL -->|Startup| CTO
  CTO -->|Startup| WIN
```

| Segment | Typical path |
|---------|--------------|
| Indie | P1 self-serve credit card |
| Startup | P2 champion → P6 approve |
| Mid-market | P4 + P5 + P6; security review |
| Enterprise | P7 + P4 + security + legal + P6/CIO |
| Agency | P8 card or client pass-through |

---

## 17. Journey Maps

### 17.1 Indie activation journey

```mermaid
journey
  title Indie hacker activation on Jobinn
  section Discover
    Sees DX tweet / docs: 4: Alex
    Compares to Bull: 3: Alex
  section Try
    Signs up: 4: Alex
    Enqueues first job: 5: Alex
    Sees success in UI: 5: Alex
  section Trust
    Forces failure: 3: Alex
    Watches retry: 5: Alex
  section Commit
    Adds billing webhook jobs: 4: Alex
    Converts to paid: 4: Alex
```

### 17.2 Platform eng consolidation journey

```mermaid
journey
  title Platform engineer consolidation
  section Audit
    Inventories queue sprawl: 2: Riley
    Estimates build cost: 2: Riley
  section Evaluate
    Spikes Jobinn SDK: 4: Riley
    Reviews tenancy model: 3: Riley
    Runs security questionnaire: 2: Riley
  section Pilot
    Migrates one domain: 4: Riley
    Sets org defaults: 5: Riley
  section Expand
    Mandates paved road: 5: Riley
    Decommissions Redis fleets: 5: Riley
```

### 17.3 Enterprise gated journey (summary table)

| Stage | Actors | Jobinn must provide |
|-------|--------|---------------------|
| Architecture fit | P7, P3 | Semantics whitepaper |
| Security | Sec, P5 | SOC2, DPA, SSO plan |
| Pilot | P4, P2 | Isolated env, support |
| Expansion | P6, P7 | SLA, multi-region roadmap |
| Strategic | CIO | Executive business case |

---

## 18. Persona → Pillar Affinity

| Pillar | P1 | P2 | P3 | P4 | P5 | P6 | P7 | P8 |
|--------|----|----|----|----|----|----|----|----|
| Enqueue DX | ●●● | ●●● | ●● | ●● | ● | ●● | ● | ●●● |
| Retry engine | ●●● | ●●● | ●●● | ●● | ●●● | ●● | ●● | ●●● |
| Scheduler | ●● | ●●● | ●● | ●● | ●● | ● | ●● | ●● |
| Workflows | ● | ●● | ●●● | ●●● | ●● | ●● | ●●● | ●● |
| Dashboard | ●●● | ●●● | ●● | ●●● | ●●● | ●● | ●● | ●●● |
| Orgs / Auth | ● | ●● | ●● | ●●● | ●● | ●● | ●●● | ●●● |
| Rate limit / priority | ● | ●● | ●●● | ●●● | ●●● | ●● | ●●● | ●● |
| Billing | ●●● | ● | ● | ●● | ● | ●●● | ●● | ●●● |
| Enterprise / multi-region | | | ●● | ●●● | ●●● | ●● | ●●● | ● |
| CLI / SDK | ●●● | ●●● | ●●● | ●●● | ●● | ● | ●● | ●●● |

●●● = critical, ●● = important, ● = nice, blank = low near-term.

---

## 19. Data Flow — Insight to Product Backlog

```mermaid
sequenceDiagram
  participant U as Persona user
  participant R as Research
  participant PM as Product
  participant Doc as Phase 0 docs
  participant Eng as Later phases

  U->>R: Interview / diary / support ticket
  R->>PM: Pattern across FM-* + JTBD
  PM->>Doc: Update persona / value proof
  Doc->>Eng: Cite persona IDs in UX/SDK RFCs
  Eng-->>U: Ship capability
  U->>R: Validate JTBD outcome
```

---

## 20. Interfaces (Persona Contracts)

| Contract | Value |
|----------|-------|
| Persona IDs P1–P8 | Stable references |
| Anti-persona IDs AP1–AP7 | Roadmap filter |
| JTBD IDs per persona | Research coding |
| Affinity matrix | Prioritization input |
| Buying path diagrams | GTM enablement |

---

## 21. Security / Performance / Testing (Persona Lens)

### Security

| Persona | Security expectation |
|---------|----------------------|
| P1 | Simple keys, don’t shoot foot |
| P4/P7 | SSO, audit, least privilege |
| P5 | Runtime isolation, supply chain |

### Performance

| Persona | Expectation |
|---------|-------------|
| P1/P8 | Feels fast; generous enough free/paid |
| P5 | Predictable under overload |
| P3/P7 | Documented scaling model |

### Testing product claims with personas

| Claim | Persona test |
|-------|--------------|
| Easiest DX | P1 timed study |
| Paved road | P4 can set org defaults in pilot |
| Ops control | P5 load-shed drill |
| Enterprise ready | P7 questionnaire completion time |

---

## 22. Future Expansion

- Add industry overlays (fintech, healthcare)  
- Partner/reseller persona  
- Data engineer persona if batch analytics jobs become major  
- Update affinity after interviews  

---

## 23. Implementation Order

1. Use P1–P2 as beachhead for SDK/docs/onboarding  
2. Design dashboard for P2 primary, P5 secondary nav  
3. Encode P3 semantics in public docs early  
4. Build P4 org/policy surfaces before heavy enterprise sales  
5. Pursue P7 only with security/enterprise phases ready  
6. Enable P8 with multi-project ownership flows  

---

## 24. Review Checklist

- [x] ≥8 detailed personas  
- [x] JTBD, pains, gains, triggers, objections  
- [x] Anti-personas  
- [x] Buying center + journey Mermaid  
- [x] Affinity matrix  
- [x] Security/Performance/Testing lens  
- [x] Interfaces + future + order  
- [ ] Interview validation n≥15  
- [ ] Sign-off Product + Design + Architecture  

---

## 25. Related Documents

- [`02-problem-statement.md`](./02-problem-statement.md)  
- [`04-product-positioning.md`](./04-product-positioning.md)  
- [`05-value-proposition.md`](./05-value-proposition.md)  
