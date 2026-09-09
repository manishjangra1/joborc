# Phase 3 — Database Design

| Field | Value |
|-------|-------|
| **Status** | **Not started** — gated on Phase 2 |
| **Depends on** | [`../02-architecture/`](../02-architecture/) |
| **Blocks** | Phase 4 Backend Services |

## Purpose

Define the complete data model: ER diagrams, tables, relationships, indexes, constraints, partitions, retention, multi-tenancy, audit, billing, metrics, and event stores.

## Planned Documents

| ID | Document |
|----|----------|
| P3-01 | Data Architecture & Tenancy Model |
| P3-02 | Core ER Diagrams |
| P3-03 | Identity & Organizations Schema |
| P3-04 | Queues, Jobs, Attempts Schema |
| P3-05 | Schedules & Workflows Schema |
| P3-06 | Metrics & Logs Schema |
| P3-07 | Billing & Usage Schema |
| P3-08 | Audit & Events Schema |
| P3-09 | Indexes, Constraints, Partitions |
| P3-10 | Retention & Deletion Policies |
| P3-11 | Migration & Versioning Strategy |

## Exit Criteria

- [ ] Full ER coverage for MVP + enterprise stubs
- [ ] Tenant isolation strategy proven in design
- [ ] Retention/compliance policies aligned with `00-product/11-enterprise-scope.md`
