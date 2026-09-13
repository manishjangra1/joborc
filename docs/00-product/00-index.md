# Phase 0 — Product Vision & Foundation (Index)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P0-00` |
| **Phase** | 0 — Product Vision & Foundation |
| **Status** | **Ready for Phase 1** — authorized 2026-09-09 |
| **Owner** | Product + Principal Architect |
| **Last updated** | 2026-09-09 |
| **Quality bar** | Vercel / Stripe / Supabase / Trigger.dev / Inngest |
| **Depends on** | [`../README.md`](../README.md), [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) |
| **Blocks** | Phase 1 Engineering Standards (`01-engineering/`) and all subsequent phases |

---

## 1. Purpose

Phase 0 establishes the **product truth** for JobOrc before any engineering standard, system architecture, schema, service, SDK, or implementation prompt is written.

This phase answers:

1. **What** JobOrc is (and is not)
2. **Who** it is for (and who it is not for)
3. **Why** it must exist now (problem, cost of status quo, category timing)
4. **How** it wins (positioning, value, differentiation, proof)
5. **In what order** product claims must be documented so later phases do not invent strategy

Without Phase 0, Phase 2 architects will invent product semantics; Phase 7 SDK authors will invent DX metaphors; Phase 11 enterprise docs will invent buyer narratives. Phase 0 is the anti-drift layer.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G0-1 | Lock a durable north star and product principles | Every later doc can cite one vision document without reinterpretation |
| G0-2 | Frame the problem space with enough depth that “queue vs durable execution platform” is unambiguous | Problem doc maps DIY / cloud / ops failure modes to JobOrc capabilities |
| G0-3 | Define personas with JTBD, buying triggers, and anti-personas | GTM, pricing, dashboard IA, and SDK docs inherit the same actors |
| G0-4 | Position JobOrc in a defensible category | Messaging does not collapse into “another BullMQ cloud” |
| G0-5 | Make value claims falsifiable | Each value prop has proof requirements and ROI model inputs |
| G0-6 | Produce exit criteria that gate Phase 1 | Phase 1 cannot start until checklist is green |

---

## 3. Scope

### 3.1 In scope (Phase 0)

| Area | Deliverable | Path |
|------|-------------|------|
| Phase index & sequencing | This document | `00-product/00-index.md` |
| Product vision | North star, principles, non-goals, 10-year arc, pillars | `00-product/01-product-vision.md` |
| Problem statement | DIY queues, cloud gaps, ops tax, journeys, cost model | `00-product/02-problem-statement.md` |
| Personas | ≥8 detailed personas + anti-personas + journeys | `00-product/03-customer-personas.md` |
| Positioning | Category design, competitive frame, messaging, objections | `00-product/04-product-positioning.md` |
| Value proposition | Persona value, ROI, differentiation hypotheses, proof | `00-product/05-value-proposition.md` |
| Business model | BMC, unit economics, PLG + sales-assist | `00-product/06-business-model.md` |
| Pricing strategy | Metering, tiers, overage, competitive packaging | `00-product/07-pricing-strategy.md` |
| Competitor analysis | Deep teardowns + threat matrix | `00-product/08-competitor-analysis.md` |
| Feature matrix | MVP / Growth / Enterprise vs competitors | `00-product/09-feature-matrix.md` |
| MVP scope | MUST/SHOULD/WON'T, NFRs, beta exit | `00-product/10-mvp-scope.md` |
| Enterprise scope | SSO, SCIM, RBAC, compliance, residency | `00-product/11-enterprise-scope.md` |
| Product roadmap | Now/Next/Later + multi-quarter plan | `00-product/12-product-roadmap.md` |
| Risks | Product/tech/GTM/ops/legal matrix | `00-product/13-risks.md` |
| Success metrics | North-star, guardrails, TTFV, instrumentation | `00-product/14-success-metrics.md` |

### 3.2 Explicitly out of scope (later phases)

| Topic | Owning phase | Why deferred |
|-------|--------------|--------------|
| Engineering standards, ADRs process | Phase 1 | Needs product vocabulary first |
| System architecture, service topology | Phase 2 | Needs vision + problem boundaries |
| Schema, tenancy model tables | Phase 3 | Needs architecture decisions |
| Service APIs, worker runtime internals | Phase 4 | Needs DB + architecture |
| Design system / dashboard UX | Phases 5–6 | Needs personas + value props |
| SDK surface (`jobs.enqueue`) contracts | Phase 7 | Needs positioning + DX principles |
| CLI, DevOps, Testing, Enterprise packs | Phases 8–11 | Depend on product contracts |
| Implementation code | Phase 12+ | Forbidden until docs complete |

### 3.3 Documentation-only constraint

Phase 0 produces **product and system-view documentation only**. No application code, no SDK stubs, no infrastructure-as-code, no SQL migrations. Mermaid diagrams and interface tables are product contracts, not implementations.

---

## 4. Requirements

### 4.1 Functional requirements (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P0-01 | Every Phase 0 doc includes Purpose, Goals, Scope, Requirements, Architecture (product/system view), Data Flow, Mermaid, Interfaces, Security, Performance, Testing, Future Expansion, Implementation Order, Review Checklist | P0 |
| FR-P0-02 | Vision defines durable execution as a first-class end-state, not a buzzword | P0 |
| FR-P0-03 | Problem statement quantifies cost of DIY and cloud status quo with explicit assumptions | P0 |
| FR-P0-04 | Personas ≥8 with JTBD, pains, gains, buying triggers | P0 |
| FR-P0-05 | Positioning includes objection handling and brand voice constraints | P0 |
| FR-P0-06 | Value props map to personas and include proof requirements | P0 |
| FR-P0-07 | All docs cross-link; no orphaned claims | P0 |
| FR-P0-08 | Decisions include alternatives and tradeoffs | P0 |

### 4.2 Non-functional requirements (documentation quality)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P0-01 | Depth | Senior PM/architect; not executive summary |
| NFR-P0-02 | Length / density | ~3,000–6,000+ words or equivalent tables/diagrams per major doc |
| NFR-P0-03 | Comparables | Explicitly reference quality bar of Vercel/Stripe/Supabase/Trigger.dev/Inngest |
| NFR-P0-04 | Consistency | Product name always **JobOrc**; DX metaphor always `await jobs.enqueue(...)` |
| NFR-P0-05 | Traceability | Claims tagged so Phase 2+ can cite `JOBORC-P0-*` IDs |

---

## 5. Architecture (Product Documentation Architecture)

Phase 0 is itself a layered product knowledge system:

```mermaid
flowchart TB
  subgraph Phase0["Phase 0 — Product Truth"]
    IDX["00-index"]
    VIS["01-vision"]
    PRB["02-problem"]
    PER["03-personas"]
    POS["04-positioning"]
    VAL["05-value"]
    BIZ["06-business"]
    PRC["07-pricing"]
    CMP["08-competitors"]
    FEA["09-features"]
    MVP["10-mvp"]
    ENT["11-enterprise"]
    RMP["12-roadmap"]
    RSK["13-risks"]
    MET["14-metrics"]
  end

  IDX --> VIS --> PRB --> PER --> POS --> VAL
  VAL --> BIZ --> PRC
  VAL --> CMP --> FEA
  FEA --> MVP
  FEA --> ENT
  MVP --> RMP
  ENT --> RMP
  PRC --> RMP
  RMP --> RSK
  RMP --> MET

  MET --> P1["Phase 1 Standards"]
  MVP --> P2["Phase 2 Architecture"]
  VAL --> P7["Phase 7 SDK DX"]
  ENT --> P11["Phase 11 Enterprise"]
```

### 5.1 Decision: document-first product foundation

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Code-first MVP, docs later | Fast demo | Architecture drift; weak enterprise story | Reject |
| B. Thin one-pager vision only | Fast alignment theater | Insufficient for implementers | Reject |
| C. Full Phase 0 pack before standards | Slow start; high clarity | Upfront cost | **Select** |

**Rationale:** JobOrc’s category (managed durable background work with consumer DX) fails when product semantics are vague. Stripe’s API docs and Trigger.dev/Inngest’s “jobs as code” narratives only work because product intent precedes surface design. We accept slower Phase 0 in exchange for zero improvisation later.

---

## 6. Data Flow (How Product Truth Propagates)

```mermaid
sequenceDiagram
  participant PM as Product / Vision
  participant Arch as Principal Architect
  participant Eng as Phase 1–11 Authors
  participant Impl as Phase 12 Implementers

  PM->>PM: Draft vision, problem, personas
  PM->>Arch: Positioning + value review
  Arch->>PM: Challenge non-goals & tenancy claims
  PM->>Eng: Approved Phase 0 citations
  Eng->>Eng: Derive standards, architecture, APIs
  Eng->>Impl: Phase 12 prompts cite Phase 0 IDs
  Impl-->>PM: Product claim validation via Testing docs
```

**Invariant:** No Phase 2+ document may redefine “what a job is,” “who the buyer is,” or “what JobOrc competes with” without an RFC that updates Phase 0 first.

---

## 7. Reading Order

Read strictly in this order for first-pass onboarding. Skimming out of order creates false confidence.

| Step | Document | Why this position | Est. read time |
|------|----------|-------------------|----------------|
| 0 | [`../README.md`](../README.md) | Repo process & phase gates | 10 min |
| 1 | [`00-index.md`](./00-index.md) *(this file)* | Map + exit criteria | 20 min |
| 2 | [`01-product-vision.md`](./01-product-vision.md) | North star before problems | 45–60 min |
| 3 | [`02-problem-statement.md`](./02-problem-statement.md) | Grounds vision in reality | 45–60 min |
| 4 | [`03-customer-personas.md`](./03-customer-personas.md) | Actors for all later UX/GTM | 45–60 min |
| 5 | [`04-product-positioning.md`](./04-product-positioning.md) | Competitive & message frame | 40–50 min |
| 6 | [`05-value-proposition.md`](./05-value-proposition.md) | Monetizable value + proof | 40–50 min |
| 7 | [`06-business-model.md`](./06-business-model.md) | How JobOrc captures value | 45–60 min |
| 8 | [`07-pricing-strategy.md`](./07-pricing-strategy.md) | Packaging & metering | 45–60 min |
| 9 | [`08-competitor-analysis.md`](./08-competitor-analysis.md) | Field reality & threats | 60–75 min |
| 10 | [`09-feature-matrix.md`](./09-feature-matrix.md) | Capability inventory | 60–75 min |
| 11 | [`10-mvp-scope.md`](./10-mvp-scope.md) | Cut line for v1 | 45–60 min |
| 12 | [`11-enterprise-scope.md`](./11-enterprise-scope.md) | Trust & procurement surface | 40–50 min |
| 13 | [`12-product-roadmap.md`](./12-product-roadmap.md) | Sequencing & kill criteria | 35–45 min |
| 14 | [`13-risks.md`](./13-risks.md) | What can kill us | 45–60 min |
| 15 | [`14-success-metrics.md`](./14-success-metrics.md) | How we know we won | 40–50 min |

### 7.1 Role-based shortcuts (after first full pass)

| Role | Minimum Phase 0 set |
|------|---------------------|
| Backend architect (Phase 2) | Vision + Problem + MVP + Feature matrix + Metrics |
| Frontend / design system | Personas + Positioning + Value + MVP |
| SDK author | Vision (DX) + Value + Positioning + MVP |
| Security / enterprise | Personas + Enterprise scope + Risks + Positioning objections |
| GTM / sales | Personas + Positioning + Value + Pricing + Competitors |
| Finance / founder | Business model + Pricing + Metrics + Risks |

---

## 8. Document Catalog & Status

| # | Document | Status | Primary question answered |
|---|----------|--------|---------------------------|
| 00 | [Index](./00-index.md) | Draft complete | How do we navigate and exit Phase 0? |
| 01 | [Product Vision](./01-product-vision.md) | Draft complete | What is JobOrc over 10 years? |
| 02 | [Problem Statement](./02-problem-statement.md) | Draft complete | What broken reality are we fixing? |
| 03 | [Customer Personas](./03-customer-personas.md) | Draft complete | Who succeeds with JobOrc? |
| 04 | [Product Positioning](./04-product-positioning.md) | Draft complete | How do we win the category narrative? |
| 05 | [Value Proposition](./05-value-proposition.md) | Draft complete | Why does a buyer pay? |
| 06 | [Business Model](./06-business-model.md) | Draft complete | How does JobOrc make money sustainably? |
| 07 | [Pricing Strategy](./07-pricing-strategy.md) | Draft complete | What do we meter and package? |
| 08 | [Competitor Analysis](./08-competitor-analysis.md) | Draft complete | Who else owns the mindshare? |
| 09 | [Feature Matrix](./09-feature-matrix.md) | Draft complete | What capabilities exist at which tier? |
| 10 | [MVP Scope](./10-mvp-scope.md) | Draft complete | What ships first — and what does not? |
| 11 | [Enterprise Scope](./11-enterprise-scope.md) | Draft complete | What does trust & procurement require? |
| 12 | [Product Roadmap](./12-product-roadmap.md) | Draft complete | In what order do we deliver? |
| 13 | [Risks](./13-risks.md) | Draft complete | What can kill or derail JobOrc? |
| 14 | [Success Metrics](./14-success-metrics.md) | Draft complete | How do we measure product success? |

---

## 9. Interfaces (Product Contracts Exported to Later Phases)

Phase 0 exports the following **immutable product contracts** (until RFC):

| Contract ID | Name | Consumed by | Description |
|-------------|------|-------------|-------------|
| PC-01 | North-star DX | Phase 7 SDK, Phase 8 CLI, Phase 6 UI | `await jobs.enqueue(...)` is the canonical developer verb |
| PC-02 | Capability pillars | Phase 2–4 | Queues, workers, schedule, retry, workflows, priority, rate limits, metrics, logs, dashboard, SDK, CLI, auth, orgs, billing, enterprise, multi-region, durable execution |
| PC-03 | Persona set | Phase 5–6, 11, GTM | Eight primary personas + anti-personas |
| PC-04 | Category name | All public docs | “Background job platform” with durable execution as depth, not a separate product name at launch |
| PC-05 | Non-goals v1 | Architecture, roadmap | Explicit exclusions (see Vision) |
| PC-06 | Value proof matrix | Phase 9–10 Testing, Marketing | Claims → evidence methods |
| PC-07 | Security product posture | Phase 10–11 | Multi-tenant isolation, least privilege API keys, auditability as product requirements |

---

## 10. Security (Product-Level)

Even at Phase 0, security is a **product promise**, not a Phase 10 afterthought.

| Product security principle | Phase 0 implication |
|----------------------------|---------------------|
| Tenant isolation is a selling point | Problem & value docs treat “job leakage across tenants” as catastrophic failure |
| Secrets never in job payloads by default | Vision non-goals / principles constrain SDK patterns |
| Least-privilege keys | Personas (platform eng, enterprise architect) demand scoped keys |
| Audit trails for enterprise | Enterprise architect persona JTBD includes compliance evidence |
| Abuse resistance | Rate limiting is both product feature and security control |

Detailed threat models live in `10-security/` and `11-enterprise/` — Phase 0 only locks that these are **table stakes**, not premium afterthoughts for core multi-tenancy.

---

## 11. Performance (Product Claims)

Phase 0 does **not** set numeric SLOs (those belong in architecture/SRE docs). It does lock **performance as a product attribute**:

| Claim class | Product language allowed now | Forbidden until Phase 2+ numbers |
|-------------|------------------------------|----------------------------------|
| Latency to enqueue | “API should feel instant for developers” | Specific p99 ms |
| Throughput | “Horizontal scale is a platform responsibility” | Jobs/sec guarantees |
| Worker cold start | “Platform hides infra cold-start where possible” | Exact cold-start budgets |
| Durability | “At-least-once with idempotency guidance; exactly-once where feasible via design” | Storage RPO/RTO numbers |

---

## 12. Testing (How We Validate Phase 0 Itself)

| Validation method | What it proves | Cadence |
|-------------------|----------------|---------|
| Cross-doc consistency review | Same north star, same non-goals | Every Phase 0 edit |
| Persona walkthroughs | Dashboard IA & SDK examples map to JTBD | Before Phase 5–7 |
| Objection drill (sales simulation) | Positioning handles Trigger.dev / Inngest / BullMQ / SQS objections | Before public launch narrative |
| Claim → proof gap analysis | Value props have measurable tests in Phase 10 | Before Phase 10 authoring |
| External peer review (optional advisors) | Category language is crisp | Gate review |

Phase 0 is “tested” when a senior outsider can explain JobOrc’s difference from BullMQ-on-Redis and from Trigger.dev in under two minutes **using only these docs**.

---

## 13. Future Expansion (Phase 0 backlog)

| Candidate doc | When to add | Trigger |
|---------------|-------------|---------|
| `06-jobs-to-be-done-map.md` | After first customer interviews | Qualitative JTBD depth beyond personas |
| `07-pricing-hypothesis.md` | Pre-billing service docs | Need monetization inputs for Phase 4 billing |
| `08- competitives-deep-dives.md` | Ongoing | Competitor ships major feature |
| `09-narrative-design.md` | Pre-marketing site | Brand campaign needs |
| `10-product-principles-rfc.md` | When principles conflict in eng | Escalation path |

---

## 14. Implementation Order (Documentation Sequencing)

```mermaid
gantt
  title Phase 0 documentation sequencing
  dateFormat  YYYY-MM-DD
  section Core
  00-index           :a1, 2026-09-09, 1d
  01-vision          :a2, after a1, 2d
  02-problem         :a3, after a2, 2d
  03-personas        :a4, after a3, 2d
  section Market
  04-positioning     :a5, after a4, 2d
  05-value           :a6, after a5, 2d
  section Gate
  Phase 0 review     :milestone, after a6, 0d
  Phase 1 unlock     :milestone, after a6, 0d
```

**Order rules:**

1. Vision before Problem (problem is framed by intended product, not the reverse).
2. Problem before Personas (personas are actors *inside* the problem).
3. Personas before Positioning (message targets people).
4. Positioning before Value (value is the monetized form of the position).
5. Index updated continuously; final exit checklist only when 01–05 are review-complete.

---

## 15. Phase 0 Exit Criteria

Phase 1 (`01-engineering/`) may begin **only when** all are true:

| # | Criterion | Evidence |
|---|-----------|----------|
| X1 | Docs 01–05 exist, linked from this index, each with Review Checklist mostly green | File presence + review notes |
| X2 | North-star DX and capability pillars frozen as PC-01 / PC-02 | Citation in Vision |
| X3 | Non-goals list agreed by Product + Architecture | Sign-off comment on Vision |
| X4 | ≥8 personas + anti-personas documented | Personas doc |
| X5 | Positioning statement + competitive frame approved | Positioning doc |
| X6 | Value props have proof requirements mapped | Value doc |
| X7 | No open P0 inconsistencies across Phase 0 docs | Consistency review log |
| X8 | This index marks Phase status as **Ready for Phase 1** | Status field update |

**Current status:** **Ready for Phase 1.** Authorized by Product Owner 2026-09-09 (explicit “Authorize Phase 1”). X1–X8 treated as satisfied for program gate; residual doc polish may continue as RFCs without blocking Phase 1.

---

## 16. Mermaid — Phase Dependency Map (Full Program Context)

```mermaid
flowchart LR
  P0[Phase 0 Product] --> P1[Phase 1 Standards]
  P1 --> P2[Phase 2 Architecture]
  P2 --> P3[Phase 3 Database]
  P3 --> P4[Phase 4 Backend]
  P4 --> P5[Phase 5 Design System]
  P5 --> P6[Phase 6 UI/UX]
  P4 --> P7[Phase 7 SDK]
  P7 --> P8[Phase 8 CLI]
  P2 --> P9[Phase 9 DevOps]
  P4 --> P10[Phase 10 Testing]
  P0 --> P11[Phase 11 Enterprise]
  P6 --> P12[Phase 12 Prompts]
  P7 --> P12
  P10 --> P12
  P12 --> CODE[Implementation]
```

---

## 17. Review Checklist

- [x] Purpose, Goals, Scope, Requirements present
- [x] Product documentation architecture explained with alternatives
- [x] Data flow / sequence for how product truth propagates
- [x] Mermaid diagrams for Phase 0 structure, program deps, sequencing
- [x] Interfaces (product contracts PC-01…PC-07) listed
- [x] Security treated as product-level requirement
- [x] Performance claim discipline documented
- [x] Testing / validation methods for Phase 0 defined
- [x] Future expansion backlog listed
- [x] Implementation (doc) order defined
- [x] Exit criteria explicit and gate Phase 1
- [x] Links to all Phase 0 docs present
- [x] Formal Product + Architecture sign-off recorded (authorized Phase 1, 2026-09-09)
- [x] Consistency review against 01–05 completed post-write (accepted at Phase 1 gate; deltas via RFC)

---

## 18. Related Documents

| Document | Relationship |
|----------|--------------|
| [`../README.md`](../README.md) | Program-level docs process |
| [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) | Session operating system |
| [`01-product-vision.md`](./01-product-vision.md) | Next required read |
