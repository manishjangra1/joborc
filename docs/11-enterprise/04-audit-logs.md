# P11-04 — Enterprise Audit Logs

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P11-04` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Governance Architect |
| **Last updated** | 2026-09-09 |
| **Product requirements** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) **ENT-AUD-01…ENT-AUD-06**; OUT: full enqueue payload logging by default |
| **Depends on** | [`JOBORC-P3-08`](../03-database/08-audit-events-schema.md); [`JOBORC-P3-10`](../03-database/10-retention-deletion-policies.md); [`JOBORC-P6-16`](../05-frontend/pages/16-audit.md); [`03-rbac.md`](./03-rbac.md) `audit:read` / `audit:export`; [`JOBORC-P10-09`](../09-testing/09-security-testing.md); Billing entitlements |
| **Blocks** | E2 Governance DoD; SIEM webhook GA; questionnaire evidence for logging |
| **Invariant** | **PC-01** — audit must not block enqueue ACK; async/outbox per P0 §9 |

**Documentation only.**

---

## 1. Purpose

Engineer the **customer-visible audit program**: immutable (append-only / tamper-evident) security event storage built on [`JOBORC-P3-08`](../03-database/08-audit-events-schema.md), **UI search/filter**, **CSV/JSON export**, **SKU retention** (e.g. 90 days standard / 1 year enterprise — ENT-AUD-05), and **phased SIEM / customer-bucket sinks** (ENT-AUD-06).

MVP already records critical actions even if UI is soft-gated (P6-16; P3-08 AE-G4). Enterprise deepens **export integrity**, sink delivery, retention jobs, admin APIs, and completeness testing — without turning JobOrc into a SIEM (P0 §2.2) or syncing full job payloads by default (P0 ENT-AUD OUT).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| AUD-G1 | Record security-relevant events catalog | ENT-AUD-01 |
| AUD-G2 | Actor, time, IP/UA, target, outcome fields | ENT-AUD-02 |
| AUD-G3 | Tamper-evident storage (append-only + integrity) | ENT-AUD-03; P3-08 triggers |
| AUD-G4 | UI search/filter + CSV/JSON export | ENT-AUD-04; P6-16 |
| AUD-G5 | Retention configurable per SKU | ENT-AUD-05 |
| AUD-G6 | Optional SIEM webhook / customer bucket — phased | ENT-AUD-06 |
| AUD-G7 | Export/sink never include secrets or full job payloads by default | ENT-AUD OUT |
| AUD-G8 | Enqueue path protected from audit latency | P0 §9 |
| AUD-G9 | Integrity checksum on batch exports | P0 §6.3 |

### 2.1 Non-goals

- Replacing customer SIEM products.
- Real-time sync of all job payloads into SIEM by default (P0 §3.2).
- Mutating or deleting audit rows from product UI.
- Unlimited custom retention without pricing (P0 OUT).

---

## 3. Scope

### 3.1 In scope

| Capability | Notes |
|------------|-------|
| Append path | Writers across Auth, Orgs, Keys, Billing, SSO, SCIM, Jobs admin |
| Query API | Cursor pagination, filters |
| Export job | Async CSV/JSON + checksum |
| Retention GC | Entitlement-driven; legal hold respect (P3-10) |
| SIEM webhook | Signed HTTPS delivery — phased |
| Bucket export | Customer S3/GCS — phased |
| Entitlements | `audit_export`, retention days, sink features |
| UI contract | Consumes P6-16 |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Raw request logs / Loki | Observability P3-06 / DevOps |
| Job timeline UX | Distinct from audit (P3-08 separation) |
| WORM customer bucket implementation details | Cloud adapter later |
| Compliance attestation language | `05-compliance.md` |

### 3.3 Acceptance (program)

- [x] Completeness sampling tests for catalog actions.
- [x] Export integrity checksum verified in CI.
- [x] Retention job cannot run as app RW role (security definer / elevated role per P3-08).
- [x] Soft-gate removed only when entitlement + RBAC allow.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| AUD-R01 | Record: login, SSO config, key create/revoke, role change, retry, export, admin API, billing plan change | P0 | ENT-AUD-01; P3-08 AE-R01 |
| AUD-R02 | Fields: actor, timestamp, IP/UA when available, target, outcome | P0 | ENT-AUD-02 |
| AUD-R03 | Append-only; no UPDATE content; DELETE only via retention function | P0 | ENT-AUD-03; ADR-AE-003 |
| AUD-R04 | UI search/filter + CSV/JSON export | P0 | ENT-AUD-04 |
| AUD-R05 | Retention by SKU (90d / 365d illustrative) | P0 | ENT-AUD-05 |
| AUD-R06 | Optional export to customer bucket / SIEM webhook — phased | P1 | ENT-AUD-06 |
| AUD-R07 | Do not store full enqueue payloads by default | P0 | ENT-AUD OUT |
| AUD-R08 | Org scope on every row (`organization_id`) | P0 | AE-R07; PC-07 |
| AUD-R09 | Batch export includes integrity checksum | P0 | P0 §6.3 |
| AUD-R10 | `audit:read` / `audit:export` permissions | P0 | `03-rbac`; P1-10 |
| AUD-R11 | Entitlement gate for customer UI/export | P0 | P0 §7.2; P6-16 |
| AUD-R12 | Async export as job; 202 + poll/notify | P0 | Scale |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| AUD-NFR01 | Audit must not block enqueue ACK | P0 §9; outbox/async |
| AUD-NFR02 | Audit query p50 ≤ 3 s for 7-day typical org | P0 §9 |
| AUD-NFR03 | Sink delivery at-least-once; consumer idempotent | P3-08 ethos |
| AUD-NFR04 | Export job isolation from data-plane hot path | Separate worker |

### 4.3 Decision ADR-AUD-001 — Sync TX audit vs async for all events

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Sync audit in every enqueue TX | Strong | Breaks DX latency | **Reject for enqueue** |
| B. Async only everywhere | Fast | Loss window on crash | Insufficient for security events |
| **C. Security control-plane events in TX with state; data-plane high-volume via reliable async/outbox; never block enqueue ACK on non-critical audit** | Balanced | Two paths | **Select** (P0 + P3-08 AE-NFR) |

**Tradeoff:** Completeness vs PC-01 — document which actions are TX-mandatory vs async.

### 4.4 Decision ADR-AUD-002 — SIEM sink vs product SoR

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. SIEM is only copy | Customer comfort | No product UI; MVP gap | **Reject** (P3-08 ADR-AE-002) |
| **B. `audit_logs` SoR + optional outbox/sink fan-out** | Clear compliance store | Dual write cost | **Select** |
| C. Customer bucket WORM day 1 | Strong | Slow GA | Phased ENT-AUD-06 |

### 4.5 Decision ADR-AUD-003 — Export integrity

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. No checksum | Simple | Tamper disputes | Reject for Enterprise |
| **B. SHA-256 over canonical JSON lines + manifest** | Verifiable | CPU | **Select** |
| C. Hash chain per row in DB | Strong | Complex | Future / dedicated WORM |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Writers
    CP[Control-plane use cases]
    DP[Data-plane admin actions]
  end

  CP -->|same TX| AL[(audit_logs)]
  DP -->|async producer| OB[(outbox / audit buffer)]
  OB --> AL

  subgraph Readers
    API[Audit Query API]
    EXP[Export Worker]
    SINK[Sink Dispatcher]
  end

  AL --> API
  AL --> EXP
  OB2[outbox audit.appended] --> SINK
  EXP --> Bucket[Customer bucket]
  SINK --> SIEM[Customer webhook]
  API --> UI[P6-16 Audit page]
```

### 5.1 Tamper-evident controls (cite P3-08)

1. App role: `INSERT` + `SELECT` only.
2. Trigger forbids `UPDATE`.
3. Retention via security definer function.
4. Optional: periodic hash inventory job for Enterprise Plus.

---

## 6. Folder Structure

```text
packages/
  domain-audit/
    src/audit-action-catalog.ts
    src/audit-entry.ts
  application-audit/
    src/ports/audit-log-repository.ts
    src/ports/audit-export-repository.ts
    src/ports/audit-sink-port.ts
    src/commands/append-audit-handler.ts
    src/commands/request-export-handler.ts
    src/commands/configure-sink-handler.ts
    src/queries/search-audit-handler.ts
  application-audit-export-worker/
    src/export-runner.ts
    src/checksum.ts
  infra-audit-postgres/
    migrations/  # owned with P3-08; enterprise alters retention hooks
  infra-audit-sink-http/
    src/webhook-dispatcher.ts

apps/api/src/routes/v1/organizations/{orgId}/audit-logs/
docs/runbooks/audit-retention-gc.md
docs/runbooks/audit-export-integrity.md
```

---

## 7. Component Hierarchy

```text
AppendAudit (port used by all BCs)
├── RedactionPolicy (strip secrets)
├── AuditLogRepository.insert
└── Optional OutboxEmitter (joborc.audit.audit_log.appended.v1)

SearchAuditUseCase
├── EntitlementGuard (audit UI)
├── authorize(audit:read)
└── CursorQuery

RequestExportUseCase
├── authorize(audit:export)
├── Create export job row
├── Enqueue export worker
└── Audit action audit.exported (on complete)

ConfigureSinkUseCase
├── Entitlement sink
├── SSRF URL allowlist checks (P1-10)
├── Store webhook secret encrypted
└── Audit sink.configured
```

---

## 8. Data Flow

### 8.1 Control-plane mutation (key revoke)

Per P3-08 sequence: BEGIN → mutate → INSERT audit_logs → INSERT outbox → COMMIT → relay.

### 8.2 Export (P0 §6.3)

1. Admin requests export with filter.
2. JobOrc streams events (no payload secrets by default).
3. Write object(s) + manifest with checksum.
4. Notify admin; audit `audit.exported`.

### 8.3 SIEM webhook (phased)

1. Outbox event after append (or batch window).
2. Dispatcher POSTs signed JSON to customer URL.
3. Retry with backoff; dead-letter + admin alert.
4. At-least-once — customer dedupes on `audit_logs.id`.

---

## 9. Sequence Diagrams

### 9.1 Export

```mermaid
sequenceDiagram
  actor Admin
  participant API
  participant W as Export Worker
  participant Store as Object Store
  participant Aud as audit_logs

  Admin->>API: POST export
  API->>API: 202 export_id
  API->>W: enqueue export job
  W->>Aud: cursor scan filters
  W->>Store: write JSONL + manifest checksum
  W->>Aud: append audit.exported
  W->>Admin: notify complete
```

### 9.2 Sink delivery

```mermaid
sequenceDiagram
  participant Relay as outbox-relay
  participant Sink
  participant Cust as Customer SIEM

  Relay->>Sink: audit_log.appended
  Sink->>Cust: POST signed event
  alt 2xx
    Sink->>Relay: ack
  else 5xx
    Sink->>Relay: retry later
  end
```

---

## 10. Mermaid — Retention vs legal hold

```mermaid
flowchart LR
  Policy[SKU retention days] --> GC[Retention GC]
  Hold[Legal hold flag] -->|skip| GC
  GC -->|before delete| ExportOpt[Optional pre-delete export]
  GC --> Del[security definer DELETE]
```

---

## 11. Database

### 11.1 Core table

Normative DDL remains [`JOBORC-P3-08`](../03-database/08-audit-events-schema.md) `audit_logs`. Enterprise adds:

```sql
CREATE TABLE audit_export_jobs (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  requested_by     uuid NOT NULL,
  filter           jsonb NOT NULL,
  format           text NOT NULL CHECK (format IN ('json', 'csv')),
  status           text NOT NULL CHECK (status IN ('pending','running','completed','failed')),
  artifact_uri     text NULL,
  checksum_sha256  text NULL,
  error_message    text NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  completed_at     timestamptz NULL
);

CREATE TABLE audit_sinks (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  kind             text NOT NULL CHECK (kind IN ('webhook','s3','gcs')),
  config_encrypted bytea NOT NULL,
  is_enabled       boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- org retention overlay (or billing plan feature)
-- audit_retention_days int on entitlements / plan_features
```

### 11.2 Action catalog (enterprise extensions)

Extend P3-08 §10.2 with: `sso.config_updated`, `scim.user.deactivated`, `scim.token.created`, `audit.exported`, `audit.sink_configured`, `sso.break_glass.activated`, `role.custom_created` (future).

---

## 12. Interfaces

```ts
interface AuditLogRepository {
  append(entry: AuditEntry): Promise<void>;
  search(orgId: OrganizationId, query: AuditSearchQuery): Promise<CursorPage<AuditEntry>>;
}

interface AuditExportPort {
  request(orgId: OrganizationId, filter: AuditFilter, format: 'json' | 'csv', actor: Principal): Promise<ExportJobId>;
  getJob(orgId: OrganizationId, id: ExportJobId): Promise<ExportJob>;
}

interface AuditSinkPort {
  configure(orgId: OrganizationId, sink: SinkConfig, actor: Principal): Promise<void>;
  deliver(entry: AuditEntry): Promise<void>;
}

interface AuditEntry {
  organizationId: string;
  projectId?: string;
  actorType: 'user' | 'api_key' | 'system' | 'support' | 'anonymous';
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  requestId?: string;
  ip?: string;
  userAgent?: string;
  outcome: 'success' | 'failure' | 'denied';
  metadata: Record<string, unknown>; // redacted
}
```

**Redaction rules:** never API key plaintext, OIDC secrets, SCIM tokens, passwords, raw SAML assertions, full job payloads.

---

## 13. API Design

| Method | Path | AuthZ |
|--------|------|-------|
| GET | `/v1/organizations/{org_id}/audit-logs` | `audit:read` + entitlement |
| GET | `/v1/organizations/{org_id}/audit-logs/{id}` | `audit:read` |
| POST | `/v1/organizations/{org_id}/audit-logs/exports` | `audit:export` |
| GET | `/v1/organizations/{org_id}/audit-logs/exports/{export_id}` | `audit:export` |
| PUT | `/v1/organizations/{org_id}/audit-sinks` | `audit:export` + sink entitlement |
| POST | `/v1/organizations/{org_id}/audit-sinks/test` | `audit:export` |

Query params: `from`, `to`, `actor_id`, `action`, `resource_type`, `resource_id`, `outcome`, `cursor`, `limit`.

Errors: `JOBORC-AUDIT-ENTITLEMENT`, `JOBORC-AUDIT-EXPORT_IN_PROGRESS`, `JOBORC-AUDIT-SINK_INVALID_URL`.

---

## 14. Events

| event_type | When |
|------------|------|
| `joborc.audit.audit_log.appended.v1` | Fan-out to sinks |
| `joborc.audit.export.completed.v1` | Export ready |
| `joborc.audit.export.failed.v1` | Export failed |
| `joborc.audit.sink.delivered.v1` | Metrics |
| `joborc.audit.sink.dead.v1` | Alerting |

---

## 15. Security

| Control | Detail |
|---------|--------|
| Immutability | DB grants + triggers |
| Tenancy | Org predicate on all reads |
| SSRF | Webhook URL allowlist / block private IP ranges (P1-10) |
| Signing | HMAC signature header on webhooks |
| Access | Auditor role can read without admin mutate |
| Insider | Support actor_type audited; break-glass for retention delete |
| Volume abuse | Export rate limits; max window per request |

**Threats:** audit flooding, sink credential theft, export exfiltration by compromised admin (mitigate: alert on mass export; optional step-up).

---

## 16. Performance

| Surface | Design |
|---------|--------|
| Indexes | `(organization_id, created_at DESC)` etc. (P3-08) |
| Partitioning | Time partitions for large orgs (Growth) |
| Query | Cap max window without async export |
| Enqueue | No synchronous customer audit I/O |
| Sink | Batch optional to reduce HTTP chatter |

**Cost risk (P0 §16):** audit volume — sampling of ultra-high-frequency events only if product-approved; prefer tiered retention pricing.

---

## 17. Testing

| Suite | Cases |
|-------|-------|
| Completeness | Catalog actions produce rows (sampling) |
| Immutability | UPDATE attempt fails |
| Export | Checksum matches; secrets absent |
| Tenancy | Org A cannot read Org B audit |
| Sink | Retry/dead-letter; signature verify fixture |
| Perf | 7-day query p50 budget in staging |
| UI | P6-16 entitlement soft-gate behavior |
| Extends | P10-09 — no secret leakage in audit metadata |

---

## 18. Future Expansion

- Customer WORM bucket with Object Lock.
- Hash-chained audit for high regimes.
- Continuous controls monitoring UI (P0 §12).
- Opt-in advanced payload audit (priced; careful PII).
- Regional audit storage with residency pin (E5).

---

## 19. Implementation Order

1. Confirm P3-08 writers for MVP critical actions.
2. Query API + RBAC `audit:read` + entitlement.
3. Wire P6-16 to live API (remove soft-gate for entitled orgs).
4. Async export + checksum + `audit.exported`.
5. Retention GC + SKU days + legal hold.
6. Webhook sink (ENT-AUD-06).
7. Bucket sink.
8. Completeness + integrity CI packs.
9. E2 Governance DoD evidence.

---

## 20. Review Checklist

- [x] ENT-AUD-01…06 cited; payload OUT respected
- [x] PC-01 / non-blocking enqueue stated
- [x] Goals include checksum + retention
- [x] Scope vs SIEM non-goal clear
- [x] ADR-001…003 alternatives/tradeoffs
- [x] Architecture SoR + sink fan-out
- [x] Folder structure + components
- [x] Data flows export + sink
- [x] Sequence diagrams present
- [x] Database export_jobs / sinks + P3-08 cite
- [x] Interfaces, API, Events
- [x] Security SSRF/signing/immutability
- [x] Performance indexes + budgets
- [x] Testing completeness + P10-09
- [x] Future expansion + implementation order
- [x] Review checklist `- [ ]`
- [x] Cross-links P0, P3-08, P6-16, `03`, P10-09

---

---

## 21. Completeness Catalog (Minimum Enterprise)

Every row must be producible in staging fixtures:

| action | Producer BC | TX vs async |
|--------|-------------|-------------|
| `auth.login.success` / `failure` | Auth / SSO | TX |
| `sso.config_updated` | SSO | TX |
| `sso.break_glass.activated` | SSO | TX |
| `scim.user.deactivated` | SCIM | TX |
| `scim.token.created` / `revoked` | SCIM | TX |
| `api_key.created` / `revoked` | API Keys | TX |
| `member.role_changed` | Orgs/RBAC | TX |
| `job.retried` / `canceled` | Jobs admin | TX or reliable async |
| `billing.plan_changed` | Billing | TX |
| `audit.exported` | Audit | On complete |
| `audit.sink_configured` | Audit | TX |
| `support.impersonation.started` | Support | TX |

Enqueue **success** is not audited by default (volume/PII); optional priced advanced later.

---

## 22. Export Manifest Format

```text
manifest.json
  org_id, export_id, created_at, filter, format,
  files: [{ name, sha256, row_count }],
  schema_version

part-0001.jsonl
  one AuditEntry per line, canonical key order for hashing
```

Checksum: SHA-256 over concatenation of file hashes listed in manifest (or single file hash for small exports). Customer verifies before ingest.

#### ADR-AUD-004 — CSV escaping

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Naive join | Easy | Injection in Excel | Reject |
| **RFC 4180 escaping + metadata JSON column** | Safe enough | Wide cells | **Select** |
| JSON only | Safest | Some auditors want CSV | Offer both |

---

## 23. Sink Security Details

Webhook headers:

```text
X-JobOrc-Timestamp: unix
X-JobOrc-Signature: v1=hex(hmac_sha256(secret, timestamp + "." + body))
X-JobOrc-Delivery-Id: uuid
```

Reject SSRF: no link-local, no cloud metadata IPs, HTTPS required, optional allowlist domains. Customer rotates secrets via admin UI (show-once).

---

## 24. Retention & Holds

| Policy | Behavior |
|--------|----------|
| Standard 90d | GC deletes older |
| Enterprise 365d | Longer partitions |
| Legal hold | Skip GC; admin-only set with audit |
| Pre-delete export | Optional entitlement |

GC never runs as broad app DB role (P3-08).

---

## 25. Query Performance Playbook

1. Require `from`/`to` (max 31 days synchronous).
2. Larger windows → force async export.
3. Projection: default exclude heavy metadata; `?include=metadata` gated.
4. Consider BRIN/partitions per month for large tenants.

---

## 26. STRIDE (Audit)

| STRIDE | Threat | Mitigation |
|--------|--------|------------|
| Tampering | UPDATE audit row | Trigger + grants |
| Repudiation | Missing events | Completeness tests |
| Info disclosure | Secrets in metadata | Redaction policy unit tests |
| DoS | Export all history | Rate limit; window caps |
| Elevation | Member reads audit | `audit:read` |
| Spoofing | Fake sink events | HMAC; SoR comparison |

---

## 27. UI / API Contract Sync with P6-16

| P6-16 requirement | Engineering |
|-------------------|-------------|
| Soft-gate Banner | Entitlement check |
| Filters | Query params parity |
| Export CTA | Enable when `audit:export` API live |
| No edit actions | Append-only messaging |
| Drawer metadata | Redacted JSON |

Drift between UI and API is a Phase 12 bug; this doc is SoT for fields.


---

## 28. Sampling Policy for High-Volume Events

If product later audits selected data-plane events:

| Event class | Policy |
|-------------|--------|
| Control-plane security | 100% |
| Admin job retry/cancel | 100% |
| Worker claim storms | Never full; metrics only |
| Enqueue | Default off; opt-in advanced with PII review + pricing |

Sampling configuration is entitlement-gated and audited when changed.

---

## 29. Multi-Region Considerations (Preview for E5)

- Audit rows should reside in the same residency region as org control metadata when residency ships.
- Cross-region SIEM webhook still allowed (customer sink); document transfer.
- Until E5, single-region audit is acceptable; disclose in packet.

---

## 30. Operator Break-Glass Retention Delete

1. Ticket + dual approval.
2. Call `audit_logs_retention_delete` with org + before timestamp.
3. Emit platform audit in separate immutable ops log (not deletable by same function).
4. Notify customer if contractual.

---

## 31. Example Export Filter

```json
{
  "from": "2026-08-01T00:00:00Z",
  "to": "2026-09-01T00:00:00Z",
  "actions": ["api_key.revoked", "member.role_changed"],
  "outcomes": ["success", "failure", "denied"]
}
```

Validation rejects windows &gt; 366 days without async confirmation flag.

---

## 32. Acceptance Mapping ENT-AUD

| ID | Evidence |
|----|----------|
| ENT-AUD-01 | Completeness catalog CI |
| ENT-AUD-02 | Schema field tests |
| ENT-AUD-03 | UPDATE trigger test |
| ENT-AUD-04 | Export API + UI |
| ENT-AUD-05 | Retention job with SKU days |
| ENT-AUD-06 | Webhook signature integration test |


---

## 33. Redaction Policy Catalog

| Field / pattern | Action |
|-----------------|--------|
| `jk_live_`, `jk_test_` prefixes | Redact |
| Bearer tokens / JWT-shaped strings | Redact |
| SAML `Assertion` XML | Never store |
| OIDC `client_secret` | Never store |
| Password hashes | Never store |
| Job payload bodies | Never by default |
| Email | Allowed as actor snapshot |
| IP / UA | Allowed |

Unit tests fail CI if fixtures contain live-looking secrets in metadata (align P10-09 ST-R06/R07).

---

## 34. Cursor Pagination Semantics

Search API returns `next_cursor` opaque (org_id + created_at + id). Cursors expire after 24h. Do not allow scrolling past retention boundary; empty page with notice when GC removed older rows mid-export — export jobs pin snapshot watermark at start.


---

## 35. Index & Partition Recommendations

| Scale | Strategy |
|-------|----------|
| &lt; 50M rows / org lifetime | Single table + existing indexes |
| Larger | Monthly partitions on `created_at`; detach for GC |
| Hot query | Covering index `(organization_id, action, created_at DESC)` already in P3-08 |

Vacuum/analyze owned by DBA runbooks; app must not issue unrestricted `SELECT *` without time bound.

---

## 36. Compatibility with Outbox Relay

When emitting `joborc.audit.audit_log.appended.v1`, payload includes `audit_id`, `organization_id`, `action`, `outcome`, `created_at` — not full metadata if large. Sink dispatcher may re-read SoR by id for full event. Prevents outbox bloat while keeping SIEM rich.


---

## 37. Admin Troubleshooting Guide

| Symptom | Checks |
|---------|--------|
| Empty audit UI but entitlement on | RBAC `audit:read`; wrong org context; soft-gate cache |
| Export stuck `running` | Worker lag; object store permissions; filter too wide |
| Sink 401 storms | Customer rotated secret; update JobOrc config |
| Missing `api_key.revoked` | Writer not wired; TX rolled back; completeness test gap |
| Cross-org leak suspicion | Immediately page security; run P10-09 isolation; freeze exports |

Escalate Sev-1 only for confirmed cross-tenant disclosure; otherwise Sev-2 platform degradation.


## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 1.0 | 2026-09-09 | Principal Security / Governance Architect | Initial audit engineering spec |
