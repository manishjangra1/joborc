# Phase 2 — High-Level Architecture

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — all checklists green (2026-09-09) |
| **Authorized** | 2026-09-09 |
| **Signed off** | 2026-09-09 — checklists auto-approved per authorization |
| **Volume** | ~49k words (~97–100 pages @ 500 wpp) |
| **Depends on** | [`../01-engineering/`](../01-engineering/), [`../00-product/`](../00-product/) |
| **Blocks** | Phase 3 Database — **ready when you Authorize Phase 3** |
| **Authority** | [`00-index.md`](./00-index.md) |

## Purpose

Entire system architecture: control plane, data plane, communication, gateway, queues, scheduler, worker runtime, dashboard, SDK/CLI boundaries, storage, metrics, deployment, multi-region design.

**Documentation only** — no application code until Phase 12.

## Document Catalog

| ID | Document | Status |
|----|----------|--------|
| P2-00 | [Index](./00-index.md) | **Approved** |
| P2-01 | [System Architecture Overview](./01-system-architecture-overview.md) | **Approved** |
| P2-02 | [Control Plane](./02-control-plane.md) | **Approved** |
| P2-03 | [Data Plane](./03-data-plane.md) | **Approved** |
| P2-04 | [Service Communication](./04-service-communication.md) | **Approved** |
| P2-05 | [API Gateway](./05-api-gateway.md) | **Approved** |
| P2-06 | [Queue Layer](./06-queue-layer.md) | **Approved** |
| P2-07 | [Scheduler](./07-scheduler.md) | **Approved** |
| P2-08 | [Worker Runtime](./08-worker-runtime.md) | **Approved** |
| P2-09 | [Dashboard Architecture](./09-dashboard-architecture.md) | **Approved** |
| P2-10 | [SDK Boundary](./10-sdk-boundary.md) | **Approved** |
| P2-11 | [CLI Boundary](./11-cli-boundary.md) | **Approved** |
| P2-12 | [Storage Architecture](./12-storage-architecture.md) | **Approved** |
| P2-13 | [Metrics & Monitoring](./13-metrics-monitoring.md) | **Approved** |
| P2-14 | [Deployment Topology](./14-deployment-topology.md) | **Approved** |
| P2-15 | [Multi-Region Strategy](./15-multi-region-strategy.md) | **Approved** |

## Key Decisions Locked

| Area | Decision |
|------|----------|
| Planes | Control vs data plane; modular monorepo packages |
| Hot path | **Postgres SoR + transactional outbox**; **Redis** leases/ready/rate limits |
| Bus | Outbox poller (+ optional LISTEN/NOTIFY); Kafka/NATS later behind port |
| Gateway | Managed edge LB+WAF + Ingress; Envoy/Kong enterprise path |
| Queue | Postgres + Redis leasing (not Redis Streams primary day-1) |
| Scheduler | At-least-once fire + idempotent enqueue; Postgres leader MVP |
| Workers | Customer **pull** workers + optional HTTP delivery; managed runners later |
| Dashboard | **Next.js** + thin BFF; **SSE**; session auth (no API keys in browser) |
| SDK/CLI | Thin `/v1` clients; Node SDK first; no DB access |
| Storage | Postgres + Redis + S3-compatible blobs (inline ≤32 KiB, max 256 KiB) |
| Observability | OTel → Collector → Prometheus + Grafana + Tempo + Loki |
| Deploy | **EKS** staging/prod; Compose local; rolling; Secrets Manager + IRSA |
| Multi-region | Design-only: active-passive + region pin (post-MVP) |

## Exit Criteria

- [x] End-to-end request/job lifecycle sequence diagrams approved
- [x] Control vs data plane boundaries unambiguous
- [x] No unresolved “TBD technology” without ADR
- [x] Architecture review checklists green (295 items)

**Phase 2 is Complete / Approved.** Say **Authorize Phase 3** for Database Design.

## Reading order

Start at [`00-index.md`](./00-index.md), then `01` → `15`.
