# Jobinn Security Standards

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P1-10` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft for Staff Eng + Security + Platform sign-off |
| **Owner** | Staff Backend / Platform Engineer (with Security review) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`06-error-handling-standards.md`](./06-error-handling-standards.md), [`07-logging-standards.md`](./07-logging-standards.md), [`08-validation-standards.md`](./08-validation-standards.md), [`09-api-standards.md`](./09-api-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md), [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) |
| **Blocks** | Phase 2 Architecture, Phase 4 Backend, Phase 10/11 Security packs, Enterprise |
| **Related** | [`../10-security/`](../10-security/), [`../11-enterprise/`](../11-enterprise/) |
| **Quality bar** | Stripe secure defaults · OWASP ASVS · SOC2-ready practices · supply chain (SLSA-inspired) |

---

## 1. Purpose

This document defines **Phase 1 security engineering standards** for Jobinn: secure defaults, threat modeling cadence (STRIDE per service), secrets handling, API key hashing, an **RBAC model skeleton**, multi-tenant isolation rules for engineers, dependency/supply-chain controls, cryptography guidance, SSRF/injection defenses for worker webhooks, and a **security review checklist for PRs**.

Jobinn stores and executes customer job intents triggered by:

```text
await jobs.enqueue(...)
```

That makes Jobinn a high-trust platform: job payloads may contain sensitive business data; API keys are equivalent to production credentials; workers may call outbound URLs. **Secure defaults** beat opt-in safety. Full enterprise SSO/SCIM/compliance packaging lives in Phase 11 / `00-product/11-enterprise-scope.md`; this doc ensures MVP engineering does not paint the company into an insecure corner.

**Documentation only** — no application code in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G-SEC-01 | Secure-by-default platform behaviors | New services inherit deny/fail-closed baselines |
| G-SEC-02 | Continuous threat modeling | Each service has a living STRIDE sheet before GA |
| G-SEC-03 | Secrets never in code/logs/payloads by default | Automated scanners + review checklist catch violations |
| G-SEC-04 | API keys stored hashed | DB breach ≠ key plaintext |
| G-SEC-05 | RBAC skeleton extensible to enterprise | Phase 11 deepens without rewrite |
| G-SEC-06 | Tenant isolation as engineering law | Cross-tenant tests in CI |
| G-SEC-07 | Supply chain hygiene | Lockfiles, scanning, pinned Actions |
| G-SEC-08 | No DIY crypto | Standard libraries only |

### 2.1 Non-goals

- Completing SOC 2 Type II evidence binders (process Phase 10/11).
- Full ABAC / ReBAC product (enterprise roadmap).
- Customer penetration test execution (scheduled later).
- Guaranteeing HIPAA on MVP.

---

## 3. Scope

### 3.1 In scope

| Domain | Coverage |
|--------|----------|
| Application security | AuthN/Z, validation, tenancy, webhooks, workers |
| Secrets & keys | Storage, rotation, logging bans |
| RBAC skeleton | Roles/permissions naming |
| Threat modeling | Cadence + STRIDE template |
| Dependencies | Scanning, advisories, commits |
| Crypto | Allowed primitives |
| PR process | Security checklist |
| Observability safety | OTel/log redaction alignment |

### 3.2 Out of scope (referenced)

| Topic | Where |
|-------|-------|
| Physical DC / cloud account org chart | Phase 8 DevOps |
| Full audit log product | Enterprise |
| Dedicated VPC / BYOK | Enterprise scope |

---

## 4. Requirements

### 4.1 Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-SEC-01 | All external inputs validated fail-closed (cite validation standards) | P0 |
| FR-SEC-02 | Secrets not committed; not logged; not placed in job payloads by platform defaults | P0 |
| FR-SEC-03 | API keys hashed with modern KDF/HMAC scheme (see §11) | P0 |
| FR-SEC-04 | Every data access scoped by tenant/project from auth context | P0 |
| FR-SEC-05 | RBAC permission checks on mutating and sensitive read routes | P0 |
| FR-SEC-06 | Outbound webhook URLs subject to SSRF controls | P0 |
| FR-SEC-07 | STRIDE threat model per service before production exposure | P0 |
| FR-SEC-08 | Dependency scanning in CI; critical vulns block merge/release per policy | P0 |
| FR-SEC-09 | Security PR checklist completed for relevant changes | P0 |
| FR-SEC-10 | Errors never leak internals (cite error standards) | P0 |

### 4.2 Non-functional requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-SEC-01 | Key verify latency | Compatible with enqueue p99 budget |
| NFR-SEC-02 | Threat model freshness | Review on major feature or ≥ semi-annual |
| NFR-SEC-03 | Patch SLO | Critical dependencies: expedited (e.g. 7 days) |

---

## 5. Architecture

### 5.1 Secure defaults (normative posture)

| Area | Default |
|------|---------|
| Network | Deny public admin; TLS required |
| Auth | Fail closed; no anonymous enqueue |
| AuthZ | Deny by default; grant least privilege |
| Validation | Reject unknown fields; size caps |
| Payloads | Not logged raw |
| CORS | Deny except allowlisted dashboard origins |
| Cookies | `Secure`, `HttpOnly`, `SameSite` for session cookies |
| Workers | No broad metadata cloud credentials without scope |
| Feature flags | Dangerous features off until explicitly enabled |
| Idempotency | Encouraged to reduce duplicate side effects on retry |

**Decision — Deny-by-default authorization with explicit permissions**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Allow-all in MVP | Ships faster | Catastrophic tenancy bugs | Reject |
| **Deny-default RBAC** | Safe; enterprise-ready | More upfront design | **Select** |
| Only API key presence check | Simple | No least privilege | Reject beyond earliest prototype (not production) |

### 5.2 Trust boundaries

```text
Internet clients
  ─┬─ API edge (TLS, WAF, rate limit)
   │    └─ AuthN (API key / Bearer)
   │         └─ AuthZ (RBAC + tenancy)
   │              └─ Application / Domain
   │                   └─ Data stores (tenant-keyed rows)
Worker runtime
  ─┬─ Claim API (authenticated worker identity)
   │    └─ Execute handler (customer code trust boundary!)
   │         └─ Outbound calls (SSRF policy if platform webhook)
Platform outbound webhooks
   └─ Signed HTTPS to customer URL (SSRF-checked at registration)
```

Customer handlers are **untrusted** relative to the platform control plane: platform must isolate credentials and prevent confused-deputy access to Jobinn admin APIs from job code without explicit customer configuration.

### 5.3 Threat modeling cadence (STRIDE)

**Decision — Lightweight STRIDE per service, mandatory before prod; deep dive on enqueue→execute path**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| One global threat model only | Cheap | Misses service-specific assets | Reject alone |
| **Per-service STRIDE + platform path deep dive** | Actionable | Time cost | **Select** |
| Full formal methods | Strong | Too slow for MVP | Defer selective |

**Cadence:**

1. **Create** STRIDE sheet when service scaffolding starts (Phase 4).
2. **Update** on new external interface, new data store, new secret type, or auth change.
3. **Review** at least every 6 months or before enterprise launch.
4. **Gate** production: no service GA without owner-signed model.

**STRIDE categories applied to Jobinn services:**

| STRIDE | Jobinn examples |
|--------|-----------------|
| Spoofing | Stolen API key; forged worker claim |
| Tampering | Cursor tampering; idempotency key replay with different body |
| Repudiation | Missing audit on key revoke |
| Information disclosure | Cross-tenant job read; logs with payloads |
| Denial of service | Giant payloads; retry storms; expensive list queries |
| Elevation of privilege | Body `tenant_id` injection; over-scoped keys |

### 5.4 Observability & security

Use **OpenTelemetry** with attribute allowlists; structured logging redaction mandatory; security incidents correlate via `request_id` / `trace_id` / `job_id`.

---

## 6. Folder Structure

Illustrative future layout:

```text
docs/10-security/
  threat-models/
    api-service.md
    worker-runtime.md
    webhook-dispatcher.md
  secure-defaults.md
  authz-matrix.md
packages/
  authz/
    src/
      permissions.ts
      roles.ts
      policy-engine.ts
  crypto/
    src/
      api-key-hash.ts    # wrap stdlib only
apps/api/src/security/
  ssrf.ts
  headers.ts
```

Phase 1 only writes this standard under `01-engineering/`; folders above are reserved.

---

## 7. Component Hierarchy

N/A (UI). Security components:

```text
EdgeControls
AuthNProvider
  ├── ApiKeyVerifier (hash compare)
  └── BearerJwtVerifier
AuthZPolicyEngine (RBAC)
TenantScopeGuard
SsrfGuard
SecretsManagerAdapter
AuditEmitter
```

---

## 8. Data Flow

### 8.1 Authenticated enqueue (security lens)

1. Client presents Bearer API key.
2. Gateway rate-limits by IP + later by key id.
3. API looks up key by **prefix** (non-secret) → verifies **hash** of secret material.
4. Load key scopes + project binding; deny if revoked.
5. Strip any client-supplied tenancy fields; bind context.
6. RBAC: require `jobs:enqueue`.
7. Validate payload size; store encrypted-at-rest if platform encryption enabled (Phase 3/8 details).
8. Log enqueue **without** payload; audit if required.
9. Return job id.

### 8.2 Webhook registration & dispatch

1. Customer registers HTTPS URL.
2. SSRF classifier rejects link-local, metadata IPs, bad schemes.
3. Secret generated; shown once; stored hashed/encrypted.
4. On event: sign body; deliver; on failure retry with **retry safety** (consumer idempotency via event id).

---

## 9. Mermaid / Sequence

### 9.1 API key verification

```mermaid
sequenceDiagram
  participant C as Client SDK
  participant API as API
  participant Store as Key Store
  participant Pol as RBAC Engine

  C->>API: Authorization: Bearer jk_live_xxx
  API->>API: parse prefix + secret
  API->>Store: lookup by prefix + tenant
  Store-->>API: record (hash, scopes, project_id, status)
  API->>API: hash(secret) compare (constant-time)
  alt invalid/revoked
    API-->>C: 401 JOBINN-AUTH-*
  else valid
    API->>Pol: check permission jobs:enqueue
    alt deny
      API-->>C: 403 JOBINN-AUTH-FORBIDDEN
    else allow
      API->>API: proceed use-case
    end
  end
```

### 9.2 STRIDE workflow

```mermaid
flowchart TD
  Start[New service or major change] --> Assets[Identify assets & trust boundaries]
  Assets --> Stride[Apply STRIDE per boundary]
  Stride --> Mitigations[Record mitigations + owners]
  Mitigations --> Tests[Map to automated tests]
  Tests --> Signoff[Security + service owner sign-off]
  Signoff --> Prod[Production allowed]
  Prod --> Review[Semi-annual or trigger-based review]
  Review --> Assets
```

### 9.3 SSRF control for webhooks

```mermaid
sequenceDiagram
  participant User as Customer Admin
  participant API as API
  participant DNS as Resolver
  participant Guard as SsrfGuard

  User->>API: register webhook URL
  API->>Guard: validate URL
  Guard->>Guard: scheme https only
  Guard->>DNS: resolve host
  Guard->>Guard: block private/link-local/metadata ranges
  alt blocked
    Guard-->>API: reject
    API-->>User: 400 validation
  else allowed
    API-->>User: webhook created
  end
```

---

## 10. Database

Security-relevant persistence rules (schema Phase 3):

| Data | Rule |
|------|------|
| API keys | Store **hash** + prefix + scopes; plaintext only at creation response once |
| Webhook secrets | Encrypted or hashed per verifier needs; never log |
| Job payloads | Tenant-scoped rows; encryption at rest via disk/KMS |
| Sessions | Hashed tokens; expiry |
| Audit | Append-oriented; restricted RBAC |

Queries **must** include tenant/project predicates; rely on shared repository helpers, not ad-hoc SQL.

---

## 11. Interfaces

### 11.1 Secrets handling

| Rule | Detail |
|------|--------|
| Never in code | No secrets in git; use secret manager / env injection from vault |
| Never in logs | Logging standards redaction |
| Never in job payloads by default | Platform docs warn customers; platform features must not copy env secrets into payload automatically |
| Rotation | Support key revoke + multi-version secrets for webhooks |
| Break-glass | Audited access to secret systems |

### 11.2 API key hashing

**Decision — Store only keyed hash of API key secret; plaintext shown once**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Encrypt keys for retrieval | Can display again | Increases blast radius; often abused | Reject for API keys |
| **One-way hash (e.g. SHA-256 HMAC with server pepper or argon2id)** | Breach-resistant | Cannot re-show secret | **Select** |
| Plaintext | Easy support | Unacceptable | Reject |

Guidance:

- Public prefix for lookup (`jk_live_abc…`).
- High-entropy secret suffix.
- Constant-time compare.
- Pepper/KMS-backed HMAC preferred over unsalted SHA-256.
- If using password-KDF (argon2id), tune for verify latency budget.
- Do **not** roll custom hash constructions.

### 11.3 RBAC model skeleton

Full enterprise depth is Phase 11. Phase 1 freezes **naming and shapes**.

#### Roles (MVP → Growth)

| Role | Scope | Intent |
|------|-------|--------|
| `owner` | Organization | Full control including billing |
| `admin` | Organization / project | Manage keys, members, settings |
| `developer` | Project | Enqueue, read jobs, manage schedules |
| `viewer` | Project | Read-only jobs/metrics |
| `worker` | Project | Claim/complete/fail only |
| `billing` | Organization | Billing read/update (growth) |

API keys are not human roles but carry **permission sets**.

#### Permissions (namespaced `resource:action`)

| Permission | Meaning |
|------------|---------|
| `jobs:enqueue` | Create jobs |
| `jobs:read` | Read/list jobs |
| `jobs:cancel` | Cancel |
| `jobs:retry` | Manual retry |
| `queues:read` | List queues |
| `queues:write` | Configure queues |
| `workers:run` | Worker protocol |
| `workers:read` | Observe workers |
| `schedules:write` | CRUD schedules |
| `schedules:read` | Read schedules |
| `keys:manage` | Create/revoke API keys |
| `members:manage` | Invite/change roles |
| `webhooks:manage` | CRUD webhook endpoints |
| `audit:read` | Read audit (enterprise) |
| `org:admin` | Org settings |

**Decision — Permission strings as stable contracts; roles as bundles**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Role checks only in code | Fast | Inflexible enterprise | Reject long-term |
| **Permission checks + role bundles** | Extensible RBAC | Slight indirection | **Select** |
| ReBAC from day one | Powerful | Overkill MVP | Phase 11 consideration |

Policy engine evaluates: `principal → permissions → resource tenancy`. Controllers call `authorize(permission, resource)`; they do not inline role matrices (**zero business logic in controllers** beyond the call).

### 11.4 Tenancy isolation rules for engineers

| Rule ID | Rule |
|---------|------|
| T-1 | Every query/filter includes `tenant_id` (and `project_id` when resource is project-scoped) from **auth context** |
| T-2 | Object IDs are unguessable; still always authorize — never “IDOR by UUID” |
| T-3 | Cross-tenant access attempts return 404 or 403 per error standards — consistent per resource type |
| T-4 | Background jobs / outbox processors re-load tenant context explicitly |
| T-5 | Caches key by tenant; forbid global caches of tenant data without key prefix |
| T-6 | Metrics labels may include tenant sparingly; avoid raw payloads |
| T-7 | Test suite includes cross-tenant negative cases for each new repository |
| T-8 | No shared “superuser” DB role in app pools; least privilege DB users |

### 11.5 Cryptography guidance

| Allowed | Notes |
|---------|-------|
| TLS via platform/library defaults | No custom TLS stacks |
| AES-GCM / ChaCha20-Poly1305 via KMS/libs | For field encryption |
| HMAC-SHA256 | Webhooks, cursors |
| Ed25519 / ECDSA P-256 | If signatures needed |
| argon2id / scrypt / bcrypt | Password hashing if applicable |

| Forbidden | Notes |
|-----------|-------|
| Roll-your-own crypto | Including homemade token formats with XOR |
| ECB mode | |
| MD5/SHA1 for security | |
| Hardcoded IVs / keys | |

Use well-reviewed libraries (platform language stdlib / BoringSSL / Web Crypto). Security review required for new protocols.

### 11.6 Injection & SSRF

| Risk | Mitigation |
|------|------------|
| SQL injection | Parameterized queries / query builder only |
| Command injection | No shell out on user strings |
| SSRF (webhooks) | HTTPS only; DNS rebinding controls; block RFC1918, loopback, link-local, cloud metadata IPs; optional allowlist mode for enterprise |
| Header injection | Sanitize CRLF |
| Prototype pollution | Safe JSON parse + schema |
| Path traversal | No user paths to filesystem in API |
| Worker confused deputy | Worker credentials scoped; cannot mint org owner tokens |

---

## 12. API Design

Security applied to APIs:

- Auth schemes per API standards.
- Rate limits as DoS control.
- Versioned APIs allow security fixes without silent behavior change where possible.
- Admin routes separate and more tightly RBAC’d.
- Health endpoints: liveness without secrets; readiness may check deps without leaking connection strings.

---

## 13. Events

Security-sensitive audit events (minimum):

| Event | When |
|-------|------|
| `auth.login.success` / `failure` | User auth |
| `apikey.created` / `revoked` | Key lifecycle |
| `member.role_changed` | RBAC |
| `webhook.created` / `deleted` | Callbacks |
| `job.cancelled_by_user` | Sensitive action |
| `security.policy_denied` | AuthZ deny (careful cardinality) |

Audit stream ≠ debug logs.

---

## 14. Security

This entire document is the security section; additional cross-checks:

| Control | Link |
|---------|------|
| Error leakage | P1-06 |
| Log redaction | P1-07 |
| Validation | P1-08 |
| Idempotency / signatures | P1-09 |
| Enterprise SSO/SCIM | Product 11 + Phase 11 |

---

## 15. Performance

Security controls must be budgeted:

| Control | Performance note |
|---------|------------------|
| API key verify | Cache hashed key records carefully (short TTL); never cache plaintext |
| RBAC | Load permissions once per request context |
| SSRF DNS | Cache with short TTL; beware rebinding — connect to resolved IP with hostname TLS checks as designed in implementation ADR |
| Rate limit | Redis/local token bucket; fail policy explicit (fail closed vs open) — **prefer fail closed for auth endpoints** |

---

## 16. Testing

| Type | Requirement |
|------|-------------|
| Unit | Key hash verify; permission matrix |
| Integration | Cross-tenant denial for jobs/keys |
| Integration | SSRF suite (metadata IP, localhost, DNS rebind cases as feasible) |
| Contract | Unauthorized routes 401/403 |
| Dependency | CI scanner gate |
| Chaos | Key revoke mid-flight |
| Penetration | Periodic external (Phase 10) |

---

## 17. Future Expansion

| Item | Phase |
|------|-------|
| SSO SAML/OIDC | Enterprise |
| SCIM | Enterprise |
| Fine-grained ABAC | Enterprise |
| Customer KMS / BYOK | Enterprise |
| Private networking | Enterprise |
| Formal ASVS scoring | Security program |
| Hardware key / WebAuthn | Growth/Enterprise |
| Automatic secret scanning in job payloads (DLP) | Later |

---

## 18. Implementation Order

1. Approve secure defaults + RBAC permission list.
2. Threat model template published under `docs/10-security/` (Phase 10 kickoff can host; Phase 2 references).
3. Implement API key hashing + auth middleware.
4. Implement AuthZ policy engine skeleton.
5. SSRF guard before webhook GA.
6. Wire audit events for key/member changes.
7. Enable dependency scanning in CI (Phase 8 overlap).
8. Enforce PR security checklist in review process doc (P1-15).

---

## 19. Review Checklist

- [x] Secure defaults table complete
- [x] STRIDE cadence defined
- [x] Secrets never in code/logs/job payloads by default
- [x] API key hashing decision + tradeoffs
- [x] RBAC roles/permissions skeleton
- [x] Tenancy isolation rules T-1…T-8
- [x] Dependency/supply chain controls
- [x] Crypto do-not-roll-own guidance
- [x] SSRF/injection for webhooks
- [x] PR security checklist (Appendix A)
- [x] Citations: OpenTelemetry, RBAC, structured logging, idempotency, retry safety, versioned APIs, zero BL in controllers
- [x] Enterprise deferred items explicit
- [x] Documentation only

---

## Appendix A — Security review checklist for PRs (normative for relevant changes)

Use when a PR touches auth, tenancy, crypto, webhooks, workers, parsing, dependencies, or public APIs.

### A.1 AuthN / AuthZ

- [x] New routes declare required permissions
- [x] Tests cover unauthorized & cross-tenant access
- [x] No trust of body `tenant_id` / roles
- [x] API keys/scopes least privilege

### A.2 Data & tenancy

- [x] Queries tenant-scoped
- [x] Caches tenant-prefixed
- [x] Exports/lists cannot bleed tenants

### A.3 Secrets & logging

- [x] No new secrets in repo
- [x] Logs/OTel attributes redacted
- [x] Job payloads not logged raw
- [x] Error responses non-leaky

### A.4 Input / SSRF / injection

- [x] Schemas fail-closed
- [x] Size limits applied
- [x] Webhook URLs pass SSRF guard
- [x] No string-built SQL/shell

### A.5 Crypto & tokens

- [x] Uses approved libraries only
- [x] New token formats reviewed
- [x] Idempotency / webhook signatures constant-time where applicable

### A.6 Supply chain

- [x] Lockfile updated intentionally
- [x] New deps justified; license OK
- [x] CI scan clean or waived with ticket

### A.7 Reliability safety

- [x] Retries are **retry-safe** / idempotent where side effects exist
- [x] Rate limits considered for new expensive endpoints

### A.8 Sign-off

- [x] Author completed checklist
- [x] Reviewer verified high-risk items
- [x] Threat model updated if trust boundary changed

---

## Appendix B — Supply chain controls

| Control | MVP expectation |
|---------|-----------------|
| Lockfiles | Committed (`pnpm-lock` / equivalent) |
| SCA scanning | CI on PR (npm audit / Snyk / OSV / etc.) |
| Pin GitHub Actions | Full-length SHAs |
| Dependabot/Renovate | Enabled with human review |
| Signed commits | Per Git standards (P1-12) when enabled |
| SBOM | Generate on release (Phase 8+) |
| Base images | Minimal, patched, pinned digests |
| Provenance | Move toward SLSA-like attestations over time |

**Decision — Block merges on Critical/High with available fix; allow documented waivers**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Ignore audits until GA | Speed | Known holes | Reject |
| **Gate Critical/High** | Responsible | Occasional friction | **Select** |
| Block all Medium+ | Strict | Noise | Too strict early; revisit |

---

## Appendix C — STRIDE one-pager template (copy per service)

```text
Service:
Owner:
Assets:
Trust boundaries:
External interfaces:
STRIDE findings:
  S:
  T:
  R:
  I:
  D:
  E:
Mitigations:
Open residual risks:
Review date / next review:
```

---

## Appendix D — Decision log

| Decision | Selected | Rejected |
|----------|----------|----------|
| AuthZ default | Deny + permissions | Allow-all MVP |
| API keys at rest | One-way hash | Retrievable encryption / plaintext |
| Threat models | Per-service STRIDE + cadence | Single static doc forever |
| Crypto | Std libraries only | Custom protocols |
| SSRF | HTTPS + IP/DNS controls | Customer self-care only |
| Supply chain | CI gate Critical/High | Ignore until enterprise |

---

## Appendix E — Mapping product risks to engineering controls

From Phase 0 risk themes (cross-tenant leakage, secret sprawl, retry duplication, supply chain):

| Risk theme | Phase 1 control |
|------------|-----------------|
| Cross-tenant data leak | T-1…T-8; 404/403 policy; CI negative tests |
| API key theft | Hash at rest; revoke; scoped permissions; never log |
| Duplicate side effects | Idempotency keys; SDK retry rules; handler guidance |
| Webhook SSRF | Registration guard; HTTPS; blocked ranges |
| Dependency CVE | CI SCA gate; pinned Actions; patch SLO |
| Observability leak | Structured logging redaction; OTel attribute allowlist |
| DX drift insecure shortcuts | Review checklist; deny-default RBAC |

---

## Appendix F — Worker security boundary (customer code)

Jobinn executes customer handlers. Platform obligations:

1. Provide scoped worker credentials (`workers:run`) — not org owner keys.
2. Do not inject platform admin secrets into the handler environment by default.
3. Isolate network where architecture allows (Phase 2); document residual risks if shared network MVP.
4. Treat handler logs as untrusted input if ingested — size cap + redaction.
5. Ensure claim/complete APIs cannot be called across projects with a stolen single-project worker key.

Customer obligations (docs/SDK warnings): write **idempotent** handlers; do not put secrets in job payloads if avoidable; rotate third-party tokens.

---

## Appendix G — Secure defaults checklist for new services

Before a service merges to main with public exposure:

- [x] TLS only at edge
- [x] AuthN required on non-health routes
- [x] AuthZ deny-default with named permissions
- [x] Validation schemas fail-closed
- [x] Tenancy predicates in repositories
- [x] Structured JSON logs with redaction
- [x] OpenTelemetry wired with allowlisted attributes
- [x] Error mapper uses `JOBINN-*` / Problem+JSON
- [x] Secrets via secret manager; nothing in git
- [x] STRIDE sheet filed
- [x] Dependency scan clean/waived
- [x] Rate limits considered
- [x] Idempotency story for creating endpoints

**End of JOBINN-P1-10**
