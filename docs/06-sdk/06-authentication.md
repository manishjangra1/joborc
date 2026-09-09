# P7-06 — SDK Authentication

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P7-06` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P2-10`](../02-architecture/10-sdk-boundary.md), [`api-keys/api.md`](../04-backend/api-keys/api.md), [`JOBINN-P1-09`](../01-engineering/09-api-standards.md), [`JOBINN-P1-10`](../01-engineering/10-security-standards.md), [`01-sdk-architecture.md`](./01-sdk-architecture.md) |
| **Blocks** | Client config implementation; examples using env vars |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document freezes how Jobinn SDKs authenticate to `/v1`: **API keys**, environment variable **`JOBINN_API_KEY`**, base URL configuration, project scoping, header injection, and **never log secrets**.

PC-01 assumes server-side usage:

```ts
createJobinn({ apiKey: process.env.JOBINN_API_KEY!, baseUrl, projectId })
```

Browser embedding of privileged keys is **unsupported** (P2-10 ADR-SDK-005). Dashboard uses session cookies — not this SDK auth path.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| AUTH-G1 | API key Bearer auth as MVP | `Authorization: Bearer …` |
| AUTH-G2 | Env-first DX for local/dev | `JOBINN_API_KEY` |
| AUTH-G3 | Explicit base URL; no hardcoded prod in library | Config required or env |
| AUTH-G4 | Zero secret leakage in logs/errors/telemetry | Redaction tests |
| AUTH-G5 | Document key kinds (jk_ / jw_) and scopes | Worker vs enqueue |
| AUTH-G6 | Fail fast on missing credentials | Clear AuthenticationError / config error |

---

## 3. Scope

### 3.1 In scope

API key auth, env vars, base URL, projectId, header rules, redaction, multi-key worker override.

### 3.2 Out of scope

OAuth device flows for SDK MVP; dashboard session cookies; mTLS customer certs (enterprise later); key creation CRUD (dashboard / api-keys service).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-AUTH-01 | Send `Authorization: Bearer <apiKey>` on all requests | P0 |
| FR-AUTH-02 | Resolve key from config or `JOBINN_API_KEY` | P0 |
| FR-AUTH-03 | Resolve `baseUrl` from config or `JOBINN_BASE_URL` | P0 |
| FR-AUTH-04 | Resolve `projectId` from config or `JOBINN_PROJECT_ID` | P0 |
| FR-AUTH-05 | Never write secrets to stdout/stderr/logger by default | P0 |
| FR-AUTH-06 | Reject browser-like global detection with docs warning (Node: optional soft warn if `window` defined) | P1 |
| FR-AUTH-07 | TLS required except localhost / explicit allowlist | P0 |
| FR-AUTH-08 | WorkerManager may override `apiKey` | P0 |

---

## 5. Architecture

```mermaid
flowchart LR
  Env[JOBINN_API_KEY / BASE_URL / PROJECT_ID]
  Cfg[JobinnConfig]
  Inj[Auth header injector]
  HTTP[HttpTransport]
  API["/v1"]

  Env --> Cfg --> Inj --> HTTP --> API
```

**Decision ADR-P7-AUTH-001 — Env fallback vs config-only**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Config-only always | Explicit | Verbose local scripts | Reject sole |
| B. **Config overrides env; env fills gaps** | 12-factor friendly | Hidden env surprises | **Select** — document precedence |
| C. Env-only | Minimal API | Hard in multi-project process | Reject |

**Precedence:** explicit `createJobinn({ apiKey })` > `JOBINN_API_KEY`. Same for base URL and project ID.

**Decision ADR-P7-AUTH-002 — Base URL required (no silent prod default in library)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Default `https://api.jobinn.dev` in code | Zero config | Wrong env accidents; hard to mirror | Reject for library default |
| B. **Require baseUrl or JOBINN_BASE_URL** | Safe | One more env | **Select** |
| C. Default + `JOBINN_ENV` | Familiar | Implicit | Reject MVP |

Docs/examples may show the public API host; the package must not force it without config/env.

---

## 6. Folder Structure

```text
src/config.ts
src/auth/api-key.ts       # normalize + redact helpers
src/http/headers.ts       # Authorization injection
```

---

## 7. Component Hierarchy

`createJobinn` → `resolveConfig()` → freeze config on client → every `HttpTransport.request` calls `applyAuth(headers, config.apiKey)`.

---

## 8. Data Flow

```text
resolveConfig(input):
  apiKey = input.apiKey ?? env.JOBINN_API_KEY
  baseUrl = normalizeUrl(input.baseUrl ?? env.JOBINN_BASE_URL)
  projectId = input.projectId ?? env.JOBINN_PROJECT_ID
  assert present
  assert tls rules
  return immutable config

request:
  headers.Authorization = "Bearer " + apiKey
  # never merge apiKey into query string
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant App
  participant SDK
  participant API
  App->>SDK: createJobinn({ projectId, baseUrl })
  Note over SDK: reads JOBINN_API_KEY
  App->>SDK: jobs.enqueue(...)
  SDK->>API: Authorization Bearer jk_...
  API-->>SDK: 201 / 401 Problem+JSON
```

```mermaid
sequenceDiagram
  participant WM as WorkerManager
  participant API
  Note over WM: apiKey override jw_...
  WM->>API: claim with worker key
```

---

## 10. Database

**N/A.** Keys verified server-side (hashed at rest per api-keys service). SDK stores key only in memory config.

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY

interface JobinnAuthConfig {
  apiKey: string;
  baseUrl: string;      // e.g. https://api.jobinn.dev
  projectId: string;
}

interface CreateJobinnOptions extends Partial<JobinnAuthConfig> {
  apiKey?: string;
  baseUrl?: string;
  projectId?: string;
  /** Optional additional headers; must not be used to smuggle secrets into logs */
  defaultHeaders?: Record<string, string>;
  allowInsecureHttp?: boolean; // default false; localhost exception separate
}

function resolveConfig(opts: CreateJobinnOptions): JobinnAuthConfig;

function redactSecrets(value: string): string;
// e.g. "Bearer jk_abc...xyz" → "Bearer jk_***"
```

### 11.1 Environment variables (normative)

| Variable | Purpose | Required |
|----------|---------|----------|
| `JOBINN_API_KEY` | API key (`jk_…` or `jw_…`) | If not passed in config |
| `JOBINN_BASE_URL` | API origin without trailing slash preference | If not passed in config |
| `JOBINN_PROJECT_ID` | Project UUID | If not passed in config |

Optional future: `JOBINN_TIMEOUT_MS`, `JOBINN_MAX_TRANSPORT_RETRIES` — document in versioning/config; not auth-critical.

### 11.2 Key kinds (product)

| Prefix (illustrative) | Use |
|-----------------------|-----|
| `jk_…` | Project API key — enqueue/admin per scopes |
| `jw_…` | Worker key — claim/complete preferred |

Exact issuance is api-keys service. SDK should not parse scopes locally beyond optional prefix hint in docs.

---

## 12. API Design

### 12.1 Header

```http
Authorization: Bearer jk_live_...
User-Agent: jobinn-sdk-node/x.y.z
X-Request-Id: ...
```

Do not use `X-Api-Key` as primary (unless OpenAPI later dual-supports — MVP Bearer per P1-09/P2-10).

### 12.2 401 / 403 handling

Map to `JobinnAuthenticationError` / `JobinnPermissionError`. Messages must not echo the key. Suggest checking env and scopes in `detail` only if server sent safe text.

### 12.3 Base URL normalization

- Strip trailing slash  
- Append `/v1` in transport path builder (avoid double `/v1/v1`)  
- Support regional hosts later without SDK major bump if path stable  

### 12.4 Multi-project processes

Create **multiple clients** (one per projectId). Do not mutate `projectId` on a live client (immutable config). **Decision:** immutable clients avoid race bugs.

---

## 13. Events

**N/A.** No auth events emitted by SDK. Server audit logs key use.

---

## 14. Security

| Rule | Detail |
|------|--------|
| Never log secrets | Default log hooks redact Authorization |
| Never commit keys | Examples use env |
| Never ship keys to SPA | Unsupported |
| Memory | Do not write keys to disk caches |
| Debug mode | If `debug: true`, still redact; maybe log key **prefix** only (`jk_live`) |
| CI | Use secrets manager; rotate keys |
| `allowInsecureHttp` | Dangerous; docs warn; CI should not set |

**Decision ADR-P7-AUTH-003 — Redact even in debug**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Debug prints full headers | Easy support | Secret leaks in tickets | Reject |
| B. **Always redact secrets; debug shows status/path/requestId** | Safe | Slightly harder support | **Select** |

---

## 15. Performance

Auth injection is O(1). Do not refresh keys on every request in MVP (static key). Future rotating keys / OAuth tokens would add a `TokenProvider` interface without breaking Bearer injector.

---

## 16. Testing

| Test | Expect |
|------|--------|
| Env only config | Client sends Bearer |
| Explicit overrides env | Explicit wins |
| Missing key | Fail on create or first request — **Select fail on create** |
| Redaction helper | No raw key in output |
| http://localhost allowed | OK |
| http://example.com | Reject unless allowInsecureHttp |

**Decision ADR-P7-AUTH-004 — Fail on create vs lazy**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Lazy fail on first call | Partial construction | Surprising | Reject |
| B. **Validate on createJobinn** | Fast feedback | Needs env at import time in some apps | **Select** |

---

## 17. Future Expansion

| Item | Wave |
|------|------|
| OAuth client credentials | Enterprise |
| Temporary worker tokens | Growth |
| TokenProvider interface | When non-static creds needed |
| Automatic key fingerprint in User-Agent | No — privacy |

---

## 18. Implementation Order

1. resolveConfig + env  
2. URL normalize + TLS checks  
3. Header injector  
4. Redaction helpers  
5. Worker apiKey override  
6. Tests  

---

## 19. Review Checklist

- [x] Bearer API key documented  
- [x] JOBINN_API_KEY / BASE_URL / PROJECT_ID  
- [x] Precedence config > env  
- [x] No silent prod base URL default in library  
- [x] Never log secrets / debug redaction  
- [x] Browser unsupported  
- [x] Worker key override  
- [x] Decisions + alternatives  
- [x] Mermaid diagrams  
- [x] Database N/A  
- [x] Fail fast on create  
- [x] Documentation only  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-AUTH-001 | Config overrides env |
| ADR-P7-AUTH-002 | Require baseUrl/env — no silent default host |
| ADR-P7-AUTH-003 | Always redact secrets |
| ADR-P7-AUTH-004 | Validate credentials on create |

---

## 21. Traceability

P2-10 auth model · P4 api-keys · P1-09 auth schemes · P1-10 security · P7-07 User-Agent.

<!-- P7-EXP-06-authentication.md-1 -->

---

## 22. Failure modes & edge cases

| Scenario | Behavior |
|----------|----------|
| Missing apiKey and env | Fail on `createJobinn` |
| Empty string apiKey | Treat as missing |
| Whitespace-only key | Reject |
| `http://api.example.com` | Reject unless `allowInsecureHttp` |
| `http://localhost:8787` | Allow |
| `https://` with typo host | Fail at network → TransportError |
| Trailing slash baseUrl | Strip |
| baseUrl already ends with `/v1` | Path builder must not double |
| Wrong projectId UUID | Server 404/403 mapped |
| Worker override empty apiKey | Fall back to client key |
| Browser `window` detected | Soft warn in Node build if bundled for browser |
| Key rotated server-side | Subsequent 401; no auto refresh MVP |
| Multiple clients different keys | Supported; immutable each |
| Logging config object | Must redact apiKey |

---

## 23. Anti-patterns / reject list

1. Hardcoding `jk_live_…` in repository examples.  
2. Defaulting baseUrl to production inside the npm package.  
3. Putting API keys in query strings.  
4. Using `localStorage` for keys in SPA with this SDK.  
5. Printing Authorization in debug middleware.  
6. Mutating `client.config.apiKey` after create (immutable).  
7. Shipping worker keys to end-user browsers.  
8. Parsing JWT locally to “optimize” auth (keys are opaque API keys).  
9. Falling back to anonymous unauthenticated calls.  
10. Embedding keys in User-Agent.

---

## 24. Observability & correlation

Auth layer adds Authorization but correlation uses `X-Request-Id` / `traceparent`. Never include key material in telemetry hooks.

```mermaid
flowchart TB
  Cfg[resolveConfig] --> Inj[Bearer injector]
  Inj --> H[HttpTransport]
  H --> API
  H --> Hooks[telemetry without secrets]
  Cfg -->|redact| Logs
```

| Loggable | Not loggable |
|----------|--------------|
| key prefix `jk_live` / `jw_` | full secret |
| projectId | Authorization header |
| baseUrl host | raw env dump |

---

## 25. Mapping to api-keys service & scopes

SDK authenticates with keys issued by [`api-keys/api.md`](../04-backend/api-keys/api.md). SDK does **not** implement key CRUD.

| Operation | Scope family (illustrative) |
|-----------|----------------------------|
| enqueue | jobs write |
| list/get | jobs read |
| claim/complete | worker claim |
| queues admin | queue admin |
| schedules | schedules write/read |

Exact scope strings are server-owned. 403 → PermissionError with server detail.

---

## 26. Worked scenarios

### 26.1 Twelve-factor local dev

```bash
export JOBINN_API_KEY=jk_test_...
export JOBINN_BASE_URL=http://localhost:8787
export JOBINN_PROJECT_ID=...
```

```ts
// DOCUMENTATION ONLY
const jobinn = createJobinn({}); // all from env
```

### 26.2 Multi-tenant process

```ts
// DOCUMENTATION ONLY
const a = createJobinn({ projectId: "proj_a", apiKey: process.env.KEY_A!, baseUrl });
const b = createJobinn({ projectId: "proj_b", apiKey: process.env.KEY_B!, baseUrl });
```

### 26.3 Worker key separation

```ts
// DOCUMENTATION ONLY
const worker = jobinn.worker({
  apiKey: process.env.JOBINN_WORKER_KEY!,
  handlers: { /* ... */ },
});
```

Enqueue path keeps `jk_`; worker uses `jw_` with narrower scopes.

### 26.4 Accidental prod URL in tests

CI must not set prod base URL. Testing doc forbids live prod; auth layer may optionally refuse known prod hosts when `JOBINN_ENV=test` (Growth).

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| Bearer vs raw key header? | Bearer per P1-09 / P2-10. |
| Can we support OAuth now? | Not MVP; TokenProvider later. |
| Is projectId in the key? | Opaque; still require projectId config. |
| Env var names frozen? | Yes for MVP: JOBINN_API_KEY, JOBINN_BASE_URL, JOBINN_PROJECT_ID. |
| Windows env case? | Document case-sensitive Unix; Windows insensitive usually OK. |
| Should SDK read `.env` files? | No — app/runtime loads env (dotenv outside SDK). |
| mTLS? | Enterprise later; not MVP. |

---

## 28. Cross-language env & config

| Lang | Pattern |
|------|---------|
| Node | `process.env` |
| Python | `os.environ` |
| Go | `os.Getenv` |
| Rust | `std::env` |

Precedence identical: explicit config > env. Fail on create if unresolved.

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-AUTH-01 | Bearer injected every request |
| V-AUTH-02 | Config > env precedence |
| V-AUTH-03 | No silent prod default host |
| V-AUTH-04 | TLS rules enforced |
| V-AUTH-05 | Redaction always |
| V-AUTH-06 | Fail on create |
| V-AUTH-07 | Worker override supported |
| V-AUTH-08 | Never query-string auth |

---

## 30. Additional ADRs

### ADR-P7-AUTH-005 — Do not load dotenv inside SDK

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Auto-read `.env` | Convenient | Surprising cwd; security | Reject |
| B. **Env already in process** | 12-factor pure | App must load | **Select** |

### ADR-P7-AUTH-006 — Immutable config object

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Setters for apiKey | Flexible | Races | Reject |
| B. **Freeze config at create** | Safe | Recreate client to rotate | **Select** |

### ADR-P7-AUTH-007 — Localhost HTTP allowlist

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Allow any http if flag | Flexible | Easy misuse | Reject sole |
| B. **Allow localhost/127.0.0.1 without flag; else require allowInsecureHttp** | Dev ergonomics | Still warn | **Select** |

---

## 31. Header assembly order

1. Default headers from config  
2. Per-request headers  
3. User-Agent (SDK wins / overwrites)  
4. X-Request-Id if missing  
5. Authorization last (cannot be overridden by defaultHeaders to strip — **Select: Authorization always from config; ignore conflicting defaultHeaders**)

**Decision ADR-P7-AUTH-008 — Authorization cannot be overridden by defaultHeaders**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Allow override | Escape hatch | Accidental wipe | Reject |
| B. **Always inject from config** | Safe | Less flexible | **Select** |

---

## 32. Security checklist for examples authors

- [x] Uses env vars  
- [x] No real keys  
- [x] Notes browser unsupported  
- [x] Distinguishes jk_ vs jw_ when showing workers  
- [x] Mentions redaction  

---

## 33. Sequence — 401 path

```mermaid
sequenceDiagram
  participant App
  participant SDK
  participant API
  App->>SDK: enqueue
  SDK->>API: Bearer bad
  API-->>SDK: 401 Problem+JSON
  SDK-->>App: AuthenticationError
```

---

## 34. Performance

Static Bearer string concatenation per request is cheap. Do not re-resolve env on every request after create (capture at resolveConfig).

---

## 35. Future TokenProvider sketch

```ts
// DOCUMENTATION ONLY — Growth
interface TokenProvider {
  getToken(): Promise<string>;
}
```

MVP keeps string apiKey only. When added, injector calls provider per request or with cache — without breaking Bearer format.

---

## 36. Review additives

- [x] ADR-P7-AUTH-005..008 accepted  
- [x] Scope family table cites api-keys  
- [x] Localhost allowlist clear  
- [x] Immutable config clear  
- [x] Authorization override ban clear

<!-- P7-EXP-06-authentication.md-2 -->

---

## 37. Key rotation operational guidance

1. Create new key in dashboard / api-keys.  
2. Deploy config with new env var.  
3. Revoke old key.  
4. Recreate SDK clients (immutable config) on process restart or explicit rebuild.  

SDK will not hot-reload env after create.

---

## 38. Threat model (SDK client)

| Threat | Mitigation |
|--------|------------|
| Key in git | Examples use env; scanning |
| Key in logs | Redaction |
| Key in browser | Unsupported |
| MITM | TLS required |
| Confused deputy multi-project | Immutable per-client projectId |

---

## 39. Final validation gate

Precedence, fail-on-create, no silent prod host, localhost allowlist, Authorization non-override, worker override, redaction ADRs accepted.

<!-- P7-EXP-06-authentication.md-3 -->

---

## EXP.A Failure mode encyclopedia (P7-06)


| ID | Failure | Mitigation |
|----|---------|------------|
| A1 | Silent prod host | Require baseUrl |
| A2 | Key in logs | Redaction |
| A3 | Lazy missing key | Fail create |
| A4 | http public host | Reject |
| A5 | defaultHeaders strips auth | Auth always injected |


## EXP.B Edge-case matrix (P7-06)


| Edge | Behavior |
|------|----------|
| IPv6 localhost | Treat as local allowlist |
| baseUrl with userinfo | Reject (secrets in URL) |
| Extremely long key | Pass through; server validates |
| projectId with spaces | Reject client-side |


## EXP.C Anti-patterns deep list (P7-06)


dotenv-in-SDK; browser keys; query auth; mutable config; UA secrets; anonymous mode.


## EXP.D Observability & correlation (P7-06)


Never send key to telemetry. requestId correlation only. Optional hashed key fingerprint in support docs manually — not automatic UA.


## EXP.E P4 / standards mapping tables (P7-06)


P2-10 auth model. P4 api-keys issuance. P1-09 Bearer. P1-10 security. Scopes enforced server-side.


## EXP.F Worked scenarios (P7-06)


### CI with OIDC future

Today: inject JOBINN_API_KEY from secrets manager. Future TokenProvider swaps without changing resources.


## EXP.G Implementer FAQ (P7-06)


| Q | A |
|---|---|
| Multiple Authorization headers? | Single Bearer only |
| Can projectId come from key server-side only? | Still required in config for path nesting |


## EXP.H Cross-language notes (P7-06)


Env names identical. Go: ConfigFromEnv helper. Rust: from_env. Python: create_client() env.


## EXP.I Validation rules (P7-06)


V-AUTH-10 Reject userinfo in URL. V-AUTH-11 Localhost allowlist includes ::1. V-AUTH-12 Redaction tests.


## EXP.J Additional ADRs (P7-06)


### ADR-P7-AUTH-009 — Reject embedded userinfo in baseUrl

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Allow | Weird proxies | Secret in URL | Reject |
| B. **Reject** | Safe | — | **Select** |


## EXP.K Mermaid supplements (P7-06)


```mermaid
flowchart TD
  U[baseUrl] --> L{localhost?}
  L -->|yes| OK[allow http]
  L -->|no| T{https?}
  T -->|yes| OK2[ok]
  T -->|no| F{allowInsecureHttp?}
  F -->|yes| W[warn+allow]
  F -->|no| X[reject]
```


## EXP.L Review additives (P7-06)


- [x] userinfo rejection ADR  
- [x] localhost IPv6 noted

<!-- P7-EXP-06-authentication.md-4 -->

---

## EXP.M Environment variable formal grammar

| Name | Pattern | Example |
|------|---------|---------|
| JOBINN_API_KEY | non-empty opaque | `jk_test_…` / `jw_test_…` |
| JOBINN_BASE_URL | absolute URL | `https://api.jobinn.dev` |
| JOBINN_PROJECT_ID | project id string/UUID | from dashboard |

Resolution algorithm:

1. Read explicit create options.  
2. For each missing field, read env.  
3. Normalize baseUrl (trim, strip trailing slash, reject userinfo).  
4. Apply TLS allowlist rules.  
5. Freeze config.  

If any required field missing → throw configuration/auth error with **no** secret values in message.

---

## EXP.N Scope denial UX

When server returns 403, SDK surfaces PermissionError. Suggested operator checklist (docs only): verify key kind (jk vs jw), project membership, scope grants on api-keys service, and that worker paths are not called with enqueue-only keys.

---

## EXP.O Multi-client lifecycle

```mermaid
stateDiagram-v2
  [*] --> Resolved: createJobinn
  Resolved --> Active: requests
  Active --> Active: enqueue/claim
  Active --> [*]: process exit
  note right of Resolved: rotate = create new client
```

No dispose required for MVP beyond dropping references; HTTP keepalive may need explicit close Growth.

---

## EXP.P FAQ extras

| Q | A |
|---|---|
| Can baseUrl include path prefix beyond host? | Prefer origin only; path builder adds `/v1` |
| Regional hosts? | Same SDK; different baseUrl env |
| Shared worker key across projects? | Forbidden server-side typically; use per-project clients |

---

## EXP.Q Validation extras

- [x] Grammar table reviewed  
- [x] Scope denial UX notes  
- [x] Lifecycle diagram  
- [x] Word-count depth for Staff review

<!-- P7-EXP-06-authentication.md-5 -->

---

## EXP.R Operator runbook — rotating keys without downtime

1. Issue new key with identical scopes.  
2. Dual-run: some processes on old, some on new during rolling deploy.  
3. Confirm no 401 spikes via requestId samples.  
4. Revoke old key.  
5. Ensure no leftover hardcoded keys in serverless env consoles.

SDK clients must be recreated to pick up new env values after restart — they do not watch the filesystem for `.env` changes.

## EXP.S Final depth note

Authentication is the highest-risk surface for secret leakage. Prefer boring defaults: Bearer, env, fail-fast, redact-always, TLS-on, browser-off. All ADRs in this document exist to keep those defaults intact across language ports 10–13.
