# Worker Runtime — Backend Specification

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-WR-00` |
| **Phase** | 4 — Backend Services |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Staff Backend / Data-plane |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-index.md`](../00-index.md), [`../queue-service/README.md`](../queue-service/README.md), P2-08, P2-06, P3-04, P1-04/P1-09, PC-01/PC-07 |
| **Blocks** | Phase 7 worker SDK; HTTP delivery; managed runners design continuity |
| **Companions** | [`api.md`](./api.md), [`events.md`](./events.md), [`tests.md`](./tests.md) |
| **Quality bar** | Lease safety · at-least-once honesty · graceful shutdown · Trigger/Bull mental models without IP copy |

---

## 1. Purpose

The **worker-runtime** specifies how execution fleets **register**, **claim** work, **heartbeat** (extend visibility), respect **concurrency**, invoke handlers, **complete/fail**, shut down gracefully, and optionally receive work via **HTTP delivery**.

MVP hosting model (`JOBINN-P2-08` ADR-WR-001):

1. **Customer-hosted pull workers** — SDK/CLI poll Jobinn claim APIs.
2. **Optional HTTP delivery** — Jobinn POSTs signed job payloads to customer URLs.
3. **Later** — managed runners / sandboxes (same protocol where possible).

Retry **authority** remains in queue-service Jobs policy engine; workers report outcomes with lease fences. Controllers stay zero-BL; use-cases orchestrate `QueuePort` + job CAS transitions.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| WR-G1 | Complete claim→execute→complete loop | North-star journey |
| WR-G2 | Heartbeat prevents silent stall loss | VT ≥ 3× heartbeat; reclaim on expiry |
| WR-G3 | Concurrency enforced | Process slots + queue/plan limits |
| WR-G4 | Graceful shutdown | Stop claim; drain/nack; no ack loss |
| WR-G5 | At-least-once honesty | Duplicates possible after reclaim |
| WR-G6 | Tenant isolation | Project-scoped worker credentials |
| WR-G7 | PC-01 coherence | Same job aggregate workers execute |

---

## 3. Scope

### 3.1 In scope (MVP)

| Topic | Notes |
|-------|-------|
| Pull claim API | Batch ≤ N, long-poll optional |
| Heartbeat / extend VT | Bound to lease token + fence |
| Complete / fail / nack | Bound to lease |
| Concurrency slots | Worker process + platform queue limits |
| Worker identity | `workerId` string; presence heartbeat |
| HTTP delivery worker | Signed POST; ack via response codes |
| Graceful shutdown protocol | SDK + server cooperation |
| Stalled reclaim | Reconciler on lease TTL |
| Metrics | Claim latency, in-flight, heartbeats |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Handler decorator syntax | Phase 7 SDK |
| Sandbox isolation | Growth |
| Autoscaling managed fleet | P2-14 / Phase 8 |
| Cron | scheduler |
| Workflow step runner | workflow-engine |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| WR-FR-01 | Authenticate project-scoped credentials | P0 | P2-08 |
| WR-FR-02 | Claim ≤ N jobs with lease tokens | P0 | |
| WR-FR-03 | Heartbeat extends VT | P0 | |
| WR-FR-04 | Complete/fail require valid lease+fence | P0 | |
| WR-FR-05 | Process concurrency configurable | P0 | |
| WR-FR-06 | Platform enforces queue concurrency | P0 | P3-04 queues |
| WR-FR-07 | Graceful shutdown drain | P0 | |
| WR-FR-08 | HTTP delivery signed POST | P1 MVP optional | |
| WR-FR-09 | Retry decisions from Jobs policy | P0 | P2-08 |
| WR-FR-10 | Poison → DLQ via QueuePort | P0 | |
| WR-FR-11 | Worker presence visible | P0 | |
| WR-FR-12 | Cancel cooperative check | P1 | |

### 4.2 Non-functional

| ID | Target |
|----|--------|
| WR-NFR-01 | Claim freshness per MVP NFR-04 |
| WR-NFR-02 | Default heartbeat 10s; VT ≥ 3× |
| WR-NFR-03 | Shutdown drain 30–120s configurable |
| WR-NFR-04 | At-least-once delivery |
| WR-NFR-05 | OTel span links from enqueue traceparent |

---

## 5. Architecture

### 5.1 Pull worker loop

```mermaid
flowchart TB
  Start[Worker start] --> Reg[Optional register/presence]
  Reg --> Claim[Claim up to slots]
  Claim --> Exec[Execute handlers concurrent]
  Exec --> HB[Heartbeat loop]
  Exec --> Done{Success?}
  Done -->|yes| Comp[Complete]
  Done -->|no| Fail[Fail/Nack]
  Comp --> Claim
  Fail --> Claim
  Sig[SIGTERM] --> Drain[Stop claim + drain]
  Drain --> Exit
```

### 5.2 Decision ADR-WR-P4-001 — Long-poll vs short-poll

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Short-poll only | Simple | Chatty; lag | Accept fallback |
| B. Long-poll claim wait ≤25s | Efficient | Gateway timeouts | **Select** default |
| C. WebSocket claim | Pushy | Infra complexity MVP | Growth |

### 5.3 Decision ADR-WR-P4-002 — Lease token format

Opaque server token encoding `{jobId, fence, workerId, exp}` HMAC — workers treat opaque. Fence monotonic per job lease generation.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Redis key name as token | Simple | Forgeable if leaked pattern | Reject |
| B. Signed opaque token | Verifiable | Slight CPU | **Select** |
| C. Only jobId | Simple | Replay/stale complete risk | Reject |

### 5.4 Decision ADR-WR-P4-003 — HTTP delivery semantics

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fire-and-forget POST | Easy | No reliability | Reject |
| B. POST with retries + VT while delivering | Aligns lease model | Complexity | **Select** |
| C. Customer pull only forever | Simple | Serverless pain | Reject long-term |

HTTP response: `2xx` → complete success; `4xx` (non-408/429) → non-retryable fail; `5xx`/timeout → retryable fail per policy.

### 5.5 Concurrency control layers

```text
1. Worker process maxConcurrent (SDK)
2. Queue.concurrency_limit (Postgres queues table)
3. Plan entitlements (billing port — stub ok MVP)
```

Claim path must not exceed queue in-flight; Redis counters + PG check.

### 5.6 Collaboration with queue-service

Worker-runtime **does not** fork job state machine — it calls:

- `QueuePort.lease / extend / ack / nack`
- `CompleteJob` / `FailJob` use-cases

Packaging may colocated in `application-jobs` vs `application-workers` façade — **Select façade in application-workers** delegating to jobs ports (Clear ACL).

---

## 6. Folder Structure

### Docs

```text
docs/04-backend/worker-runtime/
  README.md api.md events.md tests.md
```

### Target code

```text
packages/
  domain-workers/          # presence, concurrency value objects
  application-workers/     # ClaimJobs, Heartbeat, Complete, Fail
  infra-worker-presence-redis/
apps/api/src/modules/worker/   # HTTP claim APIs
apps/worker/src/delivery/      # HTTP delivery loop
packages/sdk/src/worker/       # Phase 7 — poll loop (spec only here)
```

---

## 7. Component Hierarchy

```text
WorkerController
  → ClaimJobsUseCase
  → HeartbeatUseCase
  → CompleteJobUseCase
  → FailJobUseCase
HttpDeliverySupervisor
  → claim internal → POST signed → complete/fail
LeaseReclaimer / ReadyReconciler (worker app)
SDK WorkerRuntime (customer process)
  → poll → handler → complete
```

---

## 8. Data Flow

### 8.1 Pull claim

```text
POST claim { queues?, limit, workerId, waitSeconds }
  → auth project
  → reserve concurrency slots
  → QueuePort.lease
  → CAS jobs → running + insert attempts
  → outbox job.started
  → return jobs + leases + payloads
```

### 8.2 Heartbeat

```text
POST heartbeat { leaseToken }
  → verify token + fence
  → extend Redis VT
  → optional touch lock_fenced_at
```

### 8.3 Complete / fail

```text
verify lease
  → ack/nack + policy
  → release concurrency slot
```

### 8.4 Shutdown

```text
SIGTERM → SDK stop claiming
  → wait in-flight until timeout
  → complete finished; nack unfinished with requeue
  → exit 0
```

---

## 9. Sequence Diagrams

### 9.1 Claim + heartbeat + complete

```mermaid
sequenceDiagram
  participant W as Customer Worker
  participant API
  participant UC as Claim/HB/Complete
  participant RD as Redis
  participant PG as Postgres

  W->>API: claim limit=2
  API->>UC: ClaimJobs
  UC->>RD: lease
  UC->>PG: running + attempt
  API-->>W: jobs+tokens
  loop every 10s
    W->>API: heartbeat
    API->>RD: extend VT
  end
  W->>API: complete
  API->>PG: succeeded
  API->>RD: ack
```

### 9.2 Lease expiry reclaim

```mermaid
sequenceDiagram
  participant Rec as Reclaimer
  participant RD
  participant PG
  Rec->>RD: scan expired leases
  Rec->>PG: if still running + fence match stale → retrying/queued
  Rec->>RD: clear lease; reproject ready
```

### 9.3 HTTP delivery

```mermaid
sequenceDiagram
  participant Del as Delivery Worker
  participant Cust as Customer HTTPS
  participant UC as Complete/Fail
  Del->>Del: claim
  Del->>Cust: POST signed payload
  alt 200
    Del->>UC: complete
  else 500
    Del->>UC: fail retryable
  end
```

---

## 10. Database

Uses P3-04: `jobs.jobs`, `jobs.job_attempts`, `jobs.queues`, outbox. **No** MVP `job_leases` table — Redis SoT for VT (`JOBINN-P3-04` ADR-JQ-004). Optional denormalized `locked_by_worker_id`, `lock_fenced_at` on jobs for dashboard.

Presence: Redis keys `jobinn:{projectId}:worker:{workerId}` TTL — non-SoR.

---

## 11. Interfaces

```ts
interface ClaimJobsCommand {
  organizationId: Uuid;
  projectId: Uuid;
  workerId: string;
  queues?: string[];
  limit: number; // 1..32
  waitSeconds?: number; // 0..25
}

interface LeasedJobView {
  job: Job;
  attemptNumber: number;
  leaseToken: string;
  visibilityTimeoutSeconds: number;
}

interface HeartbeatCommand {
  projectId: Uuid;
  leaseToken: string;
}

interface CompleteJobCommand {
  projectId: Uuid;
  leaseToken: string;
  result?: unknown; // optional small output MVP deferred
}

interface FailJobCommand {
  projectId: Uuid;
  leaseToken: string;
  errorCode: string;
  errorMessage: string;
  retryable?: boolean; // hint; policy may override
}

interface ConcurrencyPort {
  tryAcquire(projectId: Uuid, queueId: Uuid, n: number): Promise<boolean>;
  release(projectId: Uuid, queueId: Uuid, n: number): Promise<void>;
}
```

---

## 12. API Design

See [`api.md`](./api.md):

| Method | Path |
|--------|------|
| POST | `/v1/projects/{projectId}/worker/claim` |
| POST | `/v1/projects/{projectId}/worker/heartbeat` |
| POST | `/v1/projects/{projectId}/worker/complete` |
| POST | `/v1/projects/{projectId}/worker/fail` |
| GET | `/v1/projects/{projectId}/workers` (presence list) |

---

## 13. Events

See [`events.md`](./events.md): may emit `jobinn.workers.worker.heartbeat.v1` (metrics; optional outbox sparingly), `jobinn.workers.lease.expired.v1`, rely on job.* for lifecycle.

**Decision:** Do **not** outbox every heartbeat (cardinality) — metrics/presence only; outbox lease.expired on reclaim.

---

## 14. Security

| Control | Detail |
|---------|--------|
| Auth | Project API keys with `worker:claim` scope |
| Lease token | HMAC signed; secret in KMS/SM |
| HTTP delivery | HMAC signature headers per P1-09; timestamp skew window |
| SSRF | Delivery URL allowlist / block private IPs MVP strict |
| Payload | TLS only; size limits |
| Isolation | Cannot claim other projects |

---

## 15. Performance

| Technique | Purpose |
|-----------|---------|
| Long-poll | Reduce empty polls |
| Batch claim | Amortize RTT |
| Pipelined Redis lease | Latency |
| Bound limit≤32 | Protect server |
| Delivery concurrency caps | Protect customer endpoints |

---

## 16. Testing

See [`tests.md`](./tests.md): fence rejection, double complete, heartbeat extend, reclaim, HTTP status mapping, shutdown nack.

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Managed runners | Same claim protocol |
| WebSocket claim | Growth |
| Result payloads large | Storage refs |
| Per-handler concurrency | SDK |
| Cancel force interrupt | Ent |

---

## 18. Implementation Order

1. Lease token + QueuePort lease/extend/ack.
2. Claim/Complete/Fail use-cases + HTTP.
3. Heartbeat.
4. Concurrency port.
5. Reclaimer.
6. SDK poll loop (Phase 7) against these APIs.
7. HTTP delivery supervisor + SSRF guards.
8. Presence list API.
9. Load test claim path.

---

## 19. Review Checklist

- [x] Purpose cites pull + HTTP MVP
- [x] Goals include heartbeat and shutdown
- [x] Scope excludes sandbox
- [x] Requirements map P2-08
- [x] Long-poll ADR
- [x] Lease token ADR
- [x] HTTP delivery ADR
- [x] Retry authority remains Jobs
- [x] Folder + hierarchy
- [x] Sequences claim/HB/reclaim/delivery
- [x] Database cites P3-04 Redis leases
- [x] Interfaces defined
- [x] API table linked
- [x] Events cardinality decision
- [x] Security SSRF + HMAC
- [x] Performance bounds
- [x] Testing companion
- [x] Implementation order
- [x] Checklist `- [ ]`

---

## 20. Responsibilities Quick Card

| Owns | Does not own |
|------|--------------|
| Claim protocol | Job retry policy math |
| Lease heartbeat | Cron |
| Delivery POST | Customer business logic |
| Shutdown semantics | Dashboard UI |

---

## 21. Error Mapping

| Condition | Code | HTTP |
|-----------|------|------|
| Invalid lease | `JOBINN-WORKER-LEASE_INVALID` | 409 |
| Fence mismatch | `JOBINN-WORKER-LEASE_FENCE` | 409 |
| Queue paused | `JOBINN-QUEUE-PAUSED` | 409/503 |
| Concurrency exhausted wait timeout | empty claim 200 | 200 with `[]` |
| Delivery SSRF blocked | internal | n/a |

---

## 22. Default Parameters

| Param | Default |
|-------|---------|
| heartbeatIntervalSeconds | 10 |
| visibilityTimeoutSeconds | queue default (30) |
| claimLimitMax | 32 |
| longPollMaxSeconds | 25 |
| shutdownDrainSeconds | 60 |
| deliveryTimeoutSeconds | 30 |
| deliveryMaxInFlightPerProject | plan-based |

---

## 23. Observability

| Metric | Notes |
|--------|-------|
| `jobinn_worker_claim_latency` | |
| `jobinn_worker_inflight` | |
| `jobinn_worker_heartbeat_failures` | |
| `jobinn_worker_reclaims_total` | |
| `jobinn_delivery_http_attempts` | status |

Logs: workerId, leaseFence, jobId — not payload.

---

## 24. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Authorized worker-runtime README |

---

## 25. Lease Token Specification

### 25.1 Logical claims inside token

```text
{
  "v": 1,
  "jobId": UUIDv7,
  "projectId": UUIDv7,
  "workerId": string,
  "fence": number,
  "exp": unix_seconds
}
```

Serialized compact JSON or protobuf-lite → base64url → HMAC-SHA256 with platform secret (`JOBINN_LEASE_HMAC_KEY`). Workers treat as opaque string.

### 25.2 Verification steps

1. Parse & HMAC verify.
2. Check `projectId` matches auth principal.
3. Check Redis lease fence equals token fence.
4. Check not expired (redis VT is source of truth; token exp is hint).

### 25.3 Fence increment rules

Fence increments on every successful new claim/reclaim generation. Heartbeat does **not** increment fence. Complete/fail with old fence after reclaim → `JOBINN-WORKER-LEASE_FENCE`.

---

## 26. Concurrency Accounting

```text
on claim attempt:
  slotsNeeded = min(limit, freeProcessSlots)
  if !concurrency.tryAcquire(project, queue, slotsNeeded): return [] or wait
  leased = queue.lease(...)
  if leased.length < slotsNeeded: release unused
```

Process-level SDK concurrency is client-side; platform still enforces queue concurrency to protect multi-worker fairness.

---

## 27. HTTP Delivery Deep Dive

### 27.1 Request shape

```http
POST {customerUrl}
Content-Type: application/json
X-Jobinn-Signature: v1={hex}
X-Jobinn-Timestamp: {unix}
X-Jobinn-Delivery-Id: {UUIDv7}

{
  "id": "jobId",
  "jobType": "...",
  "attemptNumber": 1,
  "payload": {},
  "traceparent": "..."
}
```

Signature base = `timestamp + "." + body` HMAC with project delivery secret.

### 27.2 SSRF controls

| Check | Action |
|-------|--------|
| HTTPS only | Reject http |
| DNS resolve | Block private/link-local/metadata IPs |
| Redirects | Do not follow cross-host redirects MVP |
| Allowlist hosts | Optional per project Growth |

### 27.3 Retry while delivering

Delivery worker holds lease and heartbeats during POST retries with bounded attempts; then FailJob retryable.

---

## 28. Graceful Shutdown Protocol (SDK + Server)

| Phase | SDK | Server |
|-------|-----|--------|
| t0 SIGTERM | stop new claims | n/a |
| drain | finish in-flight | accept HB/complete |
| timeout | nack remaining via fail retryable | accepts fail |
| exit | process exit 0 | — |

Platform should not treat reconnecting worker as hostile; presence TTL expires naturally.

---

## 29. At-Least-Once Scenarios

| Scenario | Duplicate risk | Mitigation |
|----------|----------------|------------|
| HB fail + reclaim + complete late | Yes | Fence reject late complete |
| Complete response lost + retry complete | Possible double handler if complete not applied | Complete idempotent on terminal success |
| Delivery 200 lost before ack | Customer side effect once; Jobinn retries | Customer idempotency keys |

---

## 30. Pseudocode Claim

```text
function ClaimJobs(cmd):
  validate limit/wait
  deadline = now + waitSeconds
  repeat:
    jobs = leaseAvailable(cmd)
    if jobs.nonEmpty: return jobs
    if now >= deadline: return []
    sleep(pollInterval) // or block on redis notify
```

---

## 31. Review Checklist (expanded)

- [x] Lease token fields specified
- [x] Fence rules explicit
- [x] Concurrency accounting present
- [x] Delivery signature + SSRF detailed
- [x] Shutdown protocol table
- [x] At-least-once scenarios listed
- [x] Claim pseudocode present


---

## 32. Worker Identity & Presence

### 32.1 workerId format

Recommended: `{hostname}:{pid}:{ulid}` generated by SDK. Max length 128. Stored on attempts and presence keys.

### 32.2 Presence key schema

```text
SET jobinn:{projectId}:worker:{workerId} = json(meta) EX heartbeat*3
meta: { queues, version, startedAt, lastClaimAt }
```

List workers scans or maintains a SET index `jobinn:{projectId}:workers` with ZSET scores by last_seen — **Select ZSET** for cheap listing.

---

## 33. Claim Selection Policy

Order of filters when leasing:

1. Tenant = auth project only.
2. Queue name allowlist from request (default all non-paused).
3. Queue not paused.
4. Concurrency capacity remaining.
5. Rate limit tokens available.
6. Redis ready pop by priority score.
7. PG CAS to running; on CAS fail, drop redis lease and try next.

Empty claim after wait is success, not error — SDK sleeps/backoff.

---

## 34. Fail Taxonomy Mapping

| Handler outcome | FailJob hint | Policy likely |
|-----------------|--------------|---------------|
| thrown Error | retryable undefined | cautious retry |
| return { retryable:false } | false | terminal sooner |
| validation error code | false | DLQ path |
| timeout | true | retry |
| explicit success | complete | succeeded |

Workers should prefer structured fail codes over string matching in platform.

---

## 35. Multi-Queue Workers

A worker may claim from multiple queues in one request. Platform should fill up to `limit` fairly (round-robin queues) to avoid starving low-volume queues when one queue is hot.

**Decision ADR-WR-P4-004 — multi-queue fill**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fill from first queue only | Simple | Starvation | Reject |
| B. Round-robin across queues | Fair | Slight complexity | **Select** |
| C. Weighted by depth | Optimal | Heavy | Growth |

---

## 36. Backpressure

When outbox lag critical or PG CPU high, claim API may return empty sooner (load shed) while still accepting completes/heartbeats. Enqueue path remains preferred fail-closed only on PG down.

---

## 37. Compatibility With HTTP Delivery + Pull

Same job must not be delivered via both modes. Queue config `deliveryMode = pull | http` (Growth column or queue metadata JSON). MVP: project-level setting or queue description convention; **Select queue metadata field in Growth**, MVP pull-only default with optional global HTTP endpoints list.

---

## 38. Security Deep Dive

| Attack | Mitigation |
|--------|------------|
| Stolen lease token | Short VT; HMAC secret rotation; TLS |
| Worker key leak | Scope limited; rotate keys (api-keys service) |
| Claim flooding | Rate limit per key |
| Payload exfil via logs | SDK log redaction guidance |
| Delivery to attacker URL | SSRF controls + allowlist |

---

## 39. SDK Responsibilities (spec for Phase 7)

1. Maintain concurrency semaphore.
2. Run heartbeat per in-flight lease.
3. Map handler results to complete/fail.
4. Implement shutdown protocol.
5. Propagate traceparent to handler context.
6. Never invent local durable queue that diverges from Jobinn SoR.

---

## 40. Performance Budgets

| Op | Budget (local staging) |
|----|------------------------|
| Claim empty waitSeconds=0 | p50 < 20ms |
| Claim with job | p50 < 75ms including PG CAS |
| Heartbeat | p50 < 15ms |
| Complete | p50 < 40ms |

---

## 41. Runbook

| Symptom | Action |
|---------|--------|
| High reclaim rate | Check worker HB; VT too low; CPU throttle |
| Duplicate processing | Verify handler idempotency; inspect fence logs |
| Claim empty despite depth | Paused queue; projector lag; concurrency cap |
| Delivery 403 storms | Signature clock skew; secret mismatch |

---

## 42. Final Worker Checklist Addendum

- [x] Presence ZSET decision recorded
- [x] Claim filter order listed
- [x] Fail taxonomy mapped
- [x] Multi-queue ADR
- [x] SDK responsibilities listed
- [x] Performance budgets present

---

## Appendix — Architecture Continuity

### Appendix §1

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 2-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 2-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 2-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

Testing strategy follows the pyramid in `JOBINN-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 2-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 2-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 2-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 2-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §8

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 2-8 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.
