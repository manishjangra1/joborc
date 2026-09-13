# Jobinn — System Architecture & Engineering Guide

The complete and comprehensive architecture guide, sequence flows, C4 diagrams, and component dependency graphs have been compiled into:

👉 **[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)**

---

### Quick Reference

- **[C4 Context & Container Model](./docs/ARCHITECTURE.md#2-c4-context--container-model)**
- **[Monorepo Package & Dependency Hierarchy](./docs/ARCHITECTURE.md#3-monorepo-package--dependency-hierarchy)**
- **[Complete Component & Dependency Graph](./docs/ARCHITECTURE.md#4-complete-component--dependency-graph)**
- **[End-to-End Lifecycle Sequence Flows](./docs/ARCHITECTURE.md#5-end-to-end-lifecycle--sequence-flows)**
  - Enqueue & Payload Routing
  - Worker Polling & Atomic Leases
  - Heartbeat & Crash Recovery
  - Server-Side Retries & DLQ Redrive
  - Cron Scheduling & Delayed Promotion
  - Transactional Outbox & Webhooks
- **[Storage Strategy (Postgres / Redis / S3)](./docs/ARCHITECTURE.md#6-data-storage--multi-tier-persistence-strategy)**
