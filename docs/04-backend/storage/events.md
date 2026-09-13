# Storage Service — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-STORAGE-EVENTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md), [`../../03-database/08-audit-events-schema.md`](../../03-database/08-audit-events-schema.md), [`../../03-database/10-retention-deletion-policies.md`](../../03-database/10-retention-deletion-policies.md) |

---

## 1. Purpose

Outbox/integration events for blob lifecycle and GC visibility. Payload bodies are **not** placed on the bus.

---

## 2. Goals

Observable GC; audit operator deletes; consumers (metrics/ops) without coupling to S3.

---

## 3. Scope

`joborc.storage.*` events. Job deleted events may originate from jobs context; storage emits blob-specific follow-ups.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| SE-R01 | Naming `joborc.storage.<entity>.<event>.vN` |
| SE-R02 | No payload bytes in event data |
| SE-R03 | Operator deletes audited (P3-08) |

---

## 5. Architecture

```mermaid
sequenceDiagram
  participant RET as RetentionWorker
  participant BS as BlobStore
  participant OB as Outbox
  RET->>BS: delete(ref)
  RET->>OB: storage.blob.deleted.v1
```

---

## 6. Catalog

| event_type | When | Payload fields |
|------------|------|----------------|
| `joborc.storage.blob.stored.v1` | Externalized put committed with job | `organization_id`, `job_id`, `blob_key_id`, `size`, `hash` |
| `joborc.storage.blob.deleted.v1` | GC or retention delete | `blob_key_id`, `reason=retention\|orphan\|operator` |
| `joborc.storage.orphan_sweep.completed.v1` | Sweep batch done | `deleted_count`, `batch_id` |
| `joborc.storage.blob.missing.v1` | Get expected blob missing | `job_id`, `blob_key_id` | Alerting |

`blob_key_id` is opaque id — not necessarily raw S3 key string if that embeds tenants (may store key id mapping).

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| Emit blob.stored | Silent | Helps orphan reconciler & audit trail |
| Omit body | Include body | Size + PII risk |

---

## 8. Review Checklist

- [x] No bytes on bus
- [x] GC reasons enumerated
- [x] Audit companion for operator delete
- [x] Naming conventions
- [x] Missing-blob alert path
- [x] Aligns P3-10 retention worker

---

**End of JOBORC-P4-STORAGE-EVENTS**
