# Jobinn Success Metrics

**Document ID:** `00-product/14-success-metrics`  
**Phase:** 0 — Vision & Foundation  
**Status:** Draft for product + data + leadership sign-off  
**Owner:** Head of Product + Data / Analytics partner  
**Last updated:** 2026-09-09  
**Related:** [`10-mvp-scope.md`](./10-mvp-scope.md) · [`11-enterprise-scope.md`](./11-enterprise-scope.md) · [`12-product-roadmap.md`](./12-product-roadmap.md) · [`13-risks.md`](./13-risks.md)

---

## 1. Purpose

This document defines **how Jobinn knows it is winning**. Jobinn’s product promise is that durable background work feels as easy as:

```text
await jobs.enqueue(...)
```

Metrics exist to prove (or falsify) that promise across acquisition, activation, reliability, retention, revenue, and enterprise trust — without vanity dashboards.

This document specifies:

1. A **north-star metric** and the metric tree beneath it.  
2. **Input**, **guardrail**, **funnel**, **reliability**, **DX**, **retention**, **satisfaction**, and **revenue** metrics.  
3. Conceptual **dashboards** and **instrumentation requirements** (what to measure — not how to code).  
4. An **experiment framework** and **review cadence**.  
5. Acceptance criteria and Definitions of Done for metrics maturity phases.

Engineering later implements pipelines; they must not invent alternate north-stars without changing this doc.

---

## 2. Goals

| ID | Goal |
|----|------|
| MG-1 | Align company on one north-star that reflects successful job outcomes, not mere signups |
| MG-2 | Provide leading input metrics teams can move weekly |
| MG-3 | Define guardrails so growth cannot destroy reliability or trust |
| MG-4 | Make TTFV (time to first successful job) a first-class DX KPI |
| MG-5 | Connect SLOs to product health, not only SRE vanity |
| MG-6 | Enable ethical experimentation with clear stop rules |
| MG-7 | Support enterprise and PLG motions with distinct but related KPIs |

### Non-goals

- Choosing a BI vendor.
- Specifying warehouse schemas (Phase 3+ may cite events here).
- Optimizing for press metrics (MAU theater).

---

## 3. Scope

### 3.1 IN SCOPE

- North-star definition and rationale (alternatives rejected)
- Input / output / guardrail metrics
- Funnel metrics from signup → value
- Reliability SLOs as product metrics
- DX metrics including TTFV
- Retention, NPS/CSAT, revenue metrics
- Conceptual dashboards
- Instrumentation requirements (event catalog at product level)
- Experiment framework
- Review cadence
- Mermaid metric tree
- Acceptance criteria and DoD for metrics phases
- Mapping metrics ↔ risks / roadmap gates

### 3.2 OUT OF SCOPE

- Pixel-perfect dashboard UI design
- SQL
- Ad attribution deep dives
- Employee HR metrics

### 3.3 Acceptance criteria

- [ ] North-star has a precise formula and owner.
- [ ] Every Now roadmap theme maps to ≥ 1 metric.
- [ ] Guardrails defined for launches.
- [ ] Instrumentation catalog covers north-star journey.
- [ ] Cadence assigned (weekly/monthly/quarterly).

### 3.4 Definition of Done — Metrics program phases

| Phase | DoD |
|-------|-----|
| M0 Spec | This document approved |
| M1 Instrumentation | Events for north-star journey emitting in staging + prod |
| M2 Dashboards | Leadership + product + reliability views live |
| M3 Decisioning | Metrics used in GA gates and experiment stop rules |
| M4 Maturity | Self-serve product analytics; data quality SLAs |

---

## 4. Requirements

### 4.1 Metric quality requirements

| ID | Requirement |
|----|-------------|
| MR-01 | Each metric has: name, formula, grain, owner, source, target, review cadence |
| MR-02 | Prefer rates and times over raw counts for health |
| MR-03 | Segment by plan, region, SDK language, environment (prod vs dev) |
| MR-04 | Exclude internal/test tenants from external reporting |
| MR-05 | Document known biases and gaming vectors |
| MR-06 | Guardrail metrics block ship if red (policy) |

### 4.2 Decision — North-star selection

**Candidates considered:**

| Candidate | Pros | Cons | Decision |
|-----------|------|------|----------|
| Weekly signups | Easy | Vanity; not value | Reject |
| Jobs enqueued | Activity | Includes junk/fail storms | Reject as sole |
| **Weekly Active Projects with ≥1 Successful Job (WAP-SJ)** | Ties to core value; project grain matches tenancy | Indirect revenue | **Strong input / co-star** |
| **Successful Job Completions (SJC) by paying-eligible projects** | Outcome of platform | Can be gamed by chatty jobs; needs guardrails | **Select as North-Star with guardrails** |
| Net Revenue Retention | Business | Lags product DX | Revenue star, not product north-star |

**Selected north-star:**

> **North-star:** Count of **successfully completed jobs** in the last 7 days among **activated projects** that are not fraud-banned, with quality guardrails on failure rate and abuse.

**Companion activation north-star (DX):**

> **TTFV:** Median time from account creation → first **successful** job completion.

**Rationale:** Jobinn exists so jobs succeed durably with minimal friction. Completions measure platform value; TTFV measures ease. Revenue metrics sit beside, not above, until monetization matures.

**Alternatives rejected:** MAU humans (workers are machines); “queues created” (too infra).

---

## 5. Architecture (Metrics System — Product View)

```mermaid
flowchart TB
  subgraph Sources["Product sources"]
    API["API / enqueue / claim / complete"]
    Auth["Auth / signup"]
    Dash["Dashboard actions"]
    Bill["Billing / entitlements"]
    SRE["SLO monitors"]
  end

  subgraph Layer["Metrics layer conceptually"]
    Events["Product event stream"]
    Facts["Fact tables / aggregates"]
    Qual["Quality filters fraud/test"]
  end

  subgraph Consume["Consumers"]
    NS["North-star dash"]
    Funnel["Funnel dash"]
    Rel["Reliability dash"]
    Exp["Experiment scorecards"]
    Exec["Exec weekly"]
  end

  Sources --> Events --> Facts --> Qual --> Consume
```

**Principles:**

1. Measure from **server-side truths** for job success (not only client SDK).  
2. Dashboard actions are secondary.  
3. SLOs feed product guardrails.  
4. Entitlements explain segment differences.

---

## 6. Mermaid — Metric Tree

```mermaid
flowchart TD
  NS["North-star: Successful Job Completions / 7d<br/>activated non-fraud projects"]

  NS --> ACT["Activation & DX"]
  NS --> REL["Reliability & Trust"]
  NS --> ENG["Engagement depth"]
  NS --> RET["Retention"]
  NS --> REV["Revenue"]

  ACT --> TTFV["TTFV median"]
  ACT --> ActRate["Signup → first success rate"]
  ACT --> SDKOK["SDK enqueue success rate"]

  REL --> Avail["API availability SLO"]
  REL --> Dur["Durability incidents = 0"]
  REL --> Fail["Job failure rate"]
  REL --> Retry["Retry success rate"]

  ENG --> WAP["Weekly active projects"]
  ENG --> Depth["Successful jobs / active project"]
  ENG --> Worker["Worker connected rate"]

  RET --> W1["W1 retention projects"]
  RET --> W4["W4 retention"]
  RET --> Logo["Logo retention paid"]

  REV --> Conv["Free → paid conversion"]
  REV --> ARPU["ARPU / ACV"]
  REV --> NRR["NRR"]

  NS -.guardrail.- GR1["p99 enqueue latency"]
  NS -.guardrail.- GR2["Cross-tenant incidents"]
  NS -.guardrail.- GR3["Support CSAT"]
  NS -.guardrail.- GR4["Cost per successful job"]
```

---

## 7. North-Star — Detailed Spec

| Field | Spec |
|-------|------|
| **Name** | Successful Job Completions (7-day) — SJC7 |
| **Formula** | `count(jobs where status=succeeded AND completed_at in last 7d AND project.in_reporting_set)` |
| **Grain** | Job completion event |
| **Reporting set** | Projects with ≥1 success ever (“activated”), not internal, not fraud-banned |
| **Owner** | Head of Product |
| **Target (directional)** | Private beta: growing WoW; Public beta: MoM growth ≥ X%; GA: sustain growth without guardrail breach |
| **Gaming vectors** | Infinite trivial jobs; retry storms counted carefully (count terminal success once) |
| **Anti-gaming** | Cap contribution per project to north-star display optional; track uncapped separately; monitor jobs/project outliers |
| **Cadence** | Daily compute; weekly exec review |

**Companion:** **Activated Projects Weekly (APW)** — projects with ≥1 success in last 7d. Use alongside SJC7 to see breadth vs depth.

---

## 8. Input Metrics (Leading)

| Metric | Formula / definition | Why it moves NS | Owner | Cadence |
|--------|----------------------|-----------------|-------|---------|
| **TTFV P50/P90** | Time account_created → first success | DX bottleneck | PM DX | Weekly |
| **Signup → API key rate** | % signups creating key in 24h | Setup friction | PM | Weekly |
| **API key → first enqueue** | % with key that enqueue in 24h | Docs/SDK friction | SDK PM | Weekly |
| **Enqueue → first success** | % enqueues that ever succeed | Worker setup | PM + Docs | Weekly |
| **Worker heartbeat presence** | % projects with worker seen 7d | Ops reality | PM | Weekly |
| **Docs quickstart completion** | Proxy: checklist events or survey | Learning | Docs | Biweekly |
| **Invite accept rate** | Team expansion | Virality | PM | Monthly |
| **Schedule adoption** (later) | % actives using cron | Depth | PM | Monthly |

**Targets (MVP / beta initial):**

- TTFV P50 ≤ **15 minutes** (study + instrumentation).  
- Signup → first success within 24h ≥ **40%** (stretch 55%+).  
- Key → enqueue ≥ **70%** among users who create keys.

---

## 9. Guardrail Metrics

Guardrails **veto** growth experiments and GA promotions when red.

| Guardrail | Definition | Red threshold (initial) | Owner |
|-----------|------------|-------------------------|-------|
| **G-REL-1 Availability** | Enqueue API monthly availability | < 99.5% beta / < 99.9% GA aspirational | SRE |
| **G-REL-2 Durability** | Acknowledged job loss incidents | Any Sev-1 > 0 in rolling 90d | Architect |
| **G-REL-3 Failure rate** | Terminal fail / (success+fail) | > 15% unexplained for median project* | PM + Eng |
| **G-PERF-1 Enqueue p99** | ACK latency | > 500 ms beta sustained 7d | Platform |
| **G-SEC-1 Tenancy** | Cross-tenant incidents | Any | Security |
| **G-COST-1** | Infra cost / 1k successful jobs | > budget band | Finance + Platform |
| **G-SUP-1 CSAT** | Support CSAT | < 4.0 / 5 | Support |
| **G-DX-1 TTFV P90** | Slow tail | > 2 hours | PM DX |
| **G- ent-1** | Enterprise login fail rate (later) | > 2% Jobinn-attributable | Enterprise PM |

\*Failure rate must segment user-caused vs platform-caused; platform-caused red bar much stricter (e.g. > 0.5%).

**Policy:** Shipping requires green/yellow; red requires exec exception logged in risk register.

---

## 10. Funnel Metrics

### 10.1 PLG funnel

```mermaid
flowchart LR
  V[Visit docs/marketing] --> S[Signup]
  S --> Vrf[Verify email]
  Vrf --> Proj[Create project]
  Proj --> Key[Create API key]
  Key --> Enq[First enqueue]
  Enq --> W[Worker connected]
  W --> Suc[First success]
  Suc --> Ret[W1 retained success]
  Ret --> Pay[Paid conversion]
```

| Step | Metric | Notes |
|------|--------|-------|
| Visit→Signup | Conversion % | Channel quality |
| Signup→Verify | % | Email deliverability |
| Verify→Project | % | Onboarding UX |
| Project→Key | % | CTA clarity |
| Key→Enqueue | % | SDK/docs |
| Enqueue→Worker | % | Biggest drop risk |
| Worker→Success | % | Handler errors vs platform |
| Success→W1 | Retention | Habit |
| W1→Paid | Monetization | Pricing |

### 10.2 Enterprise funnel (later)

| Stage | Metric |
|-------|--------|
| Opportunity | # security questionnaires opened |
| Packet | Time to complete questionnaire |
| Pilot | SSO configured success |
| Close | Win rate with/without SSO |
| Expand | SCIM/audit attach rate |

---

## 11. Reliability SLOs as Product Metrics

From MVP NFRs — tracked on product dashboards, not only SRE:

| SLO | Product interpretation | Display |
|-----|------------------------|---------|
| Enqueue availability | “Can developers trust Jobinn to accept work?” | Error budget burn |
| Persist-before-ACK success | Durability proxy | 100% - loss rate |
| Claim freshness | Time enqueue→available | Latency histogram |
| Retry effectiveness | % eventually successful after fail | Recovery quality |
| Dashboard availability | Observe path | Separate budget |

**Product rule:** If error budget exhausted, feature launches freeze (roadmap gate).

---

## 12. DX Metrics

| Metric | Definition | Method |
|--------|------------|--------|
| **TTFV** | Account → first success | Server timestamps |
| **TTFV_docs** | Same for users entering via quickstart UTM | Segment |
| **Time to first retry understanding** | First fail → user opens attempt UI | Optional |
| **SDK install friction** | Survey + time to first API call | Mixed |
| **Cognitive load proxy** | # docs pages before first success | Analytics |
| **API error understandability** | % 4xx that retry successfully without support | Support + API |
| **Breaking change pain** | Issues tagged breaking after release | GitHub |

**Qualitative:** Quarterly DX interviews (n≥8) with clips shared to eng.

---

## 13. Retention Metrics

| Metric | Definition | Target posture |
|--------|------------|----------------|
| **Project W1 retention** | Success in week 0 and week 1 | Primary PLG |
| **Project W4 retention** | Active success week 4 | Habit |
| **Worker stickiness** | Days with worker heartbeat / 28 | Infra dependency |
| **Logo retention (paid)** | Logos remaining | Enterprise |
| **NRR / GRR** | Revenue retention | Finance |

**Segmentation:** Solo vs team; TS vs Python; prod env usage vs only dev (dev-only may be OK early).

---

## 14. Satisfaction — NPS / CSAT

| Program | Audience | Cadence | Use |
|---------|----------|---------|-----|
| **CSAT support** | Ticket closers | Continuous | Guardrail |
| **In-product thumbs** | Job detail / docs | Continuous | DX |
| **NPS** | Activated users | Quarterly | Trend, not vanity |
| **Enterprise QBR score** | Paid enterprise | Quarterly | CSM |

**Targets:** NPS ≥ 30 early; ≥ 40 as GA quality bar aspirational. Investigate detractors within 10 business days.

**Gaming:** Don’t spam NPS after only success moments; sample fairly.

---

## 15. Revenue Metrics

| Metric | Definition | Phase |
|--------|------------|-------|
| **Free→Paid conversion** | Activated → paying 28d/90d | Next |
| **ARPU** | Revenue / paying account | Next |
| **ACV** | Enterprise average | Enterprise |
| **Pipeline coverage** | Enterprise | Enterprise |
| **Gross margin** | After infra COGS | Always watch |
| **Cost per activated project** | Growth efficiency | Always |
| **Expansion revenue** | Seat/usage/enterprise attach | Later |
| **Quota hit rate** | Soft paywall signal | Beta+ |

**Product packaging note:** Usage meters must match customer mental model (jobs, compute time, retention) — decide before billing GA; instrument early.

---

## 16. Conceptual Dashboard of Metrics

### 16.1 Exec Weekly (one screen)

- SJC7 + WoW  
- APW + WoW  
- TTFV P50/P90  
- Availability / error budget  
- Signup→Success 24h  
- Guardrail traffic lights  
- Top risk EWI reds (`13-risks.md`)

### 16.2 Product Growth

- Full funnel  
- Segment by source/SDK  
- Experiment list  

### 16.3 Reliability / Trust

- SLOs  
- Failure taxonomy  
- Incident list  
- Durability checks  

### 16.4 DX Lab

- TTFV distribution  
- Drop-off step  
- Docs paths  
- SDK error codes top N  

### 16.5 Commercial

- Conversion  
- Usage vs plan  
- Enterprise funnel  

### 16.6 Decision — single pane vs many

| Option | Pros | Cons | Decision |
|--------|------|------|----------|
| One mega dashboard | Simple | Noisy | Reject |
| Role-based views | Clear | More to maintain | **Select** |
| Only spreadsheets | Fast start | Doesn’t scale | Transitional only |

---

## 17. Instrumentation Requirements (What to Measure)

> No code — event **catalog** for later implementation.

### 17.1 Identity / onboarding

| Event | Properties (min) |
|-------|------------------|
| `account_signed_up` | account_id, method, utm |
| `email_verified` | account_id, latency_ms |
| `project_created` | account_id, project_id |
| `api_key_created` | project_id, key_prefix, scopes |
| `api_key_revoked` | project_id |

### 17.2 Job lifecycle

| Event | Properties (min) |
|-------|------------------|
| `job_enqueue_accepted` | job_id, project_id, name, payload_bytes, idempotent_replay? |
| `job_enqueue_rejected` | project_id, code |
| `job_claimed` | job_id, worker_id, attempt |
| `job_heartbeat` | job_id (sampled) |
| `job_succeeded` | job_id, duration_ms, attempt |
| `job_failed` | job_id, error_class, retryable, attempt |
| `job_retry_scheduled` | job_id, delay_s |
| `job_manual_retry` | job_id, actor_user_id |

### 17.3 Worker

| Event | Properties |
|-------|------------|
| `worker_connected` | project_id, sdk_version, language |
| `worker_disconnected` | reason |

### 17.4 Dashboard

| Event | Properties |
|-------|------------|
| `dash_job_list_viewed` | filters |
| `dash_job_detail_viewed` | job_id |
| `dash_retry_clicked` | job_id |

### 17.5 Commercial / enterprise (phased)

| Event | Properties |
|-------|------------|
| `billing_plan_changed` | from, to |
| `quota_hit` | quota_type |
| `sso_login_success/fail` | org_id, reason |
| `audit_exported` | org_id |

### 17.6 Quality rules

- Stable `request_id` / `job_id` correlation.  
- No raw secrets/payloads in analytics events by default.  
- PII minimization.  
- Clock skew tolerance documented.  
- Idempotent event delivery assumptions stated.

---

## 18. Data Flow — From Event to Decision

```mermaid
sequenceDiagram
  participant U as User/SDK
  participant API as Jobinn API
  participant Ev as Event stream
  participant Agg as Aggregates
  participant D as Dashboard
  participant P as Product review

  U->>API: enqueue / complete
  API->>Ev: emit lifecycle events
  Ev->>Agg: compute SJC7, TTFV, funnels
  Agg->>D: refresh views
  P->>D: weekly review
  P->>P: ship / kill / experiment decision
```

---

## 19. Experiment Framework (Product-Level)

### 19.1 Principles

1. One primary metric per experiment; pre-registered guardrails.  
2. Minimum runtime / sample size guidelines (data partner sets numbers).  
3. No experiment on tenancy/security controls.  
4. Core durability paths: prefer A/B on UX/docs/SDK defaults, not consistency semantics.  
5. Stop rules: guardrail red → ship abort.  
6. Document learnings in a decision log.

### 19.2 Experiment record interface

```text
Experiment {
  id, hypothesis, primary_metric, guardrails[],
  segments, start, end, status,
  decision: ship|iterate|kill,
  notes
}
```

### 19.3 Example experiments

| Hypothesis | Primary | Guardrail |
|------------|---------|-----------|
| Shorter quickstart increases Signup→Success | Activation rate | Support tickets |
| Default maxAttempts=5 vs 3 improves eventual success | Retry success | Cost / job |
| Separate worker key reduces key leakage incidents | Security incidents | TTFV |

### 19.4 Alternatives

| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| Ship by opinion only | Fast | Learning weak | Reject as default |
| Everything A/B | Rigorous | Slow for infra | **Select for UX/DX**; infra via SLOs |
| Holdouts long-term | Measure retention | Costly | Use sparingly |

---

## 20. Review Cadence

| Forum | Cadence | Attendees | Inputs | Outputs |
|-------|---------|-----------|--------|---------|
| Metrics stand-up | Weekly | PM, Eng lead, Design | Exec dash | Actions |
| Reliability review | Weekly | SRE, Platform | SLO dash | Freezes / fixes |
| Growth review | Biweekly | PM, Marketing | Funnel | Experiments |
| DX review | Biweekly | PM, SDK, Docs | TTFV | Docs/SDK changes |
| Commercial | Monthly | GTM, PM | Revenue | Packaging |
| Leadership | Monthly | Execs | Top metrics + risks | Strategy |
| Board-ish | Quarterly | Execs | NS, NRR, trust | Funding/hire |

**Definition of Done for a weekly review:** Decisions written; owners; links to risks/roadmap updates if scope changes.

---

## 21. Interfaces — Metric Definition Object

```text
MetricDefinition {
  id: "ttfv_p50"
  name: string
  formula: string
  grain: string
  windows: ["7d","28d"]
  segments: string[]
  owner_role: string
  guardrail: boolean
  target: string
  source_events: string[]
  known_limitations: string[]
}
```

Validation: No metric on exec dash without `MetricDefinition` entry.

---

## 22. Security & Privacy of Metrics

| Requirement | Detail |
|-------------|--------|
| No secrets in events | API keys, tokens redacted |
| Payload exclusion | Default off; hashed size only |
| Access control | Dashboards by role |
| Retention | Analytics retention policy ≠ job retention necessarily |
| Customer export | Enterprise may require analytics opt-out — plan for it |
| Fraud | Instrumentation itself must not create PII sprawl |

---

## 23. Performance of the Metrics System

| Requirement | Detail |
|-------------|--------|
| Exec dash freshness | ≤ 1 hour for core NS (daily OK early) |
| TTFV pipeline | Daily minimum; near-real-time preferred later |
| SLO metrics | Near real-time (minutes) |
| Cost | Sampling allowed for high-volume heartbeats |
| Backfill | Ability to recompute after definition changes |

---

## 24. Testing (Data Quality)

| Test | Purpose |
|------|---------|
| Event contract tests | Required properties present |
| Reconciliation | `job_succeeded` counts vs DB truth ± epsilon |
| Funnel continuity | No step N > step N-1 unexplained |
| Segment integrity | Internal tenants excluded |
| Guardrail alert drills | Pages fire when forced red |
| Experiment SRM checks | Sample ratio mismatch detection |

**DoD M2:** Reconciliation for SJC7 within 1% of source-of-truth store.

---

## 25. Mapping to Roadmap & Risks

| Roadmap gate | Metrics required green |
|--------------|------------------------|
| Public beta | TTFV, durability, availability, Signup→Success |
| Core Jobs GA | SJC7 growth + guardrails + W1 retention |
| Workflows beta | Adoption leading indicators without NS regression |
| Enterprise GA | SSO success rate + questionnaire time + audit usage |

| Risk | Metric EWI |
|------|------------|
| DX drift | TTFV, Key→Enqueue |
| Over-sell | Enterprise promise vs entitlement usage mismatch |
| COGS | Cost per 1k successes |
| Support overload | Tickets / APW, CSAT |

---

## 26. Future Expansion

- Predictive churn models.  
- Quality-adjusted SJC (down-weight trivial jobs via heuristics).  
- Customer-facing usage analytics in dashboard.  
- Open-source SDK telemetry opt-in with privacy review.  
- Multi-product metric trees if Jobinn expands beyond jobs.

---

## 27. Implementation Order (Metrics Program)

1. Approve north-star + TTFV definitions.  
2. Implement lifecycle events (enqueue/claim/complete/fail).  
3. Implement signup/key events.  
4. Build reconciliation vs job store.  
5. Ship Exec Weekly + Reliability views.  
6. Add funnel + TTFV.  
7. Wire guardrail alerts.  
8. Experiment framework template.  
9. Revenue events when billing launches.  
10. Enterprise identity events with SSO.  

**Do not** build fancy attribution before lifecycle truth.

---

## 28. Review Checklist

- [x] Purpose ties metrics to `jobs.enqueue` value, not vanity.
- [x] Goals and non-goals clear.
- [x] IN / OUT OF SCOPE explicit.
- [x] North-star chosen with alternatives and anti-gaming notes.
- [x] Companion TTFV specified with numeric target.
- [x] Input, guardrail, funnel, reliability, DX, retention, NPS/CSAT, revenue covered.
- [x] Conceptual dashboards by role.
- [x] Instrumentation event catalog (no code).
- [x] Experiment framework with stop rules.
- [x] Review cadence and DoD for reviews.
- [x] Mermaid metric tree + system architecture + funnel + data flow.
- [x] Security/privacy of analytics addressed.
- [x] Performance/freshness requirements for metrics system.
- [x] Data quality testing and reconciliation DoD.
- [x] Mapping to roadmap gates and risks.
- [x] Future expansion and implementation order.
- [x] Acceptance criteria and metrics program DoD phases.
- [x] Interfaces for MetricDefinition / Experiment.
- [x] No implementation code.
- [x] Cross-links to sibling product docs.

---

## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 0.1 | 2026-09-09 | Head of Product / Analytics | Initial success metrics |
