# Coding Standards — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P1-01` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft complete |
| **Owner** | Principal Software Architect / Staff Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), Phase 0 (`JOBINN-P0-*`), especially **PC-01** |
| **Blocks** | All implementation; informs Phase 2–12 |

---

## 1. Purpose

This document defines **how Jobinn code is written** so that every service, worker, SDK, CLI, and dashboard module shares one quality bar comparable to Stripe, Vercel, Supabase, and GitHub.

It exists to protect:

- **PC-01** — north-star DX `await jobs.enqueue(...)` remains a thin, trustworthy client over a disciplined backend  
- **MASTER_PROMPT** invariants — Clean Architecture, DDD, SOLID, DI, configurable, no hardcoding, zero business logic in controllers  
- **Polyglot readiness** — TypeScript/Node is primary; rules map to Go/Python/Rust without rewriting culture  

**Documentation only.** Snippets below are normative examples for humans and future linters — not application source.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CS-G1 | One language policy and style toolchain | CI fails on format/lint drift |
| CS-G2 | Complexity, nullability, and async rules prevent “clever” hot paths | Cyclomatic / nesting gates in review |
| CS-G3 | DI + configuration mandatory; hardcoding banned | Ban-list greps + DI composition roots only |
| CS-G4 | Package purity: domain free of frameworks | Dependency rules (`05`) enforceable |
| CS-G5 | Comments/docs explain *why*; code explains *what* | Review checklist passes |
| CS-G6 | Ownership clear for blast-radius changes | CODEOWNERS maps to packages |

---

## 3. Scope

### 3.1 In scope

- Languages and runtime targets  
- Formatter / linter policy  
- Complexity, immutability, nullability, async  
- DI, controllers, package purity  
- Comments, docs, forbidden patterns  
- Code ownership  
- Good/bad documentation snippets  

### 3.2 Out of scope

- Exact ESLint rule IDs as checked-in config (Phase 8/9 encode)  
- Error taxonomy (→ `06-error-handling.md`)  
- Logging field schemas (→ `07-logging-standards.md`)  
- Test pyramid numbers (→ `11-testing-standards.md`)  
- Frontend design tokens (→ Phase 5; naming in `02`)  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| CS-R01 | TypeScript is primary backend + SDK language for v1 | P0 |
| CS-R02 | All production TS uses `strict` and explicit return types on exported functions | P0 |
| CS-R03 | Business logic lives in domain/application layers only | P0 |
| CS-R04 | All external I/O behind ports (interfaces); adapters implement ports | P0 |
| CS-R05 | No hardcoded secrets, URLs, limits, feature flags, tenant IDs, or queue names | P0 |
| CS-R06 | Dependencies injected at composition roots; no service locators in domain | P0 |
| CS-R07 | Async boundaries explicit; no floating promises | P0 |
| CS-R08 | Public APIs (SDK/HTTP) designed for polyglot clients | P0 |
| CS-R09 | Formatter + linter mandatory in CI | P0 |
| CS-R10 | Complexity and file-size budgets enforced in review (and later CI) | P1 |

---

## 5. Architecture (Standards Architecture)

Coding standards sit above language syntax and below system architecture:

```mermaid
flowchart TB
  subgraph Law["Coding Law"]
    LANG[Language policy]
    STYLE[Format + Lint]
    PURE[Purity + DI]
    ASYNC[Async + Null]
  end

  subgraph Layers["Clean Architecture (see 04)"]
    DOM[Domain]
    APP[Application]
    ADP[Adapters]
    INF[Infrastructure]
  end

  LANG --> STYLE
  STYLE --> PURE
  PURE --> DOM
  PURE --> APP
  ASYNC --> APP
  ADP --> INF
  DOM -.->|no framework imports| X[Banned]
```

### 5.1 Decision: TypeScript/Node primary; polyglot SDKs secondary

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Go-first platform | Excellent workers | Weaker DX for JS app backends; slower MVP | Reject for beachhead |
| B. Multi-language equal day-1 | Fairness | Dilutes quality; breaks PC-01 speed | Reject |
| C. TS/Node primary; Go/Python/Rust SDK annexes | Matches PC Vision VR-09; Stripe-like deepening | Temporary TS bias | **Select** |

**Polyglot mapping note:** Rules that say “interface,” “readonly,” or “Promise” map to ports/traits, immutability by convention, and Futures/async in other languages. Semantic law > syntax.

### 5.2 Decision: Prettier + ESLint (flat config) as style toolchain

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Biome only | Fast; one tool; great DX | Weaker ecosystem for architectural plugins; TS type-aware depth varies | Strong alternative — defer |
| B. Prettier + ESLint (legacy .eslintrc) | Familiar | Config sprawl; slow | Reject |
| C. Prettier + ESLint flat config + selective plugins | Mature plugins (`import`, `boundaries`, `@typescript-eslint`); Stripe/Vercel-familiar | Two tools; slower than Biome | **Select** |
| D. No formatter (editor-only) | Freedom | Drift; PR noise | Reject |

**Tradeoffs accepted:** Slightly slower CI than Biome; gain battle-tested type-aware lint and import-boundary plugins that pair with `05-dependency-rules.md`. Revisit Biome when architectural lint parity is proven.

**Policy:**

- Prettier owns formatting (no style debates in PR).  
- ESLint owns correctness, TS hygiene, import order, and architectural boundaries.  
- `eslint-config` lives in `packages/config` (see `03-folder-structures.md`).  
- No disabling rules without issue link + expiry date in comment.

---

## 6. Folder Structure (where standards apply)

Standards apply to the monorepo trees defined in `03-folder-structures.md`:

```text
apps/*          # api, worker, dashboard, cli — composition roots + adapters
packages/*
  domain-*      # pure domain
  application-* # use cases
  infra-*       # adapters
  sdk-*         # public clients (PC-01 surface)
  ui / config   # shared
```

**Composition roots only** wire DI. Domain packages never import apps.

---

## 7. Component Hierarchy (code units)

| Level | Unit | Rule |
|-------|------|------|
| 1 | Workspace package | One primary responsibility; clear public `index` exports |
| 2 | Module / folder | Cohesive feature or layer slice |
| 3 | File | One primary export preferred; max size budget |
| 4 | Type / class / function | SOLID; testable in isolation |
| 5 | Statement | No nested side effects without explicit boundary |

---

## 8. Data Flow (Change → Enforcement)

```mermaid
sequenceDiagram
  participant Dev as Engineer
  participant Editor as Editor hooks
  participant CI as CI
  participant Rev as Reviewer

  Dev->>Editor: Save / pre-commit format+lint
  Dev->>CI: Push PR
  CI->>CI: Prettier check + ESLint + typecheck
  CI->>Rev: Green checks required
  Rev->>Rev: Complexity, DI, no business logic in adapters
  Rev-->>Dev: Request changes citing JOBINN-P1-01
```

---

## 9. Sequence Diagram — Request through Clean layers

Illustrates **zero business logic in controllers** for an enqueue path (product contract PC-01):

```mermaid
sequenceDiagram
  participant C as HTTP Controller / SDK Adapter
  participant UC as EnqueueJobHandler (Application)
  participant D as Job Aggregate (Domain)
  participant R as JobRepository Port
  participant O as Outbox Port
  participant Infra as Postgres Adapter

  C->>UC: command (dto already validated at edge)
  UC->>D: create / enforce invariants
  D-->>UC: Job + DomainEvents
  UC->>R: save(job)
  UC->>O: write(events)
  R->>Infra: SQL
  O->>Infra: SQL
  UC-->>C: result DTO
  Note over C: map errors; no retry policy decisions here
```

---

## 10. Database

**N/A for coding style.** Persistence adapters must still obey purity: SQL/ORM stays in infrastructure; domain uses repository ports. Table naming → `02-naming-conventions.md`.

---

## 11. Interfaces (normative TypeScript sketches)

### 11.1 Ports live in domain/application; adapters implement

```ts
// DOCUMENTATION CONTRACT ONLY — not implementation source

/** Application port — infrastructure implements */
export interface JobRepository {
  save(job: Job): Promise<void>;
  findById(tenantId: TenantId, jobId: JobId): Promise<Job | null>;
}

/** Use case input — immutable command */
export type EnqueueJobCommand = Readonly<{
  tenantId: string;
  jobType: string;
  payload: Readonly<Record<string, unknown>>;
  options?: Readonly<{
    delayMs?: number;
    priority?: number;
    idempotencyKey?: string;
  }>;
}>;
```

### 11.2 DI composition root (apps only)

```ts
// apps/api/src/composition-root.ts — DOCUMENTATION SKETCH
export function createApiContainer(config: AppConfig): ApiContainer {
  const db = createDb(config.database);
  const jobs: JobRepository = new PostgresJobRepository(db);
  const enqueue = new EnqueueJobHandler(jobs, /* clocks, ids, outbox */);
  return { enqueue };
}
```

**Forbidden:** importing `createApiContainer` from domain packages; ambient globals; `getService('JobRepository')` inside domain.

---

## 12. API Design

**N/A as HTTP standard** (→ Wave B `09-api-standards.md`). Coding rule that applies to API handlers:

- Handlers validate transport → map to commands/queries → call application → map result/errors.  
- No domain imports of Express/Fastify/Hono types.  
- SDK public surface must remain expressible as `await jobs.enqueue(...)` (PC-01).

---

## 13. Events

**N/A for emission catalogs** (→ `04-architecture-rules.md`). Coding rule:

- Domain events are plain immutable records created inside aggregates/domain services.  
- Integration events created in application/outbox adapters — never by leaking ORM entities.

---

## 14. Languages & Runtime Policy

| Surface | Language | Notes |
|---------|----------|-------|
| API, worker, control plane | TypeScript on Node LTS | Primary |
| Dashboard | TypeScript + React | Design tokens later; no hardcoded colors (MASTER_PROMPT) |
| CLI | TypeScript | Shares packages with API where safe |
| Public SDK v1 | TypeScript | PC-01 home |
| Future SDKs | Go, Python, Rust | Mirror naming + semantics; language idioms OK |
| Infra as code | Decided in Phase 8 | Not application logic |

**Version policy:** Pin Node LTS in `.nvmrc` / `package.json` engines via config package — never scattered magic numbers in app code.

---

## 15. Style: Formatter & Linter Detail

| Concern | Tool | Ownership |
|---------|------|-----------|
| Formatting | Prettier | `packages/config/prettier` |
| Lint | ESLint flat | `packages/config/eslint` |
| Types | `tsc --noEmit` project refs | Each package |
| Import boundaries | ESLint plugin + dependency-cruiser (see `05`) | CI |

**Editor:** format on save recommended; CI is source of truth.

**Ignore:** generated code, lockfile, `dist`, coverage — never ignore `src` to silence architecture violations.

---

## 16. Complexity Limits

| Metric | Soft limit | Hard limit | Action over hard |
|--------|------------|------------|------------------|
| Cyclomatic complexity / function | 8 | 12 | Split; Strategy/Specification |
| Nesting depth | 3 | 4 | Early return; extract |
| Function LOC (ex. blanks/comments) | 40 | 80 | Extract |
| File LOC | 300 | 500 | Split module |
| Parameters | 3 | 5 | Parameter object |
| Concrete class dependencies | 3 | 5 | Facade / aggregate services via ports |

**Decision:** Soft limits are review nits; hard limits block merge unless RFC exception with expiry.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. No numeric limits | Trust seniors | Inconsistent | Reject |
| B. Hard-only zero exceptions | Pure | Blocks legitimate parsers | Reject |
| C. Soft + hard + RFC escape | Pragmatic | Process overhead | **Select** |

---

## 17. Immutability

| Rule | Detail |
|------|--------|
| Prefer `Readonly<T>`, `readonly` arrays/tuples | Especially commands, events, config |
| Domain entities mutate via methods | No public field writes from application |
| Never mutate shared arrays/maps across async boundaries | Copy-on-write or structuredClone at edges |
| Config objects frozen at load | `Object.freeze` deep or zod parse → readonly |

**Bad (documentation):**

```ts
function applyRetry(job: any) {
  job.attempts++; // shared mutable bag
  return job;
}
```

**Good (documentation):**

```ts
function applyRetry(job: Job): Job {
  return job.withAttempt(job.attempts + 1);
}
```

---

## 18. Nullability

| Rule | Detail |
|------|--------|
| `strictNullChecks` required | No optional escape hatches in tsconfig per package |
| Prefer `T \| null` for absent domain values | Avoid `undefined` in domain models (map at edges) |
| Ban non-null assertions `!` except tests with comment | Prefer narrowing |
| Optional config vs required | Fail fast at startup if required missing |
| SDK public types | Explicit optional fields; never `any` |

**Decision: `null` in domain, `undefined` only for JS optional properties at DTO edges.**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `undefined` everywhere | Idiomatic JS | Ambiguous absent vs unset | Reject for domain |
| B. `null` domain + edge mapping | Clear semantics | Conversion cost | **Select** |
| C. Option/Maybe monad library | Pure | Cognitive load; polyglot mismatch | Reject for v1 |

---

## 19. Async Rules

| Rule | Detail |
|------|--------|
| All async functions return `Promise<T>` explicitly on exports | |
| No floating promises | `no-floating-promises` error |
| `await` in parallel with `Promise.all` only when independent | Document ordering needs |
| Never block event loop with sync CPU > few ms | Offload or chunk |
| Cancellation | Accept `AbortSignal` on long I/O ports |
| Retries | Only in application policies / infra resilience — not random `catch` in controllers |
| Time | Inject `Clock` port — never `Date.now()` in domain |

**Bad:**

```ts
async function handle(req, res) {
  save(job); // floating
  res.json({ ok: true });
}
```

**Good:**

```ts
async function handle(req, res, enqueue: EnqueueJobHandler) {
  const result = await enqueue.execute(toCommand(req));
  res.status(202).json(toResponse(result));
}
```

---

## 20. Dependency Injection (Mandatory)

| Rule | Detail |
|------|--------|
| Constructor injection preferred | Clear deps |
| Composition root per app (`api`, `worker`, `cli`) | Single wiring site |
| Interface segregation | Small ports |
| No DI container magic in domain | Domain is plain TS |
| Configurable lifetimes | Singleton for db pools; transient for handlers if stateful |
| Testing | Substitute fakes at root |

**Decision: lightweight manual composition + optional typed container in apps.**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Full NestJS-style DI everywhere | Batteries | Framework leaks; fights Clean Architecture | Reject as domain standard |
| B. Manual wiring only | Pure | Verbose at scale | Acceptable for small apps |
| C. Manual + thin typed container at edges | Testable; replaceable | Discipline required | **Select** |

---

## 21. Controllers & Transport Adapters — Zero Business Logic

Allowed in controllers/gateways:

- Auth context extraction (via middleware port results)  
- DTO parse/validate (schema at edge)  
- Map to command/query  
- Invoke application handler  
- Map result to HTTP/RPC/SDK shape  
- Map errors to transport codes (using shared mapper)  

Forbidden in controllers:

- Retry/backoff decisions  
- Billing entitlement math  
- Queue selection algorithms  
- Tenant isolation rules beyond trusting verified auth context  
- Direct DB/queue client usage  

This upholds MASTER_PROMPT: **Zero business logic in controllers.**

---

## 22. Package Purity

| Package kind | May import | Must not import |
|--------------|------------|-----------------|
| Domain | Other domain pure types (same BC carefully) | Frameworks, HTTP, DB, SDK, React |
| Application | Domain, ports | Concrete infra, Express, Prisma client |
| Infrastructure | Application ports, domain types as needed | React; other BC internals without ACL |
| Apps | Everything via composition | — |
| SDK public | Minimal deps; stable types | Server infra |

See `05-dependency-rules.md` for enforcement.

---

## 23. Comments & Documentation

| Do | Don't |
|----|-------|
| Explain invariants, race edges, security | Restate code |
| Link to `JOBINN-P*` / ADR / RFC | TODO without owner + date |
| Document public SDK with examples aligned to PC-01 | Copy-paste outdated metaphors (`pushToQueue` as primary) |
| Prefer self-explanatory names | Clever one-letter names in prod |

**JSDoc** required on all **exported** public SDK and package API symbols.

---

## 24. Forbidden Patterns

| Pattern | Why forbidden | Replace with |
|---------|---------------|--------------|
| Hardcoded URLs, keys, limits | Configurability invariant | Config + secrets manager |
| `any` in prod code | Type safety | `unknown` + narrow |
| Business logic in React components for domain rules | Wrong layer | Application APIs |
| Cross-tenant queries without tenant predicate | PC-07 | Mandatory tenant scope in repos |
| Catch-all `catch (e) {}` | Hides failures | Typed errors + log/metric |
| Global mutable singletons for domain services | Hidden coupling | DI |
| `// @ts-ignore` without issue | Rot | Fix types or isolate |
| Premature `any`-typed event buses | Undebuggable | Typed events |
| SDK throwing raw infra errors | Breaks DX trust | Mapped Jobinn errors (Wave B) |
| Feature flags inline string soup | Drift | Central flag port + naming (`02`) |

---

## 25. Code Ownership

| Area | Owner role | Review requirement |
|------|------------|--------------------|
| `packages/domain-*` | Domain stewards (Staff+) | ≥1 Staff Eng |
| `packages/sdk-*` | SDK owners | Staff + DX review for PC-01 |
| `apps/api`, `apps/worker` | Platform backend | Peer + architecture on boundary changes |
| `apps/dashboard` | Frontend | Design-system aware |
| `packages/config` | Staff Eng | Changes affect all — high bar |
| Security-sensitive adapters | Security + Staff | Mandatory |

Future `CODEOWNERS` must mirror this table. Ownership ≠ bottleneck: owners define standards and review risk, not write every line.

---

## 26. Good vs Bad Examples (documentation snippets)

### 26.1 Enqueue use case purity

**Bad — logic in controller + hardcoded limit:**

```ts
app.post('/jobs', async (req, res) => {
  if (req.body.payload.length > 256000) return res.status(400).end();
  await redis.lpush('queue:' + req.body.queue, JSON.stringify(req.body));
  res.json({ ok: true });
});
```

**Good — edge maps; application decides via config ports:**

```ts
app.post('/v1/jobs', async (req, res) => {
  const cmd = await mapEnqueueRequest(req); // validate + auth context
  const result = await enqueueHandler.execute(cmd);
  res.status(202).json(serialize(result));
});
```

### 26.2 DI vs import of concrete DB

**Bad:**

```ts
import { prisma } from '../../infra/prisma';
export class EnqueueJobHandler {
  async execute(cmd: EnqueueJobCommand) {
    await prisma.job.create({ data: { ...cmd, maxAttempts: 5 } });
  }
}
```

**Good:**

```ts
export class EnqueueJobHandler {
  constructor(
    private readonly jobs: JobRepository,
    private readonly policy: RetryPolicyPort,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}
  async execute(cmd: EnqueueJobCommand): Promise<EnqueueJobResult> {
    const job = Job.enqueue({ ...cmd, retry: this.policy.defaults(), now: this.clock.now(), id: this.ids.newJobId() });
    await this.jobs.save(job);
    return { jobId: job.id };
  }
}
```

### 26.3 SDK north-star (PC-01)

**Bad primary DX:**

```ts
await client.queues.get('default').producer.send({ type: 'email', body });
```

**Good primary DX:**

```ts
await jobs.enqueue('email.send', { to, templateId });
```

---

## 27. Security

| Topic | Coding rule |
|-------|-------------|
| Secrets | Never in source; config/env via validated schema |
| PII in payloads | Do not log raw payloads; redaction helpers (Wave B) |
| TenantId | Required on every command touching tenant data |
| Crypto | Only via approved libs in infra; never roll crypto in domain |
| Dangerous APIs | `eval`, dynamic `Function`, unchecked `child_process` banned in product code |

---

## 28. Performance

| Rule | Rationale |
|------|-----------|
| Avoid sync FS/network in request path | Node event loop |
| Allocation discipline in worker hot loops | Throughput product claim |
| Prefer structured cloning at boundaries only | Cost |
| Ban accidental `JSON.parse` thrash in tight loops | Measure first |
| SDK: minimal dependencies | Install & cold-start DX |

Numeric SLOs are Phase 2+; coding standards prevent obvious anti-patterns.

---

## 29. Testing (coding implications)

| Expectation | Detail |
|-------------|--------|
| Domain pure unit tests | No DB |
| Application tests with fakes | Ports mocked |
| Adapter contract tests | Against Testcontainers later |
| Controllers thin | Snapshot mapping only |
| No production logic only reachable via e2e | Pyramid (Wave B) |

Every PR that adds domain invariant must add/adjust unit tests.

---

## 30. Future Expansion

| Item | When |
|------|------|
| Biome evaluation ADR | After 2 quarters CI time metrics |
| Rust worker hot path | If perf evidence demands |
| Language-specific annex files | First Go/Python SDK |
| Automated complexity CI | After ESLint baselines stable |
| React Compiler conventions | Dashboard scale-up |

---

## 31. Implementation Order

1. Agree Prettier + ESLint decision (this doc).  
2. Create `packages/config` skeletons in Phase 12 (not now).  
3. Encode hard complexity/forbidden greps in CI (Phase 8/9).  
4. Train reviewers on controller purity + DI.  
5. Apply to first `apps/api` vertical slice.  
6. Extend to worker, SDK, dashboard.  
7. Polyglot annex when second SDK starts.

---

## 32. Review Checklist

- [x] Types strict; no unjustified `any` / `!`  
- [x] Prettier + ESLint clean  
- [x] Complexity within budgets or RFC linked  
- [x] No business logic in controllers/adapters beyond mapping  
- [x] Ports + DI; no hardcoded config  
- [x] Async correct; no floating promises  
- [x] Domain pure of frameworks  
- [x] Public SDK examples still read as `await jobs.enqueue(...)` (PC-01)  
- [x] Tests for new invariants  
- [x] Ownership reviewers listed  
- [x] Security: tenant scope + no secrets  

---

## 33. Change Control

RFC required to: switch formatter family; relax hard complexity; allow framework types in domain; change nullability policy. Typo fixes: normal PR citing `JOBINN-P1-01`.


---

## 34. TypeScript Compiler Baseline (normative)

| Flag | Value | Rationale |
|------|-------|-----------|
| `strict` | true | Non-negotiable |
| `noUncheckedIndexedAccess` | true | Safer arrays |
| `exactOptionalPropertyTypes` | true (preferred) | Optional clarity |
| `noImplicitOverride` | true | Class safety |
| `useUnknownInCatchVariables` | true | |
| `verbatimModuleSyntax` | true (ESM) | Align package type module |

Per-package `tsconfig` extends `@jobinn/config/tsconfig.base.json`.

---

## 35. React / Dashboard Coding Notes

| Rule | Detail |
|------|--------|
| No domain imports | Use SDK/API |
| No hardcoded colors/spacing | Tokens (Phase 5) |
| Feature folders | `features/<area>` |
| Data fetching | Prefer server/API client boundaries; no Prisma |
| A11y | Keyboard + labels required for interactive controls |

---

## 36. Worker-Specific Coding Rules

| Rule | Detail |
|------|--------|
| Graceful shutdown | Drain in-flight; respect lease |
| Heartbeats | Via ports; not ad-hoc redis in handlers |
| Handler isolation | One job failure must not crash process without supervision policy |
| CPU-heavy work | Chunk or isolate; don’t block event loop |

---

## 37. Configuration Loading Standard

```ts
// DOCUMENTATION SKETCH
const ConfigSchema = z.object({
  databaseUrl: z.string().url(),
  queueBroker: z.enum(['redis', 'sqs']),
  maxPayloadBytes: z.number().int().positive(),
});
export type AppConfig = Readonly<z.infer<typeof ConfigSchema>>;
```

| Rule | Detail |
|------|--------|
| Parse once at boot | Fail fast |
| Freeze config | Immutability |
| Domain receives VOs/policy objects | Not `process.env` |

---

## 38. Public Error Surface Discipline (preview)

SDK and HTTP must not leak `ECONNRESET` strings to developers as primary UX. Map to stable Jobinn error codes in Wave B; coding rule now: **catch at adapter boundary**.

---

## 39. Example PR Description Checklist (authors)

- [x] Layer placement justified  
- [x] Ports updated if I/O added  
- [x] Config keys documented  
- [x] PC-01 examples still valid  
- [x] Tests updated  
