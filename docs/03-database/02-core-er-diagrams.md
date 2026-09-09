# Core ER Diagrams — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P3-02` |
| **Phase** | 3 — Database Design |
| **Status** | Draft complete — awaiting data architecture review greens |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-data-architecture-tenancy.md`](./01-data-architecture-tenancy.md), Phase 2 planes & stores, Phase 1 glossary |
| **Blocks** | P3-03 / P3-04 column dictionaries must not invent entities absent here without RFC |
| **Quality bar** | Stripe entity clarity · Supabase relational honesty · Temporal execution graph empathy |

---

## 1. Purpose

This document is the **canonical entity-relationship view** for Jobinn MVP across identity, queues, jobs, attempts, schedules (stub), outbox, API keys, and usage stubs — plus **enterprise stub entities** that must not be forgotten when expanding.

It exists so Phase 3 schema docs (P3-03, P3-04, Wave B) and Phase 4 adapters share one graph of nouns and cardinalities. If a table is not on this diagram (or explicitly stubbed), it is not MVP without an RFC amending this file.

North-star: the ER must make `await jobs.enqueue(...)`’s durable path obvious — Job, Queue, Attempt, Idempotency, Outbox — under Organization → Project tenancy (**PC-01**, **PC-07**).

**Documentation only.** Mermaid `erDiagram` is normative for relationships; column-level DDL lives in sibling docs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ER-G1 | One diagram covering MVP entities | Reviewers can navigate without opening SQL |
| ER-G2 | Cardinalities explicit | No ambiguous many-to-many |
| ER-G3 | Plane boundaries visible | Control vs data entities labeled |
| ER-G4 | Enterprise stubs named | SSO/OAuth/workflow placeholders without MVP scope creep |
| ER-G5 | Align naming to P1-02 | Plural `snake_case` table names in diagrams |
| ER-G6 | Cite storage split | Payload inline vs blob noted; Redis leases noted as non-entities |

---

## 3. Scope

### 3.1 In scope

- Full Mermaid ER for MVP tables across `identity`, `jobs`, and stubs for `billing` / `audit` / schedules.
- Relationship cardinalities and identifying vs non-identifying relationships.
- Notes for Redis lease / ready-set (not Postgres entities).
- Enterprise stub entities (dashed conceptually; listed in tables).

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Full column dictionaries / CHECK constraints | P3-03, P3-04, Wave B |
| Index DDL | P3-04 / P3-09 |
| Partition strategies | P3-09 |
| Pixel-perfect dashboard models | Phase 5–6 |

### 3.3 Entity inclusion rules

An entity is **MVP** if required for signup → API key → enqueue → claim → attempt → retry/DLQ → dashboard list.  
An entity is **stub** if needed to avoid rewrite for Growth/Enterprise but not migrated in Wave A.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| ER-R01 | Diagram includes organizations, users, memberships, projects, sessions, invitations, api_keys | P0 |
| ER-R02 | Diagram includes queues, jobs, job_attempts, dead_letter_jobs, idempotency_keys, outbox_messages | P0 |
| ER-R03 | Jobs show organization_id + project_id relationships (logical) | P0 |
| ER-R04 | Usage stubs and schedule stubs appear marked stub/MVP-lite | P0 |
| ER-R05 | Enterprise stubs listed: oauth_connections, sso_configs, workflow_* | P0 |
| ER-R06 | No Redis “Lease” table presented as SoR entity | P0 |
| ER-R07 | Cardinalities match product: membership M:N user↔org; job belongs to one queue | P0 |

---

## 5. Architecture

### 5.1 Bounded context → entity map

| Context | Entities (MVP) | Plane |
|---------|----------------|-------|
| Identity | organizations, users, memberships, projects, sessions, invitations, api_keys | Control |
| Queues | queues | Data (config) |
| Jobs | jobs, job_attempts, dead_letter_jobs, idempotency_keys, outbox_messages | Data |
| Billing | usage_counters (stub), plans (stub) | Control |
| Schedules | schedules (stub / Wave B) | Data |
| Audit | audit_events (stub / Wave B) | Cross |
| Enterprise | oauth_connections, sso_configs, scim_tokens, workflow_definitions, workflow_runs | Future |

### 5.2 Decision: Diagram style (ADR-ER-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Crow’s foot PNG only | Familiar | Not diffable in git | Reject as sole |
| B. Mermaid erDiagram in markdown | Diffable; renders in many viewers | Attribute lists can get long | **Select** |
| C. PlantUML | Powerful | Extra tooling | Reject MVP docs |

### 5.3 Decision: Cross-plane relationships (ADR-ER-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Draw FK edges from jobs → projects | Clear integrity | Implies physical FK (rejected in P3-01) | Draw as **logical** relationship; annotate “no cross-schema FK” |
| B. Omit org/project from jobs ER | Pure plane | Hides tenancy | Reject |
| C. Duplicate org/project as jobs.tenants table | Isolation | Synonym drift | Reject |

**Selected: A annotated** — ER shows logical ownership; P3-01 forbids physical cross-schema FK for MVP.

### 5.4 Non-entities (explicit)

| Concept | Why not a Postgres entity in MVP |
|---------|----------------------------------|
| Lease | Redis key + fence token; optional future `job_leases` audit table |
| Ready-set entry | Redis ZSET projection |
| Rate-limit bucket | Redis counters; entitlement config in billing |
| Payload blob | S3 object; referenced by `jobs.payload_ref` |

---

## 6. Folder Structure

```text
docs/03-database/
  02-core-er-diagrams.md     # this file — SoT for entity graph

# No separate /diagrams package in MVP docs; Mermaid inline for single source
```

When Phase 4 generates ER from migrations, generators **must** reconcile to this document — docs win until RFC.

---

## 7. Component Hierarchy (schema package map)

```text
identity
├── organizations
├── users
├── memberships          # join org↔user
├── projects
├── sessions
├── invitations
└── api_keys

jobs
├── queues
├── jobs                 # payload columns or job_payloads 1:1
├── job_attempts
├── dead_letter_jobs
├── idempotency_keys
└── outbox_messages

billing (stub)
├── plans
└── usage_counters

schedules (stub)
└── schedules

audit (stub)
└── audit_events

enterprise stubs
├── oauth_connections
├── sso_configs
├── workflow_definitions
└── workflow_runs
```

---

## 8. Data Flow (entity participation)

```mermaid
flowchart LR
  U[users] --> M[memberships]
  O[organizations] --> M
  O --> P[projects]
  P --> K[api_keys]
  P --> Q[queues]
  P --> J[jobs]
  Q --> J
  J --> A[job_attempts]
  J --> D[dead_letter_jobs]
  P --> I[idempotency_keys]
  J --> OB[outbox_messages]
  P --> UC[usage_counters stub]
```

---

## 9. Sequence Diagrams (lifecycle × entities)

### 9.1 Enqueue writes

```mermaid
sequenceDiagram
  participant K as api_keys
  participant J as jobs
  participant I as idempotency_keys
  participant OB as outbox_messages

  K->>J: authorize scope
  alt Idempotency-Key present
    J->>I: insert or fetch existing
  end
  J->>J: insert jobs row
  J->>OB: insert outbox row same TX
```

### 9.2 Claim / attempt

```mermaid
sequenceDiagram
  participant RD as Redis lease
  participant J as jobs
  participant A as job_attempts

  RD->>J: fence ok → status running
  J->>A: insert attempt started
  A->>J: complete/fail → status + version++
```

---

## 10. Mermaid ER Diagrams

### 10.1 Full MVP ER (primary)

```mermaid
erDiagram
  %% ===== IDENTITY (control plane) =====
  organizations ||--o{ projects : "contains"
  organizations ||--o{ memberships : "has"
  users ||--o{ memberships : "joins"
  organizations ||--o{ invitations : "issues"
  users ||--o{ sessions : "authenticates"
  projects ||--o{ api_keys : "issues"
  users ||--o{ api_keys : "created_by"

  organizations {
    uuid id PK
    text name
    text slug
    timestamptz created_at
    timestamptz deleted_at
  }

  users {
    uuid id PK
    citext email
    text password_hash
    timestamptz created_at
    timestamptz deleted_at
  }

  memberships {
    uuid id PK
    uuid organization_id FK
    uuid user_id FK
    text role
    timestamptz created_at
    timestamptz deleted_at
  }

  projects {
    uuid id PK
    uuid organization_id FK
    text name
    text slug
    timestamptz created_at
    timestamptz deleted_at
  }

  sessions {
    uuid id PK
    uuid user_id FK
    text token_hash
    timestamptz expires_at
    timestamptz revoked_at
  }

  invitations {
    uuid id PK
    uuid organization_id FK
    citext email
    text role
    text token_hash
    timestamptz expires_at
    timestamptz accepted_at
  }

  api_keys {
    uuid id PK
    uuid organization_id
    uuid project_id FK
    uuid created_by_user_id FK
    text name
    text key_prefix
    text key_hash
    timestamptz revoked_at
  }

  %% ===== JOBS / QUEUES (data plane) =====
  projects ||--o{ queues : "owns_logical"
  projects ||--o{ jobs : "owns_logical"
  queues ||--o{ jobs : "routes"
  jobs ||--o{ job_attempts : "has"
  jobs ||--o| dead_letter_jobs : "may_park"
  projects ||--o{ idempotency_keys : "scopes"
  jobs ||--o{ outbox_messages : "emits"
  jobs ||--o| job_payloads : "optional_1to1"

  queues {
    uuid id PK
    uuid organization_id
    uuid project_id
    text name
    int concurrency_limit
    int default_priority
  }

  jobs {
    uuid id PK
    uuid organization_id
    uuid project_id
    uuid queue_id
    text job_type
    text status
    int priority
    timestamptz run_at
    int version
    text payload_storage
  }

  job_payloads {
    uuid job_id PK
    jsonb payload_inline
    text payload_ref
    text payload_sha256
    int payload_bytes
  }

  job_attempts {
    uuid id PK
    uuid job_id FK
    uuid organization_id
    uuid project_id
    int attempt_number
    text status
    timestamptz started_at
    timestamptz finished_at
  }

  dead_letter_jobs {
    uuid id PK
    uuid job_id FK
    uuid organization_id
    uuid project_id
    text reason_code
    timestamptz dead_lettered_at
  }

  idempotency_keys {
    uuid id PK
    uuid organization_id
    uuid project_id
    text key
    uuid job_id
    timestamptz expires_at
  }

  outbox_messages {
    uuid id PK
    uuid organization_id
    uuid project_id
    text aggregate_type
    uuid aggregate_id
    text event_type
    jsonb payload
    timestamptz published_at
  }

  %% ===== BILLING / USAGE STUBS =====
  organizations ||--o| plans : "subscribed_stub"
  projects ||--o{ usage_counters : "meters_stub"

  plans {
    uuid id PK
    text code
    jsonb entitlements
  }

  usage_counters {
    uuid id PK
    uuid organization_id
    uuid project_id
    text metric_code
    bigint value
    timestamptz window_start
  }

  %% ===== SCHEDULES STUB =====
  projects ||--o{ schedules : "owns_stub"

  schedules {
    uuid id PK
    uuid organization_id
    uuid project_id
    text cron_expression
    timestamptz next_run_at
    boolean is_enabled
  }
```

### 10.2 Cardinality dictionary

| Relationship | Cardinality | Notes |
|--------------|-------------|-------|
| organizations → projects | 1:N | Every org has ≥1 project at create |
| organizations ↔ users via memberships | M:N | Unique `(organization_id, user_id)` where not deleted |
| organizations → invitations | 1:N | Pending invites |
| users → sessions | 1:N | Dashboard auth |
| projects → api_keys | 1:N | Project-scoped keys (MVP) |
| projects → queues | 1:N | Named queues per project |
| queues → jobs | 1:N | Job routes to one queue |
| projects → jobs | 1:N logical | Tenant scope; no cross-schema FK |
| jobs → job_attempts | 1:N | Attempt history |
| jobs → dead_letter_jobs | 1:0..1 | Terminal park record (or status-only; table for DLQ UX) |
| jobs → job_payloads | 1:0..1 | **Optional split**; MVP may inline columns on `jobs` (P3-04) |
| projects → idempotency_keys | 1:N | Unique `(project_id, key)` |
| jobs → outbox_messages | 1:N | Many events over lifecycle |
| organizations → plans | N:1 stub | Billing Wave B |
| projects → usage_counters | 1:N stub | Meter windows |
| projects → schedules | 1:N stub | Wave B / MVP SHOULD |

### 10.3 Enterprise stub ER (not MVP migrations)

```mermaid
erDiagram
  organizations ||--o{ oauth_connections : "stub"
  organizations ||--o| sso_configs : "stub"
  organizations ||--o{ scim_tokens : "stub"
  projects ||--o{ workflow_definitions : "stub"
  workflow_definitions ||--o{ workflow_runs : "stub"
  workflow_runs ||--o{ jobs : "may_spawn_future"

  oauth_connections {
    uuid id PK
    uuid organization_id
    text provider
    text subject
  }

  sso_configs {
    uuid id PK
    uuid organization_id
    text protocol
    jsonb metadata
  }

  scim_tokens {
    uuid id PK
    uuid organization_id
    text token_hash
  }

  workflow_definitions {
    uuid id PK
    uuid project_id
    text name
    jsonb graph
  }

  workflow_runs {
    uuid id PK
    uuid workflow_definition_id
    text status
  }
```

**Rule:** Enterprise stubs may be created as empty reserved tables in late Wave B **or** remain documentation-only until Phase 11. They **must not** block MVP enqueue.

### 10.4 Payload modeling note (ER ambiguity resolved)

| Option | ER shape | Decision owner |
|--------|----------|----------------|
| A. Columns on `jobs` | No `job_payloads` entity | Preferred MVP simplicity — **P3-04 Select** |
| B. 1:1 `job_payloads` | Separate TOAST/blob metadata | Optional if row width hurts |

Diagram includes `job_payloads` as **optional** for completeness; P3-04 normative DDL inlines payload fields on `jobs` unless split justified.

---

## 11. Database (full — entity catalog)

### 11.1 MVP entities

| # | Schema | Table | Plane | Doc |
|---|--------|-------|-------|-----|
| 1 | identity | organizations | Control | P3-03 |
| 2 | identity | users | Control | P3-03 |
| 3 | identity | memberships | Control | P3-03 |
| 4 | identity | projects | Control | P3-03 |
| 5 | identity | sessions | Control | P3-03 |
| 6 | identity | invitations | Control | P3-03 |
| 7 | identity | api_keys | Control | P3-03 |
| 8 | jobs | queues | Data | P3-04 |
| 9 | jobs | jobs | Data | P3-04 |
| 10 | jobs | job_attempts | Data | P3-04 |
| 11 | jobs | dead_letter_jobs | Data | P3-04 |
| 12 | jobs | idempotency_keys | Data | P3-04 |
| 13 | jobs | outbox_messages | Data | P3-04 |

### 11.2 Stub entities (Wave B / Growth)

| Schema | Table | Purpose |
|--------|-------|---------|
| billing | plans | Entitlement templates |
| billing | usage_counters | Metered usage windows |
| jobs | schedules | Cron / recurring |
| audit | audit_events | Security audit trail |
| identity | oauth_connections | Social/enterprise OAuth |
| identity | sso_configs | SAML/OIDC enterprise |
| identity | scim_tokens | SCIM provisioning |
| jobs | workflow_definitions | Post-MVP workflows |
| jobs | workflow_runs | Workflow executions |

### 11.3 Status enums (logical — detailed in P3-04)

**jobs.status:** `queued` | `running` | `succeeded` | `failed` | `retrying` | `cancelled`

**job_attempts.status:** `running` | `succeeded` | `failed`

---

## 12. Interfaces (repository ↔ entity)

| Port | Reads/writes entities |
|------|----------------------|
| `OrganizationRepository` | organizations |
| `UserRepository` | users, sessions |
| `MembershipRepository` | memberships |
| `ProjectRepository` | projects |
| `InvitationRepository` | invitations |
| `ApiKeyRepository` | api_keys |
| `QueueRepository` | queues |
| `JobRepository` | jobs, job_attempts, dead_letter_jobs, idempotency_keys, outbox_messages |
| `LeaseStore` | *(none in Postgres)* |
| `BlobStore` | *(S3; jobs.payload_ref)* |
| `UsageRecorder` (stub) | usage_counters |

---

## 13. API Design (resource ↔ entity)

| API resource | Entity |
|--------------|--------|
| Organization | organizations |
| Project | projects |
| ApiKey | api_keys (hash never returned) |
| Queue | queues |
| Job | jobs (+ attempts subresource) |
| Dead letter | dead_letter_jobs or jobs.status=failed filtered |
| Schedule | schedules (Wave B) |

ID format: UUIDv7 per P3-01. **N/A** for full OpenAPI here.

---

## 14. Events (entity emitters)

| Event type | Aggregate entity | Outbox table |
|------------|------------------|--------------|
| `jobinn.jobs.job.enqueued.v1` | jobs | jobs.outbox_messages |
| `jobinn.jobs.job.completed.v1` | jobs | jobs.outbox_messages |
| `jobinn.jobs.job.failed.v1` | jobs | jobs.outbox_messages |
| `jobinn.identity.api_key.revoked.v1` | api_keys | identity.outbox_messages |
| `jobinn.billing.entitlements.changed.v1` | plans/subs stub | billing.outbox_messages (Wave B) |

---

## 15. Security

| Concern | ER implication |
|---------|----------------|
| Tenant isolation | Every data-plane entity carries organization_id + project_id attributes |
| API key secrecy | api_keys stores hash + prefix only |
| Soft delete | deleted_at on identity entities; jobs prefer status+retention |
| Enterprise stubs | SSO/SCIM entities org-scoped |

---

## 16. Performance

| Hot entity | Access pattern | Index hint (detail P3-04/09) |
|------------|----------------|------------------------------|
| jobs | enqueue insert; list by project+created_at; claim reconcile by queue+status+run_at | composite indexes |
| idempotency_keys | point lookup by project+key | UNIQUE |
| api_keys | prefix lookup | UNIQUE key_prefix |
| outbox_messages | unpublished scan | partial index published_at IS NULL |
| job_attempts | list by job_id | FK index |

---

## 17. Testing

| Test | Graph assertion |
|------|-----------------|
| Fixture builder | Creates org→project→queue→job→attempt path |
| Isolation | Two orgs’ jobs never join in assertions |
| Cardinality | Membership unique violation test |
| Stub non-blocking | MVP migrations succeed without enterprise tables |

---

## 18. Future Expansion

| Addition | Impact on ER |
|----------|--------------|
| Environments table | projects 1:N environments; keys/jobs gain environment_id |
| Workflows | workflow_runs spawn jobs (edge added) |
| Multi-region | organizations.home_region attribute; no new core entities |
| RLS | No ER change; policies on existing tenant columns |

---

## 19. Implementation Order

1. Freeze this ER (ADR-ER-001/002).
2. Implement identity entities (P3-03).
3. Implement jobs entities (P3-04) with logical tenancy attributes.
4. Add billing/schedule/audit stubs in Wave B.
5. Enterprise stubs only when Phase 11 scopes them.

---

## 20. Review Checklist

- [x] Purpose ties ER to PC-01 enqueue path
- [x] Goals measurable
- [x] Scope / inclusion rules explicit
- [x] Requirements ER-R01…R07 covered by diagram
- [x] Architecture maps contexts → entities
- [x] Folder structure noted
- [x] Component hierarchy complete
- [x] Data flow diagram present
- [x] Sequence diagrams for enqueue/claim present
- [x] Full Mermaid erDiagram includes identity + jobs + stubs
- [x] Cardinality dictionary complete
- [x] Enterprise stub ER present and marked non-MVP
- [x] Payload optional 1:1 noted; P3-04 owns normative choice
- [x] Database entity catalog lists MVP + stubs
- [x] Interfaces map ports → entities
- [x] API Design resource map present
- [x] Events list aggregate emitters
- [x] Security tenancy attributes called out
- [x] Performance hot entities listed
- [x] Testing graph assertions listed
- [x] Future expansion does not force MVP tables
- [x] Implementation order clear
- [x] Redis non-entities explicitly excluded from SoR ER
- [x] No cross-schema FK implied as physical without annotation

---

## 21. Relationship anti-patterns (reject)

| Anti-pattern | Why reject |
|--------------|------------|
| Global jobs table without organization_id | Violates PC-07 / P1-02 |
| user_id on jobs as tenancy root | Breaks org billing boundary |
| Shared mutable “tenants” table owned by both planes | AR-R04 violation |
| Modeling Redis lease as required FK parent of attempts | Makes Redis SoR |
| M:N jobs↔queues | Job has single routing queue in MVP |

---

## 22. Glossary alignment

| ER noun | Product glossary (P1-02) |
|---------|--------------------------|
| jobs | Job |
| queues | Queue |
| job_attempts | Attempt |
| dead_letter_jobs | Dead-letter |
| organizations | Organization |
| projects | Project |
| schedules | Schedule |
| workflow_* | Workflow (stub) |

Do not introduce `tasks` or `messages` as primary entity names.

---

**End of JOBINN-P3-02**
