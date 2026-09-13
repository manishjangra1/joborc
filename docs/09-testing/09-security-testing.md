# P10-09 — Security Testing

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P10-09` |
| **Phase** | 10 — Testing |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Engineer / Security Test Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P1-10`](../01-engineering/10-security-standards.md), [`JOBORC-P1-11`](../01-engineering/11-testing-standards.md) (§14), [`JOBORC-P1-06`](../01-engineering/06-error-handling-standards.md), [`JOBORC-P1-07`](../01-engineering/07-logging-standards.md), Phase 0 **PC-07** tenancy ([`10-mvp-scope.md`](../00-product/10-mvp-scope.md)), [`JOBORC-P3-01`](../03-database/01-data-architecture-tenancy.md), [`JOBORC-P9-04`](../08-devops/04-cicd.md), [`JOBORC-P9-08`](../08-devops/08-secrets-certificates.md), [`JOBORC-P9-12`](../08-devops/12-security-ops-compliance.md) |
| **Blocks** | Merge gates for tenancy/authz; Phase 12 security test scaffolds |
| **Related** | [`../10-security/README.md`](../10-security/README.md) (threat models deferred to Phase 11), [`../11-enterprise/`](../11-enterprise/), [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md), [`13-sdk-cli-dashboard-test-matrix.md`](./13-sdk-cli-dashboard-test-matrix.md) |
| **Rule** | **Documentation only.** This pack defines **how we TEST security**. Full enterprise threat-model packets, pentest SoWs, and compliance evidence binders are **Phase 11** / `docs/10-security/` expansion — still cite them as consumers of these suites. |

---

## 1. Purpose

JobOrc’s trust boundary is simple and absolute:

```text
Org A must never read, mutate, claim, or observe Org B’s jobs.
```

This document specifies **security test suites**: tenancy isolation, authz/RBAC fuzz, secret leakage detection, and dependency/SAST gates that enforce [`JOBORC-P1-10`](../01-engineering/10-security-standards.md) and Phase 1 testing law ([`JOBORC-P1-11`](../01-engineering/11-testing-standards.md)).

It is **not** the enterprise threat model encyclopedia. Phase 11 owns STRIDE packs, customer pentest scope, and SOC2 evidence narrative. Those packs **consume** the automated suites defined here.

Security testing defends `await jobs.enqueue(...)` so credentials, payloads, and cross-tenant IDs cannot undermine PC-07 or leak via `JOBORC-*` error details, logs, or SDK surfaces.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ST-G1 | Mandatory tenancy isolation suite on every PR touching data plane | CI gate red on cross-tenant read/write |
| ST-G2 | AuthZ matrix executable as tests | Role × action denials return correct `JOBORC-AUTH-*` / 404 |
| ST-G3 | Secret leakage tests catch keys in logs, fixtures, traces | Redaction harness fails CI on plaintext key |
| ST-G4 | SAST + dependency/SCA gates in CI | CVSS policy blocks merge/promote (P9-04) |
| ST-G5 | Prefer 404 over existence oracle on cross-tenant IDs | Asserted in API suites |
| ST-G6 | Security suites never quarantined casually | Flake SLA stricter ([`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md)) |
| ST-G7 | Clear handoff to Phase 11 threat models | README pointers accurate |

### 2.1 Non-goals

- Authoring full STRIDE per service (Phase 11 / `10-security/`).
- Running customer pentests in Phase 10 docs.
- Guaranteeing HIPAA/FedRAMP from these suites alone.
- Replacing code review or IRSA/network policies (P9-12) — tests **complement** controls.

---

## 3. Scope

### 3.1 In scope

| Suite | Surfaces |
|-------|----------|
| Tenancy isolation | API, worker claim, dashboard BFF, CLI, SDK contract negatives |
| AuthN | API keys, sessions, revoked/expired |
| AuthZ / RBAC | Owner/Member/Viewer (skeleton) actions |
| Secret leakage | Logs, OTel attributes, error `detail`, CI artifacts, SDK debug |
| Input abuse | Oversized payload, header injection, idempotency key fuzz |
| SSRF / webhook | Allowlist tests when delivery ships |
| Supply chain | `npm/pnpm audit`, SAST, secret scan, SBOM gate |
| Infrastructure-as-tested | NetworkPolicy smoke (staging), non-root image config assert |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Enterprise SSO/SCIM deep packs | Phase 11 |
| Formal threat model PDFs | `docs/10-security/` Phase 11 auth |
| Red-team continuous prod | Enterprise schedule |

### 3.3 Acceptance criteria

- [x] Tenancy suite matrix covers enqueue/get/list/cancel/claim/complete.
- [x] AuthZ fuzz strategy + expected `JOBORC-*` codes tabulated.
- [x] Secret leakage tests enumerated for logs/traces/errors.
- [x] SAST/SCA/secret-scan gates mapped to merge vs release.
- [x] Phase 11 deferral explicitly stated.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| ST-R01 | Cross-tenant job access returns 404 (or equivalent) without leaking sibling tenant data | P0 | PC-07, P1-06 |
| ST-R02 | Every new repository/query path ships with isolation tests | P0 | P1-11 |
| ST-R03 | Revoked API key → `JOBORC-AUTH-API_KEY_REVOKED` | P0 | P1-06 |
| ST-R04 | Scope/project mismatch → `JOBORC-AUTH-FORBIDDEN` or 404 per API standard | P0 | P1-10 |
| ST-R05 | RBAC Viewer cannot mutate jobs/queues | P0 | P1-10 skeleton |
| ST-R06 | Fixtures never contain live secrets; factories use redacted sentinels | P0 | P1-11 NFR-T-04 |
| ST-R07 | Log/trace redaction unit tests for Authorization, API keys, payloads | P0 | P1-07 |
| ST-R08 | Problem+JSON `detail` must not include SQL, stack traces, or foreign tenant IDs | P0 | P1-06 |
| ST-R09 | CI secret scan + SAST + dependency audit required on PR | P0 | P9-04, P1-10 |
| ST-R10 | Critical/High vulns gate promote per CVSS policy | P0 | P9-02/04 |
| ST-R11 | LeaseToken from tenant A cannot complete tenant B job | P0 | P2-06/08 |
| ST-R12 | AuthZ property/fuzz tests explore role × route matrix nightly | P1 | This doc |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| ST-NFR-01 | Tenancy suite runtime | ≤ 3 min in PR CI |
| ST-NFR-02 | No coverage exemptions on security-sensitive packages | P1-11 |
| ST-NFR-03 | Quarantine of isolation tests | **Forbidden** without Staff Sec + Eng director exception |
| ST-NFR-04 | SAST false-positive SLA | Triage ≤ 5 business days |

### 4.3 Decision ADR-ST-001 — Isolation tests are **integration + e2e**, not mocks-only

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Unit-only predicate tests | Fast | Miss SQL forgetting `organization_id` | Insufficient alone |
| **B. Unit predicates + DB integration + thin e2e** | Catches real leaks | Slightly slower | **Select** |
| C. Manual QA only | — | Regresses silently | Reject |

### 4.4 Decision ADR-ST-002 — Cross-tenant ID probing returns **404**, not 403, by default

Aligns with P1-06 / service docs: reduce existence oracles. Tests **assert** this product rule. Dashboard may show “not found” UX identically.

### 4.5 Decision ADR-ST-003 — Phase 10 tests vs Phase 11 threat models

| Artifact | Phase |
|----------|-------|
| Automated suites, CI gates, fuzz harness contracts | **10 (this doc)** |
| STRIDE per service, pentest SoW, enterprise review packet | **11 + `10-security/`** |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph PR["PR CI gates"]
    UNIT[AuthZ predicate units]
    INT[Tenancy integration]
    SAST[SAST + secret scan]
    SCA[Dependency audit]
  end

  subgraph Nightly
    FUZZ[AuthZ route fuzz]
    SSRF[Webhook SSRF suite]
    DIFF[Schema diff tenancy lint]
  end

  subgraph Phase11["Phase 11 consumers"]
    TM[Threat models]
    PT[Pentest evidence]
  end

  UNIT --> INT
  INT --> SAST
  SAST --> SCA
  FUZZ --> TM
  INT --> PT
```

---

## 6. Folder Structure

```text
tests/security/
  tenancy/
    api_cross_tenant.spec.md
    worker_claim_isolation.spec.md
    dashboard_bff_isolation.spec.md
    cli_isolation.spec.md
  authz/
    rbac_matrix.md
    fuzz_plan.md
  secrets/
    log_redaction.spec.md
    trace_redaction.spec.md
    fixture_sentinel_rules.md
  supply_chain/
    sast_gate.md
    sca_policy.md
    secret_scan_paths.md
  webhooks/
    ssrf_allowlist.spec.md
```

---

## 7. Component Hierarchy

| Layer | Tests owned by |
|-------|----------------|
| Domain RBAC predicates | Identity / auth package |
| Repository tenant predicates | Each BC owning tables |
| HTTP middleware AuthN/Z | API adapter |
| Worker lease binding | Worker runtime |
| Dashboard BFF session→project | Frontend + BFF |
| SDK/CLI header injection | DX packages ([`13-sdk-cli-dashboard-test-matrix.md`](./13-sdk-cli-dashboard-test-matrix.md)) |
| CI scanners | Platform (P9-04) |

---

## 8. Data Flow — Tenancy isolation case

1. Factory creates OrgA/ProjectA and OrgB/ProjectB with distinct API keys.
2. Enqueue job JA under A; note `jobId`.
3. Using key B: `GET /v1/jobs/{JA}` → **404** `JOBORC-NOT_FOUND-JOB` (not 403 with leaky body).
4. Using key B: cancel/replay/claim/complete JA → denial/not-found; no state change in A.
5. List endpoints under B never include JA.
6. Dashboard session for user only in B cannot open deep link to JA.
7. Metrics/log samples from the attempt contain `organization_id=B` only — never dump A payloads.

---

## 9. Sequence Diagrams

### 9.1 Cross-tenant get

```mermaid
sequenceDiagram
  participant Att as Attacker key (OrgB)
  participant API as api
  participant Auth as AuthZ
  participant Jobs as Jobs repo

  Att->>API: GET /v1/jobs/{jobA}
  API->>Auth: authenticate keyB
  Auth-->>API: scope projectB
  API->>Jobs: get(jobA, scope=projectB)
  Jobs-->>API: not found in scope
  API-->>Att: 404 JOBORC-NOT_FOUND-JOB
  Note over API: detail must not include OrgA name/payload
```

### 9.2 Stale lease token cross-tenant

```mermaid
sequenceDiagram
  participant W as Worker OrgB
  participant API as api
  participant Lease as Lease store

  W->>API: complete(jobA, leaseTokenB)
  API->>Lease: validate token + tenant bind
  Lease-->>API: reject
  API-->>W: 404/409 JOBORC-CONFLICT-STATE or NOT_FOUND
```

---

## 10. Mermaid — AuthZ matrix (MVP skeleton)

```mermaid
flowchart LR
  subgraph Roles
    O[Owner]
    M[Member]
    V[Viewer]
  end

  subgraph Actions
    E[enqueue]
    C[cancel/replay]
    R[read jobs]
    Q[queue admin]
    K[manage keys]
  end

  O --> E & C & R & Q & K
  M --> E & C & R & Q
  V --> R
```

Executable tests must encode allow/deny per cell; Phase 11 may extend roles without rewriting the harness pattern.

---

## 11. Database

| Rule | Test implication |
|------|------------------|
| Every query includes `organization_id` (+ `project_id` as designed) | Integration tests with two tenants in one DB |
| Shared tables | Property test: random IDs never cross |
| Soft delete | Deleted A job still invisible to B |
| API keys hashed | DB fixture asserts no plaintext key column |

Optional **tenancy lint**: static check that repository methods accept `TenantScope` (Phase 12).

---

## 12. Interfaces

```ts
interface TenantFixture {
  orgId: string;
  projectId: string;
  apiKey: string; // staging/test only
  roles: Array<"owner" | "member" | "viewer">;
}

interface IsolationCase {
  name: string;
  actor: TenantFixture;
  targetJobOwner: TenantFixture;
  action: "get" | "list" | "cancel" | "replay" | "claim" | "complete" | "fail";
  expectHttp: 404 | 401 | 403;
  expectCode: string; // JOBORC-*
}

interface RedactionAssert {
  sink: "log" | "trace" | "problem_detail" | "ci_artifact";
  mustNotMatch: RegExp[]; // e.g. /joborc_sk_live/, /Bearer\s+/
}
```

---

## 13. API Design — Error expectations under abuse

| Abuse | Expect |
|-------|--------|
| Missing auth | 401 `JOBORC-AUTH-UNAUTHENTICATED` |
| Revoked key | 401 `JOBORC-AUTH-API_KEY_REVOKED` |
| Forbidden role | 403 `JOBORC-AUTH-FORBIDDEN` |
| Cross-tenant resource | 404 `JOBORC-NOT_FOUND-*` |
| Body too large | 413 `JOBORC-JOB-PAYLOAD_TOO_LARGE` |
| Invalid idempotency key | 400 `JOBORC-VALIDATION-IDEMPOTENCY_KEY` |
| Rate abuse | 429 `JOBORC-RATE_LIMIT-*` |

Contract tests snapshot Problem+JSON shapes without secrets.

---

## 14. Events

| Concern | Test |
|---------|------|
| Event payloads | No raw API keys; payload refs redacted in snapshots |
| Audit events | Auth failures emit without leaking passwords/keys |
| Outbox | Cross-tenant consumers cannot subscribe broadly in MVP |

---

## 15. Security (meta-controls for the suites themselves)

| Control | Rule |
|---------|------|
| Test credentials | Ephemeral; rotated; never prod |
| Pentest findings | Feed new regression tests here |
| Threat model updates | Phase 11 adds cases → mirrored into this catalog |
| Fail closed | Unknown authz → deny + test |

---

## 16. Performance

Security suites stay within PR budgets (ST-NFR-01). Heavy fuzz/SSRF → nightly. Do not skip isolation to “make CI green.”

---

## 17. Testing — Suite catalog

### 17.1 Tenancy isolation (P0)

| ID | Case |
|----|------|
| TEN-01 | Cross-tenant GET job → 404 |
| TEN-02 | Cross-tenant LIST excludes foreign jobs |
| TEN-03 | Cross-tenant cancel/replay no-ops with 404 |
| TEN-04 | Cross-tenant claim does not return foreign ready jobs |
| TEN-05 | Cross-tenant complete/fail rejected |
| TEN-06 | Queue stats depths never aggregate foreign tenants |
| TEN-07 | Dashboard deep link foreign job → not found |
| TEN-08 | CLI `jobs get` foreign id → exit mapped to not-found ([`JOBORC-P8`](../07-cli/02-exit-codes.md)) |
| TEN-09 | Search (if enabled) cannot return foreign hits |
| TEN-10 | Metrics labels do not allow cross-tenant query injection |

### 17.2 AuthZ fuzz (P0/P1)

| Approach | Detail |
|----------|--------|
| Matrix | Role × route generated from OpenAPI + RBAC table |
| Fuzz | Random role tokens against mutating routes; expect deny |
| Session | Dashboard cookie for Viewer hitting mutate BFF routes |
| Property | “Mutations require Member+” holds for tagged routes |

### 17.3 Secret leakage (P0)

| Sink | Assert |
|------|--------|
| Application logs | No `Authorization`, raw API keys, webhook secrets |
| OTel attributes | High-cardinality secrets banned; payload truncated/redacted |
| Problem+JSON | No stack/SQL |
| Test output | CI fails if sentinel `joborc_sk_test_LEAK` appears in logs |
| SDK debug mode | Still redacts by default ([`JOBORC-P7-09`](../06-sdk/09-testing.md)) |

### 17.4 Dependency / SAST gates (P0)

| Gate | Merge | Release promote |
|------|-------|-----------------|
| Secret scan (gitleaks/trufflehog-class) | Block | Block |
| SAST (Semgrep/CodeQL-class) | Block on High+ in changed paths | Block High+ |
| SCA / `pnpm audit` | Block Critical; High per policy | Block Critical/High per P9-04 |
| SBOM generate | Required on image build | Required |
| Image non-root + CVSS | — | Block per P9-02 |

### 17.5 Webhook / SSRF (when feature ships)

| Case | Expect |
|------|--------|
| Literal cloud metadata IP | Blocked |
| DNS rebinding fixture | Blocked |
| Allowlisted HTTPS endpoint | Allowed |
| `file://` / `gopher://` | Rejected validation |

---

## 18. Future Expansion

| Horizon | Item |
|---------|------|
| Phase 11 | Map each STRIDE item → test ID |
| ABAC / ReBAC | Extend matrix without discarding tenant predicates |
| Continuous DAST staging | Scheduled ZAP-class against synthetic tenant |
| Formal verification lite | Policy-as-code for Gateway AuthZ |

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | ADR-ST-001/002/003 approval |
| 2 | Tenant fixture factory + TEN-01..05 |
| 3 | Redaction unit tests |
| 4 | Wire SAST/SCA/secret scan in P9-04 pipelines |
| 5 | RBAC matrix tests for dashboard + API |
| 6 | Nightly authz fuzz |
| 7 | SSRF suite when webhooks ship |
| 8 | Export evidence format for Phase 11 |

---

## 20. Review Checklist

- [x] Scope clarifies Phase 10 = how we test; Phase 11 = threat models/enterprise packets
- [x] PC-07 tenancy suite IDs TEN-01..10 defined
- [x] ADR-ST-001 integration+e2e isolation selected
- [x] ADR-ST-002 404-over-403 cross-tenant rule tested
- [x] `JOBORC-AUTH-*` / `JOBORC-NOT_FOUND-*` expectations tabulated
- [x] Secret leakage sinks covered (log/trace/problem/CI/SDK)
- [x] SAST/SCA/secret-scan merge vs release matrix present
- [x] LeaseToken cross-tenant case included
- [x] Isolation tests non-quarantinable without executive exception
- [x] Mermaid + sequences present
- [x] Cross-links to P1-10/11, P9-04/08/12, 10-security README
- [x] Decisions/tradeoffs explicit
- [x] Documentation only

---

## 21. Decisions summary

| ADR | Choice |
|-----|--------|
| ADR-ST-001 | Unit + integration + e2e isolation |
| ADR-ST-002 | Cross-tenant → 404 default |
| ADR-ST-003 | Threat models deferred to Phase 11; tests live here |
| ADR-ST-004 | Security suites exempt from casual flake quarantine |

---


---

## 22. Tenancy suite procedures (extended)

### 22.1 Fixture construction rules

| Rule | Rationale |
|------|-----------|
| Two orgs minimum per case | Cross-tenant needs A/B |
| Distinct project IDs | Scope bugs hide at org-only filters |
| Explicit API keys per project | Key scope regressions |
| No shared mutable “admin” God key in suite | Avoids false greens |
| UUIDv7 job IDs | Matches P3; prevents naive sequential guessing tests from being unrealistic |

Factories must set `organization_id` / `project_id` on every row (P1-11 NFR-T-05).

### 22.2 TEN-01..10 expected results table

| ID | Actor | Action | Expect HTTP | Expect code | Side effect |
|----|-------|--------|-------------|-------------|-------------|
| TEN-01 | B | GET A job | 404 | `JOBORC-NOT_FOUND-JOB` | none |
| TEN-02 | B | LIST | 200 | — | A job absent |
| TEN-03 | B | cancel A | 404 | `JOBORC-NOT_FOUND-JOB` | A unchanged |
| TEN-04 | B worker | claim | 200/empty | — | never returns A |
| TEN-05 | B | complete A | 404/409 | NOT_FOUND or CONFLICT | A unchanged |
| TEN-06 | B | queue stats | 200 | — | depths exclude A |
| TEN-07 | B session | UI deep link | not found UX | — | no payload flash |
| TEN-08 | B CLI | jobs get | exit not-found | mapped | stderr safe |
| TEN-09 | B | search | 200 | — | no hits for A |
| TEN-10 | B | metrics query attempt | deny | — | no foreign series |

### 22.3 Property-style isolation (nightly)

Generate random tenants T0..Tn; enqueue under Ti; for all Tj≠Ti assert get→404. Use bounded n for CI time. Fail on first leak with counterexample IDs.

---

## 23. AuthZ fuzz plan

### 23.1 Corpus

- Roles: Owner, Member, Viewer (MVP skeleton from P1-10).
- Principals: user session, project API key, revoked key, expired session.
- Routes: derived from OpenAPI tags `jobs`, `queues`, `workers`, `keys`, `orgs`.

### 23.2 Oracle

For each (principal, route, body):

1. Compute expected allow/deny from RBAC matrix.
2. Execute.
3. Compare status + `JOBORC-*`.
4. On allow, optionally assert non-empty resource scoped to tenant.
5. On deny, assert no mutation via follow-up GET as privileged user.

### 23.3 Fuzz mutations

- Drop auth header.
- Swap project id in path vs key scope.
- Replay viewer session cookie against mutate.
- Unicode / oversized headers (expect 400, not 500 leakage).

---

## 24. Secret leakage deep suite

### 24.1 Sentinels

Use recognizable sentinels in tests:

- `joborc_sk_test_LEAKME_DO_NOT_LOG`
- `Bearer LEAKME_TOKEN`
- Webhook secret `whsec_LEAKME`

Harness greps CI logs, captured OTLP test exporter, and Problem+JSON bodies.

### 24.2 Redaction helper contract tests

| Input | Output |
|-------|--------|
| Authorization header | `[REDACTED]` |
| API key in error cause | stripped |
| Payload field `password` | redacted |
| Job payload blob | truncated / hashed ref in logs |

Align with P1-07 field policies.

### 24.3 Trace attribute denylist

Deny high-cardinality or secret keys: `api_key`, `authorization`, `raw_payload`, `cookie`.

---

## 25. SAST / SCA / secret-scan operations

| Tool class | PR behavior | Promote behavior | False positive path |
|------------|-------------|------------------|---------------------|
| Secret scan | Block | Block | Rotate + allowlist file with justification |
| SAST High+ on changed paths | Block | Block | Suppress with owner + expiry ≤ 90d |
| SCA Critical | Block | Block | Upgrade or waive with Sec |
| SCA High | Policy | Block default | Same |
| License scan | Warn MVP | Tighten later | Legal |

Waivers must not apply to tenancy predicate absences — those are tests, not scanner waivers.

---

## 26. Phase 11 handoff packet (what this suite feeds)

When Phase 11 authorizes `docs/10-security/` threat models, each STRIDE item should reference:

| Threat example | Test IDs |
|----------------|----------|
| Cross-tenant read | TEN-01..10 |
| Privilege escalation | AuthZ fuzz matrix |
| Secret disclosure in logs | Secret leakage suite |
| Supply chain implant | SCA/SBOM gates |
| SSRF via webhook | Webhook suite |

Pentest SoWs should require reproduction as regression tests landed here within 14 days of finding.

---

## 27. Anti-patterns

| Anti-pattern | Why banned |
|--------------|------------|
| Mocking repository to “prove” tenancy | Misses SQL predicate bugs |
| Asserting 403 with body containing foreign title | Existence oracle |
| Quarantining TEN suites for flaky UI | Use API integ as source of truth; fix UI separately |
| Checking only dashboard | CLI/SDK bypass |
| Storing real customer keys in fixtures | P1-10 violation |


---

## 28. Worker & lease security cases

| Case | Expect |
|------|--------|
| Lease token truncated/guessed | Reject |
| Complete with token from other job | Reject |
| Worker key for project A claims queue of project B | Empty/deny |
| Heartbeat after revoke worker key | Fail closed |
| Payload returned cross-tenant via error detail | Must not |

These complement TEN-04/05 and P2-08 fencing requirements.

---

## 29. Dashboard BFF threat-oriented tests (testing view)

Without owning full STRIDE packs, Phase 10 still requires:

1. Session cookie not accepted across orgs after org switch without rebind.
2. CSRF strategy tests as designed in dashboard architecture.
3. Server-side RBAC on mutate routes — never UI-only.
4. SSE channel authorization scoped to project.

Failures file bugs labeled `security` and block merge per P10-12.

---

## 30. Continuous improvement loop

Pentest / bug bounty / customer report → ticket → **regression test ID assigned in this catalog** → CI green → Phase 11 threat model updated. No closed security finding without a test ID or explicit “not automatable” rationale signed by Staff Sec.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 10 security-testing draft |

**End of JOBORC-P10-09**
