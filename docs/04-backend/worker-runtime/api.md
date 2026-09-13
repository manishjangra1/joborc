# Worker Runtime — API Design

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-WR-API` |
| **Status** | Authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), P1-09, queue-service |

---

## 1. Purpose

Freeze worker **claim / heartbeat / complete / fail** REST contracts (and presence list) for customer pull workers and internal delivery supervisors.

---

## 2. Goals

Lease-safe mutations; long-poll claim; OpenAPI SoT; `JOBORC-*` errors.

---

## 3. Scope

In: worker control plane HTTP. Out: enqueue APIs; customer webhook inbound verification beyond delivery response.

---

## 4. Requirements

| ID | Req |
|----|-----|
| API-WR-01 | Paths under `/v1/projects/{projectId}/worker/...` |
| API-WR-02 | All mutating calls require auth + project match |
| API-WR-03 | complete/fail/heartbeat require `leaseToken` |
| API-WR-04 | Claim returns payloads needed to execute |

---

## 5. Architecture

```mermaid
flowchart LR
  SDK[Worker SDK] --> CTL[WorkerController]
  CTL --> UC[application-workers]
  UC --> Jobs[jobs ports]
```

**Decision:** Nested `/worker/*` vs `/jobs/claim`.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `/jobs/claim` | Job-centric | Mixes admin job API with hot path | Reject |
| B. `/worker/claim` | Clear worker surface | Extra prefix | **Select** |

---

## 6. Folder Structure

`packages/contracts-worker-openapi/` · `apps/api/src/modules/worker/`.

---

## 7. Component Hierarchy

`WorkerController` methods only map DTO ↔ commands.

---

## 8. Data Flow

```text
claim → leased jobs JSON
heartbeat → { ok: true, expiresAt }
complete → { jobId, status: succeeded }
fail → { jobId, status: retrying|failed }
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant W as SDK
  participant API
  W->>API: POST claim waitSeconds=20
  API-->>W: 200 jobs[]
  W->>API: POST heartbeat
  W->>API: POST complete
```

---

## 10. Database

No new tables; reads/writes jobs/attempts via use-cases (P3-04).

---

## 11. Interfaces (DTO)

```ts
type ClaimRequest = {
  workerId: string;
  queues?: string[];
  limit?: number; // default 1, max 32
  waitSeconds?: number; // default 0, max 25
};

type ClaimResponse = {
  jobs: Array<{
    id: string;
    queue: string;
    jobType: string;
    attemptNumber: number;
    payload: unknown;
    priority: number;
    leaseToken: string;
    visibilityTimeoutSeconds: number;
    traceparent?: string;
  }>;
};

type HeartbeatRequest = { leaseToken: string };
type HeartbeatResponse = { ok: true; expiresAt: string };

type CompleteRequest = { leaseToken: string };
type FailRequest = {
  leaseToken: string;
  errorCode: string;
  errorMessage: string;
  retryable?: boolean;
};
```

---

## 12. API Design

### Claim

```http
POST /v1/projects/{projectId}/worker/claim
Authorization: Bearer {worker_api_key}
Content-Type: application/json
```

**200** always on auth success (possibly `jobs: []` after wait). **400** validation. **401/403** auth.

### Heartbeat

```http
POST /v1/projects/{projectId}/worker/heartbeat
```

**200** extended · **409** `JOBORC-WORKER-LEASE_INVALID` / `_FENCE`

### Complete

```http
POST /v1/projects/{projectId}/worker/complete
```

**200** `{ "id": "...", "status": "succeeded" }`

### Fail

```http
POST /v1/projects/{projectId}/worker/fail
```

**200** with resulting status `retrying` or `failed`.

### List workers (presence)

```http
GET /v1/projects/{projectId}/workers
```

Best-effort Redis presence; empty if none.

---

## 13. Events

Claim/complete trigger job.* outbox via jobs use-cases — not separate HTTP.

---

## 14. Security

Scope `worker:claim` (includes HB/complete/fail). Separate from `jobs:admin`. Rate limit claim per key.

---

## 15. Performance

Long-poll held on app server — gateway idle timeout >25s; use streaming-aware LB settings (P2-05/P2-14 cite).

---

## 16. Testing

Contract: empty claim; invalid token 409; claim limit>32 → 400.

---

## 17. Future Expansion

`POST /worker/register`; batch heartbeat; gRPC claim stream.

---

## 18. Implementation Order

Claim → Complete → Fail → Heartbeat → Presence → long-poll wait.

---

## 19. Review Checklist

- [x] `/worker` path ADR
- [x] DTOs complete
- [x] 200 empty claim semantics
- [x] Lease errors 409
- [x] Security scopes
- [x] Checklist `- [ ]`

---

## 20. Long-Poll Gateway Notes

Configure ingress `proxy-read-timeout` ≥ 30s for claim path. Document in Phase 8. Clients should set waitSeconds ≤ 25.

---

## 21. Idempotent Complete

Second complete with same valid token after success returns 200 with succeeded (idempotent) **or** 409 if lease already cleared — **Select 200 idempotent success** when job already succeeded by same worker fence history; else 409.

---

## 22. Review Checklist (expanded)

- [x] Gateway timeout note
- [x] Idempotent complete decision


---

## 23. Full Claim Example

```http
POST /v1/projects/018f.../worker/claim
Authorization: Bearer jk_live_worker_...
Content-Type: application/json

{
  "workerId": "ip-10-0-1-5:22411:01J...",
  "queues": ["default", "emails"],
  "limit": 5,
  "waitSeconds": 20
}
```

```json
{
  "jobs": [
    {
      "id": "018f...",
      "queue": "emails",
      "jobType": "email.send",
      "attemptNumber": 1,
      "payload": { "to": "a@b.c" },
      "priority": 10,
      "leaseToken": "eyJhbGciOi...",
      "visibilityTimeoutSeconds": 30,
      "traceparent": "00-..."
    }
  ]
}
```

---

## 24. Heartbeat / Complete / Fail Examples

```json
// heartbeat request
{ "leaseToken": "eyJ..." }

// complete request
{ "leaseToken": "eyJ..." }

// fail request
{
  "leaseToken": "eyJ...",
  "errorCode": "JOBORC-JOB-HANDLER_FAILED",
  "errorMessage": "SMTP timeout",
  "retryable": true
}
```

---

## 25. Status Code Matrix

| Op | 200 | 400 | 401 | 403 | 409 |
|----|-----|-----|-----|-----|-----|
| claim | ✓ (incl empty) | ✓ | ✓ | ✓ | paused? |
| heartbeat | ✓ | ✓ | ✓ | ✓ | lease |
| complete | ✓ | ✓ | ✓ | ✓ | lease/state |
| fail | ✓ | ✓ | ✓ | ✓ | lease/state |
| list workers | ✓ | | ✓ | ✓ | |

---

## 26. Validation Rules

| Field | Rule |
|-------|------|
| workerId | 1–128 chars |
| limit | 1–32 |
| waitSeconds | 0–25 |
| queues[] | each valid queue name or 400 |
| errorCode | 1–128 |
| errorMessage | ≤2 KiB |

---

## 27. Auth Scope Mapping

| Scope | Allowed |
|-------|---------|
| `worker:claim` | claim, heartbeat, complete, fail |
| `jobs:read` | list workers presence only |
| `jobs:write` | does **not** imply claim |

---

## 28. Versioning

Worker APIs are part of `/v1`. Breaking leaseToken format requires coordinated SDK major; include `v` field inside token for evolve-in-place.

---

## 29. OpenAPI operationIds

`claimJobs`, `heartbeatJobLease`, `completeJobLease`, `failJobLease`, `listWorkers`.

---

## 30. Review Checklist (final)

- [x] Full examples present
- [x] Status matrix present
- [x] Validation rules present
- [x] Scope mapping present

---

## Appendix — Continuity

### Appendix §1

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBORC-P2-06`, `JOBORC-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBORC-P1-04` AR-R05, `JOBORC-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBORC-P1-09`); errors use Problem+JSON and `JOBORC-*` codes (`JOBORC-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBORC-P1-03`, `JOBORC-P1-05`). Local emphasis for this document: continuity item 8-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBORC-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBORC-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 8-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBORC-P2-13`). Local emphasis for this document: continuity item 8-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 8-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBORC-P2-12`). Local emphasis for this document: continuity item 8-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBORC-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
