# Metrics & Monitoring Architecture — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-13` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Software Architect / DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../01-engineering/07-logging-standards.md`](../01-engineering/07-logging-standards.md), [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md), [`../01-engineering/02-naming-conventions.md`](../01-engineering/02-naming-conventions.md), [`12-storage-architecture.md`](./12-storage-architecture.md), [`14-deployment-topology.md`](./14-deployment-topology.md) |
| **Blocks** | Phase 4 OTel instrumentation; Phase 8 dashboards/alerts as code |
| **Related** | [`15-multi-region-strategy.md`](./15-multi-region-strategy.md) |
| **Quality bar** | Stripe golden signals · Honeycomb-style correlation · Prometheus cardinality hygiene |

---

## 1. Purpose

This document defines Jobinn’s **observability architecture**: OpenTelemetry traces, metrics, and logs; RED/USE signal models for APIs and queues; separation of **product metrics** vs **ops metrics**; ops dashboards; alerting philosophy; cardinality controls; and correlation via `request_id` / `job_id` / `trace_id`.

Phase 0 already defined *what* product success looks like (north-star SJC, TTFV, guardrails G-REL-*, G-PERF-1). Phase 1 logging standards defined structured JSON and correlation fields. This doc decides **how the platform emits, exports, stores, and acts on** telemetry for MVP ops — without replacing the product analytics program in `14-success-metrics.md`.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MM-G1 | One instrumentation standard: OpenTelemetry | All deployables export OTLP |
| MM-G2 | Enqueue/claim paths observable enough to defend SLOs | Error budget + p99 panels live |
| MM-G3 | Product vs ops metrics clearly owned | No dual north-stars |
| MM-G4 | Cardinality bounded | No unbounded `job_id` metric labels |
| MM-G5 | End-to-end correlation ≤ 1 hop | Log ↔ trace ↔ job (FR LOG-G02 / FR-LOG-05) |
| MM-G6 | Alerting actionable | Pages map to runbooks; low noise |

### 2.1 Non-goals

- Customer-facing APM product (NFR-08: internal ops first).
- Replacing product warehouse / funnel analytics (Phase 0 M1–M4).
- Full SIEM (Enterprise).
- Exact PromQL for every alert (Phase 8 implements; this doc sets philosophy + catalog).

---

## 3. Scope

### 3.1 In scope

- OTel traces / metrics / logs pipeline
- RED (Rate, Errors, Duration) for HTTP APIs
- USE (Utilization, Saturation, Errors) for workers, queues, Redis, Postgres
- Product metrics vs ops metrics boundary
- Ops dashboard set
- Alerting philosophy + severity
- Cardinality rules
- Correlation model
- MVP export stack decision + tradeoffs

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Product north-star warehouse models | `00-product/14-success-metrics` |
| Log field schema detail | `01-engineering/07-logging-standards` |
| Multi-region metric federation | `15-multi-region-strategy` (design) |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| MM-R01 | All services instrument with OpenTelemetry SDK | P0 | NFR-08 |
| MM-R02 | Traces cover enqueue, claim, complete, outbox relay, schedule tick | P0 | Reliability SLOs §11 |
| MM-R03 | Metrics expose RED for public/control APIs | P0 | G-REL-1, G-PERF-1 |
| MM-R04 | Queue/worker expose depth, claim lag, lease renewals, retry rates | P0 | NFR-04 |
| MM-R05 | Logs correlate via `request_id`, `trace_id`, `span_id`, `job_id`, `tenant_id` | P0 | FR-LOG-05 |
| MM-R06 | Metric labels forbid high-cardinality IDs (`job_id`, raw `user_id`, URL paths with IDs) | P0 | This ADR |
| MM-R07 | Product analytics events remain a separate stream from ops metrics | P0 | Phase 0 MG-5 |
| MM-R08 | Alerts require owner + runbook link before production page | P0 | Ops maturity |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| MM-NFR-01 | Trace sampling | Head sample 100% errors + slow; baseline ~5–20% success in prod (tunable) |
| MM-NFR-02 | Metrics scrape/export interval | 15–60s |
| MM-NFR-03 | Ops dashboard freshness | Minutes (Phase 0: SLO metrics near real-time) |
| MM-NFR-04 | Alert MTTA | On-call acknowledges Sev-1 within 15m (process Phase 8) |
| MM-NFR-05 | Cardinality | Series growth budgeted; CI check for new unbounded labels |

### 4.3 Decision — MVP observability stack (ADR)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Datadog / New Relic all-in-one | Fast UI, APM | Cost at scale; vendor lock; less portable | **Defer** as optional later |
| B. Honeycomb + managed metrics | Excellent traces | Split brain for metrics/logs; cost model | Strong for traces-only future |
| C. **OTel Collector → Prometheus + Grafana + Loki (or Grafana Cloud)** | Open standards; matches OTel-first; portable | More DIY than SaaS | **Select for MVP** |
| D. CloudWatch-only | Native AWS | Weak cross-signal UX; cardinality pitfalls | Reject as primary |
| E. No metrics until scale | “Move fast” | Blind to G-PERF-1 / error budget | Reject |

**Selected MVP stack:**

| Layer | Tech pick |
|-------|-----------|
| Instrumentation | **OpenTelemetry** (traces, metrics, logs bridge) |
| Agent/collector | **OpenTelemetry Collector** (DaemonSet or gateway) |
| Metrics TSDB | **Prometheus** (MVP) or **Grafana Managed Prometheus / Mimir** when HA needed |
| Dashboards / alerts | **Grafana** |
| Log store | **Grafana Loki** (align JSON logs from P1) — or vendor Loki-compatible |
| Trace store | **Grafana Tempo** (or Jaeger) — **Tempo preferred** with Grafana |
| Optional SaaS | Grafana Cloud as hosted alternative to self-host (same concepts) |

**Tradeoff summary:** Slightly higher platform ops than Datadog; maximum alignment with replaceability and Phase 1 OTel/logging standards. Swap Collector exporters later without rewriting app instrumentation.

---

## 5. Architecture

```mermaid
flowchart LR
  subgraph Services["Deployables"]
    API[api]
    WRK[worker]
    SCH[scheduler]
    OUT[outbox-relay]
    DASH[dashboard BFF/api]
  end

  subgraph Telemetry["Telemetry"]
    SDK[OTel SDK]
    COL[OTel Collector]
  end

  subgraph Backends["MVP backends"]
    PROM[(Prometheus)]
    TEMPO[(Tempo)]
    LOKI[(Loki)]
    GRAF[Grafana]
  end

  subgraph Product["Product analytics path"]
    EV[Product event stream]
    WH[(Warehouse / facts)]
  end

  Services --> SDK --> COL
  COL -->|metrics| PROM
  COL -->|traces| TEMPO
  COL -->|logs| LOKI
  PROM --> GRAF
  TEMPO --> GRAF
  LOKI --> GRAF
  API -->|server-side product events| EV --> WH
```

### 5.1 Signal model

| Domain | Model | Examples |
|--------|-------|----------|
| HTTP API | **RED** | `http_server_requests_total`, error ratio, latency histogram |
| gRPC/internal (if any) | RED | Same |
| Workers / queues | **USE** + queue-specific | Concurrency utilization, queue depth saturation, handler errors |
| Postgres / Redis | USE | Connections, CPU, memory, hit rate, evictions |
| Outbox | RED-like | Relay rate, lag, failures |
| Product | Event facts | SJC, TTFV — **not** Prometheus north-star |

### 5.2 Product metrics vs ops metrics

| | Ops metrics | Product metrics |
|--|-------------|-----------------|
| Purpose | Run the platform safely | Prove product winning |
| Owner | SRE / Platform | Product + Data |
| System | Prometheus / Grafana | Event stream → warehouse / product dashboards |
| Examples | Enqueue p99, error budget burn, queue depth, pod CPU | SJC/7d, TTFV, signup→success, WAP-SJ |
| Cardinality | Low, infra/service labels | Business dimensions (plan, region, SDK) in analytics store |
| Alerting | Page on-call | Weekly review / GA gates (Phase 0 cadence) |

**Bridge:** Ops SLOs (availability, enqueue p99, durability incidents) **feed product guardrails** (G-REL-1, G-PERF-1, G-REL-2) via shared definitions — not duplicate instrumentation hacks.

---

## 6. Folder Structure

```text
packages/
  infra-observability-otel/
    tracing/
    metrics/
    logging-bridge/          # correlate JSON logs ↔ trace context
    semantic-conventions/    # Jobinn attribute names
apps/*/
  composition-root wires TracerProvider / MeterProvider
docs/
  08-devops/                 # later: dashboards-as-code, alert rules
ops/
  observability/             # Phase 8: Grafana JSON / Terraform
    dashboards/
    alerts/
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  App[Service process]
  App --> Res[OTel Resource: service.name, env, version]
  App --> TP[TracerProvider]
  App --> MP[MeterProvider]
  App --> Logger[Structured logger + trace inject]
  TP --> Spans[Spans: enqueue, persist, claim, handler]
  MP --> Instr[Instruments: counters, histograms, gauges]
  Logger --> JSONL[JSONL stdout]
  Spans --> ExpT[OTLP exporter]
  Instr --> ExpM[OTLP exporter]
  JSONL --> Agent[Collector / log shipper]
```

| Component | Role |
|-----------|------|
| Resource attributes | `service.name`, `deployment.environment`, `service.version` |
| Span processor | Batch + sample |
| Metric reader | Periodic export / Prometheus exporter sidecar if needed |
| Collector pipelines | process, filter, export; drop bad labels |
| Grafana | Single pane for ops |

---

## 8. Data Flow

1. Request enters API → create/continue trace; set `request_id` (API standards).
2. Enqueue use case adds attributes: `jobinn.project_id` (bounded), **not** full payload; span events for persist.
3. On ACK, metric `jobinn.enqueue.duration` histogram records latency; counter `jobinn.enqueue.total{result=...}`.
4. Worker claim continues or links trace via `job_id` attribute on span (trace may be new; **correlate by job_id in Tempo/Loki**).
5. Logs include the same IDs (P1).
6. Collector scrapes/receives → backends → Grafana.
7. Parallel: product event `job_completed` emitted to analytics pipeline for SJC (Phase 0 catalog).

---

## 9. Sequence / Mermaid

```mermaid
sequenceDiagram
  participant SDK as Client SDK
  participant API as api
  participant OTEL as OTel SDK
  participant COL as Collector
  participant G as Grafana stack
  participant PE as Product events

  SDK->>API: enqueue (Idempotency-Key, request_id)
  API->>OTEL: start span enqueue
  API->>API: persist Postgres
  OTEL->>OTEL: record histogram enqueue.duration
  API->>PE: emit job_enqueued (analytics)
  API-->>SDK: ACK job_id
  OTEL->>COL: OTLP traces/metrics
  API->>COL: logs with trace_id + job_id
  COL->>G: store
```

### 9.1 Correlation model

```mermaid
flowchart LR
  RID[request_id] --> TID[trace_id / span_id]
  TID --> JID[job_id]
  JID --> AID[attempt]
  JID --> Logs[Loki query]
  TID --> Traces[Tempo]
  RID --> APIAccess[API access log]
```

Rule: From any one ID, on-call reaches the others in ≤1 query hop (G-LOG-02).

---

## 10. Database (logical)

Observability backends are **not** the product SoR. Logical “stores”:

| Store | Holds | Retention (MVP proposal) |
|-------|-------|--------------------------|
| Prometheus | Time series | 15–30 days local; longer via remote write later |
| Tempo | Traces | 7–14 days |
| Loki | Ops logs | 7–30 days (audit separate, longer — P1) |
| Warehouse | Product facts | Per Phase 0 analytics |

No Jobinn domain tables for metrics in Postgres MVP (avoid writing TSDB into SoR).

---

## 11. Interfaces

### 11.1 Semantic conventions (Jobinn)

| Attribute / label | Allowed on metrics? | Allowed on spans/logs? |
|-------------------|---------------------|------------------------|
| `service.name` | Yes | Yes |
| `deployment.environment` | Yes | Yes |
| `http.route` (templated) | Yes | Yes |
| `jobinn.operation` (`enqueue`,`claim`,…) | Yes | Yes |
| `jobinn.result` (`success`,`client_error`,`server_error`) | Yes | Yes |
| `jobinn.project_id` | **No** on metrics (cardinality) | Yes on spans/logs (sampled) |
| `job_id` | **Never** on metrics | Yes on spans/logs |
| `tenant_id` / `org_id` | Prefer **no** on metrics; use exemplar/trace | Yes on logs/spans with redaction policy |
| `sdk.language` | Yes (low cardinality) | Yes |

### 11.2 Core metric catalog (MVP)

| Metric | Type | Labels (allowed) | Maps to |
|--------|------|------------------|---------|
| `jobinn_http_requests_total` | counter | service, route, method, status_class | RED rate/errors |
| `jobinn_http_request_duration_seconds` | histogram | service, route, method | G-PERF-1 / NFR-01 |
| `jobinn_enqueue_total` | counter | result, env | Throughput |
| `jobinn_enqueue_duration_seconds` | histogram | env | Enqueue ACK latency |
| `jobinn_claim_lag_seconds` | histogram | queue, env | NFR-04 |
| `jobinn_queue_depth` | gauge | queue, env | Saturation |
| `jobinn_worker_concurrency` | gauge | service | USE utilization |
| `jobinn_outbox_lag_seconds` | gauge | env | Relay health |
| `jobinn_lease_acquire_total` | counter | result | LeaseStore health |
| `jobinn_durability_incident_total` | counter | — | G-REL-2 (manual/rare) |

---

## 12. API Design

No public metrics API in MVP. Internal:

| Endpoint | Purpose |
|----------|---------|
| `GET /healthz` | Liveness (no deps) |
| `GET /readyz` | Readiness (Postgres/Redis checks) — may emit metrics on failure |
| Optional `GET /metrics` | Prometheus scrape if not using OTLP push exclusively |

Prefer **OTLP export to Collector** over every pod exposing `/metrics` publicly. If Prometheus scrape used, restrict to cluster network.

Dashboard data for customers comes from **product APIs** (job lists), not Prometheus.

---

## 13. Events

| Class | Transport | Consumer |
|-------|-----------|----------|
| OTel spans/metrics | OTLP | Collector |
| Ops logs | JSONL → Loki | On-call |
| Domain/integration events | Outbox | Workers/webhooks — **not** a metrics bus |
| Product analytics events | Explicit emit | Warehouse (SJC, TTFV) |

Do not overload outbox for high-cardinality metrics.

---

## 14. Security

| Control | Practice |
|---------|----------|
| PII/secrets | Same redaction as P1 logging; no payloads in attributes |
| Access | Grafana RBAC; prod datasources admin-only |
| Multi-tenant | Never expose one customer’s traces to another in product UI (ops-only MVP) |
| Cardinality attacks | Collector processors drop disallowed labels |
| Secrets in config | Datasource creds in secret manager |

---

## 15. Performance

| Concern | Guidance |
|---------|----------|
| Instrumentation overhead | Keep span attributes small; avoid sync export on request path |
| Histograms | Bounded buckets aligned to SLO (e.g. 50/100/200/500/1000ms for enqueue) |
| Sampling | Protect Tempo cost; always sample errors + enqueue > SLO |
| Collector | Resource limits; backpressure drop policy documented |
| Cardinality | Review new metrics in PR checklist |

---

## 16. Ops dashboards (MVP set)

| Dashboard | Audience | Panels |
|-----------|----------|--------|
| **API RED** | On-call | QPS, error %, p50/p95/p99, error budget burn |
| **Enqueue SLO** | Platform | Enqueue duration vs 500ms/200ms targets; availability |
| **Queue & Worker USE** | Platform | Depth, claim lag, concurrency, handler errors |
| **Outbox** | Platform | Lag, publish failures |
| **Dependencies** | Platform | Postgres connections/CPU; Redis memory/evictions |
| **Saturation / K8s** | Platform | HPA signals, pod restarts, RPS per pod |

Product leadership dashboards stay in Phase 0 analytics tools — link from runbooks, do not duplicate north-star in Grafana as the source of truth.

---

## 17. Alerting philosophy

1. **Symptom-based first** (user-facing): enqueue availability, enqueue p99, claim lag, error budget burn.
2. **Cause-based second**: Postgres down, Redis down, outbox lag — as supporting pages.
3. **Every page has a runbook**; no orphan alerts.
4. **Severity:**
   - Sev-1: ACK loss risk, total enqueue outage, tenancy breach suspicion
   - Sev-2: SLO burn rapid, elevated p99, worker fleet degraded
   - Sev-3: Ticket / next business day (disk warn, single AZ blip recovered)
5. **Inhibit / group** alerts to avoid storms.
6. **No alert on raw queue depth alone** without lag/SLO context (depth can be healthy backlog).
7. **Product guardrail red** (G-REL-*) triggers feature freeze process — may not always page at 3am if burn is slow; define burn-rate alerts (multi-window).

---

## 18. Testing

| Test | Intent |
|------|--------|
| Unit | Metric names/labels helpers reject `job_id` label |
| Integration | Trace context propagates API → worker (or job_id link documented) |
| Smoke | `/readyz` + golden metrics present in staging after deploy |
| Load | Verify cardinality and Collector CPU under soak |
| CI | Lint dashboard/alert JSON later (Phase 8) |

---

## 19. Future Expansion

| Item | Notes |
|------|-------|
| Grafana Cloud / Datadog dual-export | Collector fan-out |
| Customer-facing latency views | Aggregates only; no raw traces cross-tenant |
| Exemplars | Link histogram buckets → traces |
| Continuous profiling | Optional post-MVP |
| Multi-region federation | See doc 15 |
| SLO-as-code | OpenSLO / Pyrra |

---

## 20. Implementation Order

1. `infra-observability-otel` package + resource conventions.
2. Instrument api enqueue/claim with RED histograms.
3. Deploy Collector + Prometheus + Grafana + Tempo + Loki in staging.
4. Golden dashboards + burn-rate alerts.
5. Worker/queue USE metrics + outbox lag.
6. Cardinality lint in CI.
7. Wire product event pipeline separately for SJC/TTFV (Phase 0 M1).
8. Prod hardening + retention + RBAC.

---

## 21. Review Checklist

- [x] OpenTelemetry chosen as instrumentation standard
- [x] MVP stack (Collector + Prometheus + Grafana + Tempo + Loki) accepted with tradeoffs
- [x] RED for APIs and USE for workers/queues documented
- [x] Product vs ops metrics boundary clear; north-star not in Prometheus
- [x] Cardinality rules ban `job_id` (and similar) on metrics
- [x] Correlation via request_id / trace_id / job_id specified
- [x] Ops dashboard set listed
- [x] Alerting philosophy symptom-first with severities
- [x] Phase 0 SLOs/guardrails mapped to signals (G-REL-1, G-PERF-1, G-REL-2, NFR-01/04/08)
- [x] Phase 1 logging standards cited for JSON + redaction
- [x] No app/IaC code in this phase

---

## 22. References

- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — north-star, guardrails, SLO-as-product  
- [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) — NFR-01, NFR-04, NFR-08  
- [`../01-engineering/07-logging-standards.md`](../01-engineering/07-logging-standards.md)  
- [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md) — request_id, OTel  
- [`../01-engineering/02-naming-conventions.md`](../01-engineering/02-naming-conventions.md) — metric naming  
