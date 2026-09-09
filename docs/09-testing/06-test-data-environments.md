# P10-06 — Test Data & Environments (Fixtures, Seeds, Isolation)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-06` |
| **Phase** | 10 — Testing |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | QA Architect / Staff Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-test-strategy-pyramid.md`](./01-test-strategy-pyramid.md), [`02-unit-testing.md`](./02-unit-testing.md), [`03-integration-testing.md`](./03-integration-testing.md), [`05-e2e-testing.md`](./05-e2e-testing.md), [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), Phase 0 **PC-07**, [`JOBINN-P3-01`](../03-database/01-data-architecture-tenancy.md), [`JOBINN-P3-10`](../03-database/10-retention-deletion-policies.md), [`JOBINN-P9-01`](../08-devops/01-environments.md) |
| **Blocks** | Phase 12 factory kit + seed harness + ephemeral env recipes |
| **Rule** | **Documentation only.** Fixture strategies and env contracts — no seed SQL dumps as SoT. |

---

## 1. Purpose

This document freezes **test data strategy** and **test environment isolation** for Jobinn: how factories and seeds create tenant-safe data, how ephemeral environments are provisioned, how PR/CI/preview/staging differ for *verification* (not product tenant envs), and how PC-07 multi-tenancy is encoded into every fixture path.

Bad test data is a leading cause of flake, false greens, and security bugs (org A data leaking into org B asserts). P1-11 already bans shared mutable staging DBs and secrets in fixtures. This playbook makes those laws operable across unit, integration, and e2e — aligned with P9-01 environment ladder (**local / preview / staging / prod**) without conflating platform envs with customer `development`/`production` project environments.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DATA-G1 | Factories are the primary seed mechanism | Test-kit adoption |
| DATA-G2 | Every fixture carries explicit org/project | PC-07 audits pass |
| DATA-G3 | Ephemeral envs for automated tests | No shared mutable DB |
| DATA-G4 | Clear data classification per platform env | P9-01 alignment |
| DATA-G5 | Isolation modes documented (truncate, tx, namespace) | Harness implements |
| DATA-G6 | Redaction & secret policy enforced | Scan clean |
| DATA-G7 | Scenario packs for critical path reusable | E2E-01..05 seeds |

### 2.1 Non-goals

- Production analytics datasets.
- Permanent anonymized prod clones without legal (default **forbid**).
- Customer-visible “test mode” product feature design (may exist later; not this doc’s UX).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Factory & builder strategy | Cross-link P10-02; deepen scenarios |
| Seed packs | Minimal, rich, isolation pairs |
| Isolation techniques | Container, schema, truncate, tx, Redis flush |
| Environment matrix | local, CI ephemeral, preview, staging soak, prod probes |
| Data classification | synthetic, scrubbed, forbidden |
| Lifecycle of test data | create, use, destroy, retain artifacts |
| Multi-tenant patterns | orgA/orgB pairs, project scoping |
| Performance data | When allowed (nightly only) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Prod backup restores | P9-09 |
| Chaos data corruption | Wave C |
| Billing meter realism | Growth |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| DATA-R01 | Prefer factories over static JSON for aggregates | P0 |
| DATA-R02 | `organization_id` + `project_id` required on tenant rows in fixtures | P0 |
| DATA-R03 | Automated tests never use shared mutable staging/prod DBs | P0 |
| DATA-R04 | Secrets never appear in committed fixtures; raw API keys only in memory/ephemeral | P0 |
| DATA-R05 | Isolation reset between tests (truncate/tx/flush) | P0 |
| DATA-R06 | E2E seed harness non-prod only | P0 |
| DATA-R07 | Cross-tenant pair helpers standard (`twoOrgs()`) | P0 |
| DATA-R08 | Scenario packs versioned for critical path | P0 |
| DATA-R09 | Data classification labels on env docs | P0 |
| DATA-R10 | Flake caused by data races quarantined ≤48h with root-cause isolation fix | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| DATA-NFR-01 | Seed time for critical path | Seconds |
| DATA-NFR-02 | Reset time | Prefer < 1s per test amortized |
| DATA-NFR-03 | Artifact retention | Failure logs ≤7–30 days policy |

---

## 5. Architecture

### 5.1 Decision: synthetic-first data

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Copy prod → staging regularly** | Realistic | Legal/PII risk; couples tests to prod shape | **Reject default** |
| **B. Synthetic factories only** | Safe, deterministic | May miss weird payloads | **Select default** |
| **C. Scrubbed prod subsets** | Edge realism | Costly process | Optional rare, legal-gated |

**Selected (ADR-P10-DATA-001):** Synthetic factories/seeds for all automated suites. Scrubbed prod only via explicit Security+Legal approval — never in PR CI.

### 5.2 Decision: environment vs data plane

| Platform env (P9-01) | Automated test data | Notes |
|----------------------|---------------------|-------|
| local | Synthetic ephemeral Compose/Testcontainers | Dev loops |
| CI ephemeral | Synthetic | PR gates |
| preview | Synthetic per PR namespace | Destroy on close |
| staging | Synthetic + canary | Release soak — not PR contention DB |
| prod | Synthetic canary probes only | Never customer data in tests |

**Do not** confuse customer project env `production` with platform `prod`.

### 5.3 Decision: shared reference data

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Global seed applied once forever | Fast | Drift, races | Reject |
| Per-test build | Safe | Verbose | **Select** with factories |
| Per-file seed | Balanced | Order dependence risk | Accept carefully |

### 5.4 Decision: deterministic IDs

Use injectable IdGenerator in unit; in integration/e2e prefer UUIDv7 from system **but** record returned ids — do not hardcode random ids in asserts. Snapshot tests must inject stable ids.

---

## 6. Folder Structure

```text
tools/test/
  factories/
  scenarios/
    critical-path/
      enqueue-execute-observe
      retry-dlq
      revoke-key
      cross-tenant
  redaction/
  isolation/
packages/*/tests/**/fixtures/   # rare goldens only
e2e/fixtures/                   # thin wrappers calling scenarios
```

Committed JSON allowed for **contract error goldens** (P10-04), not for org/job graphs.

---

## 7. Component Hierarchy

```text
TestDataPlane
├── Factories (P10-02)
├── ScenarioPacks
│   ├── CriticalPathScenarios
│   ├── IsolationScenarios
│   └── PerfScenarios (@nightly)
├── IsolationController
│   ├── PostgresReset
│   ├── RedisFlush
│   └── NamespaceTeardown
├── EnvProvisioner
│   ├── Local
│   ├── CiEphemeral
│   └── Preview
└── RedactionFilter
```

---

## 8. Data Flow

### 8.1 Unit

```text
Factory.build → domain act → assert → discard (GC)
```

No persistence.

### 8.2 Integration

```text
reset → factory seed → adapter act → assert SQL/Redis → reset
```

### 8.3 E2E

```text
provision env → scenario seed via harness → exercise → artifacts → destroy env
```

### 8.4 Staging canary (release)

```text
synthetic canary org → enqueue→execute→observe → alert on fail → no customer orgs
```

---

## 9. Mermaid

### 9.1 Data classification

```mermaid
flowchart TB
  SYN[Synthetic factories] --> PR[PR CI]
  SYN --> PRE[Preview]
  SYN --> STG[Staging canary]
  SCR[Scrubbed prod] -->|legal gate only| RARE[Rare investigations]
  PROD[Customer prod data] -->|forbidden| X[Automated tests]
```

### 9.2 Isolation lifecycle

```mermaid
sequenceDiagram
  participant T as Test
  participant I as IsolationController
  participant PG as Postgres
  participant RD as Redis

  T->>I: beforeEach
  I->>PG: truncate tenant tables
  I->>RD: FLUSHDB index
  T->>T: seed factories
  T->>T: act/assert
  T->>I: afterEach optional
```

### 9.3 Cross-tenant scenario

```mermaid
flowchart LR
  A[OrgA ProjectA] --> JA[JobA]
  B[OrgB ProjectB] --> JB[JobB]
  JA --> Neg[Assert A cannot read JB]
  JB --> Neg2[Assert B cannot read JA]
```

---

## 10. Database

| Strategy | Use when | Notes |
|----------|----------|-------|
| Testcontainers PG | Integration/e2e | Primary |
| Schema-per-worker | Parallel CI | Prefix `t_wN_` |
| Truncate cascade helper | Between tests | FK-aware order |
| Transaction rollback | Pure SQL adapter tests | Not with Redis multi-conn |
| Migrated empty | Cold start | Once per job |
| Snapshots/templates | Optional speed | Document invalidate on migration |

**Retention:** Test DBs are ephemeral; do not apply P3-10 product retention to CI DBs. Artifact logs follow ops retention.

---

## 11. Interfaces

### 11.1 ScenarioPack interface

| Method | Meaning |
|--------|---------|
| `seedCriticalPathHappy()` | org, project, key, queue, worker handler |
| `seedRetryDlq()` | failing handler + short policy |
| `seedRevokedKey()` | active+revoked keys |
| `seedCrossTenantPair()` | orgA/orgB jobs |

Returns handles: `{ orgA, orgB, apiKey, jobIds, urls }`.

### 11.2 IsolationController

| Method | Meaning |
|--------|---------|
| `resetAll()` | PG + Redis |
| `resetTenant(orgId)` | Optional selective |
| `teardownEnv()` | Destroy containers/namespace |

### 11.3 EnvProvisioner

| Method | Meaning |
|--------|---------|
| `up()` | Start stack; return endpoints |
| `healthWait()` | Readiness |
| `down()` | Destroy |

---

## 12. API Design

**Product API N/A.** Non-prod seed APIs (from P10-05):

| Route | Guard |
|-------|-------|
| `/test/seed/*` | Non-prod build flags; network policies deny on prod |
| Admin impersonation | Forbidden in automated seeds |

Never expose seed routes on prod ingress.

---

## 13. Events

| Concern | Data rule |
|---------|-----------|
| Event fixtures | Synthetic ids; redact PII |
| Outbox test rows | Created via factories with tenant columns |
| SSE e2e | Use scenario seeds; don’t replay prod event logs |

---

## 14. Security

| Control | Requirement |
|---------|-------------|
| PC-07 | Pair scenarios mandatory for new list/get paths |
| Secrets | `.env.test` local only; CI secrets for ephemeral — not committed |
| API keys | Raw once; store hash in DB |
| Logs | Redaction filter on artifact upload |
| Access | Staging canary org restricted to platform team |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Minimal seeds for PR | Only entities needed |
| Rich seeds | Nightly / local debugging packs |
| Bulk generators | `@nightly` load prep — Wave B |
| Avoid | Seeding 10k jobs in PR e2e |

---

## 16. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Factory unit smoke | Defaults include tenant ids |
| Isolation race test | Two parallel tests don’t see each other’s jobs |
| Seed harness denial | Prod config refuses `/test/seed` boot |
| Flake ≤48h | Data races fixed via isolation, not retries only |

### 16.1 Scenario pack catalog

| Pack ID | Contents | Used by |
|---------|----------|---------|
| S-HAPPY | org, project, key, queue, succeeding job path | E2E-01 |
| S-RETRY | failing handler, max attempts small, short backoff | E2E-02 |
| S-REPLAY | terminal failed job ready for replay | E2E-03 |
| S-REVOKE | revoked key + valid key | E2E-04 |
| S-TENANT | orgA/orgB with one job each | E2E-05 |
| S-CLI | minimal for CLI smoke | E2E-06 |

### 16.2 Fixture anti-patterns

| Ban | Why | Replace |
|-----|-----|---------|
| Committed raw API keys | Leak | Ephemeral mint |
| `orgId: "1"` magic | Collisions | Factories |
| Shared `let globalJob` | Order flake | Per-test |
| Prod connection string in `.env.example` | Accidents | Explicit ephemeral placeholders |
| Copy-paste JSON per package | Drift | Shared factories |

### 16.3 Local developer workflow

1. Start Testcontainers or Compose **test** profile (Phase 12).
2. Run unit without containers.
3. Run integration with containers.
4. Run e2e against local stack with scenario packs.
5. Never point local tests at staging unless performing **manual** exploratory QA — and never commit such config.

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Wave B | Bulk scenario generator for load |
| Anonymizer pipeline | If scrubbed prod ever approved |
| Multi-region seed | Region pins |
| Customer “sandbox” product data | Separate from eng test data plane |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve test data playbook | QA + Staff Eng + Security liaison |
| 2 | Factories in test-kit | With first domain package |
| 3 | IsolationController | With first integration |
| 4 | Scenario packs S-* | Before e2e critical path |
| 5 | EnvProvisioner CI | Before required e2e check |
| 6 | Prod denial test for seed routes | Before prod expose |

---

## 19. Review Checklist

- [x] Synthetic-first decision accepted; prod copy rejected for CI
- [x] PC-07 required fields on tenant fixtures
- [x] Environment matrix aligns with P9-01 without conflating product envs
- [x] Isolation strategies documented
- [x] Scenario packs map to E2E-01..05
- [x] Seed APIs non-prod only
- [x] Secrets/redaction rules stated
- [x] Shared mutable staging banned
- [x] Flake ≤48h for data races
- [x] Alternatives/tradeoffs recorded
- [x] Documentation-only constraint
- [x] Mermaid present

---

## 20. Decisions Summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Data source | Synthetic factories | Prod clones in CI |
| Isolation | Ephemeral + reset | Shared DB |
| IDs | Injected/stable where snapped; record otherwise | Hardcoded random |
| Seed API | Non-prod only | Prod test routes |

### 20.1 Mapping to pyramid layers

| Layer | Data tool |
|-------|-----------|
| Unit | Factories + FakeClock/Rng |
| Integration | Factories + IsolationController + containers |
| Contract | Golden JSON errors + OpenAPI vectors (no tenant graphs required) |
| E2E | ScenarioPacks + EnvProvisioner |

### 20.2 Data quality bar (review questions)

1. Could this fixture accidentally include a real secret?
2. Are both org and project set?
3. Will parallel CI workers collide on names/keys?
4. Is reset complete for both Postgres and Redis?
5. Is this scenario reusable or one-off snowflake?

If any answer is weak, block merge of the test change.

### 20.3 Ephemeral environment checklist

- [x] Unique namespace / compose project name
- [x] Migrated from empty
- [x] Healthgates for api/worker/dashboard
- [x] Seed token scoped
- [x] Teardown on success **and** failure
- [x] Cost controls (TTL for preview)

### 20.4 Relationship to retention & deletion (P3-10)

Product retention policies apply to **customer** data in platform envs. Test data plane:

- Destroys data on teardown.
- Does not implement soft-delete product semantics unless testing those features explicitly.
- Must not leave orphan PII in CI logs (redact payloads).

---

---

## 21. Appendix — Naming collisions & uniqueness

| Resource | Uniqueness strategy |
|----------|---------------------|
| Org slug | Prefix `t_` + worker id + random/ulid |
| API key name | Per-test ulid |
| Queue name | Per-test ulid |
| Idempotency-Key | Per-test ulid; stable within replay cases |

Parallel CI without uniqueness → cross-talk flake — counts against 48h SLA as **data plane bug**.

---

## 22. Appendix — Payload corpus (synthetic)

Maintain a small corpus for integration/e2e:

| Payload | Purpose |
|---------|---------|
| empty object | baseline |
| nested JSON ~16KB | typical |
| unicode / emoji | encoding |
| binary-safe base64 field | worker delivery |
| near max size (documented limit) | validation |

Never include real customer payloads from support tickets without scrubbing and legal OK.

---

## 23. Appendix — Redis + Postgres reset ordering

Recommended `resetAll()`:

1. Stop async workers briefly if shared in-process (prefer process-per-suite).
2. FLUSHDB redis index.
3. Truncate outbox, attempts, jobs, queues, keys, memberships in FK-safe order.
4. Clear sequences if needed.
5. Re-seed scenario.

Document exact table order in Phase 12 from P3 schemas.

---

## 24. Appendix — Preview TTL & cost

| Control | Rule |
|---------|------|
| Idle destroy | ≤ 7 days (P9-01) |
| Always destroy | On PR merge/close |
| Seed volume | Minimal scenario packs only |
| No prod snapshots | Mounted into preview |

---

## 25. Appendix — Developer anti-footgun config

`.env.example` for tests must show:

```text
DATABASE_URL=postgres://jobinn:jobinn@localhost:5432/jobinn_test
REDIS_URL=redis://localhost:6379/0
JOBINN_ALLOW_TEST_SEED=true
```

Never:

```text
DATABASE_URL=postgres://...@staging.../jobinn
```

CI should fail if connection host matches denylist (`prod`, `rds.amazonaws.com` prod account patterns) when `NODE_ENV=test` — implement in Phase 12.

---

## 26. Appendix — Cross-links to product retention

When testing deletion/GC features:

- Use synthetic old timestamps via FakeClock/seeded `created_at`.
- Assert tenant-scoped deletes only.
- Do not rely on wall-clock aging in CI.

---

## 27. Appendix — Scenario pack versioning

| Field | Meaning |
|-------|---------|
| `pack_version` | Semver of seed shape |
| `compatible_api` | OpenAPI major |
| `changelog` | Why seed changed |

Breaking seed shape requires updating all e2e consumers in same PR.

---

## 28. Appendix — Responsibility split

| Concern | Owner |
|---------|-------|
| Factory APIs | Staff Eng + domain owners |
| Scenario packs | QA Architect |
| EnvProvisioner | Platform Eng |
| Redaction filters | Security liaison + QA |
| Denylist host guards | Platform Eng |

---

---

## 29. Appendix — Seed harness threat model

| Threat | Mitigation |
|--------|------------|
| Seed routes reachable in prod | Build tag + ingress deny + boot assertion test |
| Attacker creates orgs via seed | Non-prod only networks |
| CI logs leak raw API keys | Redaction filter; mask in Playwright traces |
| Preview left running | TTL destroy P9-01 |
| Developer exports prod dump into laptop tests | Denylist hosts; code review |

Security liaison reviews this appendix when seed APIs are implemented in Phase 12.

---

## 30. Appendix — Minimal vs rich local seeds

| Profile | Entities | Use |
|---------|----------|-----|
| `minimal` | 1 org, 1 project, 1 key, 1 queue | PR e2e |
| `rich` | multi-queue, mixed job states, 2 members | Local UX debugging |
| `isolation` | orgA/orgB pair | Tenancy |
| `bulk` | thousands of jobs | Nightly/Wave B only |

Developers choose profile via env `JOBINN_SEED_PROFILE`.

---

## 31. Appendix — Data flow across pyramid (summary diagram narrative)

Factories create immutable test aggregates in memory for units. The same factory code, when pointed at IntegrationHarness, inserts rows through repositories. ScenarioPacks compose factories into journeys for e2e. EnvProvisioner supplies blank migrated databases so factories always start clean. RedactionFilter sits on artifact upload paths. This single data plane prevents three competing fixture cultures (JSON in SDK, SQL dumps in API, Cypress fixtures in UI).

---

## 32. Appendix — Acceptance for Phase 12 scaffolding

Phase 12 prompts must generate:

1. `packages/test-kit` with Clock/Rng/Ids/Factories.
2. IsolationController + container module.
3. Scenario packs S-HAPPY…S-TENANT.
4. Host denylist guard under test env.
5. Non-prod seed route stubs behind flag.

Without these, coverage gates and e2e critical path cannot honestly enable.

---

---

## 33. Appendix — Glossary

| Term | Meaning |
|------|---------|
| Factory | Typed builder for test aggregates |
| Scenario pack | Composed seed for a journey |
| Ephemeral env | Containers/namespace destroyed after job |
| Platform env | local/preview/staging/prod (P9-01) |
| Product env | Customer project development/production |
| IsolationController | Reset PG/Redis between tests |
| Synthetic data | Non-customer generated fixtures |
| Scrubbed data | Prod-derived after legal anonymization — rare |

### 33.1 FAQ

**Q: Can I use staging for my laptop integration tests?**  
A: Not for automated suites. Manual exploratory only, synthetic canary org, never commit connection strings.

**Q: Why not one giant seed SQL file?**  
A: Drifts from migrations, hides tenant fields, fights parallel CI. Factories compose safely.

**Q: How do I test retention GC?**  
A: Seed old `created_at` via factory overrides; run GC use-case; assert deletes scoped by tenant.

**Q: Are contract goldens “test data”?**  
A: Yes but special-cased — wire shapes, not tenant graphs. Owned by P10-04.

### 33.2 Decision log (data/env)

| ID | Decision | Date |
|----|----------|------|
| ADR-P10-DATA-001 | Synthetic-first; no prod clones in CI | 2026-09-09 |
| ADR-P10-DATA-002 | Factories primary over JSON graphs | 2026-09-09 |
| ADR-P10-DATA-003 | Scenario packs versioned for critical path | 2026-09-09 |
| ADR-P10-DATA-004 | Seed APIs non-prod only | 2026-09-09 |

---

---

## 34. Closing guidance

Test data is part of the reliability control plane. Treat factories and scenario packs as productized internal APIs: versioned, reviewed, and owned. Ephemeral environments make PC-07 tests trustworthy; shared databases make them theater. When Phase 12 scaffolds the test-kit, this document is the acceptance criteria for data and env behavior — cite it from prompts rather than inventing a second fixture culture.

---

---

## 35. Staff note on data plane ROI

Most flake blames “timing,” but root cause is often shared data or missing tenant fields. Factories plus ephemeral resets cost less than weekend firefighting. Make IsolationController boring, scenario packs boring, and denylist guards boring — boring is the point.

---

Contributor onboarding should include a five-minute demo: start ephemeral Postgres/Redis, run `resetAll`, seed `S-TENANT`, and watch a cross-tenant assert fail closed when predicates are removed on purpose. That visceral demo teaches PC-07 better than another wiki paragraph and should be linked from the Phase 12 contributor guide once harnesses exist.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Fixtures, seeds, isolation, ephemeral envs |
