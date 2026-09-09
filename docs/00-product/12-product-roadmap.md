# Jobinn Product Roadmap

**Document ID:** `00-product/12-product-roadmap`  
**Phase:** 0 — Vision & Foundation  
**Status:** Draft for product leadership sign-off  
**Owner:** Head of Product / PM  
**Last updated:** 2026-09-09  
**Related:** [`10-mvp-scope.md`](./10-mvp-scope.md) · [`11-enterprise-scope.md`](./11-enterprise-scope.md) · [`13-risks.md`](./13-risks.md) · [`14-success-metrics.md`](./14-success-metrics.md)

---

## 1. Purpose

This roadmap translates Jobinn’s vision — **the easiest background job platform** (`await jobs.enqueue(...)`) — into a **time-phased, dependency-aware plan** spanning Now / Next / Later horizons and **eight or more quarters**.

It exists to:

1. Align engineering, design, GTM, and security on sequencing.
2. Prevent scope thrash between MVP thinness and enterprise completeness.
3. Define **beta → GA gates**, **platform maturity stages**, and **kill criteria** for product bets.
4. Specify **product surface versioning** and **feature-flag philosophy** at the product level (not implementation).

This document does not replace sprint planning. It constrains what may be promised externally and what architecture must enable.

---

## 2. Goals

| ID | Goal |
|----|------|
| RG-1 | Make sequencing decisions legible: why SSO after audit foundations, why workflows after job primitive solidity |
| RG-2 | Provide a rolling 8-quarter view with themes, not a fake Gantt of every ticket |
| RG-3 | Define maturity model so “GA” means something operationally |
| RG-4 | Encode kill criteria so failing bets die cheaply |
| RG-5 | Keep DX north-star sacred across all themes |

### Non-goals

- Committing exact ship dates for every row (directional quarters OK).
- Listing every engineering refactor.
- Pricing changes calendar (GTM owns; product notes entitlement impacts).

---

## 3. Scope

### 3.1 IN SCOPE

- Now / Next / Later framing
- Quarterly roadmap (≥ 8 quarters)
- Theme definitions and ownership
- Dependency graph (product capabilities)
- Versioning of public product surface (API, SDK, dashboard concepts)
- Beta → GA gates
- Platform maturity model
- Feature flags / toggles philosophy (product)
- Kill criteria for bets
- Acceptance criteria for roadmap hygiene
- Definition of Done for roadmap operating cadence

### 3.2 OUT OF SCOPE

- Sprint-level task breakdown
- Infrastructure ticket lists
- Competitive teardown deep dives (see risks + MVP cut-line)
- Financial model details (inputs only where they kill bets)

### 3.3 Acceptance criteria

- [ ] Every Now item maps to MVP MUST or a critical hardening item.
- [ ] No Later item is sold as Now without a change control note.
- [ ] Dependencies are acyclic at theme level (or cycles explicitly managed).
- [ ] Kill criteria exist for each major bet.

### 3.4 Definition of Done — Roadmap process

Roadmap is “alive Done” when:

1. Reviewed quarterly by product + eng + design + GTM.
2. Changes logged with reason (customer evidence, tech risk, COGS).
3. Metrics owners confirm leading indicators (`14-success-metrics.md`).
4. External messaging matches Now/Next entitlements.

---

## 4. Requirements

### 4.1 Roadmap operating requirements

| ID | Requirement |
|----|-------------|
| RR-01 | Maintain Now (0–1 qtr), Next (1–3 qtr), Later (3–8+ qtr) |
| RR-02 | Publish internal quarterly plan with confidence (H/M/L) |
| RR-03 | Tie each theme to success metrics |
| RR-04 | Gate public GA on maturity model stage ≥ “Reliable” |
| RR-05 | Feature flags for all net-new surfaces until graduation criteria met |
| RR-06 | Version breaking changes with migration windows |

### 4.2 Confidence legend

| Level | Meaning |
|-------|---------|
| H | Staffed, dependencies clear, design partners waiting |
| M | Intent clear; staffing or dependency soft |
| L | Directional bet; may slip or die |

---

## 5. Themes

| Theme | Description | North-star link |
|-------|-------------|-----------------|
| **T1 Core Jobs** | Enqueue, worker, retry, durability | Direct |
| **T2 Observe** | Dashboard, logs lite, metrics lite | Trust |
| **T3 DX Surface** | SDK, CLI, docs, templates | TTFV |
| **T4 Scale & Reliability** | Quotas, multi-AZ, performance | SLO |
| **T5 Automation** | Schedules, rate limits, priorities | Power users |
| **T6 Orchestration** | Workflows, fan-out/fan-in | Expansion |
| **T7 Platform Hosting** | Hosted runners / serverless workers | Reduce ops for users |
| **T8 Enterprise Trust** | SSO, SCIM, audit, RBAC, compliance | ACV |
| **T9 Global** | Multi-region, residency | Enterprise + latency |
| **T10 Commercial** | Billing, plans, self-serve upgrade | Revenue |
| **T11 Ecosystem** | Integrations, webhooks, partners | Distribution |

---

## 6. Now / Next / Later

### 6.1 Now (approximately current quarter → +1)

Aligned to [`10-mvp-scope.md`](./10-mvp-scope.md):

| Item | Theme | Confidence | Notes |
|------|-------|------------|-------|
| Identity + project + API keys | T1/T3 | H | |
| Durable enqueue + job states | T1 | H | Persist-before-ACK |
| Worker claim/lease/heartbeat | T1 | H | Customer-hosted |
| Retry engine | T1 | H | |
| TS SDK `jobs.enqueue` | T3 | H | |
| Dashboard list/detail/retry | T2 | H | Thin |
| Quotas + abuse limits | T4 | H | Before public beta |
| Quickstart docs | T3 | H | |
| Private beta program | — | H | |
| Metering events (internal) | T10 | M | Design-for billing |

**Now explicitly excludes:** workflows, SSO, multi-region, hosted runners, cron (unless design partner emergency with RFC).

### 6.2 Next (≈ quarters +1 to +3)

| Item | Theme | Confidence | Dependency |
|------|-------|------------|------------|
| Public beta hardening | T4 | H | Private beta learnings |
| Cron / schedules | T5 | M | Retry solidity |
| Webhooks out | T11 | M | Event model |
| Python SDK | T3 | M | OpenAPI stability |
| CLI | T3 | M | API |
| Billing self-serve | T10 | M | Metering |
| Advanced metrics / better logs | T2 | M | Cost controls |
| Priority lanes (simple) | T5 | L | Fairness design |
| SSO kickoff / enterprise packet | T8 | M | See enterprise doc |
| Push/webhook workers preview | T7 | L | Security model |

### 6.3 Later (≈ quarters +3 to +8+)

| Item | Theme | Confidence | Kill criteria pointer |
|------|-------|------------|----------------------|
| Workflows GA | T6 | M | §12 |
| Hosted runners GA | T7 | L | §12 |
| Multi-region active | T9 | M | §12 |
| SCIM, audit export, RBAC deep | T8 | H (need) | Enterprise phasing |
| Dedicated clusters | T8/T9 | M | ACV threshold |
| CMEK/BYOK | T8 | M | Demand |
| HIPAA offering | T8 | L | Program ROI |
| Rate limiting productized UX | T5 | M | |
| Durable execution parity narrative | T6 | L | Don’t chase Temporal blindly |
| Ecosystem marketplace | T11 | L | |

---

## 7. Quarterly Roadmap (8+ Quarters)

> Indicative calendar starting **2026-Q4** as documentation epoch. Adjust when company clock differs; keep sequence.

| Quarter | Themes focus | Major outcomes | Confidence |
|---------|--------------|----------------|------------|
| **2026-Q4** | T1 T2 T3 | MVP private beta; TS SDK; thin dashboard | H |
| **2027-Q1** | T1 T4 T3 | Public beta; quotas proven; docs polish; CLI alpha | H |
| **2027-Q2** | T4 T10 T5 | GA candidate core jobs; billing launch; schedules beta | M |
| **2027-Q3** | T8 T2 T3 | Core Jobs GA; SSO beta; Python SDK; metrics v2 | M |
| **2027-Q4** | T8 T5 T11 | SSO GA; audit export; webhooks GA; SOC2 Type I | M |
| **2028-Q1** | T8 T6 T9 | SCIM; workflows beta; residency pin | M |
| **2028-Q2** | T6 T7 T8 | Workflows GA candidate; hosted runners private; SOC2 TII | L–M |
| **2028-Q3** | T9 T8 T7 | Multi-region; PrivateLink; dedicated DP preview | L–M |
| **2028-Q4** | T8 T10 T11 | Enterprise Plus packaging; CMEK; ecosystem push | L |
| **2029-Q1+** | T6 T9 T8 | HIPAA track decision; global scale; orchestration depth | L |

### 7.1 Narrative by year

**Year 0–1:** Prove the job primitive is delightful and trustworthy.  
**Year 1–2:** Monetize and add power features (schedules) without breaking simplicity.  
**Year 2:** Earn enterprise revenue with trust features.  
**Year 2–3:** Orchestration + global + isolation for strategic accounts.

---

## 8. Architecture (Product Planning Architecture)

Roadmap architecture is a **dependency and maturity architecture**, not service topology.

### 8.1 Mermaid — dependency graph

```mermaid
flowchart TD
  A[Identity / Tenancy / API keys] --> B[Durable Enqueue]
  B --> C[Worker Lease Protocol]
  C --> D[Retry Engine]
  D --> E[Dashboard Observe]
  D --> F[TS SDK DX]
  E --> G[Public Beta]
  F --> G
  G --> H[Core Jobs GA]
  H --> I[Schedules]
  H --> J[Billing]
  H --> K[Webhooks]
  H --> L[SSO + RBAC]
  L --> M[Audit Export]
  M --> N[SCIM]
  H --> O[Workflows Foundation]
  O --> P[Workflows GA]
  H --> Q[Hosted Runners]
  H --> R[Residency]
  R --> S[Multi-region]
  L --> T[Enterprise GA]
  M --> T
  N --> T
  T --> U[Dedicated / BYOK]
  S --> U
```

### 8.2 Forbidden sequences (product rules)

- Workflows before retry + lease correctness.
- Multi-region before single-region SLO green.
- Hosted runners before tenant isolation story.
- Selling Enterprise SLA before support staffing.
- Breaking SDK major without migration guide.

---

## 9. Data Flow — Roadmap Change Control

```mermaid
flowchart LR
  Signal["Signals: metrics, support, win/loss, eng risk"] --> Triage["PM triage"]
  Triage --> RFC["Lightweight RFC if scope > 2 weeks"]
  RFC --> Decide["Now/Next/Later update"]
  Decide --> Comm["Internal comms + entitlement update"]
  Comm --> Ext["External messaging if needed"]
```

**Requirement:** Customer quotes alone cannot jump a Later item into Now without dependency check.

---

## 10. Versioning of Product Surface

### 10.1 Surfaces to version

| Surface | Versioning style | Compatibility rule |
|---------|------------------|--------------------|
| HTTP API | Date or semver URI (`/v1`) | Additive in minor; breaking → `/v2` |
| SDK | Semver | Major for breaking; align with API |
| Job payload schema conventions | Documented | Additive fields OK |
| Dashboard IA | Soft version; release notes | Don’t break muscle memory casually |
| CLI | Semver | Match SDK concepts |
| Entitlements | Named flags | Changelog |

### 10.2 Stability tiers

| Tier | Meaning | Who |
|------|---------|-----|
| Experimental | May vanish; flag required | Opt-in |
| Beta | Supported but SLO relaxed | Design partners / Pro |
| GA | Covered by SLA when on paid SKU | Default |
| Deprecated | Removal date announced (≥ 6 months for GA) | All |

### 10.3 Decision — API versioning

| Option | Pros | Cons | Select |
|--------|------|------|--------|
| Unversioned forever | Simple | Painful breaks | Reject |
| `/v1` locked early | Clear contract | Need discipline | **Select** |
| Header-only versioning | Flexible | Harder for users | Secondary |

---

## 11. Beta → GA Gates

### 11.1 Feature-level gates

A feature moves **Experimental → Beta** when:

- [ ] Product spec + acceptance criteria exist
- [ ] Basic observability and kill switch exist
- [ ] Docs labeled Beta
- [ ] No Sev-1 in dogfood for 2 weeks

**Beta → GA** when:

- [ ] Success metric moved (adoption or satisfaction) without guardrail breach
- [ ] Support playbooks complete
- [ ] Load/chaos tests pass agreed bar
- [ ] Security review for the surface signed
- [ ] Entitlement + pricing (if paid) ready
- [ ] Rollback plan tested
- [ ] Error budget policy defined for the surface

### 11.2 Platform-level gates

| Gate | Criteria (summary) |
|------|--------------------|
| Private beta | MVP MUST complete; see `10-mvp-scope.md` |
| Public beta | Durability + TTFV bars; ToS/Privacy |
| Core Jobs GA | SLOs held 6–8 weeks; billing live or intentional exception; churn acceptable |
| Enterprise GA | SSO + audit + SOC progression per `11-enterprise-scope.md` |
| Workflows GA | Separate gate; must not regress Core Jobs SLOs |

### 11.3 Definition of Done — Core Jobs GA

1. North-star journey polished.  
2. Availability SLO met for contracted tier.  
3. SDK major `1.x` stable.  
4. Dashboard covers list/detail/retry/schedules-if-GA.  
5. Public status page + incident retrospectives culture.  
6. Metrics dashboard reviewed weekly (`14-success-metrics.md`).

---

## 12. Platform Maturity Model

| Stage | Name | Characteristics | Exit |
|-------|------|-----------------|------|
| 0 | Docs-only | This phase | Architecture authorized |
| 1 | Prototype | Happy path works locally/staging | Private beta |
| 2 | Beta | Multi-tenant SaaS; known limits | Reliability evidence |
| 3 | Reliable | SLOs, on-call, quotas, GA core | Enterprise push |
| 4 | Trusted | SSO/audit/compliance artifacts | Strategic deals |
| 5 | Global | Multi-region, isolation SKUs | Category leadership |

**Rule:** Marketing language must not imply Stage 4 while operating at Stage 2.

---

## 13. Feature Flags / Product Toggles Philosophy

### 13.1 Principles

1. **Default deny for unfinished surfaces** — flags off for general users.
2. **Entitlements ≠ experiments** — SKU gates are contractual; experiment flags are learning tools.
3. **One flag one purpose** — don’t overload.
4. **Graduation or deletion** — flags older than 2 quarters need decision.
5. **Audit enterprise flag changes** — who enabled SSO for whom.
6. **Core enqueue path flag-free** at GA — flags around enqueue are high risk; prefer careful deploy.

### 13.2 Flag categories

| Category | Examples | Owner |
|----------|----------|-------|
| Release | Progressive exposure of schedules UI | Eng + PM |
| Experiment | Alternate onboarding | Product |
| Entitlement | `sso_enabled` | Product + GTM ops |
| Ops kill | Disable pathological feature under incident | On-call |

### 13.3 Alternatives

| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| Branch-only deploys | Simple | Slow | Reject as sole |
| Flags everywhere | Safe | Flag debt | **Select with hygiene** |
| Separate enterprise binary | Isolation | Fork hell | Reject |

---

## 14. Kill Criteria for Bets

| Bet | Persist if | Kill / pivot if |
|-----|------------|-----------------|
| **Workflows** | ≥ X% of GA actives use multi-step within 2 quarters of beta; NPS not down | < 5% adoption and support cost high; users prefer external orchestrators |
| **Hosted runners** | Willingness to pay; security review pass; margin OK | Breach risk unacceptable; COGS > Y% of revenue |
| **Multi-region** | Enterprise pipeline requires; latency complaints material | Single-region + CDN edge enough; complexity > value |
| **Python SDK** | Python enqueue share ≥ threshold or strategic logos | Maintenance cost without adoption |
| **HIPAA** | ≥ N serious opportunities with ACV ≥ Z | Questionnaire-only tire kickers; build cost unjustified |
| **Priority lanes** | Clear customer pain vs fair queue | Adds head-of-line blocking incidents |
| **Marketplace** | Partner supply + demand | Empty marketplace tax |

Exact X/Y/Z set by leadership quarterly; absence of numbers is itself a risk — assign in metrics reviews.

---

## 15. Interfaces (Roadmap Governance)

```text
RoadmapItem {
  id, title, theme, horizon: Now|Next|Later,
  quarter_target?, confidence: H|M|L,
  dependencies[], success_metrics[],
  kill_criteria?, owner, status
}

ChangeRequest {
  reason, evidence, impact_on_dependencies,
  messaging_impact, decision
}
```

**Validation:** Every external press/launch checklist cites roadmap item IDs.

---

## 16. Security

Roadmap security requirements:

- Security features sequenced per enterprise doc (packet → SSO → audit → …).
- No GA of data-plane features without threat model update.
- Experimental flags must not disable tenancy checks.
- Compliance milestones on roadmap are first-class, not footnotes.

---

## 17. Performance

Roadmap items that touch enqueue/claim require:

- Explicit latency budget impact statement.
- Load test gate before Beta→GA.
- Error budget policy.

**Product rule:** Prefer deferring a feature to protecting p99 enqueue.

---

## 18. Testing (Roadmap Quality)

| Practice | Cadence |
|----------|---------|
| Roadmap review | Quarterly |
| Kill criteria review | Quarterly |
| Gate checklist audit | Per GA candidate |
| Messaging vs roadmap diff | Monthly GTM sync |
| Dependency graph update | When RFC merges |

---

## 19. Future Expansion of Roadmap Practice

- Opportunity scoring (RICE/ICE) published.
- Customer advisory board input slots.
- Public roadmap page (curated Later only).
- Automated entitlement reporting vs sold SKUs.

---

## 20. Implementation Order (How to Use This Roadmap)

1. Freeze Now to MVP MUST.  
2. Staff T1→T2→T3 before T6/T8 depth.  
3. Stand up metering before billing launch.  
4. Enterprise packet parallel to public beta.  
5. Schedules before workflows.  
6. SSO before SCIM before dedicated.  
7. Revisit kill criteria each quarter.  

---

## 21. Review Checklist

- [ ] Purpose and goals clear; non-goals stated.
- [ ] IN / OUT OF SCOPE for the roadmap document itself.
- [ ] Now / Next / Later populated and aligned to MVP/Enterprise docs.
- [ ] ≥ 8 quarters of directional plan.
- [ ] Themes defined and mapped.
- [ ] Mermaid dependency graph present; forbidden sequences listed.
- [ ] Product surface versioning and stability tiers defined.
- [ ] Beta→GA gates and Core Jobs GA DoD specified.
- [ ] Platform maturity model stages defined.
- [ ] Feature flag / entitlement philosophy documented.
- [ ] Kill criteria for major bets listed.
- [ ] Security, performance, testing sections present.
- [ ] Future expansion and implementation order included.
- [ ] Acceptance criteria and process DoD included.
- [ ] No implementation code.
- [ ] Alternatives/tradeoffs for versioning and flags.
- [ ] Cross-links valid.

---

## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 0.1 | 2026-09-09 | Head of Product | Initial roadmap |
