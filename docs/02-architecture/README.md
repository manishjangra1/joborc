# Phase 2 — High-Level Architecture

| Field | Value |
|-------|-------|
| **Status** | **Not started** — gated on Phase 1 |
| **Depends on** | [`../01-engineering/`](../01-engineering/), [`../00-product/`](../00-product/) |
| **Blocks** | Phase 3 Database |

## Purpose

Specify the entire system architecture: control plane, data plane, communication, gateway, queues, scheduler, worker runtime, dashboard, SDK/CLI boundaries, storage, metrics, monitoring, and deployment topology.

## Planned Documents

| ID | Document |
|----|----------|
| P2-01 | System Architecture Overview |
| P2-02 | Control Plane |
| P2-03 | Data Plane |
| P2-04 | Service Communication |
| P2-05 | API Gateway |
| P2-06 | Queue Layer |
| P2-07 | Scheduler |
| P2-08 | Worker Runtime |
| P2-09 | Dashboard Architecture |
| P2-10 | SDK Boundary |
| P2-11 | CLI Boundary |
| P2-12 | Storage Architecture |
| P2-13 | Metrics & Monitoring |
| P2-14 | Deployment Topology |
| P2-15 | Multi-Region Strategy (design) |

All documents must include Mermaid diagrams, tradeoff tables, failure modes, and replaceability/DI points.

## Exit Criteria

- [ ] End-to-end request/job lifecycle sequence diagrams approved
- [ ] Control vs data plane boundaries unambiguous
- [ ] No unresolved “TBD technology” without ADR stub
- [ ] Architecture review checklist green
