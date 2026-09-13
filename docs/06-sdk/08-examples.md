# P7-08 — SDK Examples

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-08` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`03-public-api.md`](./03-public-api.md), [`04-error-handling.md`](./04-error-handling.md), [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md), [`06-authentication.md`](./06-authentication.md), P4 APIs |
| **Blocks** | Docs site examples; Phase 12 sample apps |
| **Rule** | **Documentation only.** Snippets are illustrative — not a publishable package. |

---

## 1. Purpose

This document provides **canonical examples** for JobOrc SDKs: enqueue, delayed jobs, worker loop, cancel/replay, and error handling. **TypeScript / Node is primary**; Python/Go/Rust notes show parity shape without claiming identical syntax.

Every example reinforces PC-01:

```ts
await jobs.enqueue(...)
```

and safe defaults (env keys, Idempotency-Key, no secret logging).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| EX-G1 | Cover enqueue happy path | §12.1 |
| EX-G2 | Cover delayed / runAt | §12.2 |
| EX-G3 | Cover worker Manager loop | §12.3 |
| EX-G4 | Cover cancel + replay | §12.4 |
| EX-G5 | Cover typed error handling | §12.5 |
| EX-G6 | Show business idempotency key | §12.6 |
| EX-G7 | Language parity notes | §12.7 |

---

## 3. Scope

In: educational snippets + explanations. Out: full sample monorepo, load tests, dashboard screenshots.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-EX-01 | All snippets DOCUMENTATION ONLY labeled | P0 |
| FR-EX-02 | Use env for secrets | P0 |
| FR-EX-03 | Prefer `jobs.enqueue` verb | P0 |
| FR-EX-04 | Show JobOrcError handling with `.code` | P0 |
| FR-EX-05 | Worker example uses handlers map by jobType | P0 |
| FR-EX-06 | Notes for Python/Go/Rust present | P1 |

---

## 5. Architecture

Examples assume:

```mermaid
flowchart LR
  App --> SDK --> API["/v1"]
  Worker --> SDK --> API
```

---

## 6. Folder Structure

Future docs site / repo samples (Phase 12):

```text
examples/
  node/enqueue.ts
  node/worker.ts
  node/errors.ts
  python/enqueue.py
```

This phase keeps examples **inline in this doc only**.

---

## 7. Component Hierarchy

N/A beyond public surface used in snippets (`createJobOrc`, `jobs`, `worker`).

---

## 8. Data Flow

Examples follow production data flow from architecture / public-api docs.

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant App
  participant SDK
  participant API
  participant Worker
  App->>SDK: enqueue email.send
  SDK->>API: POST /jobs
  Worker->>SDK: claim loop
  SDK->>API: claim / complete
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

Snippets use ports from [`02-interfaces.md`](./02-interfaces.md).

---

## 12. API Design — Examples

### 12.1 Enqueue (PC-01)

```ts
// DOCUMENTATION ONLY — Node / TypeScript
import { createJobOrc } from "@joborc/sdk";

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  baseUrl: process.env.JOBORC_BASE_URL!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const handle = await joborc.jobs.enqueue("email.send", {
  to: "user@example.com",
  template: "welcome",
});

console.log(handle.id, handle.status);
```

**Notes:** Auto `Idempotency-Key` sent. `handle` is `JobHandle` — call `get` for payload.

### 12.2 Delayed enqueue

```ts
// DOCUMENTATION ONLY
await joborc.jobs.enqueue(
  "billing.remind",
  { invoiceId: "inv_1" },
  { queue: "billing", delaySeconds: 3600, priority: 10 }
);

// XOR — precise clock:
await joborc.jobs.enqueue(
  "billing.remind",
  { invoiceId: "inv_1" },
  { runAt: new Date("2026-09-10T15:00:00.000Z") }
);
```

Do not set both `delaySeconds` and `runAt`.

### 12.3 Worker loop (Node)

```ts
// DOCUMENTATION ONLY
const worker = joborc.worker({
  queues: ["default", "billing"],
  concurrency: 5,
  claimWaitSeconds: 20,
  handlers: {
    "email.send": async (payload, ctx) => {
      // send email…
      await ctx.heartbeat(); // long work
    },
    "billing.remind": async (payload) => {
      // …
    },
  },
  onError: (err, job) => {
    // already failed to API if handler threw; log safely
    console.error("handler error", job?.id, err);
  },
});

await worker.start();
process.on("SIGTERM", () => void worker.stop({ timeoutMs: 30_000 }));
```

**Notes:** Manager calls complete on success and fail on throw. Prefer worker key via `apiKey: process.env.JOBORC_WORKER_KEY`.

### 12.4 Cancel and replay

```ts
// DOCUMENTATION ONLY
await joborc.jobs.cancel(handle.id);

const failed = await joborc.jobs.get(someFailedId);
if (failed.status === "failed") {
  await joborc.jobs.replay(failed.id, { resetAttempts: false });
}
```

### 12.5 Error handling

```ts
// DOCUMENTATION ONLY
import {
  JobOrcError,
  JobOrcRateLimitError,
  JobOrcValidationError,
} from "@joborc/sdk";

try {
  await joborc.jobs.enqueue("email.send", { to: "bad" });
} catch (err) {
  if (err instanceof JobOrcValidationError) {
    console.error("validation", err.code, err.fieldErrors);
  } else if (err instanceof JobOrcRateLimitError) {
    console.error("rate limited", err.retryAfterSeconds, err.requestId);
  } else if (err instanceof JobOrcError) {
    console.error(err.code, err.status, err.retryable, err.requestId);
  } else {
    throw err;
  }
}
```

**Reminder:** `err.retryable` means HTTP transport may retry — not that the job will auto-run again.

### 12.6 Business idempotency

```ts
// DOCUMENTATION ONLY
await joborc.jobs.enqueue(
  "billing.charge",
  { orderId: "42" },
  { idempotencyKey: "order-42-charge" }
);
```

Use stable keys for business-once semantics; do not rely solely on auto UUID if the *application* may call enqueue twice.

### 12.7 Queues & schedules (sketches)

```ts
// DOCUMENTATION ONLY
await joborc.queues.create({ name: "emails", concurrencyLimit: 20 });

await joborc.schedules.create(
  {
    name: "nightly-report",
    cron: "0 0 * * *",
    timezone: "UTC",
    jobType: "report.nightly",
    payload: {},
  },
  { idempotencyKey: "sched-nightly-report-v1" }
);
```

Schedules may 404 when feature flag off — handle `JobOrcNotFoundError`.

### 12.8 Language parity notes

**Python (illustrative):**

```python
# DOCUMENTATION ONLY
from joborc import create_client

client = create_client()  # reads JOBORC_* env
handle = client.jobs.enqueue("email.send", {"to": "user@example.com"})
```

**Go (illustrative):**

```go
// DOCUMENTATION ONLY
client, _ := joborc.NewClient(joborc.ConfigFromEnv())
handle, err := client.Jobs.Enqueue(ctx, "email.send", payload, nil)
```

**Rust (illustrative):**

```rust
// DOCUMENTATION ONLY
let client = joborc::Client::from_env()?;
let handle = client.jobs().enqueue("email.send", payload).await?;
```

Worker loops land after enqueue parity per language wave (index matrix).

---

## 13. Events

**N/A.** Examples do not show webhook receivers beyond noting verify belongs in app code later.

---

## 14. Security

| Do | Don't |
|----|-------|
| Use env vars | Hardcode `jk_live_…` |
| Redact in logs | `console.log(process.env.JOBORC_API_KEY)` |
| Server-side only | Put key in frontend |

---

## 15. Performance

Examples use modest concurrency (`5`). Production tuning is workload-specific; claim wait 20s reduces empty poll churn.

---

## 16. Testing

Examples should be extractable as compile-checked fixtures in Phase 12 (`ts-morph` / doctest style) — not live against prod.

---

## 17. Future Expansion

| Example | Wave |
|---------|------|
| Batch enqueue | Growth |
| Workflow sugar | Growth |
| Full Next.js API route sample | Docs site |
| Python asyncio worker | W2+ |

---

## 18. Implementation Order (docs site)

1. Enqueue page  
2. Delayed  
3. Errors  
4. Worker  
5. Cancel/replay  
6. Idempotency deep dive  
7. Other languages  

---

## 19. Review Checklist

- [x] Enqueue / delayed / worker / cancel-replay / errors covered  
- [x] Business idempotency shown  
- [x] Env-based auth  
- [x] DOCUMENTATION ONLY labels  
- [x] Parity notes for Py/Go/Rust  
- [x] retryable semantics called out  
- [x] Decisions N/A or present where choices made  
- [x] Mermaid present  
- [x] Database N/A  
- [x] No publishable package tree  

---

## 20. Decisions Summary

| Topic | Decision |
|-------|----------|
| Primary language | TypeScript examples first |
| Worker DX | Manager auto complete/fail |
| Snippet home | This doc until docs site |

**Decision ADR-P7-EX-001 — Inline docs before sample apps**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Sample apps in phase 7 | Realistic | Looks like implementation | Reject |
| B. **Inline DOCUMENTATION ONLY snippets** | Safe | Less runnable | **Select** |

---

## 21. Traceability

P7-03 methods · P7-04 errors · P7-05 idempotency · P7-06 auth · P4 endpoints · PC-01.

<!-- P7-EXP-08-examples.md-1 -->

---

## 22. Failure modes illustrated

### 22.1 Validation failure on enqueue

```ts
// DOCUMENTATION ONLY
try {
  await joborc.jobs.enqueue("", { to: "x" });
} catch (err) {
  // expect JobOrcValidationError — empty jobType
}
```

### 22.2 Rate limit handling

```ts
// DOCUMENTATION ONLY
import { JobOrcRateLimitError } from "@joborc/sdk";
try {
  await joborc.jobs.enqueue("email.send", payload);
} catch (err) {
  if (err instanceof JobOrcRateLimitError) {
    console.error("slow down", err.retryAfterSeconds, err.requestId);
  }
}
```

Note: transport may already have retried; this catch is after exhaustion.

### 22.3 Conflict on cancel

```ts
// DOCUMENTATION ONLY
import { JobOrcConflictError } from "@joborc/sdk";
try {
  await joborc.jobs.cancel(id);
} catch (err) {
  if (err instanceof JobOrcConflictError) {
    const job = await joborc.jobs.get(id);
    console.error("cannot cancel", job.status, err.requestId);
  }
}
```

---

## 23. Anti-patterns in sample code (do not copy)

```ts
// BAD — DOCUMENTATION ONLY (anti-pattern)
const joborc = createJobOrc({
  apiKey: "jk_live_hardcoded",
  baseUrl: "https://api.joborc.dev", // silent prod OK in apps, not as library default
  projectId: "…",
});
await joborc.enqueue("x", {}); // BAD — missing jobs namespace / wrong primary
```

```ts
// BAD — treats retryable as job retry
catch (err) {
  if (err.retryable) await sleep(job.attemptCount * 1000); // FORBIDDEN pattern
}
```

```ts
// BAD — browser
localStorage.setItem("JOBORC_API_KEY", key);
```

---

## 24. Observability in examples

```ts
// DOCUMENTATION ONLY
const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  baseUrl: process.env.JOBORC_BASE_URL!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  telemetry: {
    onRequest: ({ requestId, method, path }) => {
      console.info("joborc", method, path, requestId);
    },
    onError: ({ code, requestId }) => {
      console.error("joborc error", code, requestId);
    },
  },
});
```

Never log Authorization. Propagate `traceparent` from your tracer into defaultHeaders only if sanitized.

---

## 25. P4 mapping in narrative form

| Example | Hits |
|---------|------|
| §12.1 enqueue | QS POST /jobs + Idempotency-Key |
| §12.2 delayed | delaySeconds / runAt fields |
| §12.3 worker | WR claim/complete/fail |
| §12.4 cancel/replay | QS control posts |
| §12.5 errors | Problem+JSON |
| §12.6 business key | Idempotency-Key stable |
| §12.7 queues/schedules | QS queues + SCH schedules |

---

## 26. Worked scenario — order pipeline

```ts
// DOCUMENTATION ONLY
async function placeOrder(orderId: string) {
  await joborc.jobs.enqueue(
    "inventory.reserve",
    { orderId },
    { idempotencyKey: `reserve:${orderId}` }
  );
  await joborc.jobs.enqueue(
    "billing.charge",
    { orderId },
    { idempotencyKey: `charge:${orderId}`, delaySeconds: 5 }
  );
}
```

Worker handlers:

```ts
// DOCUMENTATION ONLY
handlers: {
  "inventory.reserve": async (payload) => { /* … */ },
  "billing.charge": async (payload, ctx) => {
    await ctx.heartbeat();
    /* charge */
  },
}
```

If charge handler throws retryable, **server** retries — do not re-enqueue charge without a new business key version (`charge:${orderId}:v2`) when intentional new attempt needed beyond server policy.

---

## 27. Worked scenario — drain & shutdown

```ts
// DOCUMENTATION ONLY
const worker = joborc.worker({ handlers, claimWaitSeconds: 20, concurrency: 5 });
await worker.start();

async function shutdown() {
  await worker.stop({ timeoutMs: 30_000 });
  process.exit(0);
}
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
```

```mermaid
sequenceDiagram
  participant OS
  participant WM as WorkerManager
  participant API
  OS->>WM: SIGTERM
  WM->>WM: stop claiming
  WM->>WM: drain in-flight
  WM->>API: complete/fail remaining
  WM-->>OS: exit
```

---

## 28. Implementer FAQ (examples)

| Q | A |
|---|---|
| Are snippets runnable in Phase 7? | No — documentation only |
| Can we commit examples/ folder now? | Prefer wait Phase 12; avoid looking like packages |
| TypeScript only? | Primary; parity sketches required |
| Should examples use assert? | Optional in Phase 12 doctests |

---

## 29. Cross-language enqueue sketches (expanded)

**Python async (illustrative W2):**

```python
# DOCUMENTATION ONLY
import asyncio
from joborc import AsyncClient

async def main():
    client = AsyncClient.from_env()
    handle = await client.jobs.enqueue("email.send", {"to": "a@b.c"})
    print(handle.id)

asyncio.run(main())
```

**Go with context:**

```go
// DOCUMENTATION ONLY
ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
defer cancel()
handle, err := client.Jobs.Enqueue(ctx, "email.send", payload, &joborc.EnqueueOptions{
    IdempotencyKey: "welcome-email-user-1",
})
```

**Rust:**

```rust
// DOCUMENTATION ONLY
let handle = client
    .jobs()
    .enqueue_with("email.send", payload, EnqueueOptions {
        idempotency_key: Some("welcome-email-user-1".into()),
        ..Default::default()
    })
    .await?;
```

---

## 30. List + get pattern

```ts
// DOCUMENTATION ONLY
const page = await joborc.jobs.list({ status: "failed", limit: 20 });
for (const summary of page.data) {
  const full = await joborc.jobs.get(summary.id);
  console.log(full.lastErrorCode, full.payload);
}
```

Prefer filters over scanning all jobs.

---

## 31. Replay with resetAttempts

```ts
// DOCUMENTATION ONLY
await joborc.jobs.replay(jobId, { resetAttempts: true });
```

Use sparingly; understand P4 semantics before recommending in runbooks.

---

## 32. Schedules feature-flag handling

```ts
// DOCUMENTATION ONLY
import { JobOrcNotFoundError } from "@joborc/sdk";
try {
  await joborc.schedules.create({ /* … */ }, { idempotencyKey: "sched-1" });
} catch (err) {
  if (err instanceof JobOrcNotFoundError) {
    console.error("schedules unavailable (feature flag?)", err.requestId);
  }
}
```

---

## 33. Security checklist for every snippet

- [x] Env-based secrets  
- [x] DOCUMENTATION ONLY label  
- [x] `jobs.enqueue` verb  
- [x] No browser key storage  
- [x] Errors via `.code` / instanceof  
- [x] Idempotency called out when relevant  

---

## 34. Additional ADR

**Decision ADR-P7-EX-002 — Show anti-patterns explicitly**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only happy paths | Short | Users invent bad patterns | Reject |
| B. **Include labeled BAD snippets** | Teaches | Slight noise | **Select** |

---

## 35. Performance example notes

Concurrency 5 and claimWaitSeconds 20 are starting points. Increase concurrency carefully relative to queue `concurrencyLimit`. Do not set waitSeconds 0 in production Manager configs.

---

## 36. Testing linkage

Phase 12 may compile-check snippets. Until then, examples are normative illustrations reviewed against [`03-public-api.md`](./03-public-api.md).

---

## 37. Review additives

- [x] Anti-patterns section present  
- [x] Order pipeline scenario  
- [x] Shutdown sequence  
- [x] Expanded Py/Go/Rust  
- [x] ADR-P7-EX-002

<!-- P7-EXP-08-examples.md-2 -->

---

## 38. Cursor pagination full example

```ts
// DOCUMENTATION ONLY
async function listAllFailed(joborc: JobOrcClient) {
  const out = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await joborc.jobs.list({ status: "failed", cursor, limit: 100 });
    out.push(...page.data);
    if (!page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return out;
}
```

Do not parse cursor. Do not sleep between pages unless rate limited.

---

## 39. Queues admin example

```ts
// DOCUMENTATION ONLY
await joborc.queues.create({
  name: "emails",
  concurrencyLimit: 25,
  visibilityTimeoutSeconds: 60,
});
await joborc.queues.update("emails", { isPaused: true });
await joborc.queues.update("emails", { isPaused: false });
const q = await joborc.queues.get("emails");
console.log(q.concurrencyLimit, q.isPaused);
```

---

## 40. Low-level workers API without Manager

```ts
// DOCUMENTATION ONLY
const claim = await joborc.workers.claim({
  workerId: "manual-1",
  queues: ["default"],
  limit: 1,
  waitSeconds: 20,
});
for (const job of claim.jobs) {
  try {
    await doWork(job.payload);
    await joborc.workers.complete({ jobId: job.id, leaseToken: job.leaseToken });
  } catch (e) {
    await joborc.workers.fail({
      jobId: job.id,
      leaseToken: job.leaseToken,
      errorCode: "JOBORC-WORKER-HANDLER",
      errorMessage: String(e).slice(0, 500),
      retryable: true,
    });
  }
}
```

Prefer Manager for Node MVP; low-level shown for parity languages and advanced users.

---

## 41. Correlation headers example

```ts
// DOCUMENTATION ONLY
import { randomUUID } from "node:crypto";
await joborc.jobs.enqueue("email.send", payload, {
  // idempotencyKey optional
});
// X-Request-Id auto; override via Growth defaultHeaders if needed:
const joborc2 = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  baseUrl: process.env.JOBORC_BASE_URL!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  defaultHeaders: { "X-Request-Id": randomUUID() },
});
```

---

## 42. Error fieldErrors display

```ts
// DOCUMENTATION ONLY
import { JobOrcValidationError } from "@joborc/sdk";
try {
  await joborc.jobs.enqueue("email.send", { to: "not-an-email" });
} catch (err) {
  if (err instanceof JobOrcValidationError) {
    for (const fe of err.fieldErrors ?? []) {
      console.error(fe.field, fe.message, fe.code);
    }
  }
}
```

---

## 43. Python sync enqueue + get

```python
# DOCUMENTATION ONLY
from joborc import create_client, JobOrcError

client = create_client()
handle = client.jobs.enqueue(
    "email.send",
    {"to": "user@example.com"},
    idempotency_key="welcome-user@example.com",
)
job = client.jobs.get(handle.id)
print(job.status, job.payload)
```

---

## 44. Go list cursor loop

```go
// DOCUMENTATION ONLY
var cursor string
for {
    page, err := client.Jobs.List(ctx, &joborc.ListJobsParams{Cursor: cursor, Limit: 50})
    if err != nil { log.Fatal(err) }
    for _, j := range page.Data {
        fmt.Println(j.ID, j.Status)
    }
    if page.NextCursor == nil || *page.NextCursor == "" { break }
    cursor = *page.NextCursor
}
```

---

## 45. Rust error match

```rust
// DOCUMENTATION ONLY
match client.jobs().enqueue("email.send", payload).await {
    Ok(handle) => println!("{}", handle.id),
    Err(joborc::Error::RateLimit { retry_after_seconds, request_id, .. }) => {
        eprintln!("rate limited {:?} {:?}", retry_after_seconds, request_id);
    }
    Err(e) => return Err(e.into()),
}
```

---

## 46. Failure mode table for examples authors

| Bad example habit | Fix |
|-------------------|-----|
| Hardcoded keys | env |
| `queue.push` | `jobs.enqueue` |
| Ignoring errors | show catch |
| Infinite claim without wait | waitSeconds |
| Logging leaseToken | redact |
| Offset pages | cursor |

---

## 47. Events stance in examples

Do not show Kafka consumers for `job.enqueued`. Platform events are server-side. Webhook verification samples wait for Growth helpers.

---

## 48. Database stance

Examples never connect to Postgres. If a local mock appears via CLI later, still configure `JOBORC_BASE_URL` to that mock — SDK remains HTTP-only.

---

## 49. Implementation order for docs site pages

1. Quickstart enqueue  
2. Auth env  
3. Idempotency  
4. Errors  
5. Delayed jobs  
6. Workers  
7. Cancel/replay  
8. Queues  
9. Schedules  
10. Language tabs  

---

## 50. Review checklist extension

- [x] Low-level workers example present  
- [x] Pagination example present  
- [x] Py/Go/Rust expanded beyond one-liners  
- [x] Anti-pattern table for authors  
- [x] Docs site order listed

<!-- P7-EXP-08-examples.md-3 -->

---

## 51. End-to-end story — welcome email

**Producer service**

```ts
// DOCUMENTATION ONLY
export async function onUserSignup(userId: string, email: string) {
  const joborc = createJobOrc({
    apiKey: process.env.JOBORC_API_KEY!,
    baseUrl: process.env.JOBORC_BASE_URL!,
    projectId: process.env.JOBORC_PROJECT_ID!,
  });
  const handle = await joborc.jobs.enqueue(
    "email.send",
    { to: email, template: "welcome", userId },
    { queue: "emails", idempotencyKey: `welcome:${userId}` }
  );
  return handle.id;
}
```

**Worker service**

```ts
// DOCUMENTATION ONLY
const joborc = createJobOrc({
  apiKey: process.env.JOBORC_WORKER_KEY!,
  baseUrl: process.env.JOBORC_BASE_URL!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

await joborc.worker({
  queues: ["emails"],
  concurrency: 10,
  claimWaitSeconds: 20,
  handlers: {
    "email.send": async (payload, ctx) => {
      await sendEmailProvider(payload);
      // Manager completes automatically
    },
  },
}).start();
```

**Failure handling**

If provider is down, throw `new JobOrcWorkerError("EMAIL_PROVIDER_DOWN", "smtp timeout", { retryable: true })`. Server RetryPolicyEngine decides attempts — SDK does not sleep based on attemptNumber.

**Observability**

Log `handle.id` on enqueue and `ctx.jobId` / `err.requestId` on API errors. Never log API keys or lease tokens.

```mermaid
sequenceDiagram
  participant Signup
  participant QS as queue-service
  participant WR as worker-runtime
  participant Worker
  Signup->>QS: enqueue email.send
  Worker->>WR: claim
  WR-->>Worker: job
  Worker->>Worker: send email
  Worker->>WR: complete
```

---

## 52. Delayed billing reminder narrative

Enqueue with `delaySeconds: 86400` and business key `remind:${invoiceId}:d1`. Operator can cancel if invoice paid:

```ts
// DOCUMENTATION ONLY
await joborc.jobs.cancel(jobId);
```

If cancel races with execution, expect ConflictError and verify via `get`.

---

## 53. FAQ — examples depth

| Q | A |
|---|---|
| Why so many language sketches? | Parity without claiming identical APIs |
| Why show low-level workers? | Languages without Manager yet |
| Why BAD snippets? | Prevent anti-patterns |
| Are concurrency numbers prescriptions? | Starting points only |

---

## 54. Validation for example reviewers

- [x] Welcome email E2E present  
- [x] WorkerError retryable shown  
- [x] Cancel race noted  
- [x] Mermaid producer/worker present  
- [x] Still documentation only

<!-- P7-EXP-08-examples.md-4 -->

---

## 55. Replay runbook example

```ts
// DOCUMENTATION ONLY
async function redriveFailed(joborc: JobOrcClient, jobId: string) {
  const job = await joborc.jobs.get(jobId);
  if (job.status !== "failed") {
    throw new Error(`refuse redrive from status=${job.status}`);
  }
  return joborc.jobs.replay(jobId, { resetAttempts: false });
}
```

Operators should prefer server DLQ tools when available; this example is the SDK-shaped escape hatch.

---

## 56. Multi-queue worker example

```ts
// DOCUMENTATION ONLY
await joborc.worker({
  queues: ["default", "emails", "billing"],
  concurrency: 8,
  claimWaitSeconds: 20,
  handlers: {
    "email.send": async (p) => { /* … */ },
    "billing.remind": async (p) => { /* … */ },
    "billing.charge": async (p, ctx) => {
      await ctx.heartbeat();
      /* … */
    },
  },
  onError: (err, job) => {
    console.error("handler", job?.jobType, job?.id, err);
  },
}).start();
```

Unknown jobTypes claimed without handlers should fail with a clear non-retryable or retryable policy — document Manager behavior: prefer fail with `JOBORC-WORKER-NO_HANDLER` retryable false to avoid poison loops (implementer note for Phase 12).

---

## 57. Idempotency dual-call demo (commentary)

Call A: enqueue with `idempotencyKey: "order-9"` succeeds.  
Call B: same key and same body → same job id, `idempotencyReplayed` may be true.  
Call C: same key different body → ConflictError (fingerprint mismatch per P4).

Examples must not claim Call C succeeds.

---

## 58. Security-conscious logging helper sketch

```ts
// DOCUMENTATION ONLY
function logJobOrcError(err: unknown) {
  if (err instanceof JobOrcError) {
    console.error({
      code: err.code,
      status: err.status,
      requestId: err.requestId,
      retryable: err.retryable,
    });
  }
}
```

---

## 59. Cross-language worker note

Python/Go/Rust examples for full Manager loops land with their waves ([`10`](./10-node-typescript.md)–[`13`](./13-rust.md)). Until then, show enqueue + get + error handling as the canonical path; low-level claim remains optional advanced.

---

## 60. Final examples review

- [x] Redrive example  
- [x] Multi-queue worker  
- [x] Idempotency A/B/C commentary  
- [x] Safe error log helper  
- [x] Language wave caveat

<!-- P7-EXP-08-examples.md-5 -->

---

## 61. Closing guidance for example authors

Every new snippet added to the docs site or README must: label documentation-only until Phase 12 sample apps exist; use `jobs.enqueue` as the primary verb; pull secrets from environment variables; demonstrate or link typed errors; and avoid implying that HTTP `retryable` means the JobOrc server will re-run handler logic. Prefer showing business idempotency keys for any financial or once-only domain action. When unsure whether a snippet invents API surface, cross-check [`03-public-api.md`](./03-public-api.md) and the parity matrix before publishing. Keep browser warnings visible whenever keys appear near frontend frameworks. This discipline keeps PC-01 delightful without teaching unsafe shortcuts.
