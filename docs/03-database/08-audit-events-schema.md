# P3-08 — Audit & Events Schema

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-08` |
| **Phase** | 3 — Database Design |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md), [`../02-architecture/04-service-communication.md`](../02-architecture/04-service-communication.md), [`../01-engineering/02-naming-conventions.md`](../01-engineering/02-naming-conventions.md), [`../01-engineering/04-architecture-rules.md`](../01-engineering/04-architecture-rules.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md), [`06-metrics-logs-schema.md`](./06-metrics-logs-schema.md) |
| **Blocks** | Phase 4 outbox-relay; audit UI/export; integration webhooks |
| **Related** | All contexts emitting outbox; P3-06 timeline (distinct); P3-10 retention |
| **Quality bar** | Immutable audit append · transactional outbox · Enterprise ENT-AUD · Phase 1 event names |

---

## 1. Purpose

This document defines Postgres schemas for:

1. **`audit_logs`** — immutable, security-relevant append-only audit trail (Enterprise-ready; MVP stores critical actions even if UI/export ships later).
2. **`outbox_messages`** — transactional outbox for reliable integration/domain event publication (P2-12 ST-R06).
3. **Optional domain/integration event store** — decision on whether a durable event log beyond outbox is required for MVP.

Actors, actions, resources, tenants, and `request_id` are first-class. **Retention hooks** align with Phase 0 Enterprise ENT-AUD-05 (e.g. 90d standard / 1y enterprise) and product NFR-10 where applicable.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| AE-G1 | Audit append is tamper-evident by design (no UPDATE of row body) | DB privileges + app invariants |
| AE-G2 | Outbox committed in same TX as state change | No publish-before-commit |
| AE-G3 | Event type names match Phase 1 `joborc.<context>.…vN` | Wire compatibility |
| AE-G4 | MVP records critical actions without waiting for Enterprise UI | Manual retry, key revoke, etc. |
| AE-G5 | Clear separation: audit ≠ job timeline ≠ raw logs | No mixed tables |
| AE-G6 | Retention/export hooks for Enterprise | ENT-AUD-04/05 |

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| `audit_logs` | Actor, action, resource, tenant, request_id, outcome, IP/UA |
| `outbox_messages` | Payload, event_type, status, attempts, available_at |
| Event store decision | ADR — outbox-only vs additional `integration_events` |
| Immutability controls | Triggers / grants / app rules |
| Retention & export hooks | Partitioning, GC, export jobs |
| Correlation | `request_id`, `trace_id`, `organization_id` |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Full SIEM product | Enterprise phased (ENT-AUD-06) |
| Customer WORM bucket implementation | Phase 8/11 |
| Job debug timeline | P3-06 |
| Raw log bodies | Loki/S3 — P3-06 |
| Exactly-once cross-service consumption myths | At-least-once + consumer idempotency |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| AE-R01 | Record security-relevant events: login, key create/revoke, role change, retry, export, admin API, billing plan change | P0/P1 | ENT-AUD-01; MVP manual retry auditable |
| AE-R02 | Records include actor, timestamp, target resource, outcome; IP/UA when available | P0 | ENT-AUD-02 |
| AE-R03 | Audit rows are append-only (no UPDATE of content columns; no DELETE except retention GC job) | P0 | ENT-AUD-03 |
| AE-R04 | Outbox inserted in same Postgres TX as the business state transition | P0 | ST-R06, AR outbox |
| AE-R05 | Outbox relay publishes using `event_type` Phase 1 naming | P0 | NC events |
| AE-R06 | Consumer/relay idempotency via outbox id / dedupe keys | P0 | |
| AE-R07 | Tenant scope on every audit row (`organization_id`; `project_id` when applicable) | P0 | PC-07 |
| AE-R08 | Retention configurable by SKU (hook fields) | P1 | ENT-AUD-05 |
| AE-R09 | Export CSV/JSON capability designed (query + cursor) | P1 | ENT-AUD-04 |
| AE-R10 | Do not store full enqueue payloads in audit by default | P0 | ENT-AUD OUT |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| AE-NFR-01 | Audit write | Async after commit **allowed for some events**; **selected:** same TX preferred for security events; outbox pattern for fan-out |
| AE-NFR-02 | Outbox lag | Measurable; alert when lag &gt; SLO (P2-13) |
| AE-NFR-03 | Audit query | Org-scoped time range indexed |
| AE-NFR-04 | Enqueue path | Must not fail NFR-01 because of non-critical audit — use TX carefully |

### 4.3 Decisions & alternatives

#### ADR-AE-001 — Domain event store beyond outbox?

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Event sourcing all aggregates | Replay power | Massive complexity | **Reject** for JobOrc core |
| B. Outbox only (delete/archive after publish) | Simple reliable messaging | Limited historical integration log | Acceptable MVP |
| C. Outbox + durable `integration_events` archive | Support/debug; webhook redelivery | Storage cost | **Select Growth path; MVP B with optional archive flag** |

**MVP selected:** `outbox_messages` is the integration event mechanism. After successful publish, mark `published` and **retain** rows for short ops window (e.g. 7–14d) then purge — **not** a forever event store. Enterprise may enable longer archive / export to customer bucket.

**No separate `domain_events` table in MVP** unless a context proves need; domain events serialize into outbox payload.

#### ADR-AE-002 — Audit vs outbox relationship

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Audit is just another outbox event type | One pipe | Consumers ≠ compliance store; mutability/retention differ | Reject sole |
| B. Separate `audit_logs` table; optionally also emit outbox for SIEM | Clear compliance SoR | Dual write | **Select** |
| C. Only external SIEM | — | No product UI; MVP gap | Reject |

**Selected:** Write `audit_logs` in TX (or immediate follow-up TX with reliable producer). Optionally insert outbox `joborc.audit.audit_log.appended.v1` for SIEM webhook later — **do not** make SIEM the only copy.

#### ADR-AE-003 — Immutability enforcement

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. App convention only | Easy | Bugs/admins can UPDATE | Insufficient alone |
| B. DB trigger FORBID UPDATE | Strong | Ops break-glass harder | **Select** + role grants |
| C. WORM external store day 1 | Strongest | Slow MVP | Enterprise phased |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Writers["Application TX"]
    UC[Use case]
    AGG[(Aggregate tables)]
    AUD[(audit_logs)]
    OB[(outbox_messages)]
  end

  subgraph Relay["outbox-relay"]
    R[Poll / LISTEN]
    PUB[Publish port]
  end

  subgraph Consumers["Consumers"]
    Q[Queue projector]
    WH[Webhooks]
    SIEM[SIEM export later]
  end

  UC --> AGG
  UC --> AUD
  UC --> OB
  R --> OB
  R --> PUB --> Q & WH & SIEM
```

### 5.1 Separation of streams

| Store | Purpose | Mutability |
|-------|---------|------------|
| `audit_logs` | Security / compliance facts | Append-only |
| `outbox_messages` | Reliable delivery buffer | Status updates allowed; payload immutable |
| `job_timeline_events` | Developer UX (P3-06) | Append + cap/GC |
| Loki/S3 logs | Debug bodies | Immutable objects |

---

## 6. Folder Structure

```text
packages/
  domain-audit/
    src/
      audit-entry.ts
      audit-action.ts
  application-audit/
    src/ports/audit-log-repository.ts
    src/commands/append-audit-handler.ts
  application-shared/
    src/ports/outbox-repository.ts
  infra-audit-postgres/
    migrations/
      04xx_audit_logs.sql
      04xy_outbox_messages.sql
      04xz_audit_immutability_triggers.sql
  infra-outbox-postgres/
    src/outbox-repository.pg.ts

apps/
  outbox-relay/
    src/main.ts
  api/src/routes/v1/audit.ts          # Enterprise entitlement
```

---

## 7. Component Hierarchy

```text
Platform Events
├── AuditLogRepository
│   └── audit_logs (append-only)
├── OutboxRepository
│   └── outbox_messages
├── OutboxRelay
│   ├── Claim batch FOR UPDATE SKIP LOCKED
│   ├── PublishPort (queue / webhook / bus)
│   └── Mark published / dead
└── (Growth) IntegrationEventArchive
    └── cold storage / customer export
```

---

## 8. Data Flow

### 8.1 State change + outbox + audit (key revoke)

```mermaid
sequenceDiagram
  participant API
  participant PG
  participant Relay as outbox-relay
  participant Bus as Consumers

  API->>PG: BEGIN
  API->>PG: UPDATE api_keys SET revoked_at=now()
  API->>PG: INSERT audit_logs (action=api_key.revoked)
  API->>PG: INSERT outbox_messages (joborc.identity.api_key.revoked.v1)
  API->>PG: COMMIT
  Relay->>PG: claim outbox row
  Relay->>Bus: publish
  Relay->>PG: mark published
```

### 8.2 Retention GC

1. Read org retention policy (plan feature / entitlement): e.g. 90d vs 365d.
2. Export job (optional) copies batch to customer bucket before delete.
3. DELETE audit rows older than policy (break-glass role only) OR detach partition.
4. Purge published outbox older than ops retention.

---

## 9. Mermaid / ER

```mermaid
erDiagram
  organizations ||--o{ audit_logs : audited
  projects ||--o{ audit_logs : optional
  organizations ||--o{ outbox_messages : emits

  audit_logs {
    uuid id PK
    uuid organization_id
    text actor_type
    text actor_id
    text action
    text resource_type
    text resource_id
    text request_id
    text outcome
    timestamptz created_at
  }

  outbox_messages {
    uuid id PK
    text event_type
    jsonb payload
    text status
    timestamptz available_at
    int attempt_count
  }
```

---

## 10. Database

### 10.1 Table: `audit_logs`

```sql
CREATE TABLE audit_logs (
  id                    uuid PRIMARY KEY,
  organization_id       uuid NOT NULL,
  project_id            uuid NULL,
  -- Actor
  actor_type            text NOT NULL CHECK (actor_type IN (
                          'user', 'api_key', 'system', 'support', 'anonymous'
                        )),
  actor_id              text NULL,              -- user uuid / key id / 'scheduler'
  actor_email_snapshot  text NULL,              -- optional denormalized at event time
  -- Action / resource
  action                text NOT NULL,          -- api_key.revoked | job.retried | sso.config_updated
  resource_type         text NOT NULL,          -- api_key|job|organization|role|...
  resource_id           text NULL,
  -- Request correlation
  request_id            text NULL,
  trace_id              text NULL,
  ip                    inet NULL,
  user_agent            text NULL,
  -- Outcome
  outcome               text NOT NULL CHECK (outcome IN ('success', 'failure', 'denied')),
  error_code            text NULL,
  -- Payload: small, non-PII-heavy; never full job payload by default
  metadata              jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_org_created_idx
  ON audit_logs (organization_id, created_at DESC);

CREATE INDEX audit_logs_org_action_idx
  ON audit_logs (organization_id, action, created_at DESC);

CREATE INDEX audit_logs_resource_idx
  ON audit_logs (organization_id, resource_type, resource_id, created_at DESC);

CREATE INDEX audit_logs_request_id_idx
  ON audit_logs (request_id)
  WHERE request_id IS NOT NULL;
```

**Immutability trigger (spec):**

```sql
CREATE OR REPLACE FUNCTION forbid_audit_logs_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only';
END;
$$;

CREATE TRIGGER audit_logs_no_update
  BEFORE UPDATE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION forbid_audit_logs_mutation();

-- DELETE only allowed by retention role via separate security definer function
```

**Grants:** app role `INSERT` + `SELECT`; no `UPDATE`/`DELETE`. Retention job uses elevated function `audit_logs_retention_delete(before timestamptz, org uuid)`.

### 10.2 Canonical audit actions (initial catalog)

| action | resource_type | MVP? |
|--------|---------------|------|
| `auth.login.success` / `auth.login.failure` | `session` | P1 |
| `api_key.created` / `api_key.revoked` | `api_key` | P0 |
| `member.role_changed` | `membership` | P1 |
| `job.retried` / `job.canceled` | `job` | P0 |
| `schedule.paused` / `schedule.resumed` | `schedule` | Next |
| `billing.plan_changed` | `subscription` | P1 |
| `audit.exported` | `audit_export` | Enterprise |
| `sso.config_updated` | `sso` | Enterprise |

### 10.3 Table: `outbox_messages`

```sql
CREATE TABLE outbox_messages (
  id                    uuid PRIMARY KEY,
  organization_id       uuid NULL,              -- null for platform-global rare events
  project_id            uuid NULL,
  event_type            text NOT NULL,          -- joborc.jobs.job.enqueued.v1
  aggregate_type        text NULL,              -- job|schedule|api_key
  aggregate_id          text NULL,
  payload               jsonb NOT NULL,
  headers               jsonb NOT NULL DEFAULT '{}'::jsonb,  -- request_id, trace_id, causation_id
  status                text NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending', 'publishing', 'published', 'dead')),
  available_at          timestamptz NOT NULL DEFAULT now(),
  attempt_count         int NOT NULL DEFAULT 0,
  last_error            text NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  published_at          timestamptz NULL,
  -- ordering hint within aggregate (optional)
  sequence_no           bigint NULL
);

CREATE INDEX outbox_messages_poll_idx
  ON outbox_messages (status, available_at, created_at)
  WHERE status IN ('pending', 'publishing');

CREATE INDEX outbox_messages_org_created_idx
  ON outbox_messages (organization_id, created_at DESC);

CREATE INDEX outbox_messages_aggregate_idx
  ON outbox_messages (aggregate_type, aggregate_id, created_at);
```

**Payload immutability:** allow UPDATE only of `status`, `attempt_count`, `last_error`, `published_at`, `available_at` — enforce via trigger rejecting payload/event_type changes.

```sql
CREATE OR REPLACE FUNCTION outbox_messages_guard()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.payload IS DISTINCT FROM OLD.payload
     OR NEW.event_type IS DISTINCT FROM OLD.event_type
     OR NEW.aggregate_id IS DISTINCT FROM OLD.aggregate_id THEN
    RAISE EXCEPTION 'outbox payload/event identity is immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER outbox_messages_immutable_payload
  BEFORE UPDATE ON outbox_messages
  FOR EACH ROW EXECUTE FUNCTION outbox_messages_guard();
```

### 10.4 Optional Growth: `integration_events` archive

```sql
-- NOT MVP REQUIRED — stub for Future Expansion
CREATE TABLE integration_events (
  id                    uuid PRIMARY KEY,       -- may equal outbox id
  organization_id       uuid NULL,
  event_type            text NOT NULL,
  payload               jsonb NOT NULL,
  published_at          timestamptz NOT NULL,
  created_at            timestamptz NOT NULL DEFAULT now()
);
```

Only populate if webhook redelivery / support tooling requires longer than outbox ops retention.

### 10.5 Retention hooks

| Data | MVP default | Team / Enterprise | Mechanism |
|------|-------------|-------------------|-----------|
| `audit_logs` | 90 days (even if UI limited) | ENT-AUD-05: 1 year+ SKU | Partition by month; retention job |
| `outbox_messages` published | 7–14 days | Longer if archive enabled | DELETE/partition drop |
| Export copies | Customer-controlled | SIEM webhook / bucket | ENT-AUD-06 phased |

Cite Phase 0 [`11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) audit retention and Phase 0 NFR-10 for product history (jobs/timeline separate).

**Hook columns on org settings (logical; may live in entitlements):**

```text
audit_retention_days: int
audit_export_enabled: boolean
```

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY

export interface AuditLogRepository {
  append(entry: {
    organizationId: string;
    projectId?: string;
    actorType: 'user' | 'api_key' | 'system' | 'support' | 'anonymous';
    actorId?: string;
    action: string;
    resourceType: string;
    resourceId?: string;
    requestId?: string;
    traceId?: string;
    ip?: string;
    userAgent?: string;
    outcome: 'success' | 'failure' | 'denied';
    errorCode?: string;
    metadata?: Record<string, unknown>;
  }): Promise<{ id: string }>;

  query(orgId: string, filter: AuditQuery): Promise<AuditPage>;
}

export interface OutboxRepository {
  enqueueInTx(tx: Tx, msg: {
    organizationId?: string;
    projectId?: string;
    eventType: string;
    aggregateType?: string;
    aggregateId?: string;
    payload: unknown;
    headers?: Record<string, string>;
    availableAt?: Date;
  }): Promise<{ id: string }>;

  claimBatch(limit: number): Promise<OutboxMessage[]>;
  markPublished(ids: string[]): Promise<void>;
  markDead(id: string, error: string): Promise<void>;
  reschedule(id: string, availableAt: Date, error: string): Promise<void>;
}
```

---

## 12. API Design

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/v1/audit/logs` | Entitlement-gated (Team+/Enterprise); filter action, resource, time |
| `POST` | `/v1/audit/exports` | Async export job; writes blob + audit `audit.exported` |
| `GET` | `/v1/audit/exports/{exportId}` | Status + download URL |
| — | Internal outbox metrics | Not public |

Headers: `X-JobOrc-Request-Id` echoed into audit rows when present.

---

## 13. Events

| Purpose | Wire type |
|---------|-----------|
| Audit appended (optional SIEM) | `joborc.audit.audit_log.appended.v1` |
| Outbox carries context events | `joborc.jobs.job.enqueued.v1`, `joborc.schedules.schedule.fired.v1`, `joborc.identity.api_key.revoked.v1`, … |
| Audit export completed | `joborc.audit.export.completed.v1` |

Outbox `event_type` **is** the integration event name (Phase 1 NC).

---

## 14. Security

| Control | Detail |
|---------|--------|
| Append-only audit | Trigger + GRANT |
| Least privilege | Relay role cannot INSERT audit impersonating users without service actor_type |
| PII minimization | No payloads; email snapshot optional; redact tokens in metadata |
| Export ACL | Org Auditor / Admin; rate-limited |
| Support break-glass | `actor_type=support` with ticket id in metadata; always audited |
| Tenancy | Cross-org audit query impossible via API |
| Outbox payload | May contain job metadata refs — still avoid raw secrets |

---

## 15. Performance

| Concern | Design |
|---------|--------|
| Outbox poll | `SKIP LOCKED`; batch size; optional `LISTEN/NOTIFY` |
| Audit write volume | Security events ≪ job timeline; index carefully |
| Partitioning | Monthly partitions on `created_at` when volume warrants (Growth) |
| Hot enqueue | Prefer outbox+job in one TX; skip non-critical audit on ultra-hot paths only with explicit allowlist — **key revoke always audited** |

---

## 16. Testing

| Case | Expected |
|------|----------|
| UPDATE `audit_logs.metadata` | Trigger exception |
| UPDATE `outbox_messages.payload` | Trigger exception |
| Business TX rolls back | Neither audit nor outbox row remains |
| Relay crash after publish before mark | At-least-once; consumer idempotent |
| Retention delete before policy | Denied for app role |
| Cross-tenant audit GET | Empty/403 |
| Manual job retry | `job.retried` audit row with actor |
| Event type naming | Matches `joborc.*.v1` lint |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Hash-chained audit (prev_hash) | Stronger tamper evidence |
| Customer WORM / bucket export | ENT-AUD-06 |
| SIEM webhooks | Subscribe to audit outbox events |
| `integration_events` long archive | ADR-AE-001 Growth |
| Row-level encryption / CMEK | Enterprise E1+ |
| Compact partitions to Parquet in S3 | Cost control |

---

## 18. Implementation Order

1. Migrate `outbox_messages` + guard triggers; implement repository used by Jobs enqueue TX (P3-04).
2. Ship `outbox-relay` deployable; metrics for lag/depth.
3. Migrate `audit_logs` + immutability trigger; instrument API key + job retry.
4. Wire `request_id` / `trace_id` propagation from API gateway standards.
5. Org retention setting hook (default 90d) + GC job skeleton (P3-10).
6. Team/Enterprise audit list API + export job.
7. Optional SIEM outbox emission + `integration_events` archive if needed.
8. Hash-chain / WORM as Enterprise hardening.

---

## 19. Review Checklist

- [x] `audit_logs` append-only with actor, action, resource, tenant, request_id, outcome
- [x] Immutability enforced in DB (trigger/grants), not app-only
- [x] `outbox_messages` same-TX requirement cited (P2-12 ST-R06)
- [x] Outbox payload immutable; status updates allowed
- [x] Phase 1 event naming `joborc.<context>.<entity>.<event>.vN`
- [x] ADR: no full event-sourcing; outbox-only MVP; optional archive later
- [x] Audit ≠ job timeline ≠ raw logs separation documented
- [x] ENT-AUD requirements mapped; payload-not-logged-by-default honored
- [x] Retention hooks for 90d / 1y SKU and outbox purge windows
- [x] MVP critical actions (retry, key revoke) audited before Enterprise UI
- [x] Export API designed for ENT-AUD-04
- [x] Decisions include alternatives + tradeoffs
- [x] DDL is specification only — documentation phase
