# Phase 3 — Database Design

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — all checklists green (2026-09-09) |
| **Authorized** | 2026-09-09 |
| **Signed off** | 2026-09-09 — checklists approved with phase authorization |
| **Volume** | ~41k words (~80–85 pages @ 500 wpp) |
| **Depends on** | [`../02-architecture/`](../02-architecture/), [`../01-engineering/`](../01-engineering/) |
| **Blocks** | Phase 4 Backend Services — **ready when you Authorize Phase 4** |
| **Authority** | [`00-index.md`](./00-index.md) |

## Purpose

Complete data model for Jobinn: ER diagrams, tables, relationships, indexes, constraints, partitions, retention, multi-tenancy, audit, billing, metrics, event/outbox stores, and migration strategy.

**Documentation only** — DDL in markdown is normative specification, not checked-in runnable app code until Phase 12.

## Document Catalog

| ID | Document | Status |
|----|----------|--------|
| P3-00 | [Index](./00-index.md) | **Approved** |
| P3-01 | [Data Architecture & Tenancy](./01-data-architecture-tenancy.md) | **Approved** |
| P3-02 | [Core ER Diagrams](./02-core-er-diagrams.md) | **Approved** |
| P3-03 | [Identity & Organizations](./03-identity-organizations-schema.md) | **Approved** |
| P3-04 | [Queues, Jobs, Attempts](./04-queues-jobs-attempts-schema.md) | **Approved** |
| P3-05 | [Schedules & Workflows](./05-schedules-workflows-schema.md) | **Approved** |
| P3-06 | [Metrics & Logs](./06-metrics-logs-schema.md) | **Approved** |
| P3-07 | [Billing & Usage](./07-billing-usage-schema.md) | **Approved** |
| P3-08 | [Audit & Events](./08-audit-events-schema.md) | **Approved** |
| P3-09 | [Indexes, Constraints, Partitions](./09-indexes-constraints-partitions.md) | **Approved** |
| P3-10 | [Retention & Deletion](./10-retention-deletion-policies.md) | **Approved** |
| P3-11 | [Migration & Versioning](./11-migration-versioning-strategy.md) | **Approved** |

## Key Decisions Locked

| Area | Decision |
|------|----------|
| Tenancy | Shared Postgres + row-level `organization_id` / `project_id`; repo-enforced; RLS later |
| IDs | **UUIDv7** |
| SoR | Postgres only; Redis leases ephemeral; S3 for large payloads |
| Payloads | Inline ≤32 KiB (config); max 256 KiB |
| Jobs | `queues`, `jobs`, `job_attempts`, DLQ, idempotency keys, optimistic `version` |
| Schedules | `schedules` + `schedule_runs`; workflows stubbed (MVP writers deferred) |
| Metrics | Ops in Prometheus/Loki; **no raw logs in Postgres**; bounded timeline + usage counters |
| Billing | Plans/subscriptions/entitlements/usage_records; Stripe ids; idempotent usage |
| Audit | Append-only `audit_logs` + transactional `outbox_messages` |
| Partitions | MVP unpartitioned, **ready-to-partition**; growth = RANGE by month |
| Retention | Jobs ≥7d from `terminal_at`; outbox completed 3d; audit 90d; GDPR erasure playbook |
| Migrations | **node-pg-migrate** in single `packages/db-migrations`; expand/contract |

## Exit Criteria

- [x] Full ER coverage for MVP + enterprise stubs
- [x] Tenant isolation strategy proven in design
- [x] Retention/compliance aligned with enterprise scope
- [x] All review checklists green (223 items)

**Phase 3 is Complete / Approved.** Say **Authorize Phase 4** for Backend Services.

## Reading order

Start at [`00-index.md`](./00-index.md), then `01` → `11`.
