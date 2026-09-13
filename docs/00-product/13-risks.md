# JobOrc Product Risks

**Document ID:** `00-product/13-risks`  
**Phase:** 0 — Vision & Foundation  
**Status:** Draft for leadership risk review  
**Owner:** Product + Eng leadership + Security + GTM (shared register)  
**Last updated:** 2026-09-09  
**Related:** [`10-mvp-scope.md`](./10-mvp-scope.md) · [`11-enterprise-scope.md`](./11-enterprise-scope.md) · [`12-product-roadmap.md`](./12-product-roadmap.md) · [`14-success-metrics.md`](./14-success-metrics.md)

---

## 1. Purpose

This document is the **product-level risk register** for JobOrc. It identifies risks that could prevent JobOrc from becoming the easiest, trusted background job platform (`await jobs.enqueue(...)`), spanning product, technical, go-to-market, competitive, operational, legal/compliance, and financial domains.

It is written so that:

1. Leaders share a common language for likelihood, impact, and ownership.
2. Mitigations and **early warning indicators** are actionable before incidents or strategy failure.
3. Contingency plans exist for high-impact scenarios (data loss, competitor DX leapfrog, enterprise overpromise).
4. Roadmap kill criteria and MVP cut-lines are connected to explicit risks.

This is **not** a penetration test report, financial model, or engineering runbook. Those cite this register.

---

## 2. Goals

| ID | Goal |
|----|------|
| KG-1 | Enumerate material risks across seven domains with L×I ratings |
| KG-2 | Assign **role** owners (not named individuals who churn) |
| KG-3 | Define mitigations, leading indicators, and contingencies |
| KG-4 | Visualize concentration of risk (heatmap narrative + Mermaid) |
| KG-5 | Tie risks to MVP under/over-scoping and enterprise sequencing |
| KG-6 | Establish review cadence so the register does not rot |

### Non-goals

- Listing every possible bug.
- Pricing risk Monte Carlo.
- Accepting residual risk without an owner.

---

## 3. Scope

### 3.1 IN SCOPE

- Product risks (scope, DX, roadmap bets)
- Technical risks (durability, scale, architecture lock-in) — product-visible
- GTM risks (positioning, sales promises, channels)
- Competitive risks
- Operational risks (support, on-call, reliability culture)
- Legal / compliance / privacy risks
- Financial / COGS / packaging risks
- Likelihood × impact matrix
- Mitigations, EWIs, owners, contingencies
- Mermaid heatmap narrative
- Acceptance criteria for risk management process
- Definition of Done for risk reviews

### 3.2 OUT OF SCOPE

- Personal HR risks
- Detailed CVE inventories
- Insurance policy text
- Country-by-country tax risk

### 3.3 Acceptance criteria

- [ ] Every High impact risk has a mitigation and contingency.
- [ ] Every risk has a role owner and review date.
- [ ] Top 10 risks reviewed monthly; full register quarterly.
- [ ] Risks map to roadmap kill criteria where applicable.

### 3.4 Definition of Done — Risk process

1. Register approved by PM, CTO/Architect, Security, and GTM leads.  
2. Top risks appear in weekly leadership packet.  
3. Triggered EWIs create tracked actions within 5 business days.  
4. Closed risks archived with rationale (not deleted silently).

---

## 4. Requirements

### 4.1 Rating model

**Likelihood (L)**

| Score | Meaning |
|-------|---------|
| 1 | Rare |
| 2 | Unlikely |
| 3 | Possible |
| 4 | Likely |
| 5 | Almost certain without mitigation |

**Impact (I)**

| Score | Meaning |
|-------|---------|
| 1 | Negligible |
| 2 | Minor (local delay) |
| 3 | Moderate (quarter slip / customer pain) |
| 4 | Major (trust or revenue hit) |
| 5 | Severe (existential / mass data loss / legal crisis) |

**Risk score** = L × I (1–25).  
**Bands:** 1–6 Low · 7–12 Medium · 13–19 High · 20–25 Critical.

### 4.2 Risk record schema (interface)

```text
Risk {
  id: "R-PROD-01"
  title: string
  domain: Product|Technical|GTM|Competitive|Operational|Legal|Financial
  description: string
  likelihood: 1-5
  impact: 1-5
  score: number
  band: Low|Medium|High|Critical
  owner_role: string
  mitigations: string[]
  early_warning_indicators: string[]
  contingency: string
  related_docs: path[]
  status: Open|Mitigating|Accepted|Closed
  review_cadence: Monthly|Quarterly
}
```

### 4.3 Governance requirements

| ID | Requirement |
|----|-------------|
| RK-01 | No Critical risk Accepted without CEO/CTO written accept |
| RK-02 | Security Critical cannot be Accepted by Product alone |
| RK-03 | GTM cannot override durability mitigations for launch dates |
| RK-04 | New Later bets must add kill-linked risks |

---

## 5. Architecture (Risk Management Product Architecture)

Risk management is treated as a **control system**: detect → triage → mitigate → verify → learn.

```mermaid
flowchart TB
  Signals["EWIs + incidents + win/loss + metrics"] --> Detect["Detect / log risk"]
  Detect --> Triage["Triage L×I + owner"]
  Triage --> Mitigate["Mitigate / accept / transfer"]
  Mitigate --> Verify["Verify via metrics / audits"]
  Verify --> Learn["Update roadmap + docs"]
  Learn --> Signals
```

---

## 6. Risk Register by Domain

### 6.1 Product risks

#### R-PROD-01 — Over-scoping MVP (workflows/SSO too early)

| Field | Value |
|-------|-------|
| L×I | 4 × 4 = **16 High** |
| Owner | Head of Product |
| Description | Building orchestration/enterprise before core loop polish delays TTFV and burns runway |
| Mitigations | Binding WON’T in `10-mvp-scope.md`; RFC gate; architecture review rejects scope creep |
| EWIs | Sprint % on non-MUST > 30%; dashboard gold-plating PRs; sales deck mentions workflows as Now |
| Contingency | Hard freeze to MUST list; spin workflows to spike branch only |

#### R-PROD-02 — Under-scoping / “too basic” perception

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Head of Product + Design |
| Description | Vs Inngest/Trigger, JobOrc looks incomplete |
| Mitigations | Obsessive DX; reliability narrative; schedules in Next; clear roadmap honesty |
| EWIs | Design partner “come back when you have workflows”; activation drop |
| Contingency | Accelerate schedules; publish comparison guide emphasizing job primitive quality |

#### R-PROD-03 — DX drift (API not matching `jobs.enqueue` promise)

| Field | Value |
|-------|-------|
| L×I | 3 × 5 = **15 High** |
| Owner | PM + SDK owner |
| Description | Surface becomes queue-jargon-heavy or multi-step setup |
| Mitigations | DX review every SDK PR conceptually; TTFV metric gate; copy-paste quickstart |
| EWIs | TTFV P50 > 30 min; docs PR friction; support “how do I start” tickets |
| Contingency | DX reset sprint; deprecate confusing APIs behind v2 |

#### R-PROD-04 — Workflows bet fails after heavy invest

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | PM Orchestration |
| Description | Adoption low; complexity high |
| Mitigations | Kill criteria in roadmap; beta flag; limited surface |
| EWIs | < target adoption; error rates; support hours/workflow user |
| Contingency | Pause GA; keep as integration to external orchestrators |

#### R-PROD-05 — Dashboard becomes the product (neglect API)

| Field | Value |
|-------|-------|
| L×I | 3 × 3 = **9 Medium** |
| Owner | Design + PM |
| Description | Pretty UI, weak platform |
| Mitigations | API-first rule; dashboard consumes public APIs only |
| EWIs | Features only in UI without API; SDK lagging |
| Contingency | Stop UI-only features; parity sprint |

---

### 6.2 Technical risks (product-visible)

#### R-TECH-01 — Data loss of acknowledged jobs

| Field | Value |
|-------|-------|
| L×I | 2 × 5 = **10 Medium** (Critical if L rises) |
| Owner | Principal Architect / Platform Eng |
| Description | Persist-before-ACK fails; silent drops |
| Mitigations | Durability tests; chaos; dual storage strategy per Phase 2; never Redis-only promise |
| EWIs | Customer “job missing”; checksum mismatches; replication lag alerts |
| Contingency | Incident Sev-1; write freeze; restore; customer notification; possible credits |

#### R-TECH-02 — At-least-once surprises (duplicate side effects)

| Field | Value |
|-------|-------|
| L×I | 4 × 3 = **12 Medium** |
| Owner | PM + Docs + Architect |
| Description | Users assume exactly-once; double charges etc. |
| Mitigations | Docs education; idempotency keys; examples; warn in SDK |
| EWIs | Support tickets on duplicates; Twitter/social incidents |
| Contingency | Improve idempotency tooling; templates for safe handlers |

#### R-TECH-03 — Noisy neighbor / fair-use failure

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Platform Eng |
| Description | One tenant starves others |
| Mitigations | Quotas before public beta; per-tenant fairness |
| EWIs | p99 claim latency spikes correlated with single tenant |
| Contingency | Emergency throttle; move heavy tenant; accelerate dedicated SKU |

#### R-TECH-04 — Architecture lock-in blocking enterprise residency

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Principal Architect |
| Description | Global-only data model hardcodes region |
| Mitigations | Region attribute early; avoid cross-region assumptions in MVP schema |
| EWIs | Enterprise RFPs lost on residency; costly rewrite estimates |
| Contingency | Read-only region pin MVP; full multi-region project |

#### R-TECH-05 — Hosted runners security breach

| Field | Value |
|-------|-------|
| L×I | 2 × 5 = **10 Medium** (becomes Critical if shipped weak) |
| Owner | Security + Platform |
| Description | Multi-tenant code execution escape |
| Mitigations | Defer runners; strong isolation design; pen test gate |
| EWIs | Prototype without isolation RFC; rush sales pressure |
| Contingency | Kill hosted runners bet; force customer-hosted only |

#### R-TECH-06 — SDK / API breaking churn

| Field | Value |
|-------|-------|
| L×I | 3 × 3 = **9 Medium** |
| Owner | SDK PM |
| Description | Developers churn on unstable surface |
| Mitigations | `/v1` discipline; deprecation windows |
| EWIs | Frequent majors; GitHub issue heat |
| Contingency | Compatibility layer; paid migration support for enterprise |

---

### 6.3 Go-to-market risks

#### R-GTM-01 — Selling roadmap as shipped

| Field | Value |
|-------|-------|
| L×I | 4 × 4 = **16 High** |
| Owner | Head of GTM / Sales |
| Description | Promises of SSO/HIPAA/workflows pre-GA |
| Mitigations | Deal desk; entitlements truth; website claim review by Product/Legal |
| EWIs | SFDC fields show “promised SSO” on unpaid beta; contract exceptions spike |
| Contingency | Executive customer reset; deliver or unwind; fire drill roadmap |

#### R-GTM-02 — Wrong ICP (only enterprises before PLG works)

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Head of Product + GTM |
| Description | Long sales cycles before self-serve motion proven |
| Mitigations | PLG for core jobs; enterprise as expansion |
| EWIs | CAC payback insane; activation low; pipeline all Fortune 500 |
| Contingency | Rebalance to developers; content-led growth |

#### R-GTM-03 — Positioning blur vs Inngest/Trigger/Temporal

| Field | Value |
|-------|-------|
| L×I | 3 × 3 = **9 Medium** |
| Owner | Marketing + PM |
| Description | “Another jobs product” |
| Mitigations | Sharp wedge: easiest durable jobs; not Temporal killer |
| EWIs | Win rate < threshold; confused prospects |
| Contingency | Reposition; pick vertical use-case beachhead |

#### R-GTM-04 — Open-source competitive pressure / commoditization

| Field | Value |
|-------|-------|
| L×I | 3 × 3 = **9 Medium** |
| Owner | Product |
| Description | BullMQ etc. “good enough” |
| Mitigations | Managed durability + DX + observe; time-to-value |
| EWIs | “Why not Redis?” objections dominate |
| Contingency | Transparent pricing; migration tools; free tier generosity |

---

### 6.4 Competitive risks

#### R-COMP-01 — Incumbent DX leapfrog

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Head of Product |
| Description | Trigger/Inngest ship dramatically simpler core jobs |
| Mitigations | Continuous competitive teardown; speed on TTFV; reliability differentiation |
| EWIs | Design partners churn to competitor; social proof shift |
| Contingency | Accelerate unique bet (e.g. observe quality, pricing, enterprise trust) |

#### R-COMP-02 — Cloud vendor bundles jobs into free tier

| Field | Value |
|-------|-------|
| L×I | 2 × 4 = **8 Medium** |
| Owner | Strategy / Product |
| Description | AWS/GCP make background jobs “free enough” |
| Mitigations | Multi-cloud DX; superior DX; avoid competing on raw queue price alone |
| EWIs | Announcements; price pressure |
| Contingency | Specialize in workflows+/enterprise trust; partnership |

#### R-COMP-03 — Temporal mindshare owns “durable execution”

| Field | Value |
|-------|-------|
| L×I | 3 × 3 = **9 Medium** |
| Owner | Marketing + PM |
| Description | Category language captured |
| Mitigations | Own “easiest background jobs”; don’t claim Temporal parity early |
| EWIs | Press always compares unfavorably to Temporal |
| Contingency | Embrace complementary positioning; integration story |

---

### 6.5 Operational risks

#### R-OPS-01 — On-call / reliability culture missing at public beta

| Field | Value |
|-------|-------|
| L×I | 3 × 5 = **15 High** |
| Owner | Eng Manager / SRE lead |
| Description | Outages without owners; slow restore |
| Mitigations | On-call rotation before public beta; status page; runbooks |
| EWIs | MTTA/MTTR rising; unanswered pages |
| Contingency | Feature freeze; reliability war room; delay GA |

#### R-OPS-02 — Support load exceeds staffing

| Field | Value |
|-------|-------|
| L×I | 4 × 3 = **12 Medium** |
| Owner | Support lead / COO |
| Description | Beta success becomes support failure |
| Mitigations | Docs investment; in-product guidance; quotas; office hours |
| EWIs | Ticket volume per active > target; CSAT drop |
| Contingency | Throttle signups; hire; cut feature work for docs |

#### R-OPS-03 — Selling 24×7 SLA without coverage

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | GTM + Support |
| Description | Contractual breach |
| Mitigations | Enterprise doc rule: staff before sell; deal desk |
| EWIs | First 24×7 contract while single region on-call thin |
| Contingency | Renegotiate; buy follow-the-sun partner; pause Enterprise SKU |

#### R-OPS-04 — Observability blind spots

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Platform Eng |
| Description | Cannot diagnose enqueue/claim failures |
| Mitigations | OpenTelemetry mandate Phase 1+; golden signals |
| EWIs | Incidents without root cause; “unknown” error spikes |
| Contingency | Observability sprint; external audit |

---

### 6.6 Legal / compliance risks

#### R-LEG-01 — Premature HIPAA / SOC claims

| Field | Value |
|-------|-------|
| L×I | 3 × 5 = **15 High** |
| Owner | Legal + Security |
| Description | Marketing claims without controls/reports |
| Mitigations | Legal review of all trust pages; enterprise messaging rules |
| EWIs | Website copy drift; sales PDFs with “HIPAA compliant” |
| Contingency | Immediate takedown; customer letters; accelerate real program or kill claim |

#### R-LEG-02 — GDPR / privacy failure (payload PII)

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Privacy / Security |
| Description | Job payloads contain PII; DSAR hard; breach |
| Mitigations | DPA; retention limits; docs guidance; encryption; subprocessors list |
| EWIs | DSAR backlog; customer DPA blockers |
| Contingency | Shorten retention; payload encryption features; IR plan |

#### R-LEG-03 — Subprocessor / data transfer issues

| Field | Value |
|-------|-------|
| L×I | 2 × 4 = **8 Medium** |
| Owner | Legal |
| Description | Customer procurement blocked |
| Mitigations | Maintain subprocessors; SCCs as needed |
| EWIs | Deal stalls on transfer impact assessments |
| Contingency | Region pin; alternate vendors |

#### R-LEG-04 — IP / OSS license contamination

| Field | Value |
|-------|-------|
| L×I | 2 × 4 = **8 Medium** |
| Owner | Eng + Legal |
| Description | Copyleft in core path |
| Mitigations | License policy Phase 1; scanning |
| EWIs | Scanner alerts; dependency PRs risky |
| Contingency | Replace dependency; legal review |

---

### 6.7 Financial risks

#### R-FIN-01 — COGS blowup (storage, chatty workers, logs)

| Field | Value |
|-------|-------|
| L×I | 3 × 4 = **12 Medium** |
| Owner | Platform + Finance |
| Description | Margins negative at scale |
| Mitigations | Retention defaults; payload limits; metering; pricing floors |
| EWIs | Gross margin < target; storage growth >> revenue |
| Contingency | Emergency pricing; retention cuts; feature gates on log volume |

#### R-FIN-02 — Dedicated clusters sold below cost

| Field | Value |
|-------|-------|
| L×I | 3 × 3 = **9 Medium** |
| Owner | Enterprise PM + Finance |
| Description | Strategic discount death spiral |
| Mitigations | Minimum ACV; capacity planning; approval matrix |
| EWIs | Discount % rising; utilization low |
| Contingency | Consolidate tenants; raise price; retire SKU |

#### R-FIN-03 — Runway vs enterprise build

| Field | Value |
|-------|-------|
| L×I | 3 × 5 = **15 High** |
| Owner | CEO / CFO / CPO |
| Description | Enterprise program consumes runway before PLG revenue |
| Mitigations | Sequence per enterprise doc; PLG monetization Next |
| EWIs | Burn multiple; delayed billing launch |
| Contingency | Freeze Later bets; focus Core Jobs GA + billing |

#### R-FIN-04 — Free tier abuse / crypto miners of enqueue

| Field | Value |
|-------|-------|
| L×I | 4 × 3 = **12 Medium** |
| Owner | Platform + Trust & Safety |
| Description | Cost and reputation |
| Mitigations | Quotas, fraud signals, payment-on-file earlier |
| EWIs | Signup spikes with low activation quality; cost anomalies |
| Contingency | Captcha; ban; require card; shrink free tier |

---

## 7. Likelihood × Impact Matrix (Summary)

| ID | Domain | L | I | Score | Band |
|----|--------|---|---|-------|------|
| R-PROD-01 | Product | 4 | 4 | 16 | High |
| R-PROD-02 | Product | 3 | 4 | 12 | Medium |
| R-PROD-03 | Product | 3 | 5 | 15 | High |
| R-PROD-04 | Product | 3 | 4 | 12 | Medium |
| R-PROD-05 | Product | 3 | 3 | 9 | Medium |
| R-TECH-01 | Technical | 2 | 5 | 10 | Medium |
| R-TECH-02 | Technical | 4 | 3 | 12 | Medium |
| R-TECH-03 | Technical | 3 | 4 | 12 | Medium |
| R-TECH-04 | Technical | 3 | 4 | 12 | Medium |
| R-TECH-05 | Technical | 2 | 5 | 10 | Medium |
| R-TECH-06 | Technical | 3 | 3 | 9 | Medium |
| R-GTM-01 | GTM | 4 | 4 | 16 | High |
| R-GTM-02 | GTM | 3 | 4 | 12 | Medium |
| R-GTM-03 | GTM | 3 | 3 | 9 | Medium |
| R-GTM-04 | GTM | 3 | 3 | 9 | Medium |
| R-COMP-01 | Competitive | 3 | 4 | 12 | Medium |
| R-COMP-02 | Competitive | 2 | 4 | 8 | Medium |
| R-COMP-03 | Competitive | 3 | 3 | 9 | Medium |
| R-OPS-01 | Operational | 3 | 5 | 15 | High |
| R-OPS-02 | Operational | 4 | 3 | 12 | Medium |
| R-OPS-03 | Operational | 3 | 4 | 12 | Medium |
| R-OPS-04 | Operational | 3 | 4 | 12 | Medium |
| R-LEG-01 | Legal | 3 | 5 | 15 | High |
| R-LEG-02 | Legal | 3 | 4 | 12 | Medium |
| R-LEG-03 | Legal | 2 | 4 | 8 | Medium |
| R-LEG-04 | Legal | 2 | 4 | 8 | Medium |
| R-FIN-01 | Financial | 3 | 4 | 12 | Medium |
| R-FIN-02 | Financial | 3 | 3 | 9 | Medium |
| R-FIN-03 | Financial | 3 | 5 | 15 | High |
| R-FIN-04 | Financial | 4 | 3 | 12 | Medium |

### Top risks (score ≥ 15)

1. R-PROD-01 Over-scoping MVP  
2. R-GTM-01 Selling roadmap as shipped  
3. R-PROD-03 DX drift  
4. R-OPS-01 On-call culture  
5. R-LEG-01 Premature compliance claims  
6. R-FIN-03 Runway vs enterprise build  

**Note:** R-TECH-01 is Medium by score due to low assumed likelihood **after** mitigations; treat as **always Critical-class impact** in drills.

---

## 8. Mermaid — Risk Heatmap Narrative

```mermaid
quadrantChart
  title JobOrc residual risk concentration (illustrative)
  x-axis Low Likelihood --> High Likelihood
  y-axis Low Impact --> High Impact
  quadrant-1 Monitor / mitigate
  quadrant-2 Urgent leadership focus
  quadrant-3 Accept / watch
  quadrant-4 Contingency drills
  Over-scope MVP: [0.72, 0.78]
  Sell roadmap: [0.75, 0.80]
  DX drift: [0.55, 0.92]
  On-call gap: [0.55, 0.90]
  Compliance claims: [0.50, 0.92]
  Runway burn: [0.55, 0.90]
  Data loss: [0.28, 0.95]
  Duplicate side effects: [0.70, 0.55]
  Free tier abuse: [0.72, 0.55]
  Cloud bundle: [0.30, 0.70]
```

**Narrative:** The dangerous cluster is **high-likelihood process failures** (over-scope, over-sell, DX drift, ops unreadiness, compliance messaging, runway misallocation)—not exotic tech. Product leadership should spend more time on **decision hygiene** than on inventing features. True tech catastrophe (data loss) is lower likelihood if Phase 2 honors persist-before-ACK, but impact demands continuous verification.

---

## 9. Data Flow — Incident ↔ Risk Register

```mermaid
sequenceDiagram
  participant EWI as Early warning
  participant Owner as Risk owner role
  participant Lead as Leadership
  participant Doc as Risk register

  EWI->>Owner: Threshold breached
  Owner->>Doc: Update status + actions
  alt Score Critical/High
    Owner->>Lead: Escalate within 24h
    Lead->>Owner: Contingency authorize
  end
  Owner->>Doc: Verify mitigation evidence
```

---

## 10. Interfaces — Risk Review Packet

Monthly top-risk packet includes:

```text
TopRiskUpdate {
  risk_id
  score_delta
  ewi_status: green|yellow|red
  actions_completed
  asks
  contingency_readiness: 0-100%
}
```

Validation: No High risk without `asks` or explicit “no ask, mitigating.”

---

## 11. Security (Risk Lens)

Security-specific residual risks to keep visible even when scored inside TECH/LEG:

- Cross-tenant leakage (Impact 5 always).
- API key leakage via logs/payloads.
- SCIM token compromise when enterprise ships.
- Insider break-glass abuse.

**Requirement:** Any suspected cross-tenant issue is Sev-1 and updates R-TECH tenancy risk likelihood upward until proven fixed.

---

## 12. Performance (Risk Lens)

Performance regressions are product risks when they break the DX promise:

| EWI | Threshold idea |
|-----|----------------|
| Enqueue p99 | Breach of MVP NFR band for 2 consecutive weeks |
| Dashboard list | p50 > 5 s for typical projects |
| Claim starvation | Growing queue age p95 |

Tie to error budgets in later SRE docs.

---

## 13. Testing — Risk Controls Verification

| Control | Test / evidence |
|---------|-----------------|
| Durability | Chaos + restore drills quarterly |
| Tenancy | Automated isolation suite in CI |
| Quotas | Load test noisy neighbor |
| Messaging | Quarterly website/sales PDF audit |
| On-call | Game day before public beta |
| Idempotency | Duplicate enqueue scenarios |
| Entitlements | Cannot enable unsold enterprise flags without audit |

---

## 14. Future Expansion

- Quantitative risk scoring with Monte Carlo for financial risks.
- Customer-facing trust FAQs derived from this register (sanitized).
- Integration with incident postmortems (auto-suggest risk updates).
- Board-level risk dashboard.

---

## 15. Implementation Order (Standing Up Risk Mgmt)

1. Approve rating model and owners.  
2. Populate top 15 risks in leadership tracker.  
3. Wire EWIs to metrics (`14-success-metrics.md`).  
4. Run first game day (data loss + on-call).  
5. Institute monthly top-risk review.  
6. Align GTM deal desk to R-GTM-01.  
7. Revisit scores after private beta.  

---

## 16. Contingency Playbooks (Summaries)

| Scenario | First 24 hours | Week 1 |
|----------|----------------|--------|
| Acknowledged job loss | Write pause; IR; customer notify | Root cause; durability redesign; credits |
| Viral DX criticism | Acknowledge; DX tiger team | API simplifications; docs rewrite |
| Competitor launches killer feature | Analysis; no panic build | Decide accelerate vs differentiate |
| Compliance claim incident | Legal takedown | Customer communication; controls gap plan |
| Runway alarm | Freeze Later; billing focus | Replan enterprise phases |

---

## 17. Review Checklist

- [ ] Purpose covers multi-domain product risk (not only eng).
- [ ] Goals and non-goals clear.
- [ ] IN / OUT OF SCOPE explicit.
- [ ] Rating model defined; schema/interface specified.
- [ ] Risks across Product, Technical, GTM, Competitive, Operational, Legal, Financial.
- [ ] L×I matrix complete; bands assigned.
- [ ] Mitigations, EWIs, contingencies, role owners for each.
- [ ] Top risks highlighted; data-loss treated as Critical-class impact.
- [ ] Mermaid control loop + heatmap + escalation sequence present.
- [ ] Security, performance, testing lenses included.
- [ ] Future expansion and implementation order present.
- [ ] Acceptance criteria and process DoD defined.
- [ ] Cross-links to MVP, enterprise, roadmap, metrics.
- [ ] No implementation code.
- [ ] Alternatives implied via mitigations vs accept paths.
- [ ] Governance rules for accepting Critical risks.

---

## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 0.1 | 2026-09-09 | Product + Architecture | Initial risk register |
