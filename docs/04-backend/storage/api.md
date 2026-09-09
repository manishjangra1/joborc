# Storage Service — API (Internal Ports + Admin)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-STORAGE-API` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../../02-architecture/12-storage-architecture.md`](../../02-architecture/12-storage-architecture.md), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md) |

---

## 1. Purpose

Normative **in-process `BlobStore` / `PayloadRouter` ports** and optional **admin HTTP APIs** for GC inspection/triggers. Customers do not call BlobStore directly in MVP.

---

## 2. Goals

Stable internal interfaces for enqueue/worker; safe operator APIs; Problem+JSON on HTTP.

---

## 3. Scope

Internal ports (primary); admin `/v1/internal/storage/*` or ops-only routes. Out of scope: public presigned upload MVP.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| STA-R01 | PayloadRouter used by enqueue — single decision point |
| STA-R02 | Admin APIs authenticated as operator / platform admin |
| STA-R03 | No unscoped list of all objects without tenant filter |
| STA-R04 | Errors mapped to `JOBINN-*` |

---

## 5. Architecture

```mermaid
flowchart LR
  ENQ[Enqueue] --> PR[PayloadRouter]
  PR --> BS[BlobStore]
  ADM[Admin HTTP] --> GC[GcUseCases]
  GC --> BS
```

---

## 6. In-process ports

### `PayloadRouter`

```text
routeAndPersist(jobDraft, payload_bytes) ->
  { storage: "inline" | "object", inline?, ref?, hash, size }
validateSize(payload_bytes) -> void | throws PayloadTooLarge
```

Config: `PAYLOAD_INLINE_THRESHOLD_BYTES=32768`, `PAYLOAD_MAX_BYTES=262144` (P2-12).

### `BlobStore`

See README method table: `put`, `get`, `delete`, `deleteMany`, `exists`, optional `presign*`.

### Errors (domain → HTTP if surfaced)

| Condition | Code | HTTP |
|-----------|------|------|
| Payload &gt; max | `JOBINN-VALIDATION-PAYLOAD-TOO-LARGE` | 400 |
| Blob missing on get job | `JOBINN-STORAGE-BLOB-MISSING` | 404/500 | Prefer **fail job read soft** with 404 object + alert |
| Backend unavailable | `JOBINN-UNAVAILABLE` | 503 retryable |

---

## 7. Admin HTTP (optional MVP)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/v1/internal/storage/orphans` | Cursor list orphan candidates |
| POST | `/v1/internal/storage/orphans/sweep` | Trigger sweep batch (`Idempotency-Key`) |
| GET | `/v1/internal/storage/objects/{key}` | Metadata only (authz) |
| DELETE | `/v1/internal/storage/objects/{key}` | Operator delete with audit |

Public job payload access remains `GET /v1/projects/.../jobs/{id}` resolving inline/object server-side (P2-12).

---

## 8. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| Admin under `/v1/internal` | Mix into public | Reduce accidental exposure |
| Metadata-only admin get | Stream bytes to ops freely | Safer |

---

## 9. Review Checklist

- [x] Thresholds match P2-12 defaults
- [x] Ports documented for queue/worker owners
- [x] Admin authz + audit
- [x] Problem+JSON
- [x] Idempotency on sweep trigger
- [x] No customer BlobStore CRUD
- [x] Thin controllers

---

**End of JOBINN-P4-STORAGE-API**
