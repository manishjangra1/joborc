# Naming Conventions — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P1-02` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft complete |
| **Owner** | Principal Software Architect / Staff Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-coding-standards.md`](./01-coding-standards.md), Phase 0 **PC-01…PC-07** |
| **Blocks** | Schema naming (Phase 3), API (Phase 4), SDK (Phase 7), metrics (Phase 9) |

---

## 1. Purpose

This document freezes **how JobOrc names things** across domains, packages, files, types, HTTP, events, databases, queues, jobs, metrics, logs, UI, and feature flags.

Inconsistent naming is how platforms lose Stripe/GitHub-grade coherence: the dashboard says “Task,” the API says “Job,” the SDK says `enqueueWork`, and PC-01 dies by a thousand synonyms.

**Canonical product vocabulary (Phase 0):** Job, Queue, Worker, Schedule, Workflow, Organization, Project, API key — and the developer verb **`enqueue`** via `await jobs.enqueue(...)` (PC-01).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| NC-G1 | One glossary for engineers and docs | No synonym drift in PRs |
| NC-G2 | Mechanical rules per artifact type | Tables cover 95% of cases |
| NC-G3 | Polyglot-ready identifiers | Same semantic names across TS/Go/Python/Rust idioms |
| NC-G4 | Observability names align with domain | Metrics/logs joinable to jobs/tenants |
| NC-G5 | Anti-patterns listed and rejectable in review | Checklist item |

---

## 3. Scope

### 3.1 In scope

Domains, packages, files, classes, interfaces, events, commands, queries, HTTP paths/headers, env vars, DB tables/columns, queues, job types, metrics, log fields, UI components, feature flags.

### 3.2 Out of scope

- Marketing copy tone (Phase 0 positioning owns voice; engineering uses glossary)  
- Exact OpenAPI operationIds freeze (Phase 4 cites this)  
- Design token names (Phase 5; must not conflict with CSS naming here)  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| NC-R01 | Use **Job** not Task/Message as primary domain noun in product code | P0 |
| NC-R02 | Preserve PC-01 verb `enqueue` in SDK and docs examples | P0 |
| NC-R03 | Bounded context names match architecture rules (`04`) | P0 |
| NC-R04 | Tenant-scoped resources always include tenant in identity where ambiguous | P0 |
| NC-R05 | External integration names never leak into domain without ACL renaming | P0 |
| NC-R06 | Metrics and log fields use stable, documented keys | P0 |
| NC-R07 | Breaking renames require RFC + compatibility window | P0 |

---

## 5. Architecture (Naming Architecture)

```mermaid
flowchart TB
  GLOSS[Product Glossary PC-01/PC-02]
  GLOSS --> CODE[Code identifiers]
  GLOSS --> WIRE[Wire: HTTP / Events]
  GLOSS --> DATA[Data: DB / Queues]
  GLOSS --> OBS[Observability]
  GLOSS --> UI[UI components]
  CODE --> PKG[Packages / files / types]
  WIRE --> API[Paths / headers]
  DATA --> SQL[Tables / columns]
  OBS --> MET[Metrics / logs]
```

### 5.1 Decision: Product English + mechanical case rules

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Abbreviated cryptic names (`jq`, `wk`) | Short | Unreadable; onboarding tax | Reject |
| B. Vendor-mirrored names (`bullJob`, `sqsMessage`) | Familiar to migrants | Locks architecture; ACL failure | Reject |
| C. Full product nouns + consistent case per layer | Clear; Stripe-like | Slightly longer identifiers | **Select** |

---

## 6. Folder Structure (naming touchpoints)

Naming rules apply inside the monorepo (`03-folder-structures.md`):

```text
packages/domain-jobs/     # context slug "jobs"
packages/application-jobs/
apps/api/src/routes/v1/jobs.ts
```

Package slug = bounded context kebab slug (see §8).

---

## 7. Component Hierarchy (name composition)

| Layer | Example | Rule |
|-------|---------|------|
| Product | JobOrc | Proper noun; never “JobOrc” / “job-inn” in prose |
| Bounded context | Jobs | Pascal glossary; package `jobs` |
| Aggregate | Job | Singular noun |
| Command | EnqueueJob | Verb + noun |
| Event | JobEnqueued | Noun + past participle |
| Metric | `joborc_jobs_enqueued_total` | Prefix + plural noun + snake + unit suffix |
| UI | `JobDetailHeader` | Pascal; domain noun first |

---

## 8. Core Glossary (locked)

| Term | Means | Do not use as synonym |
|------|-------|------------------------|
| Job | Unit of durable asynchronous work | Task, Message*, WorkItem |
| Queue | Ordered/competing consumer topology for jobs | Topic* (unless pub/sub truly meant), Channel |
| Worker | Process/executor pulling and running jobs | Consumer* (OK in EDA docs), Runner alone |
| Schedule | Time-based trigger creating jobs | CronJob as product noun (OK as schedule kind) |
| Workflow | Multi-step durable execution | Pipeline, Saga as primary product noun |
| Organization | Billing/auth boundary | Tenant* (tenant OK as engineering synonym for org/project isolation) |
| Project | Subdivision under org | Workspace* (avoid unless UI needs) |
| Enqueue | Accept job for durable execution | Push, Publish, Submit as primary SDK verb |
| Attempt | Single execution try | Try, Run (Run OK for workflow step runs) |
| Dead-letter | Terminal failed parking | DLQ OK as abbreviation in ops |

\*Allowed only in ACLs when mapping external systems, never as JobOrc public vocabulary.

---

## 9. Domains & Bounded Contexts

| Context (Pascal) | Package slug | Namespace prefix | Owns |
|------------------|--------------|------------------|------|
| Jobs | `jobs` | `Jobs.` | Job aggregate, attempts, payloads metadata |
| Queues | `queues` | `Queues.` | Queue defs, concurrency, priority |
| Workers | `workers` | `Workers.` | Worker registration, heartbeats, leases |
| Schedules | `schedules` | `Schedules.` | Cron/schedules, next-run |
| Workflows | `workflows` | `Workflows.` | Definitions, runs, steps |
| Identity | `identity` | `Identity.` | Users, orgs, projects, API keys, RBAC |
| Billing | `billing` | `Billing.` | Plans, usage, entitlements |
| Observability | `observability` | `Observability.` | Ingest contracts for logs/metrics/traces UX |

Cross-context references use **IDs + integration events**, not direct aggregate imports (see `04`, `05`).

---

## 10. Packages

| Kind | Pattern | Example |
|------|---------|---------|
| Domain | `@joborc/domain-<slug>` | `@joborc/domain-jobs` |
| Application | `@joborc/application-<slug>` | `@joborc/application-jobs` |
| Infrastructure | `@joborc/infra-<slug>-<tech>` | `@joborc/infra-jobs-postgres` |
| SDK | `@joborc/sdk` (primary), `@joborc/sdk-<lang>` later | `@joborc/sdk` |
| UI | `@joborc/ui` | |
| Config | `@joborc/config` | |
| Contracts (events/OpenAPI types) | `@joborc/contracts-<slug>` | `@joborc/contracts-jobs` |

**npm scope:** always `@joborc`.  
**Go modules (future):** `github.com/joborc/...` or org equivalent — last path segment matches slug.  
**Python (future):** `joborc.sdk`, `joborc_jobs` — prefer `joborc` namespace package.

---

## 11. Files & Directories

| Artifact | Convention | Example |
|----------|------------|---------|
| Directories | `kebab-case` | `retry-policy/` |
| TS source files | `kebab-case.ts` | `enqueue-job-handler.ts` |
| React components | `PascalCase.tsx` matching export | `JobDetailHeader.tsx` |
| Tests | `*.test.ts` / `*.spec.ts` co-located or `__tests__` | `job.test.ts` |
| Types-only | `*.types.ts` sparingly | Prefer colocated exports |
| Index barrels | `index.ts` public API only | No deep re-export spam |

**Decision: kebab-case for non-React TS files** (Vercel/Next familiarity; clear on case-insensitive FS).

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `camelCase.ts` | Matches export | Messy diffs on case-insensitive OS | Reject |
| B. `PascalCase.ts` for classes | C# nostalgia | Noisy | Reject except React |
| C. `kebab-case.ts` | Portable | Slight rename when exporting | **Select** |

---

## 12. Classes, Types, Interfaces

| Kind | Convention | Example |
|------|------------|---------|
| Class / aggregate | `PascalCase` noun | `Job`, `QueueDefinition` |
| Interface (port) | `PascalCase` **without** `I` prefix | `JobRepository`, not `IJobRepository` |
| DTO / command | `PascalCase` + suffix | `EnqueueJobCommand` |
| Query | `PascalCase` + `Query` | `GetJobQuery` |
| Result | `PascalCase` + `Result` | `EnqueueJobResult` |
| Enum / union | `PascalCase` type; `SCREAMING_SNAKE` or union literals | Prefer string unions in TS: `'pending' \| 'running'` |
| Brand / ID types | `PascalCase` + `Id` | `JobId`, `TenantId` |
| Errors | `PascalCase` + `Error` | `JobNotFoundError` |
| React props | `XProps` | `JobListProps` |

### 12.1 Decision: no `I` prefix on interfaces

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `IJobRepository` | Easy to spot | Hungarian noise; uncommon in modern TS | Reject |
| B. No prefix; `Port` suffix optional | Idiomatic TS | Slightly less obvious | **Select**; use `Port` only when noun ambiguous (`ClockPort`) |

---

## 13. Commands, Queries, Handlers

| Pattern | Example |
|---------|---------|
| Command | `EnqueueJob`, `CancelJob`, `RetryJob` |
| Command type | `EnqueueJobCommand` |
| Handler | `EnqueueJobHandler` or `EnqueueJob` use-case class |
| Query | `GetJob`, `ListJobs` |
| Query type | `ListJobsQuery` |

CQRS naming must not invent product verbs that compete with `enqueue` for the happy path.

---

## 14. Events

### 14.1 Domain events

| Pattern | `NounVerbPast` in Pascal | Example |
|---------|--------------------------|---------|
| Past tense fact | Aggregate + past participle | `JobEnqueued`, `JobCompleted`, `JobFailed`, `AttemptStarted` |

Payload field names: `camelCase`.

### 14.2 Integration events (wire)

| Pattern | Example |
|---------|---------|
| CloudEvents-ish type string | `joborc.jobs.job.enqueued.v1` |
| Kafka/NATS subject (if used) | `joborc.jobs.job.enqueued.v1` |
| Outbox `event_type` column | same as type string |

**Decision: reverse-DNS / dotted product prefix `joborc.<context>.<entity>.<event>.vN`.**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Pascal-only on wire | Matches code | Hostile to polyglot & brokers | Reject |
| B. Dotted versioned strings | Stable; Stripe-like versioning | Longer | **Select** |
| C. Numeric only IDs | Compact | Opaque | Reject |

Domain event class `JobEnqueued` maps to integration type `joborc.jobs.job.enqueued.v1` at ACL/outbox.

---

## 15. HTTP Paths & Headers

### 15.1 Paths

| Rule | Example |
|------|---------|
| Prefix `/v1` | `/v1/jobs` |
| Plural nouns | `/v1/jobs/{jobId}` |
| Nested only when ownership clear | `/v1/queues/{queueId}/jobs` |
| Actions as sub-resources sparingly | `POST /v1/jobs/{jobId}/retry` |
| No verbs in path for CRUD | Avoid `/enqueueJob` path — body + POST collection |

SDK may expose `jobs.enqueue` while HTTP is `POST /v1/jobs` (PC-01 is SDK-first).

### 15.2 Headers

| Header | Purpose |
|--------|---------|
| `Authorization` | Bearer API key / session |
| `Idempotency-Key` | Enqueue/cancel idempotency |
| `X-JobOrc-Request-Id` | Edge request id (or propagate W3C `traceparent`) |
| `X-JobOrc-Organization-Id` | Only if not implied by auth; prefer auth context |
| `User-Agent` | SDK name/version `joborc-sdk-ts/x.y.z` |

**Decision: prefer standard headers; `X-JobOrc-*` only when no standard exists.**

---

## 16. Environment Variables

| Rule | Example |
|------|---------|
| Prefix `JOBORC_` for app config | `JOBORC_DATABASE_URL` |
| `SCREAMING_SNAKE_CASE` | |
| Secrets never prefixed differently in logs | Redact by key pattern `*_SECRET`, `*_KEY`, `*_TOKEN` |
| Feature flags | `JOBORC_FF_<FLAG_NAME>=true` or control-plane service — not scattered |
| Node/Vercel platform vars | Unprefixed as required by platform; document in config schema |

Never read process env inside domain — only config adapters.

---

## 17. Database Tables & Columns

| Artifact | Convention | Example |
|----------|------------|---------|
| Tables | `snake_case` plural | `jobs`, `job_attempts` |
| Columns | `snake_case` | `organization_id`, `created_at` |
| PK | `id` UUID/ulid text | |
| FK | `<entity>_id` | `queue_id` |
| Booleans | `is_` / `has_` prefix | `is_cancelled` |
| Timestamps | `*_at` timestamptz | `finished_at` |
| Soft delete | `deleted_at` | |
| Enums | DB enum or check; values `snake_case` | `running` |
| Outbox | `outbox_messages` | |

**Tenant:** every tenant table includes `organization_id` (and `project_id` when projected). No ambiguous global job id without tenant in unique indexes where required.

ORM models in infra may use `camelCase` properties mapped to `snake_case` columns — domain uses ubiquitous language names.

---

## 18. Queues & Job Types

### 18.1 Internal platform queues

| Pattern | Example |
|---------|---------|
| `joborc.<env>.<purpose>` | `joborc.prod.worker.dispatch` |
| Avoid raw Redis key inventiveness in domain | Keys built in infra from config |

### 18.2 Customer-facing queue names

| Rule | Example |
|------|---------|
| Customer slug `kebab-case` | `emails`, `webhooks-high` |
| Validation charset | `[a-z0-9-]` max length from config |

### 18.3 Job types (function names)

| Rule | Example |
|------|---------|
| Dotted or kebab hierarchical | `email.send`, `billing.reconcile-day` |
| Stable once published | Renames need alias map |
| SDK `jobs.enqueue('email.send', payload)` | PC-01 |

**Decision: dotted lowercase job types** for readability akin to event types but shorter.

---

## 19. Metrics Names

Follow Prometheus / OpenTelemetry style:

| Pattern | Example |
|---------|---------|
| `joborc_<component>_<metric>_<unit>` | `joborc_jobs_enqueued_total` |
| Counters end `_total` | |
| Histograms/buckets unit suffix | `joborc_job_duration_seconds` |
| Labels | `organization_id` high cardinality caution — prefer hashed or sampled; use `job_type`, `queue`, `status`, `region` |

**Align with PC / Phase 0 metrics doc:** prefer outcome metrics (`completed`, `failed`) over vanity.

---

## 20. Log Fields

Structured JSON keys — **stable snake_case or camelCase?**  

### 20.1 Decision: `camelCase` for application logs; OTEL attributes mapped

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. All snake_case | SQL familiarity | JS ecosystem friction | Reject for app logs |
| B. camelCase app + documented OTEL mapping | Matches TS | Dual maps | **Select** |
| C. Mixed ad hoc | Fast | Unqueryable | Reject |

**Required fields (minimum):** `timestamp`, `level`, `message`, `service`, `requestId` / `traceId`, `organizationId` (when applicable), `jobId` (when applicable).

Reserved JobOrc fields: `jobId`, `jobType`, `queue`, `attempt`, `workerId`, `errorCode`.

---

## 21. UI Components & CSS

| Kind | Convention | Example |
|------|------------|---------|
| Components | `PascalCase` | `JobStatusBadge` |
| Hooks | `use` + Pascal | `useJobPolling` |
| Design tokens | Phase 5 — CSS vars `--joborc-*` | `--joborc-color-bg` |
| Test IDs | `joborc-<area>-<element>` | `joborc-jobs-list-row` |
| Routes | kebab paths | `/jobs/:jobId` |

No hardcoded color names in components — tokens only (MASTER_PROMPT).

---

## 22. Feature Flags

| Pattern | Example |
|---------|---------|
| Key | `ff_workflows_v1`, `ff_billing_overage_ui` |
| Prefix | `ff_` |
| snake_case | |
| Ownership | Flag registry doc; no anonymous flags |
| Evaluation | Via `FeatureFlagPort` — never scattered string compares without port |

---

## 23. Consistency Tables (quick reference)

| Artifact | Case | Example |
|----------|------|---------|
| Product name | JobOrc | JobOrc |
| npm scope | `@joborc/...` | `@joborc/sdk` |
| Package slug | kebab | `domain-jobs` |
| File (TS) | kebab | `enqueue-job-handler.ts` |
| File (React) | Pascal | `JobList.tsx` |
| Class/type | Pascal | `JobRepository` |
| Method/prop | camel | `enqueue`, `jobId` |
| Constant | SCREAMING_SNAKE | `DEFAULT_MAX_ATTEMPTS` via config key not code const for tunables |
| Env | JOBORC_SCREAMING | `JOBORC_REDIS_URL` |
| DB table | snake plural | `job_attempts` |
| DB column | snake | `created_at` |
| HTTP path | kebab plural | `/v1/job-types` rare; prefer `/v1/jobs` |
| Event type wire | dotted | `joborc.jobs.job.enqueued.v1` |
| Metric | snake + prefix | `joborc_jobs_enqueued_total` |
| Job type | dotted lower | `email.send` |
| Feature flag | `ff_` snake | `ff_schedules_cron` |

---

## 24. Data Flow (Name propagation)

```mermaid
sequenceDiagram
  participant P0 as Phase 0 Glossary
  participant NC as Naming Doc
  participant Dom as Domain Types
  participant API as HTTP/SDK
  participant DB as Schema
  participant Obs as Metrics/Logs

  P0->>NC: Job / enqueue / pillars
  NC->>Dom: Job, EnqueueJobCommand
  Dom->>API: POST /v1/jobs + jobs.enqueue
  Dom->>DB: jobs table
  Dom->>Obs: joborc_jobs_enqueued_total
```

---

## 25. Sequence Diagram — Rename via RFC

```mermaid
sequenceDiagram
  participant Eng as Engineer
  participant RFC as RFC
  participant Arch as Principal Architect
  participant Compat as Compatibility layer

  Eng->>RFC: Propose rename Task→Job residual
  RFC->>Arch: Alternatives + blast radius
  Arch-->>RFC: Approve with alias window
  RFC->>Compat: Map old wire field → new
  Compat->>Eng: Remove alias after window
```

---

## 26. Database

Physical schemas Phase 3 **must** follow §17. This doc is the naming contract; ERDs cite `JOBORC-P1-02`.

---

## 27. Interfaces

| Registry | Owner | Content |
|----------|-------|---------|
| Glossary | Product + Architect | §8 |
| Event type catalog | Architecture | Starts in `04`; names here |
| Metric catalog | Observability | Phase 9/10 cite |
| Feature flag registry | Platform | Ops doc later |

---

## 28. API Design

HTTP naming in §15; full behavior in Wave B `09-api-standards.md`. Idempotency header name locked here.

---

## 29. Events

§14 is normative for naming; lifecycle/outbox rules in `04-architecture-rules.md`.

---

## 30. Security

| Rule | Detail |
|------|--------|
| Never put secrets in names | e.g. no env `JOBORC_ADMIN_PASSWORD_PLAIN` in examples committed |
| Org IDs in logs OK; tokens never | Field naming helps redaction |
| Queue names not authorization | AuthZ separate from naming |

---

## 31. Performance

High-cardinality metric labels forbidden by naming review (`user_id`, raw `email`, unbounded `job_id` as label — use exemplars/traces instead).

---

## 32. Testing

| Test | Purpose |
|------|---------|
| Lint snapshots of public export names | SDK stability |
| Contract tests assert event type strings | Wire compatibility |
| Schema tests assert table names | Migrations |

---

## 33. Anti-Patterns

| Anti-pattern | Why bad | Fix |
|--------------|---------|-----|
| `Task` in public API | Breaks glossary / PC-01 mental model | `Job` |
| `IJobService` | Hungarian | `JobRepository` / `JobService` carefully |
| `/api/v1/enqueue` as only path | Verb path; fights collection model | `POST /v1/jobs` + SDK enqueue |
| `joborc_job_enqueue_count` vs `_total` mix | Metrics chaos | Prometheus conventions |
| `orgId` vs `organizationId` mix | Query pain | Pick `organizationId` in logs/JSON |
| Leaking `BullMQ` types into domain names | ACL breach | Rename at adapter |
| Feature flag `newStuff` | Opaque | `ff_<area>_<change>` |
| Table `Jobs` Pascal | Non-portable SQL | `jobs` |

---

## 34. Future Expansion

| Expansion | Action |
|-----------|--------|
| New bounded context | Add row to §9 via RFC |
| Second SDK language | Add idiom annex; keep wire names |
| Multi-region resource names | Prefix/region labels in infra keys only |
| Marketplace job templates | Namespaced job types `mp.<vendor>.<name>` |

---

## 35. Implementation Order

1. Adopt glossary in all Phase 1–2 docs.  
2. Generate package names from §10 when repo scaffolds.  
3. Phase 3 migrations follow §17.  
4. Phase 4 OpenAPI uses §15.  
5. Phase 7 SDK exports `enqueue` only as primary.  
6. Observability pipelines adopt §19–20.  
7. Flag registry before first `ff_` ships.

---

## 36. Review Checklist

- [x] Glossary terms used; no Task/Message synonym in public surfaces  
- [x] PC-01 `enqueue` preserved in SDK examples  
- [x] Package/file/type cases match tables  
- [x] Event wire types dotted + versioned  
- [x] DB snake_case; tenant columns present in design  
- [x] Metrics/log fields stable and documented  
- [x] No vendor names in domain  
- [x] Flags named and registered  
- [x] Breaking rename has RFC  

---

## 37. Change Control

Glossary changes require Product + Principal Architect. Wire renames require compatibility plan. Internal-only renames: Staff Eng PR.


---

## 38. Polyglot Naming Annex (preview)

| Concept | TypeScript | Go | Python | Rust |
|---------|------------|-----|--------|------|
| Enqueue API | `jobs.enqueue` | `Jobs.Enqueue` | `jobs.enqueue` | `jobs.enqueue` |
| Job ID type | `JobId` | `JobID` | `JobId` | `JobId` |
| Event type | dotted string same on wire | same | same | same |
| Package | `@joborc/sdk` | `joborcsdk` module path | `joborc` | `joborc` crate |

**Wire names are identical across languages.** Local idioms adjust only identifiers, not HTTP paths or event types.

---

## 39. Idempotency & Request Naming

| Name | Scope |
|------|-------|
| `Idempotency-Key` header | HTTP |
| `idempotencyKey` JSON field | Body optional duplicate discouraged — prefer header |
| `idempotency_key` DB column | Storage |
| Metric label `result=accepted\|duplicate` | Observability |

---

## 40. Status Enum Consistency

Canonical job statuses (product language):

`pending` → `scheduled` → `running` → `completed` | `failed` | `cancelled` | `dead_lettered`

| Surface | Encoding |
|---------|----------|
| TS union | string literals above |
| DB | same snake tokens |
| Metrics label | same |
| UI copy | Title Case mapping (`Dead lettered`) |

Do not invent `success` vs `completed` synonyms.

---

## 41. ACL Naming

| Pattern | Example |
|---------|---------|
| Mapper type | `StripeSubscriptionToBillingSubscriptionMapper` |
| Package | `infra-billing-stripe` |
| Anti-corruption folder | `acl/` inside infra package |

---

## 42. Changelog & Semver Naming

| Package | Semver driver |
|---------|---------------|
| `@joborc/sdk` | Public DX breaks = major |
| `contracts-*` | Integration event majors |
| `domain-*` | Internal; apps lockstep |

Tag format: `@joborc/sdk@1.2.3`.

---

## 43. Extended Anti-Pattern Gallery

| Bad | Good |
|-----|------|
| `createTask()` | `enqueueJob` / `jobs.enqueue` |
| `X-Org` | `X-JobOrc-Organization-Id` or auth-only |
| `JobsTable` React + also SQL alias confusion | `JobList` UI / `jobs` table |
| `ff1` | `ff_workflows_v1` |
| `joborc_enqueue` metric | `joborc_jobs_enqueued_total` |

---

## 44. Naming RFC Template (fields)

1. Old name / New name  
2. Surfaces affected (SDK, HTTP, DB, events, UI)  
3. Compatibility window  
4. PC-01 impact statement  
5. Rollback plan  
