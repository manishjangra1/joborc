# Phase 10 — Testing

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — checklists green (2026-09-09) |
| **Authorized** | 2026-09-09 |
| **Volume** | 15 docs · ~51k words (~100–105 pages) |
| **Depends on** | P1-11 testing standards, Phases 2–8 surfaces, P9 monitoring/DR |
| **Blocks** | Phase 12 test harness implementation prompts |
| **Related** | Security *testing* here; threat models → Phase 11 / `10-security/` |

## Purpose

Complete test strategy for JobOrc: pyramid through load/chaos/security/performance/reliability, with quality gates for merge and release. Documentation only — no app test trees until Phase 12.

## Document Catalog

| Doc | Topic | Status |
|-----|-------|--------|
| [`00-index.md`](./00-index.md) | Index, gates, exit criteria | **Approved** |
| [`01-test-strategy-pyramid.md`](./01-test-strategy-pyramid.md) | Pyramid ownership | **Approved** |
| [`02-unit-testing.md`](./02-unit-testing.md) | Domain units | **Approved** |
| [`03-integration-testing.md`](./03-integration-testing.md) | Testcontainers adapters | **Approved** |
| [`04-contract-testing.md`](./04-contract-testing.md) | OpenAPI / SDK / CLI | **Approved** |
| [`05-e2e-testing.md`](./05-e2e-testing.md) | Critical path + Playwright | **Approved** |
| [`06-test-data-environments.md`](./06-test-data-environments.md) | Fixtures & envs | **Approved** |
| [`07-load-testing.md`](./07-load-testing.md) | k6 load/soak | **Approved** |
| [`08-chaos-testing.md`](./08-chaos-testing.md) | Failure injection | **Approved** |
| [`09-security-testing.md`](./09-security-testing.md) | Tenancy / authz / SAST | **Approved** |
| [`10-performance-benchmarking.md`](./10-performance-benchmarking.md) | Latency budgets | **Approved** |
| [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md) | SLO verification | **Approved** |
| [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md) | Quarantine + gates | **Approved** |
| [`13-sdk-cli-dashboard-test-matrix.md`](./13-sdk-cli-dashboard-test-matrix.md) | Cross-surface map | **Approved** |

## Gates locked (from P1-11 + P10)

| Gate | Value |
|------|-------|
| Domain coverage | ≥ 90% |
| Overall coverage | ≥ 80% |
| Adapters | ≥ 70% |
| Flake quarantine | ≤ 48h |
| Load tool | **k6** (Gatling optional) |
| Critical path e2e | enqueue → execute → observe |

## Exit Criteria

- [x] Quality gates defined for merge / release
- [x] Chaos & load scenarios cover job lifecycle failure modes
- [x] Contract tests between control plane, data plane, SDK, CLI
- [x] All review checklists green

**Phase 10 Complete / Approved.** Say **Authorize Phase 11** for Enterprise documentation.
