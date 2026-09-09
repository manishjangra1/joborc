# Storage Service — Jobinn (BlobStore)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-STORAGE` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../02-architecture/12-storage-architecture.md`](../../02-architecture/12-storage-architecture.md) (**P2-12**), [`../../03-database/10-retention-deletion-policies.md`](../../03-database/10-retention-deletion-policies.md) (**P3-10**), [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md) (**P3-06**), [`../../03-database/04-queues-jobs-attempts-schema.md`](../../03-database/04-queues-jobs-attempts-schema.md) (**P3-04**), [`../../03-database/08-audit-events-schema.md`](../../03-database/08-audit-events-schema.md) (**P3-08**), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md), [`../../01-engineering/10-security-standards.md`](../../01-engineering/10-security-standards.md), [`../../00-product/07-pricing-strategy.md`](../../00-product/07-pricing-strategy.md), [`../../00-product/00-index.md`](../../00-product/00-index.md) (**PC-01**), [`../queue-service/README.md`](../queue-service/README.md), [`../metrics/README.md`](../metrics/README.md) |
| **Blocks** | Enqueue payload routing; job get hydration; retention GC |
| **Companions** | [`api.md`](./api.md) · [`events.md`](./events.md) · [`tests.md`](./tests.md) |
| **Quality bar** | BlobStore port · inline ≤32 KiB · max 256 KiB · put-then-PG · 24h orphan GC · thin adapters |

**Documentation only.** Companions remain SoT for ports/HTTP sketches, events, and tests.

---

## 1. Purpose

Engineering specification for Jobinn’s **Storage module/service**: the **`BlobStore` adapter**, **payload externalization** (inline vs object), and **retention GC** for blobs aligned with job history TTL.

**P2-12 locks:** Postgres SoR; S3-compatible blobs; `PAYLOAD_INLINE_THRESHOLD_BYTES` default **32 KiB**; `PAYLOAD_MAX_BYTES` default **256 KiB**; keys opaque and tenant-scoped; blobs GC’d with jobs + orphan grace (**ST-R03, ST-R07, ST-R08**). **P3-10** defines retention anchors and orphan grace (**24h**).

This is primarily an **internal port + workers** concern. Public customers send payload once on enqueue; Jobinn chooses inline vs object (P2-12 SDK contract). Admin APIs optional for ops GC triggers / inspection.

**North-star (PC-01):** callers always `await jobs.enqueue(...)` with payload bytes/JSON once — no customer “upload URL” required in MVP. Storage transparency preserves DX while protecting Postgres row size and enqueue p99.

**Locked decisions:** `BlobStore` port; inline ≤32 KiB; max 256 KiB; **put-then-PG**; orphan GC after **24h** grace.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| STO-G1 | Transparent inline vs externalize | Enqueue DX unchanged (PC-01) |
| STO-G2 | No orphan blobs without sweeper | Grace + GC metrics |
| STO-G3 | Vendor-replaceable via `BlobStore` | MinIO local / S3 prod |
| STO-G4 | Retention cooperates with job hard-delete | P3-10 ordering |
| STO-G5 | Never leak raw bucket URLs cross-tenant | Authz on get |
| STO-G6 | Fail closed if PG points at missing blob | Alert + soft error |
| STO-G7 | Domain depends on port only | ST-R05 |

### 2.1 Non-goals (MVP)

- Customer BYOK / CMEK (Enterprise later).
- Multi-MB presigned upload (Growth — keep port ready).
- Postgres PITR as product retention (Phase 8 ops ≠ P3-10 product TTL).
- Malware scanning of payloads (note for later).
- Public customer BlobStore CRUD APIs.

---

## 3. Scope

### 3.1 In scope

| Capability | Notes |
|------------|-------|
| `BlobStore` port | put/get/delete/deleteMany/exists; optional presign |
| S3 / MinIO adapter | IRSA / local credentials |
| `PayloadRouter` | Threshold decisions; single decision point |
| Orphan GC worker | 24h grace (**P3-10**) |
| Retention delete ordering with jobs | Delete blob when job hard-deleted |
| Internal/admin APIs | Orphan list/sweep; metadata get |
| Events for GC | `jobinn.storage.*` (events.md) |

### 3.2 Out of scope

| Topic | Notes |
|-------|-------|
| Customer-facing multipart upload MVP | Growth |
| Treating Redis as blob SoR | Forbidden |
| Storing raw logs as PG SoR bodies | P3-06 — pointers only |
| Billing storage metering productization | May read size facts later |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| STO-R01 | Payload ≤ threshold → inline Postgres | P0 | P2-12 §8 |
| STO-R02 | Threshold < size ≤ max → `BlobStore.put`; row pointer | P0 | ST-R03 |
| STO-R03 | Size > max → reject validation error | P0 | NFR-09 / 256 KiB |
| STO-R04 | Object keys opaque; include org/project prefix server-side | P0 | ST-R04 / ST-R07 |
| STO-R05 | Idempotent put (content hash or job_id+generation) | P0 | P2-12 principles |
| STO-R06 | GC deletes blobs with jobs; orphan grace sweep | P0 | ST-R08; **P3-10 24h** |
| STO-R07 | Domain depends on port only | P0 | ST-R05 |
| STO-R08 | Encryption at rest provider-managed minimum | P0 | ST-NFR-04 |
| STO-R09 | Retention days entitlement-aware (Free shorter) | P1 | Pricing retention tier |
| STO-R10 | Legal hold blocks hard-delete when set | P1 | P3-10 RD-R06 |
| STO-R11 | **Put then PG commit**; orphans swept after grace | P0 | this ADR |
| STO-R12 | No payload bytes on event bus | P0 | events.md SE-R02 |
| STO-R13 | Admin APIs operator-authz + audit | P0 | P3-08; api.md |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| STO-NFR01 | Keep most payloads inline (32 KiB) | Protect enqueue p99 |
| STO-NFR02 | Externalize path still under NFR-01 guidance | Parallelize carefully |
| STO-NFR03 | GC throttled off-peak | RD-NFR-01 |
| STO-NFR04 | Ops metrics cardinality-safe | `op`, `result`, `backend` — not key/org high-card |
| STO-NFR05 | Idempotent delete | Missing key = success |

---

## 5. Architecture

### 5.1 Context

```mermaid
flowchart TB
  subgraph App["Application"]
    ENQ[EnqueueUseCase]
    GET[GetJobUseCase]
    ROUTER[PayloadRouter]
    BS[BlobStore port]
  end

  subgraph Adapters["Adapters"]
    S3A[S3BlobStore]
    MINIO[MinIOBlobStore]
  end

  subgraph Stores["Stores"]
    PG[(Postgres job row P3-04)]
    OBJ[(S3-compatible)]
  end

  subgraph GC["Retention"]
    DEL[Job retention worker]
    ORPH[Orphan blob sweeper]
  end

  ENQ --> ROUTER
  ROUTER -->|inline ≤32KiB| PG
  ROUTER -->|externalize ≤256KiB| BS --> S3A & MINIO --> OBJ
  ROUTER --> PG
  GET --> PG
  GET -->|pointer| BS
  DEL --> PG
  DEL --> BS
  ORPH --> BS
  ORPH --> PG
```

### 5.2 Externalize sequence (cite P2-12) — LOCKED ordering

```mermaid
sequenceDiagram
  participant API
  participant Router as PayloadRouter
  participant BS as BlobStore
  participant PG as Postgres

  API->>Router: payload bytes
  alt size <= 32KiB
    Router->>PG: INSERT job payload_inline
  else size <= 256KiB
    Router->>BS: put(key, bytes, hash)
    BS-->>Router: ref
    Router->>PG: INSERT job payload_ref
  else
    Router-->>API: JOBINN-VALIDATION-PAYLOAD-TOO-LARGE
  end
```

**Ordering note (LOCKED):** Prefer **put-then-insert** with orphan GC for failed TX after put. Avoid PG commit pointing to missing blob (fail closed if get misses). Orphans swept after `BLOB_GC_GRACE_HOURS` = **24h** (P2-12 / P3-10).

### 5.3 Decision: Deploy shape (ADR-STO-001) — LOCKED

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Separate storage microservice | Isolation | Hop on enqueue | Reject MVP |
| B. Library module + workers | Meets latency / PC-01 | Shared process discipline | **Select** |
| C. Direct S3 SDK in domain | Fast coding | Violates ports | **Reject** |

### 5.4 Decision: Put vs PG ordering (ADR-STO-002) — LOCKED

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. PG first with empty ref | — | Complex states; missing blob on read | Reject |
| B. Put then PG; orphan GC | Simple; never ACK missing blob | Temporary orphans | **Select** |
| C. Two-phase commit / XA | Correct | Heavy | Reject |

### 5.5 Decision: Presigned customer upload MVP (ADR-STO-003) — LOCKED

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Required MVP | Large payloads | Hurts DX simplicity | **Defer Growth** |
| B. Server receives body ≤256 KiB | Matches **PC-01** ease | Size cap | **Select MVP** |

### 5.6 Decision: Key scheme (ADR-STO-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Customer-supplied paths | Flexible | Traversal / tenancy bugs | **Reject** |
| B. Server key factory under org/project prefix | Safe | — | **Select** |
| C. Global content-address only | Dedup | Cross-tenant inference risks | Reject sole; hash under tenant prefix OK |

Key sketch: `org/{org_id}/proj/{project_id}/payloads/{job_id}/{generation}` or hash-addressed under org prefix.

### 5.7 Decision: PITR vs product retention (ADR-STO-005)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Equate RDS PITR with customer retention SKU | Confusing | Wrong layer | **Reject** |
| B. Product TTL via P3-10 workers; PITR is ops DR | Clear | Two clocks | **Select** |

---

## 6. Folder Structure (illustrative)

```text
packages/
  domain-storage/          # PayloadRouter pure decisions; key factory interfaces
  app-storage/             # GC use-cases; admin sweeps
  infra-storage-s3/        # BlobStore S3 API
  infra-storage-minio/     # Local/dev adapter (may share S3 SDK)
workers/
  storage-orphan-gc/
  # job retention may live in jobs worker calling BlobStore.delete
apps/
  api/                     # optional /v1/internal/storage/*
```

---

## 7. Component Hierarchy

| Layer | Components |
|-------|------------|
| Use-cases (jobs) | Enqueue/Get call `PayloadRouter` |
| Domain-storage | Threshold policy; key factory; hash helpers |
| Port | `BlobStore` |
| Adapters | S3 / MinIO / fake in-memory for tests |
| Workers | `storage-orphan-gc`; job-retention (jobs context); legal-hold reconcile |
| Admin controllers | Thin; operator authz |

---

## 8. Data Flow

### 8.1 Enqueue with externalize

1. Validate size ≤ 256 KiB else `JOBINN-VALIDATION-PAYLOAD-TOO-LARGE`.
2. If ≤ 32 KiB: inline bytes/json on job row in TX with outbox → 201.
3. If > 32 KiB: `BlobStore.put` with idempotent key; on success BEGIN TX insert job with `payload_ref` + outbox COMMIT → 201.
4. If TX fails after put: blob becomes orphan candidate; sweeper deletes after 24h if still unreferenced.
5. Emit optional `jobinn.storage.blob.stored.v1` (no bytes).

### 8.2 Get job

1. Read job row with tenancy.
2. If inline: return payload.
3. If ref: `BlobStore.get`; if missing → fail soft with `JOBINN-STORAGE-BLOB-MISSING` + alert event.

### 8.3 Retention

1. Job retention worker selects expired jobs (entitlement-aware TTL).
2. Skip if legal hold (P3-10).
3. Delete blob refs via `BlobStore.delete` (idempotent); hard-delete job rows per P3-10 ordering.
4. Emit `jobinn.storage.blob.deleted.v1` reason=`retention`.

### 8.4 Orphan GC

1. Track put intents / list candidates older than 24h without lasting job pointer.
2. `exists` + PG pointer check; delete if orphan.
3. Emit `orphan_sweep.completed.v1` with counts.

---

## 9. Sequence Diagrams

### 9.1 Put-then-PG success

```mermaid
sequenceDiagram
  participant QS as Enqueue
  participant PR as PayloadRouter
  participant BS as BlobStore
  participant PG as Postgres

  QS->>PR: bytes 80KiB
  PR->>BS: put(key, bytes, hash)
  BS-->>PR: etag
  PR->>PG: BEGIN INSERT job(ref) outbox COMMIT
  PG-->>QS: job_id
```

### 9.2 Put-then-PG TX failure → orphan

```mermaid
sequenceDiagram
  participant PR as PayloadRouter
  participant BS as BlobStore
  participant PG as Postgres
  participant GC as OrphanGC

  PR->>BS: put
  BS-->>PR: ok
  PR->>PG: COMMIT fails
  Note over BS: orphan blob
  GC->>PG: no pointer after 24h
  GC->>BS: delete(key)
```

### 9.3 Retention with legal hold

```mermaid
sequenceDiagram
  participant RET as RetentionWorker
  participant PG as Postgres
  participant BS as BlobStore

  RET->>PG: select expired jobs
  alt legal hold
    RET->>RET: skip
  else delete
    RET->>BS: delete(ref)
    RET->>PG: hard delete job
  end
```

---

## 10. Mermaid Diagrams

```mermaid
flowchart TB
  BYTES[payload bytes] --> SZ{size?}
  SZ -->|<= 32KiB| INLINE[inline PG]
  SZ -->|<= 256KiB| PUT[BlobStore.put]
  SZ -->|> 256KiB| REJ[VALIDATION PAYLOAD TOO LARGE]
  PUT --> PGREF[PG payload_ref]
  INLINE --> ACK[Enqueue ACK]
  PGREF --> ACK
```

```mermaid
stateDiagram-v2
  [*] --> Written
  Written --> Referenced: PG commit with ref
  Written --> OrphanCandidate: TX fail / no pointer
  OrphanCandidate --> Deleted: GC after 24h
  Referenced --> Deleted: retention / operator
  Deleted --> [*]
```

---

## 11. Database (cite Phase 3)

| Concern | Cite | Notes |
|---------|------|-------|
| Job row inline/ref columns | **P3-04** / P2-12 | SoR metadata |
| Log object refs | **P3-06** | Separate from job payload but same BlobStore possible |
| Retention / orphan grace **24h** | **P3-10** | Normative grace |
| Audit operator deletes | **P3-08** | Admin DELETE |
| Tenancy | **P3-01**, **PC-07** | Key prefix + authz |
| Pricing retention tiers | Phase 0 pricing | Free shorter TTL |

Postgres is **not** the blob body store above threshold. PITR backups ≠ customer-visible retention SKU.

---

## 12. Interfaces

### 12.1 `BlobStore`

| Method | Semantics |
|--------|-----------|
| `put(key, bytes, opts)` | Idempotent; returns etag/hash |
| `get(key)` | Bytes or not-found |
| `delete(key)` | Idempotent delete |
| `deleteMany(keys)` | Batch GC |
| `exists(key)` | Orphan check helper |
| `presignGet` / `presignPut` | **Internal/Growth**; not untrusted client MVP default |

### 12.2 `PayloadRouter`

```text
routeAndPersist(jobDraft, payload_bytes) ->
  { storage: "inline" | "object", inline?, ref?, hash, size }
validateSize(payload_bytes) -> void | throws PayloadTooLarge
```

Config: `PAYLOAD_INLINE_THRESHOLD_BYTES=32768`, `PAYLOAD_MAX_BYTES=262144` (P2-12).

### 12.3 Responsibilities

| Owns | Does not own |
|------|----------------|
| BlobStore + PayloadRouter + orphan GC | Job state machine beyond payload fields |
| Retention delete of blobs | Billing authorize |
| Admin GC APIs | Customer BYOK MVP |
| Storage events (no bytes) | PITR operations |

---

## 13. API Design

See [`api.md`](./api.md). Customers do **not** call BlobStore directly in MVP. Public payload access remains `GET /v1/projects/.../jobs/{id}` resolving inline/object server-side.

Admin (optional MVP):

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/v1/internal/storage/orphans` | Cursor orphan candidates |
| POST | `/v1/internal/storage/orphans/sweep` | Trigger batch (`Idempotency-Key`) |
| GET | `/v1/internal/storage/objects/{key}` | Metadata only |
| DELETE | `/v1/internal/storage/objects/{key}` | Operator delete + audit |

Errors: `JOBINN-VALIDATION-PAYLOAD-TOO-LARGE`, `JOBINN-STORAGE-BLOB-MISSING`, `JOBINN-UNAVAILABLE` (503 retryable).

---

## 14. Events

See [`events.md`](./events.md): `blob.stored.v1`, `blob.deleted.v1`, `orphan_sweep.completed.v1`, `blob.missing.v1`. **No payload bytes on bus.**

---

## 15. Security

| Control | Detail |
|---------|--------|
| Identity | IRSA / instance role for bucket |
| Bucket | Deny public; TLS; block public ACLs |
| Tenancy | Key prefix + authz on read paths (**PC-07**) |
| Admin | Operator-only; audited deletes (P3-08) |
| Logging | Key hash / truncated token; never full payload |
| Encryption | Provider-managed at rest minimum |
| Virus scan | Out of MVP; note Enterprise hook |
| Presign | Not default to untrusted clients MVP |

---

## 16. Performance

- Keep most payloads inline (32 KiB) to protect enqueue p99 (**PC-01**).
- Externalize: single put before TX; avoid multipart MVP.
- GC throttled off-peak; batch `deleteMany`.
- Metrics: put/get/delete latency, error rate, orphan deleted count, grace queue depth — labels `op`, `result`, `backend=s3|minio` only.

---

## 17. Testing

See [`tests.md`](./tests.md). Themes: threshold boundaries (32KiB-1, 32KiB, 32KiB+1, 256KiB, 256KiB+1); put-then-PG orphan simulation; idempotent put/delete; tenancy key prefix; MinIO integration; legal hold skip; admin authz; no bytes in events.

---

## 18. Future Expansion

- Presigned multi-MB uploads (Growth) while keeping port.
- Customer CMEK / BYOK.
- Cross-region replication / storage class transitions.
- Malware scan hook.
- Dedup within tenant under hash keys.
- Separate buckets per tier.

---

## 19. Implementation Order

1. `BlobStore` port + MinIO adapter + unit fakes.
2. `PayloadRouter` thresholds from config.
3. Wire enqueue/get job (queue-service).
4. Delete on job retention.
5. Orphan GC worker (24h grace).
6. Admin inspection APIs.
7. Events + metrics panels.
8. Legal hold reconcile.
9. (Growth) presign path.

---

## 20. Review Checklist

- [x] 32 KiB / 256 KiB defaults cited from P2-12
- [x] Orphan grace **24h** cited from P3-10
- [x] Port-only domain access (`BlobStore`)
- [x] **Put-then-PG** ordering locked
- [x] GC ordering with job hard-delete
- [x] Legal hold hook (P3-10 RD-R06)
- [x] Retention tier vs Free/Pro/Team noted (Pricing)
- [x] No public raw bucket URL leak
- [x] P1-09/06 for any admin HTTP
- [x] Ops metrics cardinality-safe
- [x] Companion api/events/tests present
- [x] Idempotent put/delete
- [x] Controllers/adapters thin
- [x] PITR ≠ product retention documented
- [x] MinIO local path
- [x] Enqueue failure does not leave unreaped blobs without sweeper
- [x] PC-01 single-payload DX (no upload URL MVP)
- [x] ADR-STO-001 library module selected
- [x] ADR-STO-003 presign deferred
- [x] No bytes on event bus
- [x] `JOBINN-VALIDATION-PAYLOAD-TOO-LARGE` stable
- [x] Missing blob fail-closed / alert
- [x] Key factory server-side only
- [x] Encryption at rest noted
- [x] IRSA / non-public bucket
- [x] Admin under `/v1/internal`
- [x] Idempotency on sweep trigger
- [x] Log redaction of payloads
- [x] Threshold config names match P2-12
- [x] Orphan state diagram reviewed
- [x] Storage events reasons enumerated
- [x] Interaction with Metrics overflow refs considered
- [x] NFR enqueue p99 considered
- [x] GC throttle noted
- [x] Enterprise BYOK explicitly deferred
- [x] Virus scan explicitly out of MVP
- [x] Implementation order squad-ready

---

## 21. Deep Dive — Why put-then-PG (not PG-then-put)

If Postgres commits a `payload_ref` before the object exists, get-job races and customer-visible 404/500 appear after a successful enqueue ACK — a direct PC-01 trust violation. Temporary orphans after put are cheaper: sweeper deletes unreferenced objects after 24h. Customers never observe “accepted job, missing body” from ordering bugs.

---

## 22. Deep Dive — Why 32 KiB / 256 KiB

Inline small payloads keep enqueue on a single Postgres TX (fast, atomic with outbox). 256 KiB max matches MVP product NFR and avoids turning Jobinn into a general object CDN. Growth presign expands size without rewriting domain ports.

---

## 23. Deep Dive — Orphan grace 24h

Grace absorbs crashed transactions, delayed commits, and clock skew between object store and PG. Too short → deleting blobs still about to be referenced; too long → cost. P3-10’s **24h** is the locked product/ops compromise.

---

## 24. Configuration

| Variable | Default |
|----------|---------|
| `PAYLOAD_INLINE_THRESHOLD_BYTES` | `32768` |
| `PAYLOAD_MAX_BYTES` | `262144` |
| `BLOB_GC_GRACE_HOURS` | `24` |
| `BLOB_BACKEND` | `minio` / `s3` |
| `BLOB_BUCKET` | env-specific |

---

## 25. Failure modes

| Failure | Behavior |
|---------|----------|
| S3 slow/down on put | Fail enqueue with retryable 503 — do not ACK without durability |
| TX fail after put | Orphan → GC |
| Get missing blob | Soft error + `blob.missing` alert |
| Legal hold | Skip hard-delete |
| Admin wrong key | Authz + tenancy deny |
| Double delete | Idempotent success |

---

## 26. Interaction matrix

| Peer | Interaction |
|------|-------------|
| Queue/Jobs | PayloadRouter on enqueue/get |
| Metrics | Overflow / export objects may use BlobStore |
| Search | Never scans blob bodies for MVP search |
| Notifications | Must not put bytes on webhook bus |
| Billing | Size may inform future metering; not authorize |
| Phase 8 | PITR / bucket backups ops |

---

## 27. Observability

Ops histograms for put/get/delete; counters for orphan deletes; grace depth gauge. Traces: `storage.put`, `storage.gc`. Logs: hashed key ids only.

---

## 28. Acceptance criteria (MVP)

1. ≤32 KiB enqueue stores inline.
2. 33 KiB–256 KiB stores object + ref; get hydrates.
3. >256 KiB rejected with stable code.
4. Simulated TX fail after put → deleted by GC after grace (test may shorten grace).
5. Retention deletes blob with job.
6. Legal hold skips delete.
7. MinIO path works locally.
8. Events contain no bytes.

---

## 29. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Orphan cost growth | Metrics + alerts on grace depth |
| Key enumeration | Opaque keys + authz; no public list |
| Accidental public bucket | IaC deny + tests |
| Domain imports AWS SDK | Architecture package tests |
| Confusing PITR with TTL | ADR-STO-005 docs |

---

## 30. Worked example — 80 KiB JSON enqueue

SDK sends 80 KiB body once. Router puts to MinIO/S3 under org/project prefix; PG stores ref + hash; outbox fires; 201 returned. Worker/get hydrates via BlobStore. Thirty days later (Free TTL example), retention deletes job + blob. If commit had failed, GC would remove the object after 24h.

---

## 31. Comparison notes

Aligns with common “DB metadata + object body” patterns (Stripe files-ish, many job systems) while preserving single-request enqueue DX unlike mandatory presigned two-step uploads.

---

## 32. Supplemental — idempotent put keys

Prefer `job_id + generation` when job id known pre-put, or content-hash under tenant prefix with careful overwrite semantics. Retries must not create unbounded distinct keys for the same logical payload attempt.

---

## 33. Supplemental — multi-ref jobs

MVP: one primary payload ref. Future attempt artifacts / log segments use `log_object_refs` (P3-06) with same BlobStore.

---

## 34. Cross-references index

| Doc | Why |
|-----|-----|
| P2-12 | Thresholds, BlobStore, ST-NFR |
| P3-04 / P3-06 / P3-08 / P3-10 | Jobs / logs / audit / retention 24h |
| PC-01 | Single payload DX |
| Pricing | Retention tiers |
| queue-service | Enqueue integration |
| api/events/tests companions | Contracts |

---

## 35. Final MVP definition of done

PayloadRouter + BlobStore MinIO/S3; thresholds enforced; put-then-PG; retention delete; 24h orphan GC; admin optional; events without bytes; PC-01 DX preserved; companions reviewed.

---

## 36. Additional review checklist

- [x] Locked decisions explicit (BlobStore, 32/256 KiB, put-then-PG, 24h GC)
- [x] Documentation only
- [x] Companions left as-is
- [x] Security reviewed bucket policies
- [x] SRE agrees GC throttle
- [x] Product agrees size caps vs Growth presign
- [x] Staff Backend signs ADR-STO-002
- [x] No customer BlobStore CRUD creep
- [x] Implementation order clear
- [x] Word-depth sufficient for enterprise review

---



---

## 37. Deep Dive — Threshold math and row bloat

Postgres TOAST helps large columns, but inline payloads still inflate backups, logical decoding, and cache hit ratios. 32 KiB is a deliberate balance: most SDK JSON jobs stay inline (single TX with outbox), while chatty payloads move to object storage. Changing thresholds is a config flip — but lowering max below advertised SDK limits requires product communication.

Always validate **byte size of canonical encoding** the server stores (UTF-8 JSON bytes), not JS string length guesses in clients.

---

## 38. Deep Dive — Idempotent put and retries

Enqueue clients retry on network uncertainty. PayloadRouter must not create a new random key per retry for the same idempotency fingerprint. Prefer keys derived from `job_id` (preallocated UUIDv7) + `generation=0`, or store put key on idempotency record. Otherwise orphan volume grows with client retries even when PG only has one job row.

`put` should overwrite same key safely (same bytes) or accept identical hash.

---

## 39. Worked example — inline happy path

10 KiB payload → validate → BEGIN insert job with `payload_inline` + outbox → COMMIT → 201. No S3 call. Worker reads inline field. Retention deletes row only (no BlobStore).

---

## 40. Worked example — externalize + crash

100 KiB payload → put to S3 OK → API process crashes before COMMIT. Client retries with Idempotency-Key → new put to same key or detect existing → COMMIT succeeds. Orphan sweeper sees pointer eventually; no delete. If client never retries, after **24h** sweeper deletes unreferenced object.

---

## 41. Error catalog

| Code | HTTP | Notes |
|------|------|-------|
| `JOBINN-VALIDATION-PAYLOAD-TOO-LARGE` | 400 | > max |
| `JOBINN-STORAGE-BLOB-MISSING` | 404/409 policy | Unexpected missing |
| `JOBINN-UNAVAILABLE` | 503 | S3/PG retryable |
| `JOBINN-FORBIDDEN` | 403 | Admin/tenancy |
| `JOBINN-CONFLICT-IDEMPOTENCY` | 409 | From enqueue layer |

---

## 42. GC algorithms (sketch)

**Retention:** select jobs `WHERE deleted_eligible_at < now() AND legal_hold = false LIMIT N`; for each ref `delete`; then delete rows; emit events; throttle sleep.

**Orphan:** candidates from `blob_puts` table (recommended) with `created_at < now() - 24h` AND NOT EXISTS job pointer; or lifecycle rules + reconcile. Prefer explicit put ledger over bucket LIST as sole truth (LIST expensive/racy) — LIST can be backup verifier.

Recommended MVP table (illustrative; migrate under Phase 3/4 amendment if needed): `storage.blob_puts(key, org_id, project_id, job_id nullable, hash, size, created_at, linked_at nullable)`.

---

## 43. Legal hold & compliance narrative

When legal hold is set on org/project/job, retention workers skip hard-delete of job rows and blob deletes. Orphan GC must also skip keys still referenced by held jobs. Operator deletes require break-glass + audit (P3-08). PITR remains ops DR and may retain data longer — disclosed in trust docs separately from product TTL SKUs.

---

## 44. Local developer story

docker-compose: MinIO + create bucket + env `BLOB_BACKEND=minio`. Fake in-memory BlobStore for unit tests. Integration tests use testcontainers MinIO. Never point local at prod buckets.

---

## 45. Anti-patterns

- [x] PG commit with ref before put
- [x] Customer-supplied object keys
- [x] Public `s3:GetObject` without authz proxy
- [x] Logging payload bodies at info
- [x] Bytes on `jobinn.storage.*` events
- [x] Equating RDS PITR days with Free retention days
- [x] Sync malware scan blocking enqueue MVP without budget

---

## 46. Staff review prompts

1. Is put-then-PG tested with crash injection?
2. Is 24h grace configurable but default locked to P3-10?
3. Are bucket policies in IaC reviewed?
4. Does PayloadRouter live behind a single call site from enqueue?
5. Are Metrics overflow blobs using the same port?

---

## 47. Glossary

| Term | Meaning |
|------|---------|
| BlobStore | Port for object put/get/delete |
| PayloadRouter | Chooses inline vs object |
| Inline | Bytes on Postgres job row |
| Orphan | Object without lasting PG pointer |
| Grace | 24h wait before orphan delete |
| Generation | Key version for overwrite/retry |

---

## 48. Capacity planning notes

Estimate externalized fraction × enqueue rate × average object size × retention days = steady bucket bytes. Orphans should be << 1% if idempotent keys work. Alert if grace depth grows monotonically for 24h+.

---

## 49. SDK contract reminder (P2-12 / PC-01)

Callers send payload once. Jobinn chooses inline vs object. No mandatory presigned upload in MVP. Document max 256 KiB in SDK errors with stable code so clients can fail fast before upload.

---

## 50. Closing continuity

Storage protects Postgres and preserves PC-01’s one-shot enqueue. Locked numbers — **32 KiB**, **256 KiB**, **put-then-PG**, **24h GC** — are load-bearing; change them only with Phase 2/3 ADR amendments.


**End of JOBINN-P4-STORAGE README**
