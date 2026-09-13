# Storage Service — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-STORAGE-TESTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`api.md`](./api.md), [`../../01-engineering/11-testing-standards.md`](../../01-engineering/11-testing-standards.md), [`../../02-architecture/12-storage-architecture.md`](../../02-architecture/12-storage-architecture.md) |

---

## 1. Purpose

Tests for PayloadRouter thresholds, BlobStore adapter (MinIO), orphan GC, tenancy key prefixes, and enqueue integration.

---

## 2. Goals

Correct inline/object split; max size reject; idempotent put/delete; orphan reaped after grace; no cross-tenant get.

---

## 3. Scope

Unit + MinIO integration + contract for admin APIs. Chaos Phase 10.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| STT-R01 | ≤32 KiB inline; &gt;32 KiB object; &gt;256 KiB reject |
| STT-R02 | Put then failed PG → orphan swept |
| STT-R03 | Delete idempotent |
| STT-R04 | Cross-tenant key access denied |

---

## 5. Architecture

```mermaid
flowchart TB
  U[Router unit] --> PR[PayloadRouter]
  I[Integration] --> MINIO[(MinIO testcontainer)]
  I --> PG[(Postgres)]
```

---

## 6. Cases

| Layer | Case | Expect |
|-------|------|--------|
| Unit | 1 KiB | inline |
| Unit | 40 KiB | object path |
| Unit | 300 KiB | validation error |
| Integration | put+get roundtrip MinIO | equal bytes |
| Integration | put idempotent same key/hash | one object |
| Integration | orphan after put without job | deleted after grace (clock injected) |
| Integration | retention deletes job+blob | both gone |
| Integration | legal hold skips delete | blob remains |
| Contract | admin sweep idempotency | |
| Security | org A key with org B auth | deny |

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| MinIO in CI | Mock only | Catches SDK quirks |
| Inject clock for grace | Real 24h wait | Deterministic |

---

## 8. Review Checklist

- [x] Threshold matrix covered
- [x] MinIO integration in CI optional but documented
- [x] Orphan GC with fake clock
- [x] Legal hold case
- [x] Tenancy deny
- [x] Idempotent delete
- [x] No payload bytes in log assertions at info
- [x] Aligns P2-12 / P3-10

---

**End of JOBORC-P4-STORAGE-TESTS**
