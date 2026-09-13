# JobOrc MVP Scope

**Document ID:** `00-product/10-mvp-scope`  
**Phase:** 0 — Vision & Foundation  
**Status:** Draft for product sign-off  
**Owner:** Product (PM) + Principal Architect  
**Last updated:** 2026-09-09  
**Related:** [`11-enterprise-scope.md`](./11-enterprise-scope.md) · [`12-product-roadmap.md`](./12-product-roadmap.md) · [`13-risks.md`](./13-risks.md) · [`14-success-metrics.md`](./14-success-metrics.md) · [`../README.md`](../README.md) · [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md)

---

## 1. Purpose

This document defines the **Minimum Viable Product (MVP)** for JobOrc — the easiest background job platform for developers — with the north-star developer experience:

```text
await jobs.enqueue(...)
```

The MVP is the smallest coherent product that:

1. Delivers a complete, trustworthy **enqueue → execute → observe → retry** loop.
2. Proves JobOrc’s differentiation against managed queue infra (SQS/Rabbit) and DX-first job platforms (Trigger.dev, Inngest, BullMQ-as-a-service patterns).
3. Establishes durable foundations for enterprise, multi-region, and workflow expansion **without requiring those capabilities in MVP**.
4. Creates a crisp **cut line**: what we ship to private/public beta, what we explicitly defer, and what we refuse so the team does not drown in optional surface area.

This is a **product** document. It constrains engineering phases (architecture, database, services, SDK, dashboard) but does **not** prescribe implementation code, schemas, or folder trees beyond product-level boundaries. Later phase docs must cite this file; they must not silently expand MVP scope.

---

## 2. Goals

### 2.1 Primary goals

| Goal | Description | Success signal |
|------|-------------|----------------|
| **G1 — Instant mental model** | A new developer understands JobOrc in under 5 minutes: enqueue a job, a worker runs it, the dashboard shows it. | TTFV (time to first successful job) ≤ 15 minutes for P50 new accounts |
| **G2 — Durable execution feel** | Jobs are not “fire and hope.” Retries, visibility, and failure states are first-class. | ≥ 99.9% of accepted enqueue requests are durably persisted before ACK |
| **G3 — One happy path** | Signup → API key → SDK enqueue → worker claim → dashboard → retry is unbroken. | North-star journey completion rate ≥ 70% of activated accounts |
| **G4 — Credible cut** | Competitors may have workflows, multi-region, and enterprise SSO; MVP wins on simplicity and reliability of the core loop. | Qualitative win in design partners: “I shipped my first background job today” |
| **G5 — Extensible without rewrite** | MVP architecture does not paint us into a corner for orgs, billing, RBAC, workflows, or multi-region. | Architecture review: no “throw away” core data model for GA |

### 2.2 Non-goals for this document

- Specifying service mesh, storage engine choice, or Kubernetes topology (Phase 2+).
- Defining enterprise SSO/SCIM/compliance packaging (see `11-enterprise-scope.md`).
- Committing to a revenue model or pricing SKUs beyond “billing hooks exist later.”
- Guaranteeing feature parity with any named competitor at MVP.

### 2.3 Decision principles for MVP inclusion

A feature is **MUST** for MVP only if **all** are true:

1. **Journey-critical:** Removing it breaks the north-star path (signup → enqueue → worker → dashboard → retry).
2. **Trust-critical:** Without it, developers will not trust JobOrc with production-ish workloads in beta.
3. **Learning-critical:** We cannot validate product-market fit without it.
4. **Foundation-critical:** Deferring it would force a rewrite of core identity, tenancy, or job lifecycle.

If a feature fails any of these, it is **SHOULD** (defer) or **WON’T** (MVP).

**Alternatives considered for prioritization:**

| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| Feature-parity MVP vs Trigger/Inngest | Marketing easy | 12–18 months to ship; loses DX focus | Reject |
| Queue-only MVP (no dashboard) | Faster infra | Cannot sell DX; support nightmare | Reject |
| Dashboard-first MVP (no SDK) | Pretty demos | Not a platform; no TTFV via code | Reject |
| **Core loop + thin dashboard + 1–2 SDKs** | Validates DX + trust | Less “complete” marketing story | **Select** |

---

## 3. Scope

### 3.1 IN SCOPE (MVP)

#### Product capabilities

- Account signup / sign-in (email + password and/or magic link; OAuth social optional if low-cost).
- Organization (or workspace) with at least one project/environment.
- API keys (create, revoke, scoped to project/environment).
- Job enqueue via REST/HTTP API and official SDK (TypeScript/Node required; one additional language if capacity allows — see technical boundaries).
- Job definition / handler registration model that feels like “functions as jobs.”
- Worker runtime: claim, execute, heartbeat, complete, fail.
- At-least-once delivery semantics with **idempotency guidance** and optional idempotency keys on enqueue.
- Retry engine: configurable max attempts, backoff (exponential with jitter), dead-letter / failed terminal state.
- Job states visible in dashboard: queued, running, succeeded, failed, retrying, cancelled (cancel if cheap).
- Dashboard: list jobs, filter by status/time, job detail (payload summary, attempts, errors, timing).
- Manual retry from dashboard for failed jobs.
- Basic structured logs / attempt history per job (not full log platform).
- Metrics lite: counts of enqueued/succeeded/failed; latency percentiles for job duration (product-facing, not full APM).
- Rate limiting / fair use to protect the platform (product-visible quotas on free/beta).
- Docs site stubs: quickstart, concepts, API reference outline.
- Status page / incident communication for beta (even if manual).

#### Platform boundaries (product)

- Single cloud region for customer-facing control plane and data plane.
- Single-tenant logical isolation via org/project IDs (shared infra OK).
- Cloud-hosted JobOrc (SaaS). No on-prem / private VPC for MVP.
- English-only product UI and docs for MVP.

### 3.2 OUT OF SCOPE (MVP)

Explicit **WON’T** list (see also §6):

- Multi-region active-active or customer-selectable residency.
- Workflows / DAGs / step functions / durable generators as a first-class product surface.
- Priority queues beyond a single simple priority integer **if** it complicates fairness — prefer single priority with documented FIFO-ish fairness; defer multi-lane priority if it risks reliability.
- Cron / schedules / recurring jobs (defer to Next unless a design partner blocks).
- SCIM, SAML/OIDC SSO, custom roles beyond Owner/Member.
- Audit log export, SIEM integrations.
- BYOK / customer-managed KMS.
- HIPAA BAA, SOC 2 Type II report (roadmap OK; certification not MVP exit).
- Private cloud / dedicated clusters.
- Mobile apps.
- Marketplace of job templates.
- Full billing automation (Stripe live charging can be beta-gated; MVP may use waitlist + free tier).
- Guaranteed exactly-once execution (document at-least-once + idempotency instead).
- Custom domains for dashboard.
- GraphQL public API (REST + SDK is enough).
- Real-time collaborative editing of job definitions.
- AI auto-tuning of retries (future).

### 3.3 SHOULD (deferred but designed-for)

These are **not** MVP ship requirements, but data models and APIs must leave extension points:

| Capability | Why design-for now | Why not ship now |
|------------|--------------------|------------------|
| Scheduled / cron jobs | Same job lifecycle | Scheduler is a second reliability surface |
| Workflows / multi-step | Job IDs + parent refs | Huge DX and UX surface |
| Multi-language SDKs | OpenAPI-first API | Support cost |
| Billing meters | Usage events | Distracts from core loop |
| Org RBAC (Admin/Viewer) | Actor model | Owner/Member enough to learn |
| Webhooks out | Event bus later | Support burden |
| Log drains | Observability story | Compete with Datadog too early |

### 3.4 Acceptance criteria (document-level)

- [ ] Product leadership can recite the north-star journey without notes.
- [ ] Every MUST feature has testable acceptance criteria (§5).
- [ ] Engineering can estimate MVP without inventing scope.
- [ ] Sales/marketing cannot promise OUT OF SCOPE items in beta decks without a change request.
- [ ] Exit criteria to public beta are measurable (§14).

### 3.5 Definition of Done — Product Phase 0 (MVP Scope)

This document is **Done** when:

1. Reviewed by PM, Architect, Eng lead, Design lead, and Security liaison.
2. IN / OUT / SHOULD / WON’T lists have no contradictions with roadmap (`12-product-roadmap.md`).
3. Risk of under/over scoping is acknowledged with mitigations (`13-risks.md` cross-link).
4. Success metrics for MVP are mapped (`14-success-metrics.md`).
5. No open “TBD must-have” items remain without an owner and date.

---

## 4. Requirements

### 4.1 Functional requirements (MUST)

| ID | Requirement | Priority | Notes |
|----|-------------|----------|-------|
| FR-01 | User can create an account and verify email | MUST | Abuse controls required |
| FR-02 | User can create a project/environment and API key | MUST | Secrets shown once |
| FR-03 | Client can enqueue a job with name, payload, options | MUST | Size limits documented |
| FR-04 | Worker can poll/claim jobs and report success/failure | MUST | Lease/heartbeat model |
| FR-05 | Failed jobs retry per policy until max attempts | MUST | Backoff + jitter |
| FR-06 | Terminal failures visible as failed / dead-lettered | MUST | Manual retry allowed |
| FR-07 | Dashboard lists and details jobs with attempt history | MUST | Pagination |
| FR-08 | User can manually retry a failed job | MUST | Creates new attempt or requeue |
| FR-09 | Quotas enforce enqueue/worker concurrency per plan | MUST | Soft then hard limits |
| FR-10 | Docs quickstart enables first success without support | MUST | Copy-paste path |

### 4.2 Non-functional requirements (MVP)

| ID | Category | Requirement | Target |
|----|----------|-------------|--------|
| NFR-01 | Latency | Enqueue API p99 (ACK after durable persist) | ≤ 200 ms region-local (beta SLO: ≤ 500 ms) |
| NFR-02 | Durability | Accepted jobs not lost before terminal state | RPO ≈ 0 for acknowledged enqueues (sync replicate or equivalent product promise) |
| NFR-03 | Availability | Control + enqueue API | 99.9% monthly for beta (aspirational); measure even if not contracted |
| NFR-04 | Worker claim | Time to make job available after enqueue | p50 ≤ 1 s under light load; document “best effort” for beta |
| NFR-05 | Correctness | No silent drops | Every accepted job appears in dashboard |
| NFR-06 | Security | API keys hashed at rest; TLS everywhere | Mandatory |
| NFR-07 | Multi-tenancy | No cross-tenant data leakage | Continuous test requirement |
| NFR-08 | Observability | Internal traces/metrics for enqueue and claim paths | Required for ops, not full customer APM |
| NFR-09 | Payload limits | Max payload size | e.g. 256 KB MVP (configurable later) |
| NFR-10 | Retention | Job history retention | ≥ 7 days MVP; configurable later |

**Alternatives for durability promise:**

| Option | Pros | Cons | Decision |
|--------|------|------|----------|
| Best-effort queue (Redis-only) | Fast | Trust killer | Reject for product promise |
| Dual-write Redis + Postgres async | Fast ACK | Loss window | Reject for MVP marketing |
| Persist then ACK | Trust | Slightly higher latency | **Select** |
| Customer-managed brokers | Flexible | Not “easiest” | Out of MVP |

### 4.3 User roles (MVP)

| Role | Capabilities |
|------|--------------|
| Owner | Full project control, keys, billing placeholder, invite |
| Member | Enqueue via keys they can create (policy TBD), view dashboard, retry |
| Service (API key) | Enqueue, worker auth — not a human role |

**Deferred:** Viewer-only, Auditor, Billing Admin, custom roles.

### 4.4 Environments

MVP supports at least:

- `development` and `production` as named environments **or** separate projects — product decision: **environments under a project** preferred for mental model match to Vercel/Supabase.

**Tradeoff:** Environments add UI complexity; separate projects are simpler but messier for users. **Select environments** if design can keep UI thin; otherwise ship projects-only and rename later.

---

## 5. MUST Features — Detailed Acceptance Criteria

### 5.1 Signup & workspace bootstrap

**User story:** As a developer, I sign up and reach a project with an API key in one sitting.

**Acceptance criteria:**

- Given a valid email, when I complete signup and verification, then I land in an empty project with a clear “Create API key” and “Install SDK” CTA.
- Given I create an API key, when the modal closes, then the secret is not retrievable again (only prefix shown).
- Given I invite a teammate (if invites ship), when they accept, then they see the same project jobs (read/write per role).
- Abuse: disposable email blocking or rate limits on signup.

**Definition of Done (feature):** E2E test + docs screenshot path + support runbook for locked accounts.

### 5.2 Enqueue (`await jobs.enqueue(...)`)

**User story:** As a developer, I enqueue a named job with JSON-serializable payload and get a job ID.

**Acceptance criteria:**

- SDK returns `{ id, status }` (or equivalent) only after server durable ACK.
- Invalid payloads (too large, non-JSON, unknown options) return actionable errors (code + message).
- Idempotency key (optional): duplicate enqueue within window returns same job ID.
- Unauthorized key → 401; revoked key → 401; quota exceeded → 429 with retry-after guidance.

**Decision — enqueue API shape:**

| Option | Pros | Cons | Decision |
|--------|------|------|----------|
| Queue-centric (`queues.jobs.add`) | Familiar to Bull users | Heavier mental model | Defer |
| Function-centric (`jobs.enqueue("sendEmail", payload)`) | Matches DX promise | Need registry story | **Select** |
| HTTP-only no SDK | Faster | Breaks north star | Reject as primary |

### 5.3 Worker

**User story:** As a developer, I run a worker process that executes my handlers.

**Acceptance criteria:**

- Worker authenticates with API key or worker token.
- Worker registers or discovers handlers for job names.
- Claim uses a lease; crashed workers lose lease; job becomes claimable again.
- Heartbeats extend lease during long jobs; missing heartbeat → redelivery.
- Success marks terminal succeeded; failure records error and schedules retry or terminal fail.
- Concurrency is configurable per worker process.

**Tradeoff — push vs pull workers:**

| Model | Pros | Cons | MVP decision |
|-------|------|------|--------------|
| Pull (poll/long-poll) | Simple firewall story; classic | Latency / load | **Select for MVP** |
| Push (platform calls webhook) | Serverless-friendly | Cold starts, auth, retries complexity | Next / Later |
| Hybrid | Best coverage | Two products | Later |

### 5.4 Retry engine

**Acceptance criteria:**

- Default policy documented (e.g. 3–5 attempts, exponential backoff, jitter).
- Per-job or per-definition overrides within safe bounds.
- Attempt number visible in dashboard.
- Non-retryable error class (optional) can short-circuit to failed.
- Poison messages do not infinite-loop (max attempts hard cap).

### 5.5 Dashboard

**Acceptance criteria:**

- Job list loads in < 2 s p50 for projects with ≤ 10k recent jobs (beta target).
- Filters: status, job name, time range, free-text id.
- Detail: payload (redaction rules for secrets if marked), attempts, timestamps, error stack truncated.
- Manual retry requires confirmation; creates auditable action (even if audit product is later — store event).
- Empty states teach the quickstart.

**OUT for MVP dashboard:** analytics BI, custom charts builder, log search like Datadog, team presence.

### 5.6 North-star user journey (acceptance)

```text
Signup → Create project → Create API key → Install SDK →
Define handler → Run worker → Enqueue job → See running/succeeded →
Force fail → See retry → Manual retry → Succeed
```

**Journey DoD:** A new hire can complete this on a laptop using only public docs in ≤ 30 minutes (stretch: ≤ 15 for TTFV metric).

---

## 6. SHOULD / WON’T — Cut-Line Rationale vs Competitors

### 6.1 Competitive framing (product, not marketing copy)

| Competitor class | What they win on | JobOrc MVP cut |
|------------------|------------------|----------------|
| AWS SQS + Lambda / ECS | Scale, ecosystem | We win DX + unified dashboard; lose raw scale narrative |
| BullMQ / Sidekiq self-host | Control, cost | We win managed durability + no Redis ops |
| Trigger.dev / Inngest | Workflows, DX | We win **simpler core jobs first**; workflows Later |
| Celery / RQ | Python ecosystem | We win TS-first DX; Python SDK deferred |
| Temporal | Correctness of long workflows | Out of MVP; do not claim Temporal parity |

### 6.2 Cut-line rationale

**Ship thinner than Trigger/Inngest workflows** because:

1. Workflows multiply failure modes (partial completion, versioning, replay).
2. Most design-partner pain is “reliable background tasks + visibility,” not full orchestration.
3. A rock-solid job primitive is the substrate for workflows; shipping workflows first risks a fragile substrate.

**Risk of under-scoping:** Looking “too basic” vs Inngest → mitigate with exceptional DX, docs, and retry/visibility polish.

**Risk of over-scoping:** Building schedules + workflows + SSO → mitigate with this WON’T list and roadmap kill criteria.

### 6.3 WON’T for MVP (binding)

| Item | Rationale |
|------|-----------|
| Multi-region | Ops + consistency cost |
| SSO/SAML | Enterprise doc owns it |
| Workflows | Separate product surface |
| Exactly-once | False promise; educate instead |
| On-prem | Different company |
| Custom priority lanes | Fairness complexity |
| Full billing | Can gate beta manually |
| HIPAA | Compliance program not ready |

---

## 7. Architecture (Product View)

MVP is a **managed job control plane + worker data plane** with a thin developer console.

### 7.1 Product architecture principles

1. **API is the product;** dashboard is a client of the same APIs.
2. **Workers are customer-owned processes** in MVP (JobOrc does not host customer business logic code in MVP — avoids multi-tenant compute blast radius).  
   - *Alternative:* JobOrc-hosted runners — deferred (security, cold start, pricing).
3. **JobOrc owns durability, scheduling of retries, and observability metadata.**
4. **Tenancy is org → project → environment → jobs.**

### 7.2 Mermaid — MVP architecture (product view)

```mermaid
flowchart TB
  subgraph Developer["Developer world"]
    App["App / API server"]
    W["Worker process"]
    Browser["Browser"]
  end

  subgraph JobOrc["JobOrc MVP SaaS — single region"]
    Dash["Dashboard"]
    API["Public API<br/>enqueue / claim / complete"]
    Auth["Auth + API keys"]
    Q["Job durability + retry scheduler"]
    Meta["Job metadata + attempts"]
    Obs["Metrics / logs lite"]
  end

  Browser --> Dash
  Dash --> API
  App -->|"await jobs.enqueue(...)"| API
  W -->|claim / heartbeat / ack| API
  API --> Auth
  API --> Q
  Q --> Meta
  API --> Obs
  Dash --> Obs
```

### 7.3 Mermaid — North-star journey

```mermaid
sequenceDiagram
  actor Dev as Developer
  participant Dash as Dashboard
  participant API as JobOrc API
  participant W as Worker
  participant Q as Job store

  Dev->>Dash: Signup / create project / API key
  Dev->>API: SDK enqueue(job, payload)
  API->>Q: Persist job (ACK)
  API-->>Dev: jobId
  W->>API: Claim next job
  API->>Q: Lease job
  API-->>W: job + payload
  W->>W: Execute handler
  alt Success
    W->>API: Complete success
    API->>Q: Mark succeeded
  else Failure
    W->>API: Fail with error
    API->>Q: Schedule retry or terminal fail
  end
  Dev->>Dash: View job / attempts
  Dev->>Dash: Manual retry (if failed)
  Dash->>API: Retry command
```

### 7.4 Boundaries for later architecture docs

Phase 2 must respect:

- Single region.
- Customer-hosted workers.
- Persist-before-ACK enqueue.
- At-least-once with idempotency keys.
- No requirement for workflow engine in MVP schema — but allow `parent_job_id` nullable extension.

---

## 8. Data Flow (Product)

### 8.1 Enqueue path

1. Client authenticates (API key).
2. Validate payload size, job name, options, quotas.
3. Optionally dedupe via idempotency key.
4. Persist job + initial attempt slot.
5. Emit internal “job.enqueued” for metrics.
6. Return job id.

### 8.2 Execute path

1. Worker authenticates.
2. Claim eligible jobs (visibility timeout / lease).
3. Execute user handler locally.
4. Heartbeat while running.
5. Complete or fail → update attempts → maybe requeue with delay.

### 8.3 Observe path

1. Dashboard queries job list/detail APIs.
2. Shows derived state machine.
3. Manual retry writes a control action → requeue.

### 8.4 State machine (product-level)

```mermaid
stateDiagram-v2
  [*] --> queued: enqueue
  queued --> running: claim
  running --> succeeded: complete
  running --> retrying: fail + attempts remain
  running --> failed: fail + no attempts
  retrying --> queued: backoff elapsed
  queued --> cancelled: cancel
  running --> cancelled: cancel (best effort)
  succeeded --> [*]
  failed --> queued: manual retry
  cancelled --> [*]
```

---

## 9. Interfaces (Product / Contract-Level)

These are **product contracts**, not final OpenAPI. Engineering must refine without changing semantics.

### 9.1 Enqueue

```text
enqueue(input: {
  name: string
  payload: json
  options?: {
    idempotencyKey?: string
    delaySeconds?: number
    maxAttempts?: number
    timeoutSeconds?: number
  }
}) -> { id: string, status: "queued" | ... }
```

### 9.2 Worker

```text
claim(limit) -> Job[]
heartbeat(jobId, leaseId)
complete(jobId, leaseId, result?)
fail(jobId, leaseId, error: { message, retryable? })
```

### 9.3 Dashboard APIs (human session)

```text
listJobs(filter) -> page
getJob(id) -> detail + attempts
retryJob(id) -> new status
createApiKey(name) -> secret once
revokeApiKey(id)
```

### 9.4 Error model (product)

Every error has: `code`, `message`, `docs_url`, `request_id`.  
Stable codes for: `unauthorized`, `forbidden`, `not_found`, `validation_error`, `payload_too_large`, `rate_limited`, `conflict`, `internal`.

### 9.5 Validation rules (product)

| Field | Rule |
|-------|------|
| `name` | 1–128 chars; `[a-zA-Z0-9._-]` |
| `payload` | JSON; ≤ configured max bytes |
| `idempotencyKey` | ≤ 256 chars; uniqueness per project+env window |
| `maxAttempts` | 1–25 (MVP clamp) |
| `delaySeconds` | 0–86400 MVP |

---

## 10. Security (MVP Product Requirements)

| Topic | MVP requirement |
|-------|-----------------|
| Transport | TLS 1.2+ only |
| API keys | High entropy; hashed at rest; prefix for identification |
| Dashboard auth | Session cookies hardened; CSRF protection |
| Secrets in payloads | Docs warn; optional redaction markers Later |
| Tenancy | Every query scoped by org/project; automated tests |
| Abuse | Signup, enqueue, and claim rate limits |
| Least privilege | Worker keys optionally distinct from enqueue keys (SHOULD; MUST if low cost) |
| Vulnerability disclosure | Public email / form for beta |
| Dependencies | No customer code execution on JobOrc infra in MVP |

**OUT of MVP security product:** SSO, SIEM export, pen-test report packaging (enterprise), customer KMS.

---

## 11. Performance (Product Targets)

| Surface | Target | Notes |
|---------|--------|-------|
| Enqueue ACK | p50 ≤ 50 ms, p99 ≤ 200–500 ms | Region-local |
| Claim empty | Cheap long-poll or short poll with backoff guidance | Avoid thundering herd in docs |
| Dashboard list | p50 ≤ 2 s | Indexed by project+time |
| Sustained enqueue | Document fair-use RPS per project | Soft quotas |
| Worker throughput | Horizontal via customer processes | JobOrc scales claim path |

**Load testing as exit criterion:** Synthetic test of enqueue+claim loop at design-partner scale (define number in eng plan; product requires “no data loss under kill-9 worker”).

---

## 12. Testing (Product Acceptance)

### 12.1 Product test themes

1. **Journey E2E** — north-star path automated in staging.
2. **Durability** — kill API mid-enqueue; client retry with idempotency; no duplicates beyond policy.
3. **Lease recovery** — kill worker mid-job; job redelivered.
4. **Tenancy** — cross-project access attempts fail.
5. **Quota** — 429 behavior clear.
6. **Dashboard truth** — UI state matches API state.

### 12.2 Beta quality bar

- Sev-1 (data loss, cross-tenant leak): zero tolerance for public beta.
- Sev-2 (enqueue unavailable > 15 min): status page + incident notes.
- Known limitations documented (no schedules, single region, etc.).

### 12.3 Definition of Done — MVP engineering release (product view)

- All MUST acceptance criteria checked.
- Quickstart validated by 3 people outside the implementing team.
- Metrics for TTFV and enqueue success rate emitting (`14-success-metrics.md`).
- Support playbooks for common failures (invalid key, worker not running, retries exhausted).

---

## 13. Technical MVP Boundaries

| Dimension | MVP boundary | Rationale |
|-----------|--------------|-----------|
| Region | One (e.g. `us-east-1` or equivalent) | Ops simplicity |
| Languages | TypeScript/Node SDK **MUST**; Python **SHOULD**; others WON’T | DX + market |
| Worker hosting | Customer-hosted only | Security |
| Persistence | JobOrc-managed | Product promise |
| UI languages | English | Focus |
| Mobile | No | Focus |
| Compliance certs | None required to start private beta | Parallel track |
| HA | Multi-AZ within region preferred | Availability |

---

## 14. Future Expansion (Post-MVP Hooks)

Documented so Phase 2+ does not fight product:

- `schedule` entity → cron.
- `workflow_run` / step references → workflows.
- `region` attribute → multi-region.
- `audit_event` stream → enterprise audit.
- Metering events → billing.
- Push delivery targets → serverless workers.
- Priority lanes → advanced fairness.

Each hook must remain **nullable / unused** in MVP without performance tax that breaks NFR-01.

---

## 15. Implementation Order (Product Phasing)

This is **product delivery order**, not sprint tasks.

| Order | Increment | Exit for increment |
|-------|-----------|--------------------|
| 1 | Identity + project + API keys | Can create key in UI |
| 2 | Enqueue API + persist + job get | curl can enqueue and fetch |
| 3 | Worker claim/complete/fail + leases | Job runs end-to-end via CLI/curl |
| 4 | Retry scheduler | Failures retry automatically |
| 5 | TypeScript SDK matching DX | `await jobs.enqueue` works |
| 6 | Dashboard list/detail/retry | North-star journey visible |
| 7 | Quotas + hardening + docs quickstart | Design partners invited |
| 8 | Private beta | Exit criteria §16 |
| 9 | Public beta | Exit criteria §16 |

**Do not** start dashboard polish before enqueue+worker correctness.  
**Do not** start second SDK before TS SDK + docs are excellent.

---

## 16. Exit Criteria — Private Beta → Public Beta

### 16.1 Private beta entry

- [ ] North-star journey works for TypeScript.
- [ ] ≥ 5 design partners identified; ≥ 3 active weekly.
- [ ] No known Sev-1 bugs.
- [ ] Status communication channel exists.
- [ ] Quotas prevent platform meltdown.

### 16.2 Public beta entry (MVP “shipped”)

- [ ] TTFV P50 ≤ 15 minutes for new accounts in study or funnel instrumentation.
- [ ] Enqueue durability promise held in chaos tests (worker kill, API restart).
- [ ] Dashboard usable without hand-holding for list/detail/retry.
- [ ] Docs quickstart end-to-end.
- [ ] Uptime measured ≥ 99.5% over 30 days in private beta (stretch 99.9%).
- [ ] Support burden manageable (< X tickets/partner/week — set X with ops).
- [ ] Legal: ToS, Privacy Policy, DPA light for beta.
- [ ] Security baseline review signed (not full SOC2).
- [ ] Explicit public messaging of WON’T list (no SSO, no multi-region, no workflows yet).

### 16.3 MVP Definition of Done (product)

MVP is Done when public beta entry criteria are met **and** roadmap Next items are sequenced without rewriting the job primitive.

---

## 17. Risk of Under / Over Scoping

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| MVP too thin vs Inngest | M | H | Obsess over DX polish + reliability narrative |
| MVP too fat (workflows) | M | H | Binding WON’T; architecture review gate |
| Dashboard gold-plating | H | M | Cap dashboard to list/detail/retry |
| Multi-language too early | M | M | TS only until TTFV proven |
| Hosted workers temptation | L | H | Security veto until enterprise phase |
| Ignoring quotas | M | H | Fair-use before public beta |

---

## 18. Review Checklist

- [ ] Purpose and goals are outcome-based, not feature laundry lists.
- [ ] IN SCOPE / OUT OF SCOPE / SHOULD / WON’T are explicit and non-overlapping.
- [ ] Every MUST feature has acceptance criteria and feature-level DoD.
- [ ] North-star journey is complete and testable.
- [ ] NFR latency, durability, availability targets are numeric.
- [ ] Technical boundaries (region, languages, hosted workers) are clear.
- [ ] Competitive cut-line rationale is written (not just “be simple”).
- [ ] Under/over-scoping risks and mitigations included.
- [ ] Mermaid product architecture + journey + state machine present.
- [ ] Interfaces are semantic contracts, not code.
- [ ] Security and multi-tenancy called out for MVP.
- [ ] Performance and testing bars defined.
- [ ] Future expansion hooks listed without pulling them into MVP.
- [ ] Implementation order prevents dashboard-before-correctness.
- [ ] Private/public beta exit criteria are measurable.
- [ ] Cross-links to enterprise, roadmap, risks, metrics docs.
- [ ] No implementation code in this document.
- [ ] Alternatives and tradeoffs documented for major decisions.
- [ ] Definition of Done for Phase 0 / MVP product scope satisfied.
- [ ] Owners identified for any remaining open product questions.

---

## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 0.1 | 2026-09-09 | Product / Architect | Initial MVP scope |
