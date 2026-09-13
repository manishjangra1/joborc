# P7-11 — Python SDK (`joborc`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-11` |
| **Phase** | 7 — SDK |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX |
| **Last updated** | 2026-09-09 |
| **Package** | `joborc` on PyPI |
| **Ship priority** | **Second language** — enqueue MVP first; worker next ([`14-parity-matrix.md`](./14-parity-matrix.md)) |
| **Depends on** | [`README.md`](./README.md), [`01-sdk-architecture.md`](./01-sdk-architecture.md), [`02-interfaces.md`](./02-interfaces.md), [`03-public-api.md`](./03-public-api.md), [`04-error-handling.md`](./04-error-handling.md), [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md), [`06-authentication.md`](./06-authentication.md), [`07-versioning.md`](./07-versioning.md), [`08-examples.md`](./08-examples.md), [`09-testing.md`](./09-testing.md), [`10-node-typescript.md`](./10-node-typescript.md), [`14-parity-matrix.md`](./14-parity-matrix.md), [`../02-architecture/10-sdk-boundary.md`](../02-architecture/10-sdk-boundary.md) (`JOBORC-P2-10`), [`../04-backend/queue-service/api.md`](../04-backend/queue-service/api.md), [`../04-backend/worker-runtime/api.md`](../04-backend/worker-runtime/api.md), [`../04-backend/api-keys/api.md`](../04-backend/api-keys/api.md), Phase 0 **PC-01**, [`../01-engineering/06-error-handling-standards.md`](../01-engineering/06-error-handling-standards.md) |
| **Blocks** | Phase 12 Python SDK prompts |
| **Quality bar** | Stripe Python · httpx · typed PEP 561 · Celery-familiar worker loop without Celery coupling |
| **Constraint** | **Documentation only** — Python fences are idiomatic contracts |

---

## 1. Purpose

Specify the **idiomatic Python** client so `joborc` on PyPI exposes the same *spirit* as Node’s `@joborc/sdk`, with **PC-01** expressed as:

```python
await jobs.enqueue("email.send", {"to": "a@b.co"})
# and sync twin:
jobs.enqueue("email.send", {"to": "a@b.co"})
```

This document binds Phase 7 cross-cutting specs ([`01`](./01-sdk-architecture.md)–[`09`](./09-testing.md)) to CPython packaging, typing, httpx transport, and a pull-worker loop against [`JOBORC-P4-QS-API`](../04-backend/queue-service/api.md) / [`JOBORC-P4-WR-API`](../04-backend/worker-runtime/api.md). It must not invent a second product metaphor (no `queue.push` as primary).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P-G1 | PC-01 parity with Node | Same verb, args order, options semantics |
| P-G2 | Dual sync + async API without drift | One implementation core; two façades |
| P-G3 | First-class typing | `py.typed`, generics for payloads |
| P-G4 | httpx as HTTP stack | Connection pooling; HTTP/2 optional |
| P-G5 | Worker loop usable under asyncio **and** sync | Documented patterns for FastAPI / Django / scripts |
| P-G6 | Errors expose `JOBORC-*` codes | Align P7-04 + P1-06 |
| P-G7 | Semver + User-Agent | `joborc-sdk-python/x.y.z` |

### 2.1 Non-goals

- Replacing Celery/RQ inside customer codebases automatically.
- Django ORM / SQLAlchemy plugins in MVP.
- Browser / Pyodide usage with secret keys.

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| PyPI package | `joborc` |
| Client | `JobOrc(...)` / `AsyncJobOrc(...)` |
| Jobs | `enqueue`, `get`, `list`, `cancel`, `replay` |
| Queues | thin CRUD |
| Worker | `Worker` / `AsyncWorker` pull manager |
| Typing | PEP 484/561; `TypedDict` / `dataclass` DTOs |
| Auth | API key Bearer ([`06-authentication.md`](./06-authentication.md)) |
| Retries | Transport only ([`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md)) |

### 3.2 Out of scope

| Topic | Notes |
|-------|-------|
| Node-first MVP ship | Python follows Node per P2-10 ADR-SDK-002 |
| Schedules/workflows sugar | Later column in parity matrix |
| CLI | Phase 8 may wrap this package |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| P-FR-01 | `jobs.enqueue(job_type, payload, **options)` sync + async | P0 |
| P-FR-02 | Auto `Idempotency-Key` unless disabled / provided | P0 |
| P-FR-03 | Map to `POST /v1/projects/{project_id}/jobs` | P0 |
| P-FR-04 | `get` / `list` / `cancel` / `replay` | P0 |
| P-FR-05 | `queues` namespace thin CRUD | P1 |
| P-FR-06 | Worker claim loop with concurrency + heartbeat | P0 (wave 2 after enqueue publish) |
| P-FR-07 | Typed exceptions with `.code`, `.status_code`, `.request_id` | P0 |
| P-FR-08 | Env: `JOBORC_API_KEY`, `JOBORC_BASE_URL`, `JOBORC_PROJECT_ID` | P0 |
| P-FR-09 | Context managers: `with client:` / `async with client:` close httpx | P0 |

### 4.2 Non-functional

| ID | Requirement | Priority |
|----|-------------|----------|
| P-NFR-01 | Support Python **3.11+** (3.12/3.13 in CI) | P0 |
| P-NFR-02 | Ship `py.typed` marker | P0 |
| P-NFR-03 | Minimal deps: `httpx` (+ `anyio` transitive); optional `httpx[http2]` extra | P0 |
| P-NFR-04 | No `requests` dependency in core | P0 |
| P-NFR-05 | Never log secrets | P0 |
| P-NFR-06 | Ruff + mypy strict in CI (Phase 12) | P1 |

---

## 5. Architecture

### 5.1 Dual façade over shared core

```mermaid
flowchart TB
  Sync[JobOrc sync façade]
  Async[AsyncJobOrc asyncio façade]
  Core[JobOrcCore protocol methods]
  Transport[httpx Client / AsyncClient]
  Map[Error + DTO mappers]
  WorkerS[Worker sync]
  WorkerA[AsyncWorker]

  Sync --> Core
  Async --> Core
  Core --> Transport
  Core --> Map
  WorkerS --> Core
  WorkerA --> Core
```

### 5.2 Decision: HTTP client — httpx (ADR-P-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. httpx** | Sync+Async one API; timeouts; HTTP/2; modern | Extra dep vs stdlib | **Select** |
| B. aiohttp only | Async perf | Forces async-only; weak sync | Reject |
| C. requests + aiohttp | Familiar | Two stacks; drift risk | Reject |
| D. urllib3 only | Lean | Painful async story | Reject |

**Rationale:** Python’s ecosystem still needs **sync** for Django views, Celery tasks that enqueue child jobs, and scripts. httpx is the cleanest dual-stack client that matches Node’s single transport story.

### 5.3 Decision: Async model — dual API (ADR-P-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Async-only | Matches FastAPI | Breaks Django sync world | Reject sole |
| B. Sync-only | Simple | Blocks event loops if misused | Reject sole |
| **C. Dual: `JobOrc` + `AsyncJobOrc`** | Idiomatic both worlds | Surface area ×2 | **Select** |
| D. Sync with `asyncio.run` inside | Fake async | Deadlocks in running loops | Forbid |

**Rules:**

- Method names and parameter names are **identical** across façades (`enqueue`, not `enqueue_async`).
- Async methods are `async def`; sync methods block on httpx sync client.
- Mixing: do not call sync client from inside a running event loop (document explicitly; optionally detect and warn).

### 5.4 Decision: Packaging (ADR-P-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Hatchling / src layout `joborc`** | Modern PyPA | — | **Select** |
| B. Poetry-only | Nice lock | Ecosystem split | Hatch publish OK; poetry optional for apps |
| C. Namespace `joborc_sdk` | Avoid collisions | Worse DX | Reject — claim `joborc` |

**Extras:**

```text
joborc[http2]  → httpx[http2]
joborc[dev]    → pytest, respx, mypy, ruff
```

**Modules:**

```text
joborc/
  __init__.py          # exports JobOrc, AsyncJobOrc, errors
  client.py
  async_client.py
  jobs.py
  queues.py
  worker.py
  async_worker.py
  http.py
  errors.py
  types.py
  _version.py
py.typed
```

Versioning: Semver on PyPI aligned with [`07-versioning.md`](./07-versioning.md); major aligns with breaking DX, not necessarily Node major number (document mapping in parity matrix).

---

## 6. Folder Structure

```text
packages/sdk-python/          # or repos/joborc-python later
├── pyproject.toml
├── README.md
├── src/joborc/
│   ├── __init__.py
│   ├── client.py             # JobOrc
│   ├── async_client.py       # AsyncJobOrc
│   ├── jobs.py
│   ├── queues.py
│   ├── worker.py
│   ├── async_worker.py
│   ├── http/
│   │   ├── transport.py
│   │   ├── retries.py
│   │   └── idempotency.py
│   ├── auth.py
│   ├── errors.py
│   ├── types.py              # generated + hand wrappers
│   └── _version.py
└── tests/
    ├── unit/
    ├── contract/
    └── worker/
```

OpenAPI types may be generated into `types.py` or `generated/`; hand-written façades wrap them ([`01-sdk-architecture.md`](./01-sdk-architecture.md) hybrid approach).

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  JobOrc --> JobsAPI
  JobOrc --> QueuesAPI
  JobOrc --> WorkerFactory
  AsyncJobOrc --> JobsAPI
  AsyncJobOrc --> QueuesAPI
  AsyncJobOrc --> AsyncWorkerFactory
  JobsAPI --> Transport
  WorkerFactory --> Worker
  AsyncWorkerFactory --> AsyncWorker
  Transport --> AuthHeader
  Transport --> RetryPolicy
  Transport --> ProblemMapper
```

| Component | Role |
|-----------|------|
| `JobOrc` / `AsyncJobOrc` | Config + namespace holders |
| `JobsAPI` | PC-01 + job admin |
| `Transport` | httpx wrapper |
| `Worker` / `AsyncWorker` | Claim loop |
| `ProblemMapper` | RFC 7807 → exceptions |

---

## 8. Data Flow

### 8.1 Enqueue

```text
jobs.enqueue(job_type, payload, queue=..., idempotency_key=...)
  → ensure Idempotency-Key header
  → POST /v1/projects/{project_id}/jobs
  → parse Job JSON → JobHandle dataclass
```

### 8.2 Sync worker loop (sketch)

```text
while running:
  slots = concurrency - in_flight
  claimed = client.worker_claim(limit=slots, wait_seconds=20)
  for job in claimed:
    start_thread_or_executor(handler)
    heartbeat until done
    complete | fail
```

### 8.3 Async worker loop

```text
asyncio.TaskGroup / gather with semaphore
claim with AsyncClient (long-poll)
await handler
await complete
```

---

## 9. Sequence Diagrams

### 9.1 PC-01 async enqueue

```mermaid
sequenceDiagram
  participant App as FastAPI route
  participant SDK as AsyncJobOrc
  participant API as P4 QS

  App->>SDK: await jobs.enqueue(...)
  SDK->>SDK: Idempotency-Key
  SDK->>API: POST /jobs
  API-->>SDK: 201
  SDK-->>App: JobHandle
```

### 9.2 Django sync enqueue

```mermaid
sequenceDiagram
  participant View as Django view
  participant SDK as JobOrc
  participant API as P4 QS
  View->>SDK: jobs.enqueue(...)
  SDK->>API: POST /jobs
  API-->>SDK: 201
  SDK-->>View: JobHandle
```

### 9.3 Worker fail path

```mermaid
sequenceDiagram
  participant W as Worker
  participant H as Handler
  participant API as P4 WR
  W->>API: claim
  API-->>W: job + lease
  W->>H: handler(payload, ctx)
  H-->>W: raises
  W->>API: fail(lease, code, message, retryable)
```

---

## 10. Mermaid Diagrams

### 10.1 Package boundary

```mermaid
flowchart LR
  App[Customer Python app] --> PyPI[joborc]
  PyPI --> HTTPS[/v1 OpenAPI]
  PyPI -.->|forbidden| PG[(Postgres)]
  PyPI -.->|forbidden| Redis[(Redis)]
```

### 10.2 Sync vs async choice guide

```mermaid
flowchart TD
  Q{Running under asyncio?}
  Q -->|Yes FastAPI/Starlette| A[AsyncJobOrc]
  Q -->|No Django/Flask/scripts| S[JobOrc]
  Q -->|Celery task| S
```

---

## 11. Database

**N/A** — client only. Local pytest fakes may use dicts; never a real DB driver inside `joborc`.

---

## 12. Interfaces

```python
# DOCUMENTATION ONLY

from collections.abc import Awaitable, Callable, Mapping
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Generic, TypeVar

TPayload = TypeVar("TPayload")

@dataclass(frozen=True, slots=True)
class JobHandle:
    id: str
    project_id: str
    queue: str
    job_type: str
    status: str
    priority: int
    run_at: str
    attempt_count: int
    max_attempts: int
    created_at: str
    idempotency_replayed: bool | None = None

@dataclass(frozen=True, slots=True)
class EnqueueOptions:
    queue: str | None = None
    priority: int | None = None
    run_at: datetime | str | None = None
    delay_seconds: int | None = None
    max_attempts: int | None = None
    timeout_seconds: int | None = None
    idempotency_key: str | None = None
    disable_idempotency_key: bool = False
    metadata: Mapping[str, str] | None = None
    payload_schema_version: str | None = None

class JobsAPI:
    def enqueue(
        self,
        job_type: str,
        payload: Any,
        *,
        queue: str | None = None,
        priority: int | None = None,
        run_at: datetime | str | None = None,
        delay_seconds: int | None = None,
        max_attempts: int | None = None,
        timeout_seconds: int | None = None,
        idempotency_key: str | None = None,
        disable_idempotency_key: bool = False,
        metadata: Mapping[str, str] | None = None,
    ) -> JobHandle: ...

class AsyncJobsAPI:
    async def enqueue(
        self,
        job_type: str,
        payload: Any,
        **kwargs: Any,
    ) -> JobHandle: ...

Handler = Callable[[Any, "JobContext"], Any]
AsyncHandler = Callable[[Any, "JobContext"], Awaitable[Any]]

@dataclass
class JobContext:
    job_id: str
    queue: str
    job_type: str
    attempt_number: int
    lease_token: str
    visibility_timeout_seconds: int
    traceparent: str | None = None

class JobOrc:
    jobs: JobsAPI
    queues: QueuesAPI
    def worker(self, *, queues: list[str] | None = None, concurrency: int = 1,
               handlers: Mapping[str, Handler], **kwargs: Any) -> Worker: ...
    def __enter__(self) -> JobOrc: ...
    def __exit__(self, *exc: object) -> None: ...

class AsyncJobOrc:
    jobs: AsyncJobsAPI
    queues: AsyncQueuesAPI
    def worker(self, *, handlers: Mapping[str, AsyncHandler], **kwargs: Any) -> AsyncWorker: ...
    async def __aenter__(self) -> AsyncJobOrc: ...
    async def __aexit__(self, *exc: object) -> None: ...
```

### 12.1 Errors

```python
class JobOrcError(Exception):
    code: str
    status_code: int | None
    request_id: str | None
    retryable: bool
    details: Any | None

class RateLimitError(JobOrcError):
    retry_after_seconds: float | None
```

Map Problem+JSON `code` field per [`04-error-handling.md`](./04-error-handling.md).

---

## 13. API Design (HTTP consumption)

Identical resource mapping as Node ([`10-node-typescript.md`](./10-node-typescript.md) §13) — language must not drift paths.

| Python | HTTP |
|--------|------|
| `jobs.enqueue` | `POST /v1/projects/{project_id}/jobs` |
| `jobs.get` | `GET .../jobs/{job_id}` |
| `jobs.list` | `GET .../jobs` |
| `jobs.cancel` | `POST .../jobs/{job_id}/cancel` |
| `jobs.replay` | `POST .../jobs/{job_id}/replay` |
| worker claim/HB/complete/fail | P4-WR `/worker/*` |

Snake_case in Python; JSON bodies remain **camelCase** as OpenAPI SoT (P1 API standards) unless Phase 7 architecture freezes a translate layer — **Decision ADR-P-004: translate at boundary**.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Expose camelCase kwargs | Wire honesty | Unpythonic | Reject |
| **B. Snake façade → camel JSON** | Idiomatic | Mapping maintenance | **Select** |
| C. Accept both | DX flexible | Ambiguity | Reject MVP |

### 13.1 Full examples

#### Sync PC-01 (Django / script)

```python
from joborc import JobOrc

with JobOrc(
    api_key=os.environ["JOBORC_API_KEY"],
    project_id=os.environ["JOBORC_PROJECT_ID"],
) as client:
    job = client.jobs.enqueue(
        "email.send",
        {"to": "user@example.com", "template": "welcome"},
        queue="emails",
        delay_seconds=10,
        idempotency_key="welcome-user-42",
    )
    print(job.id, job.status)
```

#### Async PC-01 (FastAPI)

```python
from joborc import AsyncJobOrc

async with AsyncJobOrc(
    api_key=os.environ["JOBORC_API_KEY"],
    project_id=os.environ["JOBORC_PROJECT_ID"],
) as client:
    job = await client.jobs.enqueue(
        "billing.charge",
        {"order_id": "42"},
        idempotency_key=f"charge-{order_id}",
    )
```

#### Get / list / cancel / replay

```python
full = client.jobs.get(job.id)
page = client.jobs.list(status="failed", limit=50)
client.jobs.cancel(job.id)
client.jobs.replay(job.id, reset_attempts=False)
```

#### Async worker loop

```python
from joborc import AsyncJobOrc

async def send_email(payload, ctx):
    await smtp_send(payload["to"])

async def main():
    async with AsyncJobOrc(api_key=..., project_id=...) as client:
        worker = client.worker(
            queues=["emails"],
            concurrency=5,
            handlers={"email.send": send_email},
        )
        await worker.run_forever()
```

#### Sync worker (threaded)

```python
worker = client.worker(
    queues=["default"],
    concurrency=4,
    handlers={"email.send": sync_send_email},
)
worker.run_forever()  # blocks; SIGTERM → worker.stop()
```

### 13.2 Client-side validation rules

Python validation mirrors Node advisory checks per [`02-interfaces.md`](./02-interfaces.md) FR-IF-08. Raise `joborc.ValidationError` (subclass of `JobOrcError`) before HTTP when:

| Check | Python implementation note |
|-------|---------------------------|
| `job_type` empty | `raise ValidationError(...)` |
| Both `run_at` and `delay_seconds` | Mutually exclusive |
| `payload` not JSON-serializable | `json.dumps` probe in transport |
| `idempotency_key` whitespace-only | Reject |
| Calling sync client inside running loop | Detect via `asyncio.get_running_loop()`; raise helpful `RuntimeError` |

Use `typing.TypedDict` for payload hints; optional Pydantic models in Growth extra `joborc[pydantic]` — not MVP.

### 13.3 Offline and development mode

| Mode | Configuration | Use case |
|------|---------------|----------|
| Live | Default `httpx` client to `base_url` | Production / staging |
| Mock transport | `JobOrc(transport=MockTransport())` | Unit tests |
| Respx | Test dependency | httpx mock in pytest |
| CLI offline | Phase 8 injects mock | Local demos |

Mock transport stores jobs in `dict[str, JobHandle]` keyed by idempotency key. Must not persist to disk with secrets. Document in [`09-testing.md`](./09-testing.md).

**Django `DEBUG=True`:** Do not auto-enable mock — explicit test settings only.

**FastAPI lifespan:** Share one `AsyncJobOrc` instance via app state; close on shutdown with `await client.aclose()`.

### 13.4 Observability

| Signal | MVP | Growth |
|--------|-----|--------|
| User-Agent | `joborc-sdk-python/{version}` | Same |
| X-Request-Id | `uuid.uuid4()` default | Same |
| traceparent | Optional on `EnqueueOptions` | OTel `opentelemetry-instrumentation-httpx` |
| Logging | `logging.getLogger("joborc")`; redact Authorization | Structured JSON logs |

**httpx event hooks:** Use `event_hooks={"request": [redact_auth]}` in transport. Never enable `httpx` debug logging with keys present.

**Worker metrics:** Application wraps handlers with `@timed` decorators — SDK does not ship Prometheus in MVP.

### 13.5 Failure modes and recovery

| Failure | Python behavior |
|---------|-----------------|
| `httpx.TimeoutException` | Retry POST with idempotency key per [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) |
| `httpx.ConnectError` | Same retry policy |
| 429 | `RateLimitError`; expose `retry_after_seconds` from header |
| 409 idempotency | `ConflictError` — do not retry |
| Sync worker + blocking handler | Runs in `ThreadPoolExecutor`; GIL-bound CPU work documented |
| Async worker + blocking handler | Document "use `asyncio.to_thread`" — SDK does not auto-detect |
| KeyboardInterrupt during `run_forever` | Map to graceful `worker.stop()` |

**Exception chaining:** Preserve `raise ... from e` when wrapping httpx errors into `JobOrcError` for debuggability.

### 13.6 Versioning and upgrade guidance

PyPI semver independent of Node major number but **feature parity waves** tracked in [`14-parity-matrix.md`](./14-parity-matrix.md). Document mapping table:

| Node `@joborc/sdk` | Python `joborc` | Notes |
|--------------------|-----------------|-------|
| 1.0.x | 1.0.x | Enqueue parity |
| 1.1.x | 1.1.x | Worker loop |
| 2.0.x | 2.0.x | Breaking options alignment |

**Python version floor:** Dropping 3.11 requires major bump and changelog entry.

### 13.7 OpenAPI codegen integration

Generate models via `datamodel-code-generator` or OpenAPI Generator into `src/joborc/generated/`. Hand-written `JobsAPI` converts snake_case kwargs → camelCase JSON:

```python
# DOCUMENTATION ONLY
def _to_wire_enqueue_body(job_type: str, payload: Any, opts: EnqueueOptions) -> dict[str, Any]:
    body = {"jobType": job_type, "payload": payload}
    if opts.queue is not None:
        body["queue"] = opts.queue
    if opts.delay_seconds is not None:
        body["delaySeconds"] = opts.delay_seconds
    # ...
    return body
```

Do not expose generated module in `__all__` — re-export stable names only.

### 13.8 Worker edge cases

| Case | Behavior |
|------|----------|
| Unknown `job_type` | Fail non-retryable |
| Async handler raises | `await fail(...)` with serialized traceback message (truncated) |
| Sync handler in async worker | Forbidden pattern — type hints use `AsyncHandler` |
| `concurrency` > 32 | Clamp claim limit to P4 max |
| Nested event loop (Jupyter) | Document `nest_asyncio` not supported officially |
| Celery task enqueues via sync `JobOrc` | Supported pattern — one client per worker process |

**Graceful shutdown:** `AsyncWorker.stop()` cancels claim task, awaits in-flight with timeout, mirrors Node `stop({ drain_timeout_ms })`.

### 13.9 Security depth

Beyond §15 table:

- Use `SecretStr` from Pydantic in app config if desired — SDK accepts plain `str` but docs recommend env vars.
- **`pickle` payloads forbidden** — JSON only.
- Audit `joborc[http2]` extra dependencies in CI (`pip-audit`).
- Never pass API keys to `repr(client)`.

### 13.10 Comparison to Node surface

| Capability | Node `@joborc/sdk` | Python `joborc` | Delta |
|------------|-------------------|-----------------|-------|
| PC-01 enqueue | `await jobs.enqueue(...)` | `await jobs.enqueue(...)` + sync twin | Python adds sync |
| Client factory | `createJobOrc` | `JobOrc` / `AsyncJobOrc` | Naming |
| Worker | `WorkerManager.start()` | `AsyncWorker.run_forever()` | Method names |
| Subpath imports | `@joborc/sdk/worker` | Single package | Node tree-shake |
| Idempotency default | Auto UUID | Auto UUID | Parity |
| Error types | ES classes | Exception subclasses | Idiomatic |
| Context on RPC | Implicit Promise | `async` only on async client | Go/Rust use explicit ctx |

Python **wave 2** ships enqueue before worker ([`14-parity-matrix.md`](./14-parity-matrix.md)). Document lag in README until worker GA.

### 13.11 Extended examples

#### Celery producer enqueue

```python
from celery import shared_task
from joborc import JobOrc

_client: JobOrc | None = None

def get_client() -> JobOrc:
    global _client
    if _client is None:
        _client = JobOrc(api_key=..., project_id=...)
    return _client

@shared_task
def process_order(order_id: str) -> None:
    get_client().jobs.enqueue(
        "order.fulfill",
        {"order_id": order_id},
        idempotency_key=f"fulfill-{order_id}",
    )
```

#### Batch list pagination

```python
cursor = None
while True:
    page = client.jobs.list(status="failed", limit=100, cursor=cursor)
    for job in page.data:
        handle_failed(job)
    if not page.next_cursor:
        break
    cursor = page.next_cursor
```

#### Mock transport test

```python
# DOCUMENTATION ONLY
def test_enqueue_idempotent(respx_mock):
    respx_mock.post("https://api.joborc.dev/v1/projects/p/jobs").mock(
        return_value=httpx.Response(201, json={"id": "job_1", ...})
    )
    with JobOrc(api_key="jk_test", project_id="p") as c:
        a = c.jobs.enqueue("t", {}, idempotency_key="k")
        b = c.jobs.enqueue("t", {}, idempotency_key="k")
    assert a.id == b.id
```

---

## 14. Events

No platform event publishing. Optional local callbacks (`on_job_start`) Later. Server outbox remains authoritative.

---

## 15. Security

| Rule | Detail |
|------|--------|
| Env-based keys | Examples use `os.environ`; never hardcode |
| Redact logging | httpx event hooks must strip Authorization |
| TLS | Default verify=True; local override documented |
| Key scopes | Worker key for claim; enqueue key for jobs:write |
| Dependencies | Pin httpx; audit extras |

---

## 16. Performance

| Topic | Guidance |
|-------|----------|
| Pooling | Reuse one Client per process |
| Claim long-poll | timeout = wait_seconds + margin |
| Sync worker | Use ThreadPoolExecutor bounded by concurrency |
| Async worker | `asyncio.Semaphore` |
| Payload | Prefer dicts/JSON-serializable; reject huge blobs client-side optionally |

---

## 17. Testing

| Layer | Tooling |
|-------|---------|
| Unit | pytest; respx mock httpx |
| Typing | mypy --strict on public API |
| Contract | OpenAPI mock |
| Worker | Fake claim server; heartbeat assertions |

Cite [`09-testing.md`](./09-testing.md).

---

## 18. Future Expansion

| Item | Wave |
|------|------|
| Pydantic v2 models as optional payload validators | Growth |
| `joborc.django` helpers | Later |
| Schedules namespace | Growth |
| Type stubs package split | Only if needed |

---

## 19. Implementation Order

1. pyproject + httpx transport + error mapper.
2. Sync `jobs.enqueue/get/list` (PC-01).
3. Async twin (share serialization).
4. cancel/replay/queues.
5. AsyncWorker then sync Worker.
6. PyPI publish + docs examples ([`08-examples.md`](./08-examples.md)).
7. Align version policy with Node ([`07-versioning.md`](./07-versioning.md), [`14-parity-matrix.md`](./14-parity-matrix.md)).

### 17.1 Contract test matrix (Python)

Per [`09-testing.md`](./09-testing.md), Python CI must mirror Node contract coverage when W2 ships:

| Endpoint | respx test | mypy stub |
|----------|------------|-----------|
| POST jobs | required | required |
| GET job | required | required |
| GET jobs list | required | required |
| POST cancel | required | required |
| POST replay | required | required |
| POST claim | worker wave | required |
| POST heartbeat | worker wave | required |

Use `pytest-asyncio` for async client tests; `pytest-xdist` for parallel unit tests. Freeze OpenAPI SHA in test metadata.

### 17.2 Typing and mypy policy

Public API must pass `mypy --strict` on `src/joborc/`:

- All public methods fully annotated.
- `TypedDict` for JSON payloads when stable schemas exist.
- `TypeVar` for generic enqueue payload return hints (documentation-only ergonomics).
- Re-export types in `joborc.types` submodule.

### 17.3 Packaging and PyPI release

| Topic | Policy |
|-------|--------|
| Build backend | Hatchling |
| Version source | `src/joborc/_version.py` |
| Classifiers | `Programming Language :: Python :: 3.11+` |
| Wheel | universal py3 none-any |
| SDist | include `py.typed` |

Document install: `pip install joborc` and optional extras. Never publish test API keys in README examples.

### 17.4 Django and Flask integration notes

**Django:** Instantiate sync `JobOrc` in `AppConfig.ready` or lazy singleton; do not create new client per request. Use `django-environ` for keys.

**Flask:** Store client on `app.extensions["joborc"]`.

**FastAPI:** Dependency `get_joborc()` yielding `AsyncJobOrc` from lifespan.

These patterns are documentation-only; official framework packages are Growth (`joborc.django`).

### 17.5 Performance tuning guide

| Pattern | Recommendation |
|---------|----------------|
| One process one client | Reuse connection pool |
| High enqueue rate | Batch at application layer until P4 batch API |
| CPU-heavy handlers | Process pool outside async worker |
| Many small jobs | Tune `concurrency` not claim `limit` alone |
| Memory | Stream large list pages; do not accumulate unbounded |

### 17.6 Failure injection testing

Document chaos scenarios for integration tests:

- Random 503 every N requests → assert transport retry succeeds with idempotency key.
- Slow claim response → assert timeout configurable separately from enqueue timeout.
- Heartbeat 409 → assert handler stops without complete.

---

## 20. Review Checklist

- [x] Purpose states PC-01 sync + async forms
- [x] Goals include dual API and httpx
- [x] Scope marks Python as second ship after Node
- [x] Requirements list enqueue P0 and worker wave
- [x] ADR-P-001 httpx selected with tradeoffs
- [x] ADR-P-002 dual JobOrc / AsyncJobOrc decided
- [x] ADR-P-003 packaging `joborc` on PyPI decided
- [x] ADR-P-004 snake_case ↔ camelCase JSON translation decided
- [x] Folder structure under `src/joborc` with `py.typed`
- [x] Component hierarchy documents shared core
- [x] Data flows for enqueue + worker
- [x] Sequence diagrams for FastAPI, Django, fail path
- [x] Mermaid boundary + sync/async guide
- [x] Database N/A
- [x] Interfaces include JobHandle, JobsAPI, workers
- [x] HTTP mapping table cites P4
- [x] Examples cover sync enqueue, async enqueue, worker
- [x] Events: no outbox from SDK
- [x] Security: secrets, TLS, scopes
- [x] Performance: pooling, semaphore/executor
- [x] Testing cites P7-09 / pytest / respx
- [x] Future expansion listed
- [x] Implementation order enqueue-before-worker
- [x] Citations to P7-01…09, P2-10, P4 APIs
- [x] Documentation only
- [x] Parity matrix rows for Python accurate

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P-001 | httpx for sync+async HTTP |
| ADR-P-002 | Dual public clients, identical method names |
| ADR-P-003 | PyPI name `joborc`; Hatchling src layout |
| ADR-P-004 | Snake façade; camelCase wire JSON |
| ADR-P-005 | Auto idempotency key default (parity with Node) |
| ADR-P-006 | Worker ships in same package; may lag enqueue release |

---

## 22. Traceability

| Source | Use |
|--------|-----|
| PC-01 | Enqueue verb |
| P2-10 | Thin client; language matrix |
| P4-QS / P4-WR | HTTP contracts |
| P7-01…09 | Shared SDK law |
| P7-10 | Reference idiomatic surface for parity |
| P7-14 | MVP vs Later flags |

**End of JOBORC-P7-11**
