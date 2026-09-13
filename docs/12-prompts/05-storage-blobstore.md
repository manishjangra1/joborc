# Storage / BlobStore — AI Coding Prompt Pack

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P12-05` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Data-plane |
| **Last updated** | 2026-09-09 |
| **Depends on** | Scaffold + migrations; `/docs/04-backend/storage/**`; `/docs/02-architecture/12-storage-architecture.md` (**JOBORC-P2-12**); `/docs/03-database/04-queues-jobs-attempts-schema.md` payload columns; `/docs/03-database/10-retention-deletion-policies.md` |
| **Blocks** | Queue enqueue payload externalization; job get hydration |
| **Module name (auth phrase)** | `storage-blobstore` |
| **Global order** | **4 — storage** (before queue) |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until human says:** `Implement storage-blobstore`

---

## 1. Purpose

Prompt pack for JobOrc **Storage / BlobStore**: transparent payload routing so **PC-01** callers still `await jobs.enqueue(...)` with one payload — platform chooses **inline Postgres** vs **S3-compatible object** per P2-12 / P4-STORAGE.

**Locked decisions (do not renegotiate in code):**

| Decision | Value | Cite |
|----------|-------|------|
| SoR | Postgres | P2-12 |
| Blobs | S3-compatible via `BlobStore` port | P2-12 / P4 |
| Inline threshold | `PAYLOAD_INLINE_THRESHOLD_BYTES` default **32 KiB** | config — not hardcoded literal in domain |
| Max payload | `PAYLOAD_MAX_BYTES` default **256 KiB** | config |
| Write order | **Put then PG commit**; orphan GC after **24h** grace | P4 STO-R11, P3-10 |
| Redis | Never blob SoR | P2-12 |

This pack implements the **port, adapters, PayloadRouter, orphan GC worker hook**, and optional admin APIs — not the full queue enqueue use-case (that consumes these ports in pack 06).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| STO-G1 | BlobStore port replaceable | MinIO local / S3 prod |
| STO-G2 | PayloadRouter single decision point | Thresholds from config |
| STO-G3 | Tenant-scoped opaque keys | No cross-tenant URL leaks |
| STO-G4 | Orphan GC | 24h grace metrics |
| STO-G5 | Domain depends on port only | ST-R05 / STO-R07 |
| STO-G6 | No payload bytes on event bus | events.md SE-R02 |

---

## 3. Doc Citations Table

| Topic | Path | Doc ID |
|-------|------|--------|
| Storage service README | `/docs/04-backend/storage/README.md` | JOBORC-P4-STORAGE |
| Storage API / events / tests | `/docs/04-backend/storage/api.md`, `events.md`, `tests.md` | P4-STORAGE-* |
| Storage architecture | `/docs/02-architecture/12-storage-architecture.md` | JOBORC-P2-12 |
| Jobs payload columns | `/docs/03-database/04-queues-jobs-attempts-schema.md` | P3-04 |
| Retention / orphan grace | `/docs/03-database/10-retention-deletion-policies.md` | P3-10 |
| Queue consumer of BlobStore | `/docs/04-backend/queue-service/README.md` | P4-QS (cite only) |
| Security | `/docs/01-engineering/10-security-standards.md` | P1-10 |
| Errors / API | `/docs/01-engineering/06-error-handling-standards.md`, `09-api-standards.md` | P1-06/09 |
| Folder structures | `/docs/01-engineering/03-folder-structures.md` | P1-03 |
| Universal rules | `/docs/12-prompts/01-universal-implementation-rules.md` | P12-01 |

---

## 4. Architecture

```mermaid
flowchart LR
  Enq[Enqueue use-case later] --> PR[PayloadRouter]
  PR -->|size ≤ inline| PG[(Postgres inline)]
  PR -->|inline < size ≤ max| BS[BlobStore.put]
  BS --> S3[(S3/MinIO)]
  PR -->|size > max| Err[Validation error]
  GC[Orphan GC worker] --> BS
  GC --> Meta[Pointer metadata / jobs rows]
```

**Forbidden:** customer multipart upload MVP; BYOK; treating Redis as blob store; inventing thresholds other than config defaults cited.

---

## 5. Ordered Prompt Blocks

### Prompt 1 — Architecture

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Architecture
Auth: Implement storage-blobstore

Cite:
- /docs/02-architecture/12-storage-architecture.md (JOBORC-P2-12)
- /docs/04-backend/storage/README.md
- /docs/04-backend/storage/api.md, events.md, tests.md
- /docs/03-database/04-queues-jobs-attempts-schema.md (payload columns)
- /docs/03-database/10-retention-deletion-policies.md
- /docs/12-prompts/01-universal-implementation-rules.md

Confirm put-then-PG, inline 32KiB default, max 256KiB default, 24h orphan grace as config defaults (not domain literals).
Map packages: BlobStore port location EXACTLY as storage README Folder Structure states.
Note: queue-service will call PayloadRouter later — do not implement EnqueueJob here.
PC-01: single payload argument remains; no customer multipart upload URL required.

Acceptance criteria:
- [x] Human said Implement storage-blobstore
- [x] Locked decisions restated with P2-12 / P4-STORAGE cites
- [x] Redis explicitly non-SoR for blobs (INV-02)
- [x] No multipart/BYOK unless docs require
- [x] Forbidden: hardcoded bucket URLs/secrets/thresholds; temporary hacks; skipping tests; controller BL
- [x] Pipeline order Architecture → … → Refactor will not be jumped
- [x] Package path missing → RFC
- [x] No code this stage
```

### Prompt 2 — Folder Structure

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Folder Structure

Create packages/folders per /docs/04-backend/storage/README.md Folder Structure:
- BlobStore port module
- infra S3/MinIO adapter package name as cited (do not invent @joborc/infra-s3 if docs use different name)
- PayloadRouter in application layer as cited
- GC worker entry wired into apps/worker composition (stub loop OK until Implementation)

No public customer BlobStore CRUD routes unless api.md marks them admin-only.
```

### Prompt 3 — Interfaces

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Interfaces

Implement BlobStore port methods EXACTLY as storage README / api companions list:
put / get / delete / deleteMany / exists / optional presign — only if listed.
PayloadRouter interface: decide(inline vs externalize) + size validation.
Config ports for PAYLOAD_INLINE_THRESHOLD_BYTES and PAYLOAD_MAX_BYTES — defaults 32768 and 262144 only as config defaults, not magic numbers inside domain services.

Idempotent put identity: content hash or job_id+generation per STO-R05 — follow docs.
```

### Prompt 4 — Entities

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Entities

Value objects: BlobRef, PayloadBytes, TenantObjectKey (opaque; server-side org/project prefix).
Do not create a second jobs aggregate here — pointer fields belong to jobs schema; storage owns blob lifecycle helpers only.
Reject domain types that embed AWS SDK classes.
```

### Prompt 5 — Repositories

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Repositories

If docs define metadata repository for orphans, implement against cited tables only.
S3 adapter is not a “repository” for job SoR — keep naming aligned with docs.
Ensure get paths enforce authz for admin APIs (operator authz + audit per STO-R13).
```

### Prompt 6 — Services

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Services
Auth: Implement storage-blobstore

Implement:
1. PayloadRouter.route(payload) → Inline | Externalized{blobRef} | Reject
2. PutExternalized: BlobStore.put then return ref for PG write by caller (queue TX)
3. HydratePayload for job get (used later by queue)
4. OrphanGC use-case: list candidates older than grace; deleteMany; emit joborc.storage.* events per events.md
5. Retention delete cooperation ordering per P3-10 — do not invent TTL days

Never place payload bytes on outbox/event payloads.

Acceptance criteria:
- [x] Thresholds from config ports only (defaults 32KiB/256KiB in schema)
- [x] Put-then-PG contract documented for pack 06 consumers
- [x] Orphan grace from docs/config (24h default)
- [x] Events omit payload bytes (SE-R02)
- [x] Tenant-scoped opaque keys; no anonymous fetch
- [x] No EnqueueJob; no Redis blob SoR
- [x] No hardcoded secrets/URLs/limits
- [x] Method gap vs README → RFC — do not invent
```

### Prompt 7 — Controllers

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Controllers

Implement ONLY admin/internal routes from /docs/04-backend/storage/api.md (orphan list/sweep, metadata get).
Zero BL. Operator authz required. No anonymous blob fetch by guessing keys.
If api.md has no public routes, expose zero HTTP — worker-only GC is fine.
```

### Prompt 8 — Tests

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Tests

Follow /docs/04-backend/storage/tests.md:
- Unit: threshold boundaries (inline edge, max+1 reject)
- Adapter: MinIO or fake BlobStore
- Orphan GC grace behavior
- Tenant key prefix isolation
- Fail closed when PG pointer missing blob (soft error + alert hook)

No skipped tests. Thresholds asserted via config injection, not hardcoded expects of magic numbers alone without config.
```

### Prompt 9 — Implementation

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Implementation

Wire MinIO for local/dev and S3 for prod via config. Credentials from env/IRSA per docs — never commit keys.
Register GC on apps/worker with configurable interval.
Provide fakes in packages/testing for queue pack.
```

### Prompt 10 — Review

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Review

Checklist: put-then-PG documented for queue integration; PC-01 unchanged (no upload URL required); P2-12 ownership matrix respected; Redis not used for blobs.
```

### Prompt 11 — Refactor

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Refactor

Ensure PayloadRouter is the single decision point (no duplicate threshold checks in future queue controller). Extract shared errors JOBORC-* for payload too large.
```

---

## 6. Acceptance / Definition of Done

- [x] `BlobStore` port + S3/MinIO adapter
- [x] `PayloadRouter` uses config thresholds (defaults 32KiB / 256KiB)
- [x] Put-then-PG contract documented for queue consumers
- [x] Orphan GC with 24h grace
- [x] Tenant-scoped opaque keys
- [x] Admin APIs (if any) authz + audit
- [x] Events without payload bytes
- [x] Tests green per storage/tests.md
- [x] No hardcoded bucket URLs/secrets
- [x] Human said `Implement storage-blobstore`

---

## 7. Review Checklist

- [x] P2-12 + P4-STORAGE + P3-04 payload + P3-10 cited
- [x] PC-01 transparency preserved
- [x] STO-R01..R13 addressed or explicitly N/A with cite
- [x] Gate line on all prompts
- [x] No queue enqueue business logic leaked into storage controllers
- [x] INV-02 Redis-not-SoR honored for blobs
- [x] Explicit hold until auth phrase

---

## 8. Traceability Matrix (storage)

| Req ID | Concern | Doc path | Stage |
|--------|---------|----------|-------|
| P2-12 | PG SoR; S3 blobs; thresholds | `/docs/02-architecture/12-storage-architecture.md` | Architecture |
| P4-STORAGE | BlobStore + PayloadRouter + GC | `/docs/04-backend/storage/README.md` | Interfaces/Services |
| STO-R11 | Put then PG; orphan grace 24h | P4 storage rules | Services |
| P3-04 | Inline XOR blob_ref columns | `/docs/03-database/04-queues-jobs-attempts-schema.md` | Entities |
| P3-10 | Retention / orphan grace | `/docs/03-database/10-retention-deletion-policies.md` | Services |
| SE-R02 | No payload bytes on events | storage `events.md` | Services |
| ST-R05 / STO-R07 | Domain on port only | P4 / P2 | Interfaces |
| P1-10 | No key leaks in URLs | `/docs/01-engineering/10-security-standards.md` | Repositories |
| PC-01 | Transparent enqueue payload | `/docs/00-product/01-product-vision.md` | Review |
| INV-02 | Redis never blob SoR | P4 INV | Architecture |

---

## 9. Failure Modes & Gap→RFC (storage)

| Failure mode | Example | Action | Forbidden |
|--------------|---------|--------|-----------|
| Hardcoded 32KiB in domain | Magic number | Config default only | Domain literal |
| PG-then-put | Reverse write order | Cite put-then-PG | “Simpler TX” |
| Redis blob cache as SoR | Store payload in Redis | INV-02 reject | Speed hack |
| Customer multipart MVP | Presigned multipart UI | Out of scope | Invent upload UX |
| Threshold change | 64KiB without doc | RFC vs P2-12 | Silent change |
| Event with payload bytes | Outbox includes body | SE-R02 | Debug convenience |
| Public anonymous get | Guessable keys | Fail STO-R13 | Open bucket |
| Enqueue in storage pack | Implement EnqueueJob here | Defer pack 06 | Scope creep |
| Hardcoded bucket URL | `s3://prod-...` in source | Env/IRSA | Commit infra ids |

**Worked RFC:** orphan grace not 24h in one doc.

```markdown
# RFC-JOBORC-20260909-orphan-grace-conflict
## Problem
P4 STO-R11 says 24h; another doc omits grace.
## Docs consulted
/docs/04-backend/storage/README.md, /docs/03-database/10-retention-deletion-policies.md, /docs/02-architecture/12-storage-architecture.md
## Options
A) 24h config default  B) Amend P3-10 to match  C) Make grace required config without default
## Recommendation
A + document in config schema; amend docs if product disagrees.
## Impact on PC-01
None — hydration still transparent.
```

---

## 10. Session Runbook (storage-blobstore)

1. Prerequisites: scaffold + migrations (payload columns exist); identity optional but queue will need keys later.
2. Say: `Implement storage-blobstore`.
3. Architecture: confirm put-then-PG, config thresholds, package paths from storage README.
4. Interfaces: BlobStore methods **only** as listed; PayloadRouter decide/validate.
5. Services: router + put externalized + hydrate + OrphanGC; no enqueue.
6. Tests: threshold edges, MinIO/fake, tenant key isolation, grace.
7. Provide testing fakes for pack 06.
8. Hand off to [`06-queue-service.md`](./06-queue-service.md).

**Dense Prompt — Services (expanded):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: storage-blobstore
Stage: Services
Auth: Implement storage-blobstore

Cite /docs/04-backend/storage/README.md, /docs/02-architecture/12-storage-architecture.md, /docs/03-database/10-retention-deletion-policies.md.

Acceptance criteria:
- [x] PayloadRouter.route → Inline | Externalized | Reject using config thresholds (defaults 32KiB/256KiB in config only)
- [x] PutExternalized: BlobStore.put before caller PG commit (document contract for queue)
- [x] HydratePayload for later job get
- [x] OrphanGC: grace from config/docs (24h default); deleteMany; events without payload bytes
- [x] No Redis blob SoR
- [x] No EnqueueJob use-case in this pack
- [x] No hardcoded bucket URLs/secrets
- [x] Retention TTL days not invented — cite P3-10 or RFC
- [x] Tests stage will cover boundaries (do not skip)
```

---

## 11. Cross-Links

| Related | Path | Why |
|---------|------|-----|
| Migrations | [`03-db-migrations.md`](./03-db-migrations.md) | Payload columns |
| Queue | [`06-queue-service.md`](./06-queue-service.md) | Primary consumer |
| Worker | [`07-worker-runtime.md`](./07-worker-runtime.md) | May hydrate on claim path via jobs |
| SDK | [`12-node-sdk.md`](./12-node-sdk.md) | PC-01 still single payload arg |
| Universal | [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) | Anti-hardcode |
| Index | [`00-index.md`](./00-index.md) | Order slot 4 |

**Storage non-negotiables (quick reference):** PayloadRouter is the only threshold decision point; put object storage **before** Postgres commit for externalized payloads; orphan GC honors documented grace; events never carry payload bytes; Redis is never a blob SoR; PC-01 callers never learn about multipart or bucket URLs. Queue pack 06 is the sole owner of `EnqueueJob` — this pack only supplies ports and adapters.

**Operator note:** local MinIO vs prod S3 must differ only by validated config (`@joborc/config` / env schema). Credentials come from env or IRSA per `/docs/04-backend/storage/` and `/docs/01-engineering/10-security-standards.md` — never commit access keys. If admin HTTP routes appear in `api.md`, they require operator authz + audit (STO-R13); otherwise keep GC worker-only inside `apps/worker`.

---

## Explicit hold

**Do not implement until human says:** `Implement storage-blobstore`
