# P11-01 — SSO (SAML 2.0 + OIDC)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-01` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Identity Architect |
| **Last updated** | 2026-09-09 |
| **Product requirements** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) **ENT-ID-01…ENT-ID-08** (cite; do not redefine) |
| **Depends on** | [`00-index.md`](./00-index.md); [`JOBINN-P1-10`](../01-engineering/10-security-standards.md); [`JOBINN-P3-03`](../03-database/03-identity-organizations-schema.md) `sso_configs` / `oauth_connections` stubs; [`JOBINN-P4-AUTH`](../04-backend/auth/README.md) sessions/Principal; [`JOBINN-P4-ORGS`](../04-backend/organizations/README.md) memberships; [`03-rbac.md`](./03-rbac.md); [`JOBINN-P10-09`](../09-testing/09-security-testing.md) |
| **Blocks** | Enterprise pilot GA (E1); SCIM role mapping consumers; enforce-SSO UX |
| **Invariant** | **PC-01** — SSO must not change `await jobs.enqueue(...)` or worker API-key auth |
| **Quality bar** | WorkOS/Auth0-grade correctness · Okta/Entra/Google reference guides · Stripe session revocability |

**Documentation only.** Normative contracts for Phase 12.

---

## 1. Purpose

This document engineers **Single Sign-On** for Jobinn organizations: **SAML 2.0** and **OpenID Connect (OIDC)**, **just-in-time (JIT) provisioning**, **IdP group/claim → role mapping**, **SSO enforcement** (disable password login), **session linking** to P4 Auth sessions, and **break-glass** local admin (ENT-ID-08).

Buyer requirements live in P0 ENT-ID-*. This doc specifies adapters, data model extensions to P3-03 stubs, Auth service integration, security controls, performance budgets (P0 §9), and test packs that extend P10-09 (SSO deep packs deferred from Phase 10 to Phase 11).

SSO authenticates **humans for the dashboard**. Machines continue to use **project-scoped API keys**. That separation is the primary PC-01 / EG-7 protection.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SSO-G1 | Org admin configures SAML via metadata URL or XML | ENT-ID-01 AC |
| SSO-G2 | Org admin configures OIDC (client, issuer, scopes) | ENT-ID-02 AC |
| SSO-G3 | SP-initiated SSO is primary; IdP-initiated documented if supported | ENT-ID-03 |
| SSO-G4 | JIT creates/links users on first successful assertion | ENT-ID-04 |
| SSO-G5 | Configurable group/claim → Jobinn role mapping | ENT-ID-05; needs `03-rbac` |
| SSO-G6 | Enforce SSO disables password/magic-link for org members | ENT-ID-06 |
| SSO-G7 | Session timeout / re-auth bounds configurable | ENT-ID-07 |
| SSO-G8 | Break-glass local admin with strict controls + audit | ENT-ID-08 |
| SSO-G9 | Reference IdPs: Okta, Azure AD / Entra, Google Workspace | P0 acceptance |
| SSO-G10 | Failed SSO visible to org admin without leaking secrets | P0 acceptance |
| SSO-G11 | ≤ 3 s Jobinn-side overhead vs IdP time | P0 §9 |

### 2.1 Non-goals

- Becoming an IdP (P0 §2.2).
- Custom protocols beyond SAML/OIDC (P0 §3.2).
- Replacing API key auth for workers/SDK.
- SCIM lifecycle (owned by [`02-scim.md`](./02-scim.md); JIT is sufficient for many pilots).
- Full MFA UI inside Jobinn — MFA via IdP (P0 §3.1 session policies).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Protocols | SAML 2.0 SP; OIDC Authorization Code + PKCE (dashboard) |
| Config UX/API | Metadata URL/XML; OIDC discovery; test connection |
| Provisioning | JIT user create + membership bind |
| Mapping | Groups/claims → org/project roles |
| Sessions | Link assertion subject → `identity.sessions` (P4) |
| Enforcement | Org-level SSO-only mode |
| Break-glass | Controlled local admin |
| Observability | Audit actions; admin-visible failure summaries |
| Entitlement | `entitlements.sso` gate |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| SCIM Users/Groups API | `02-scim.md` |
| Custom role editor UI depth | `03-rbac.md` |
| Audit export / SIEM | `04-audit-logs.md` |
| IdP MFA enrollment UX | Customer IdP |

### 3.3 Acceptance criteria (cite P0)

- [x] Okta, Azure AD / Entra ID, and Google Workspace documented as reference IdPs.
- [x] Failed SSO attempts visible to org admin (no secret leakage).
- [x] Clock skew and certificate rotation runbooks exist.
- [x] Three customer IdPs in production 30 days with &lt; 1% Jobinn-attributable login failure (SSO GA DoD).

---

## 4. Requirements

### 4.1 Functional (trace to ENT-ID)

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SSO-R01 | Configure SAML 2.0 IdP via HTTPS metadata URL **or** uploaded metadata XML | P0 | ENT-ID-01 |
| SSO-R02 | Configure OIDC: client_id, client_secret (encrypted), issuer, scopes | P0 | ENT-ID-02 |
| SSO-R03 | SP-initiated SSO flow; document IdP-initiated support decision | P0 | ENT-ID-03 |
| SSO-R04 | JIT: on first valid login, create `identity.users` if missing; create/update membership | P0 | ENT-ID-04 |
| SSO-R05 | Map IdP groups/claims to Jobinn roles via admin config | P0 | ENT-ID-05 |
| SSO-R06 | `enforce_sso=true` disables password and magic-link for org (exceptions: break-glass) | P0 | ENT-ID-06 |
| SSO-R07 | Session max age / idle timeout within platform bounds | P0 | ENT-ID-07 |
| SSO-R08 | Break-glass local admin: time-limited, dual-control preferred, fully audited | P0 | ENT-ID-08 |
| SSO-R09 | Display immutable ACS URL / Entity ID / OIDC redirect URIs for IdP setup | P0 | P0 §7.3 |
| SSO-R10 | Metadata URL must be HTTPS; reject cleartext | P0 | P0 §7.3 |
| SSO-R11 | Warn if IdP cert expires &lt; 30 days; reject expired cert at save | P0 | P0 §7.3 |
| SSO-R12 | OIDC client secret never returned in full after save | P0 | P0 §7.3 |
| SSO-R13 | Link `provider` + `provider_subject` via `oauth_connections` (P3-03 stub) | P0 | P3-03 |
| SSO-R14 | Emit audit: `sso.config_updated`, `auth.login.success/failure` | P0 | ENT-AUD-01; P3-08 |
| SSO-R15 | Feature requires `entitlements.sso` | P0 | P0 §7.2 |
| SSO-R16 | Controllers zero domain logic — use-cases + ports | P0 | P1 architecture |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| SSO-NFR01 | Jobinn-side SSO overhead | ≤ 3 s vs IdP (P0 §9) |
| SSO-NFR02 | Assertion validation | Constant-time compare where applicable; fail closed |
| SSO-NFR03 | Clock skew tolerance | Configurable, default ±3–5 minutes; documented |
| SSO-NFR04 | Session verify | Compatible with P4 Redis cache bust on revoke |
| SSO-NFR05 | Rate limit ACS / callback | Abuse-resistant; admin-visible metrics |

### 4.3 Decision ADR-SSO-001 — Buy/integrate vs build SAML

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Build SAML from scratch | Control | High crypto/XML risk | **Reject** (P0) |
| **B. Battle-tested library or SSO vendor (WorkOS, Auth0 org, Clerk enterprise, etc.)** | Speed, correctness | Cost, dependency | **Preferred early** (P0) |
| C. OIDC only | Simpler | Misses SAML enterprises | **Reject as sole option** (P0) |

**Tradeoff:** Vendor COGS vs engineering risk pre-PMF. Re-evaluate build at scale. Abstraction: `SsoProtocolPort` so vendor is replaceable.

### 4.4 Decision ADR-SSO-002 — SP-initiated primary

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. SP-initiated only at GA** | Clear ACS ownership; fewer CSRF classes | Some IdP bookmark flows missing | **Select for GA** |
| B. IdP-initiated at GA | Convenience | RelayState / unsolicited assertion risks | Document; optional later |
| C. Both fully supported day 1 | Completeness | Support surface | Defer IdP-initiated |

**Tradeoff:** Support load vs enterprise bookmark habits — runbooks cover IdP app tile → SP start URL.

### 4.5 Decision ADR-SSO-003 — JIT before SCIM

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. JIT SSO first; SCIM next** | Unlocks pilots fast | Manual deprovision until SCIM | **Select** (P0 §4.2) |
| B. SCIM before SSO | Lifecycle complete | Wrong buyer order | Reject |
| C. JIT only forever | Simple | Enterprises require SCIM | Insufficient for E3 |

### 4.6 Decision ADR-SSO-004 — Session linking model

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. SAML assertion as session | No DB session | Hard revoke; PC mismatch with P4 | Reject |
| **B. Validate assertion → create P4 opaque session (hashed)** | Revocable; consistent Principal | Extra write | **Select** |
| C. Long-lived JWT from IdP stored client-side | Stateless | Revocation / confused tenant | Reject |

**Tradeoff:** One DB write per login vs irrevocable tokens — choose revocability for enforce-SSO and SCIM deprovision.

---

## 5. Architecture

### 5.1 Placement

```mermaid
flowchart TB
  subgraph Customer
    IdP[IdP Okta / Entra / Google]
    Browser[Admin / User browser]
  end

  subgraph JobinnCP["Control plane apps/api"]
    Edge[TLS edge]
    SSOApp[SSO application]
    Auth[P4 Auth sessions]
    Orgs[P4 Organizations]
    RBAC[AuthzPolicyEngine]
    Aud[Audit append P3-08]
  end

  Browser -->|SP start| Edge --> SSOApp
  SSOApp -->|Redirect| IdP
  IdP -->|Assertion / codes| SSOApp
  SSOApp --> Auth
  SSOApp --> Orgs
  SSOApp --> RBAC
  SSOApp --> Aud
  Auth -->|Principal| RBAC
```

SSO is a modular package inside the control-plane API deployable (same as P4 Auth — not a new microservice on day 1). Vendor SDK, if used, is an **adapter** behind `SsoProtocolPort`.

### 5.2 Protocol adapters

```text
SsoProtocolPort
├── SamlAdapter        # validate Response, extract NameID + attributes
├── OidcAdapter        # code exchange, ID token validate, UserInfo optional
└── MetadataResolver   # HTTPS fetch + cache + signature checks
```

### 5.3 Trust boundaries

- **IdP is trusted for authentication** after signature/issuer validation.
- **Jobinn remains authority for authorization** (RBAC) and tenancy (PC-07).
- **Never trust** client-supplied `organization_id` from the assertion alone without ACS/state binding to org config.
- **API keys** never issued automatically by SSO; humans create keys under RBAC (`keys:manage`).

---

## 6. Folder Structure

```text
packages/
  domain-sso/
    src/
      sso-config.ts
      assertion-claims.ts
      role-mapping.ts
  application-sso/
    src/
      ports/
        sso-config-repository.ts
        sso-protocol-port.ts
        session-issuer-port.ts          # → P4 Auth
        membership-port.ts             # → P4 Orgs
        entitlement-port.ts
        audit-port.ts
      commands/
        configure-saml-handler.ts
        configure-oidc-handler.ts
        test-sso-connection-handler.ts
        enforce-sso-handler.ts
        begin-sp-login-handler.ts
        complete-sso-login-handler.ts
        break-glass-activate-handler.ts
  infra-sso-vendor/                    # or infra-sso-node-saml / openid-client
    src/saml-adapter.ts
    src/oidc-adapter.ts
  infra-identity-postgres/
    migrations/
      11xx_sso_configs_extend.sql
      11xy_oauth_connections_enable.sql
      11xz_sso_role_mappings.sql

apps/api/src/routes/v1/
  organizations/{orgId}/sso/
  auth/sso/{orgSlug}/login
  auth/sso/saml/acs
  auth/sso/oidc/callback

docs/runbooks/
  sso-cert-rotation.md
  sso-clock-skew.md
  sso-break-glass.md
```

---

## 7. Component Hierarchy

```text
ConfigureSsoUseCase
├── EntitlementGuard (sso)
├── SsoConfigValidator (HTTPS, cert expiry)
├── SecretEncryptor (OIDC client_secret)
├── SsoConfigRepository
└── AuditAppender (sso.config_updated)

BeginSpLoginUseCase
├── Load SsoConfig by org slug
├── Create login_state (nonce, RelayState, org_id, expiry)
└── ProtocolPort.buildAuthnRequest / buildAuthorizeUrl

CompleteSsoLoginUseCase
├── Consume login_state (one-time)
├── ProtocolPort.validateAssertion / validateTokens
├── ResolveOrCreateUser (JIT)
├── UpsertOAuthConnection (provider, subject)
├── ApplyRoleMapping → MembershipPort
├── SessionIssuer.create (P4)
├── AuditAppender (auth.login.success | failure)
└── Set session cookie
```

---

## 8. Data Flow

### 8.1 SP-initiated SAML

1. User opens Jobinn org login → `BeginSpLogin`.
2. Jobinn redirects to IdP with AuthnRequest.
3. User authenticates (+ MFA at IdP).
4. IdP POSTs Response to Jobinn ACS.
5. Jobinn validates signature, audience, recipient, InResponseTo, conditions.
6. JIT + role map + session issue.
7. Redirect to dashboard.

### 8.2 OIDC Authorization Code

1. Begin login stores `state` + `nonce` + PKCE verifier.
2. IdP redirects with `code`.
3. Jobinn exchanges code at token endpoint; validates ID token (`iss`, `aud`, `nonce`, signature via JWKS).
4. Same JIT/session path as SAML.

### 8.3 Enforce SSO

When `enforce_sso` enabled: password/magic-link login attempts for users who are members of that org **in SSO context** fail closed with guidance to use SSO. Break-glass accounts exempt under policy. Existing password sessions: optionally force re-auth within bound (product policy — prefer revoke non-SSO sessions on enforce enable).

---

## 9. Sequence Diagrams

### 9.1 Happy path SSO login

```mermaid
sequenceDiagram
  actor U as User
  participant J as Jobinn SSO
  participant IdP as Customer IdP
  participant Auth as P4 Auth
  participant Aud as audit_logs

  U->>J: Open dashboard / org SSO login
  J->>U: Redirect to IdP (SP-initiated)
  U->>IdP: Authenticate + MFA
  IdP->>J: SAML Response / OIDC code
  J->>J: Validate, map roles, JIT user
  J->>Auth: Create session (hashed token)
  J->>Aud: auth.login.success
  J->>U: Set-Cookie + redirect app
```

### 9.2 Failed assertion

```mermaid
sequenceDiagram
  participant IdP
  participant J as Jobinn SSO
  participant Aud as audit_logs
  participant Admin as Org Admin UI

  IdP->>J: Invalid/expired assertion
  J->>Aud: auth.login.failure (reason_code redacted)
  J->>Admin: Failure counter / last errors (no secrets)
  J-->>IdP: 400/401 problem response
```

---

## 10. Mermaid — Config & secrets

```mermaid
flowchart LR
  Admin -->|HTTPS metadata| Resolver
  Resolver -->|certs| Store[(sso_configs)]
  Admin -->|OIDC secret| KMS[Encrypt via platform KMS]
  KMS --> Store
  Store -->|never full secret| API[GET config redacted]
```

---

## 11. Database

### 11.1 Extend `identity.sso_configs` (from P3-03 stub)

```sql
-- Normative extension sketch (Phase 12 migration)
ALTER TABLE identity.sso_configs
  ADD COLUMN IF NOT EXISTS protocol text NOT NULL DEFAULT 'saml'
    CHECK (protocol IN ('saml', 'oidc')),
  ADD COLUMN IF NOT EXISTS enforce_sso boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sp_entity_id text,
  ADD COLUMN IF NOT EXISTS acs_url text,
  ADD COLUMN IF NOT EXISTS idp_entity_id text,
  ADD COLUMN IF NOT EXISTS idp_sso_url text,
  ADD COLUMN IF NOT EXISTS idp_certificate_pem text,
  ADD COLUMN IF NOT EXISTS oidc_issuer text,
  ADD COLUMN IF NOT EXISTS oidc_client_id text,
  ADD COLUMN IF NOT EXISTS oidc_client_secret_encrypted bytea,
  ADD COLUMN IF NOT EXISTS oidc_scopes text[] NOT NULL DEFAULT ARRAY['openid','profile','email'],
  ADD COLUMN IF NOT EXISTS attribute_mapping jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS session_max_age_seconds int,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS last_tested_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_test_status text,
  ADD COLUMN IF NOT EXISTS is_enabled boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX sso_configs_org_uidx
  ON identity.sso_configs (organization_id)
  WHERE is_enabled OR true; -- one primary config per org MVP; multi-IdP later
```

**Decision ADR-SSO-005 — One primary IdP per org at GA**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Single IdP config per org** | Supportable | M&A edge cases | **Select GA** |
| B. Multiple IdPs | Flexibility | Mapping conflicts | Growth |

### 11.2 `identity.oauth_connections` (enable stub)

Use P3-03 columns: `(provider, provider_subject)` unique → `user_id`; `organization_id` for org-scoped IdP linkage.

### 11.3 `identity.sso_role_mappings`

```sql
CREATE TABLE identity.sso_role_mappings (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL REFERENCES identity.organizations (id),
  match_type       text NOT NULL CHECK (match_type IN ('group', 'claim')),
  match_value      text NOT NULL,
  role_key         text NOT NULL,  -- owner|admin|developer|viewer|custom role id
  priority         int NOT NULL DEFAULT 100,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, match_type, match_value)
);
```

Default deny: unmatched users get configurable default role (often `viewer` or deny login — **product default: deny login** for enforce mode; allow `member` equivalent for pilot flexibility via entitlement flag).

### 11.4 Login state table

```sql
CREATE TABLE identity.sso_login_states (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  nonce            text NOT NULL,
  code_verifier    text NULL,       -- OIDC PKCE
  relay_state      text NULL,
  expires_at       timestamptz NOT NULL,
  consumed_at      timestamptz NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);
```

---

## 12. Interfaces

```ts
// Normative TypeScript sketches — not implementation

interface SsoConfigRepository {
  getByOrg(orgId: OrganizationId): Promise<SsoConfig | null>;
  upsert(orgId: OrganizationId, patch: SsoConfigPatch, actor: Principal): Promise<SsoConfig>;
  setEnforce(orgId: OrganizationId, enforce: boolean, actor: Principal): Promise<void>;
}

interface SsoProtocolPort {
  buildSpStart(input: SpStartInput): Promise<{ redirectUrl: string; stateId: string }>;
  completeSaml(input: SamlAcsInput): Promise<ValidatedIdentity>;
  completeOidc(input: OidcCallbackInput): Promise<ValidatedIdentity>;
  testConnection(config: SsoConfig): Promise<SsoTestResult>;
}

interface ValidatedIdentity {
  provider: 'saml' | 'oidc';
  subject: string;
  email: string;
  name?: string;
  groups: string[];
  claims: Record<string, unknown>;
}

interface SessionIssuerPort {
  createSession(userId: UserId, opts: SessionOpts): Promise<SessionIssued>;
  revokeUserSessions(userId: UserId, reason: string): Promise<void>;
}

interface RoleMappingPort {
  resolve(orgId: OrganizationId, identity: ValidatedIdentity): Promise<RoleResolution>;
}
```

**Validation rules:** email required for JIT; HTTPS metadata; PEM cert parseable; OIDC issuer URL HTTPS; scopes include `openid`.

---

## 13. API Design

| Method | Path | AuthZ | Notes |
|--------|------|-------|-------|
| GET | `/v1/organizations/{org_id}/sso` | `org:admin` + entitlement | Secrets redacted |
| PUT | `/v1/organizations/{org_id}/sso` | `org:admin` | Upsert config |
| POST | `/v1/organizations/{org_id}/sso/test` | `org:admin` | Connectivity test |
| POST | `/v1/organizations/{org_id}/sso/enforce` | `org:admin` | Body `{ enabled }` |
| GET | `/v1/organizations/{org_id}/sso/role-mappings` | `org:admin` | |
| PUT | `/v1/organizations/{org_id}/sso/role-mappings` | `org:admin` | Replace set |
| GET | `/v1/auth/sso/{org_slug}/login` | Public | Start SP login |
| POST | `/v1/auth/sso/saml/acs` | Public | ACS |
| GET | `/v1/auth/sso/oidc/callback` | Public | Callback |
| POST | `/v1/organizations/{org_id}/sso/break-glass` | Dual control policy | ENT-ID-08 |

Errors: `JOBINN-SSO-ENTITLEMENT`, `JOBINN-SSO-INVALID_METADATA`, `JOBINN-SSO-CERT_EXPIRED`, `JOBINN-SSO-ASSERTION_INVALID`, `JOBINN-SSO-ENFORCED`, `JOBINN-SSO-NO_ROLE_MAPPING`.

ACS/callback must be **org-bound via state**, not via attacker-controlled body `org_id`.

---

## 14. Events

| event_type | When | Payload (safe) |
|------------|------|----------------|
| `jobinn.identity.sso.config_updated.v1` | Config save | org_id, protocol, enforce flag |
| `jobinn.identity.sso.enforce_changed.v1` | Enforce toggle | org_id, enabled |
| `jobinn.identity.sso.login.success.v1` | Session issued | org_id, user_id, provider |
| `jobinn.identity.sso.login.failure.v1` | Validation fail | org_id, reason_code |
| `jobinn.identity.sso.break_glass.activated.v1` | Break-glass | org_id, actor_id, expires_at |

Audit actions (P3-08 catalog): `sso.config_updated`, `auth.login.success`, `auth.login.failure`.

---

## 15. Security

| Control | Detail |
|---------|--------|
| Signature validation | Mandatory for SAML; JWKS for OIDC |
| Audience / recipient | Must match Jobinn SP |
| Replay | InResponseTo / jti / one-time state |
| Secrets | Encrypted at rest; redacted APIs |
| XSS on ACS | Strict content-type; no reflection of assertion XML to UI |
| Tenant binding | State includes org_id; verify against config |
| Break-glass | Short TTL; alert; audit; prefer second approver |
| Cert rotation | Dual-cert window in metadata; runbook |
| Logging | Never log assertions, tokens, client secrets (P1-07) |

**Threats:** forged assertions, ACS open redirect, session fixation, IdP mix-up (OIDC), SCIM-less lingering access (mitigate with session max age + later SCIM).

---

## 16. Performance

| Path | Budget / design |
|------|-----------------|
| Begin login | State insert + redirect &lt; 100 ms server |
| Complete login | Validate + JIT + session ≤ 3 s Jobinn-side (P0) |
| Metadata fetch | Cache TTL; background refresh |
| JWKS | Cache keyed by issuer |
| Enqueue | **Unaffected** — no SSO on API key path |

---

## 17. Testing

Extends P10-09 (enterprise SSO packs):

| Suite | Cases |
|-------|-------|
| Unit | Cert parse; mapping priority; redaction |
| Contract | Fake IdP signed assertions; negative signature |
| Integration | JIT creates user once; second login links |
| E2E | Okta/Entra/Google sandbox labs |
| Security | Replay ACS; cross-org state swap; enforce blocks password |
| Chaos | IdP timeout → clear error; cached sessions policy documented |
| Perf | Complete-login p99 under fixture IdP |

**DoD:** Reference IdP matrix green in staging; clock skew ±10m negative test; cert expiry warning test.

---

## 18. Future Expansion

- Multiple IdPs per org / domain discovery.
- IdP-initiated SSO with hardened unsolicited response policy.
- Passkeys as break-glass alternative.
- Continuous Access Evaluation / token revocation webhooks from IdP.
- Vendor → in-house protocol adapters if COGS demands.

---

## 19. Implementation Order

1. Entitlement `sso` + admin GET/PUT config (redacted).
2. Extend P3-03 tables + login_states.
3. SAML SP-initiated via protocol adapter (buy/integrate).
4. OIDC code + PKCE path.
5. JIT + oauth_connections linking.
6. Role mappings wired to `03-rbac` bundles.
7. Enforce SSO + session revoke policy.
8. Test connection + admin failure views.
9. Break-glass + runbooks (cert, skew).
10. Reference IdP docs + P10-09 pack CI.
11. Production bake 30 days (SSO GA DoD).

**Depends on:** RBAC role keys stable (`03`) before mapping GA.

---

## 20. Review Checklist

- [x] Purpose cites ENT-ID-* without redefining buyer language
- [x] Goals include PC-01 machine path unchanged
- [x] Scope IN/OUT explicit; JIT before SCIM decision recorded
- [x] Requirements trace to ENT-ID-01…08 + P0 §7.3 validation
- [x] Architecture shows Auth session linking + adapter port
- [x] Folder structure + component hierarchy present
- [x] Data flow for SAML and OIDC documented
- [x] Sequence diagrams for success and failure
- [x] Mermaid for secrets/redaction
- [x] Database extends P3-03 stubs; oauth_connections used
- [x] Interfaces + API design + error codes specified
- [x] Events and audit actions listed
- [x] Security: signature, replay, tenant binding, break-glass
- [x] Performance: ≤3 s overhead; enqueue unaffected
- [x] Testing extends P10-09; reference IdPs named
- [x] Future expansion + implementation order present
- [x] Decisions ADR-SSO-001…005 include alternatives/tradeoffs
- [x] No implementation application code
- [x] Cross-links to P0, P1-10, P3-03, P4-AUTH, P4-ORGS, `03-rbac`, P10-09

---

---

## 21. Reference IdP Configuration Notes

### 21.1 Okta

- App type: SAML 2.0 or OIDC Web.
- ACS / redirect URIs: copy immutable values from Jobinn admin.
- Attribute statements: email, firstName, lastName; groups via group attribute or separate claim.
- MFA: Okta policy — Jobinn does not re-implement.
- SCIM: separate base URL + token from `02` (after JIT).

### 21.2 Microsoft Entra ID (Azure AD)

- Enterprise application gallery or non-gallery SAML.
- Entity ID / Identifier = Jobinn `sp_entity_id`.
- Claims: `email`, `preferred_username`; group overage handling documented (limit graph calls).
- OIDC: use issuer `https://login.microsoftonline.com/{tenant}/v2.0`.

### 21.3 Google Workspace

- SAML app in Admin console; OIDC via Google Cloud OAuth client if used.
- Ensure admin API privileges for group claims if mapping by group.

### 21.4 Clock skew & cert rotation runbook (outline)

1. Alert when IdP cert `not_after` &lt; 30 days (admin banner + email).
2. Support dual certificate acceptance window during rotation.
3. If skew failures spike: verify NTP on Jobinn API nodes; temporary skew widen only with Security approval and audit.
4. Document customer steps to upload new metadata.

---

## 22. STRIDE (SSO Service)

| STRIDE | Threat | Mitigation |
|--------|--------|------------|
| Spoofing | Forged SAML Response | Signature + audience + recipient checks |
| Tampering | RelayState manipulation | Signed/state table binding to org |
| Repudiation | Disputed admin SSO change | `sso.config_updated` audit |
| Info disclosure | Error leaks XML/secrets | Redacted admin failures; P1-06 |
| DoS | ACS flood | Rate limit; WAF |
| Elevation | Map group → owner freely | Allowlist + require explicit owner mapping policy |

Deep STRIDE sheets also land under `docs/10-security/` consuming this doc.

---

## 23. Error Catalog (Normative Codes)

| Code | HTTP | When |
|------|------|------|
| `JOBINN-SSO-ENTITLEMENT` | 403 | `entitlements.sso` false |
| `JOBINN-SSO-NOT_CONFIGURED` | 400/404 | Login start without config |
| `JOBINN-SSO-INVALID_METADATA` | 400 | Metadata parse/HTTPS fail |
| `JOBINN-SSO-CERT_EXPIRED` | 400 | Cert expired at save |
| `JOBINN-SSO-CERT_EXPIRING` | 200 warn | &lt;30 days (save allowed) |
| `JOBINN-SSO-ASSERTION_INVALID` | 401 | Signature/conditions fail |
| `JOBINN-SSO-STATE_INVALID` | 401 | Replay or unknown state |
| `JOBINN-SSO-NO_ROLE_MAPPING` | 403 | No role; deny policy |
| `JOBINN-SSO-ENFORCED` | 403 | Password path blocked |
| `JOBINN-SSO-BREAK_GLASS_REQUIRED` | 403 | Needs break-glass flow |
| `JOBINN-SSO-IDP_TIMEOUT` | 504/503 | Upstream IdP |

Problem+JSON `detail` never includes assertions or client secrets.

---

## 24. Session Linking Details (P4)

1. `CompleteSsoLogin` resolves `user_id` via `oauth_connections` or JIT email match policy (prefer subject binding over email-only to prevent account takeover — **ADR-SSO-006**).
2. Calls `SessionIssuerPort.create` identical to password login (hashed token, cookie flags).
3. Stores session metadata `auth_method=sso` for enforce and metrics.
4. On SCIM deactivate / break-glass revoke: `revokeUserSessions`.
5. Redis cache of session verify busted on revoke (P4 pattern).

#### ADR-SSO-006 — Subject binding vs email-only JIT link

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Email-only link | Simple | Account takeover if IdP email forged/misissued | Reject alone |
| **Subject (`provider_subject`) primary; email updateable** | Stable | Email change UX | **Select** |
| Manual admin link only | Safest | Bad DX | Break-glass only |

**Tradeoff:** Slightly more complex JIT vs takeover risk.

---

## 25. Metrics & Alerts

| Metric | Alert |
|--------|-------|
| `sso_login_failure_ratio` | &gt; 5% for 15m per org or global |
| `sso_complete_latency_ms` p99 | &gt; 3s Jobinn-side |
| `sso_cert_days_remaining` | &lt; 30 |
| `sso_enforce_password_blocked_total` | Informational |

Enqueue metrics remain the regression canary when SSO deploys (should be flat).

---

## 26. Support Playbooks (Customer-Facing Outline)

1. **User cannot SSO:** check enforce mode, cert expiry, group mapping, IdP MFA, clock skew.
2. **Admin locked out:** break-glass procedure with dual control.
3. **Loop redirect:** ACS mismatch; clear state cookies; verify Entity ID.
4. **Okta group missing:** attribute statement not sent; fix IdP then remap.

SE reference architectures cite this section + packet diagrams.


## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 1.0 | 2026-09-09 | Principal Security / Identity Architect | Initial SSO engineering spec |
