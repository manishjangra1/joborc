# P11-03 — Enterprise RBAC

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-03` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Authorization Architect |
| **Last updated** | 2026-09-09 |
| **Product requirements** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) §4.3 RBAC (Org/Project/Environment/API key scopes); EG-3; deny-by-default |
| **Depends on** | [`JOBINN-P1-10`](../01-engineering/10-security-standards.md) §11.3 RBAC skeleton; [`JOBINN-P3-03`](../03-database/03-identity-organizations-schema.md) memberships; [`JOBINN-P4-ORGS`](../04-backend/organizations/README.md); [`JOBINN-P4-AUTH`](../04-backend/auth/README.md) Principal; [`JOBINN-P10-09`](../09-testing/09-security-testing.md); [`01-sso-saml-oidc.md`](./01-sso-saml-oidc.md) mapping consumer |
| **Blocks** | SSO role mapping GA; audit:read gating; custom roles roadmap |
| **Invariant** | **PC-01** — permission checks on enqueue use **cached API key scopes**; human RBAC depth must not add synchronous IdP calls to `jobs.enqueue` |

**Documentation only.**

---

## 1. Purpose

Deepen Jobinn authorization from MVP **Owner/Member** (P3-03 CHECK; P4-ORGS ORG-R05) to **enterprise multi-role RBAC**: organization roles, project roles, environment inheritance, and API key permission sets — using the **stable permission strings** frozen in [`JOBINN-P1-10`](../01-engineering/10-security-standards.md) §11.3.

Product intent (cite P0 §4.3): hierarchical RBAC with **deny-by-default**; ABAC deferred; flat roles insufficient for auditors; prod protection SHOULD→MUST for destructive actions. This document specifies the **roles/permissions matrix**, AuthzPolicyEngine evaluation, schema evolution (`roles` / `role_permissions` foreshadowed in P3-03 Future Expansion), SSO/SCIM mapping hooks, custom roles roadmap, and test matrix extensions beyond P10-09 skeleton Owner/Member/Viewer.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RBAC-G1 | Ship org + project role bundles beyond owner/member | Matrix complete §11 |
| RBAC-G2 | Permissions remain `resource:action` contracts | P1-10 names stable |
| RBAC-G3 | Deny-by-default; least privilege | Escalation suites red on grant bugs |
| RBAC-G4 | API key scopes independent of human roles | Machine path clear (PC-01) |
| RBAC-G5 | SSO/SCIM map into role_keys without code changes | Config-driven |
| RBAC-G6 | Prod protection gates for destructive ops | Dual-control roadmap |
| RBAC-G7 | Custom roles roadmap without rewrite | Schema extension path |
| RBAC-G8 | Enqueue authz p99 within ≤10% budget delta | P0 §9 |

### 2.1 Non-goals

- Full ReBAC / Zanzibar day-one (P1-10 deferred; P0 ABAC deferred).
- Customer-written authorization plugins (P0 §3.2 OUT).
- Replacing tenancy predicates with RBAC alone (PC-07 still mandatory).
- Billing plan entitlements as substitute for AuthZ (entitlements gate features; RBAC gates actors).

---

## 3. Scope

### 3.1 In scope

| Layer | Content |
|-------|---------|
| Org roles | Org Owner, Org Admin, Org Billing, Org Auditor (P0 examples) |
| Project roles | Project Admin, Developer, Viewer |
| Environment | Inherit project roles; prod protection flags |
| API keys | Scope sets: `enqueue`, `worker`, `admin:read`, … |
| Engine | Expand role → permissions; `authorize(permission, resource)` |
| Admin APIs | Assign role; list effective permissions |
| Roadmap | Custom roles; approval workflows |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| SSO assertion parsing | `01-sso` |
| SCIM group sync mechanics | `02-scim` |
| Audit storage | `04-audit` + P3-08 |
| UI screens | Phase 6 org/settings pages (cite; don’t redesign) |

### 3.3 MVP → Enterprise boundary

| Capability | MVP | Enterprise |
|------------|-----|------------|
| Roles | `owner` \| `member` | Multi-role matrix |
| Permissions | Skeleton names in code paths | Full matrix enforced |
| Custom roles | No | Roadmap then SKU |
| `audit:read` | Soft-gate | Entitlement + role |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| RBAC-R01 | Deny-by-default AuthZ | P0 | P0 §4.3; P1-10 |
| RBAC-R02 | Evaluate `principal → permissions → resource tenancy` | P0 | P1-10 |
| RBAC-R03 | Controllers call `authorize`; no inline role matrices | P0 | P1 zero BL |
| RBAC-R04 | Support org roles: Owner, Admin, Billing, Auditor | P0 | P0 §4.3 |
| RBAC-R05 | Support project roles: Admin, Developer, Viewer | P0 | P0 §4.3 |
| RBAC-R06 | API keys carry permission sets, not human role names | P0 | P1-10 |
| RBAC-R07 | Role change emits audit + outbox | P0 | ENT-AUD-01; P3-08 |
| RBAC-R08 | Last-owner invariant preserved | P0 | P4-ORGS ORG-R10 |
| RBAC-R09 | Destructive actions gated (delete env, revoke all keys, purge jobs) | P1→P0 | P0 prod protection |
| RBAC-R10 | SSO/SCIM assign only allowlisted role_keys | P0 | `01`/`02` |
| RBAC-R11 | Effective permissions API for admin troubleshooting | P1 | SE enablement |
| RBAC-R12 | Cross-tenant resource authorize fails closed (404/403 policy) | P0 | PC-07; P10-09 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| RBAC-NFR01 | Expand permissions once per request context | P1-10 perf note |
| RBAC-NFR02 | Enqueue path: key scopes from cache; ≤10% p99 delta | P0 §9 |
| RBAC-NFR03 | Role-change cache bust ≤ 60 s (session/key caches) | Align P4 |

### 4.3 Decision ADR-RBAC-001 — Hierarchical RBAC vs ABAC vs flat

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Flat roles only | Simple | Insufficient for auditors | **Reject** (P0) |
| **Hierarchical RBAC deny-default** | Enterprise-ready | Design cost | **Select** (P0) |
| ABAC early | Expressive | Complexity | **Defer** (P0) |

**Tradeoff:** Expressiveness vs supportability — ship matrix + custom roles later before attributes.

### 4.4 Decision ADR-RBAC-002 — Permission strings as stable contracts

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Role checks in code (`if owner`) | Fast MVP | Enterprise inflexible | Reject long-term (P1-10) |
| **Permission checks + role bundles** | Extensible | Indirection | **Select** (P1-10) |
| ReBAC tuples day one | Powerful | Overkill | Phase 11 consideration only |

### 4.5 Decision ADR-RBAC-003 — Schema evolution from CHECK constraint

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Expand CHECK to many role strings | Simple | Migration pain; custom roles blocked | Interim only |
| **B. `roles` + `role_permissions` + membership `role_id`** | Custom roles ready | Migration from MVP | **Select Enterprise** (P3-03 foreshadow) |
| C. External policy engine (OPA) day one | Flexible | Ops + latency | Optional later adapter |

**Tradeoff:** Migration complexity vs future custom roles — implement B behind entitlement `rbac_advanced`; keep MVP CHECK until entitlement on.

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Principals
    Human[Session Principal]
    Key[API Key Principal]
  end

  Human --> Exp[Permission Expander]
  Key --> Exp
  Exp --> Bundles[(Role / key scope bundles)]
  Exp --> Ctx[Request Authz Context]
  Ctx --> Eng[AuthzPolicyEngine]
  Eng --> Tenancy[PC-07 tenant predicates]
  Eng --> Decision{allow / deny}
```

### 5.1 Evaluation algorithm (normative)

1. Authenticate → Principal (`user` | `api_key` | `system`).
2. Resolve tenant scope from Principal — **never** from body `organization_id` alone.
3. Expand permissions (role bundles or key scopes) into a set.
4. Require permission P for route/use-case.
5. Load resource; assert `resource.organization_id` (and project) ∈ Principal scope.
6. Deny → Problem+JSON; prefer 404 on cross-tenant per P10-09 ADR-ST-002 where applicable.

### 5.2 Caching

- Human: expand on session verify; cache `{userId, orgId → permissions}` TTL 30–60s; bust on role change.
- API key: scopes immutable on key (rotate to change — cite api-keys ADR); cache on verify path already in P2/P4.

---

## 6. Folder Structure

```text
packages/
  domain-authz/
    src/permissions.ts          # frozen string union
    src/roles.ts                # system role keys
    src/permission-set.ts
  application-authz/
    src/authz-policy-engine.ts
    src/ports/role-repository.ts
    src/commands/assign-role-handler.ts
    src/queries/effective-permissions-handler.ts
  infra-authz-postgres/
    migrations/
      11ra_roles.sql
      11rb_role_permissions.sql
      11rc_memberships_role_id.sql

apps/api/src/middleware/authorize.ts
docs/11-enterprise/matrices/rbac-matrix.csv  # optional export for SE
```

---

## 7. Component Hierarchy

```text
AuthzPolicyEngine
├── PermissionCatalog (P1-10 + enterprise additions)
├── RoleBundleRegistry (system + custom)
├── PrincipalExpander
├── ResourceTenancyGuard
└── DecisionLogger → audit on deny for sensitive routes (sampled)

AssignRoleUseCase
├── LastOwnerGuard
├── EntitlementGuard (rbac_advanced when custom)
├── MembershipWriter
├── CacheBustPort
└── AuditAppender (member.role_changed)
```

---

## 8. Data Flow

### 8.1 Dashboard mutation

1. Session → Principal.
2. Expand org + project roles for active org/project context.
3. `authorize('keys:manage', project)`.
4. Execute use-case; audit.

### 8.2 Enqueue (PC-01)

1. API key verify → scopes include `jobs:enqueue`.
2. **No** SSO, **no** human role fetch.
3. Tenancy from key row; enqueue.

### 8.3 SSO login mapping

1. IdP groups → `role_key` via `sso_role_mappings`.
2. AssignRoleUseCase upserts membership.
3. Next request expands new permissions.

---

## 9. Sequence Diagrams

### 9.1 Authorize

```mermaid
sequenceDiagram
  participant C as Controller
  participant UC as UseCase
  participant Pol as AuthzPolicyEngine
  participant DB as Postgres

  C->>UC: command + Principal
  UC->>Pol: authorize(keys:manage, projectId)
  Pol->>Pol: expand permissions
  Pol->>DB: load project tenant keys
  alt allow
    Pol-->>UC: ok
    UC->>DB: mutate
  else deny
    Pol-->>UC: forbidden
    UC-->>C: 403/404 Problem+JSON
  end
```

### 9.2 Role change

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant DB
  participant Cache
  participant Aud

  Admin->>API: PATCH membership role
  API->>DB: update role_id / role
  API->>Cache: bust user permission cache
  API->>Aud: member.role_changed
  API-->>Admin: 200
```

---

## 10. Mermaid — Role hierarchy

```mermaid
flowchart TB
  OrgOwner[Org Owner] --> OrgAdmin[Org Admin]
  OrgOwner --> OrgBilling[Org Billing]
  OrgOwner --> OrgAuditor[Org Auditor]
  OrgAdmin --> ProjAdmin[Project Admin]
  ProjAdmin --> Developer[Developer]
  Developer --> Viewer[Viewer]
```

Inheritance is **bundle inclusion**, not automatic privilege escalation across projects: Org Admin may manage all projects in org; Project Admin only assigned projects (binding table).

---

## 11. Database

### 11.1 System roles & permissions

```sql
CREATE TABLE identity.roles (
  id               uuid PRIMARY KEY,
  organization_id  uuid NULL,              -- NULL = system role
  key              text NOT NULL,          -- owner, org_admin, ...
  name             text NOT NULL,
  description      text,
  is_system        boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, key)
);

CREATE TABLE identity.role_permissions (
  role_id          uuid NOT NULL REFERENCES identity.roles (id),
  permission       text NOT NULL,
  PRIMARY KEY (role_id, permission)
);

-- memberships evolution
ALTER TABLE identity.memberships
  ADD COLUMN role_id uuid REFERENCES identity.roles (id);
-- Keep text role during dual-write migration; eventually drop CHECK or widen
```

### 11.2 Project role bindings

```sql
CREATE TABLE identity.project_role_bindings (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  project_id       uuid NOT NULL,
  user_id          uuid NOT NULL,
  role_id          uuid NOT NULL REFERENCES identity.roles (id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);
```

MVP members without project binding: treat as org-default project access policy (document: org `member` → developer on all projects **or** explicit bind required — **Select: org-level role grants default project developer/viewer per bundle; Project Admin bindings optional override**).

### 11.3 Permission catalog (normative names)

From P1-10 (stable):

| Permission | Typical grant |
|------------|---------------|
| `jobs:enqueue` | developer+, worker keys |
| `jobs:read` | viewer+ |
| `jobs:cancel` | developer+ |
| `jobs:retry` | developer+ |
| `queues:read` | viewer+ |
| `queues:write` | project admin+ |
| `workers:run` | worker keys |
| `workers:read` | viewer+ |
| `schedules:write` / `schedules:read` | developer+ / viewer+ |
| `keys:manage` | project admin+ / org admin |
| `members:manage` | org admin+ |
| `webhooks:manage` | project admin+ |
| `audit:read` | org auditor+, org admin+ |
| `org:admin` | org admin+ |

Enterprise additions:

| Permission | Meaning |
|------------|---------|
| `sso:manage` | Configure SSO |
| `scim:manage` | SCIM tokens / mappings |
| `billing:manage` | Plan/spend (org billing) |
| `billing:read` | View invoices |
| `roles:manage` | Custom roles (roadmap) |
| `audit:export` | Export / configure sinks |
| `prod:destroy` | Delete env / purge / revoke-all-keys |

### 11.4 System role matrix (summary)

| Role key | Scope | Notable permissions |
|----------|-------|---------------------|
| `owner` | Org | All org + billing + sso + scim + destroy |
| `org_admin` | Org | members, sso, scim, keys, projects; no billing.manage optional |
| `org_billing` | Org | billing:* only |
| `org_auditor` | Org | audit:read, audit:export, jobs:read (org-wide read) |
| `project_admin` | Project | keys, queues:write, webhooks, schedules, jobs:* |
| `developer` | Project | jobs enqueue/read/cancel/retry, schedules, queues:read |
| `viewer` | Project | read-only jobs/queues/workers/schedules/metrics |
| `worker` | Key only | workers:run (+ claim/complete) |

**MVP mapping:** existing `owner` → `owner`; `member` → `developer` at project default (document migration).

---

## 12. Interfaces

```ts
type Permission = string; // catalog union in domain package

interface AuthzPolicyEngine {
  authorize(
    principal: Principal,
    permission: Permission,
    resource: ResourceRef
  ): Promise<void>; // throws Forbidden/NotFound
}

interface RoleRepository {
  getSystemRole(key: string): Promise<Role>;
  listOrgRoles(orgId: OrganizationId): Promise<Role[]>;
  assignOrgRole(orgId: OrganizationId, userId: UserId, roleId: RoleId): Promise<void>;
  assignProjectRole(projectId: ProjectId, userId: UserId, roleId: RoleId): Promise<void>;
}

interface EffectivePermissionsQuery {
  execute(orgId: OrganizationId, userId: UserId): Promise<Permission[]>;
}
```

---

## 13. API Design

| Method | Path | Permission |
|--------|------|------------|
| GET | `/v1/organizations/{org_id}/roles` | `members:manage` or `org:admin` |
| GET | `/v1/organizations/{org_id}/members` | `members:manage` |
| PATCH | `/v1/organizations/{org_id}/members/{user_id}` | `members:manage` — body role_key |
| PUT | `/v1/projects/{project_id}/members/{user_id}/role` | `members:manage` or project_admin |
| GET | `/v1/organizations/{org_id}/members/{user_id}/permissions` | `members:manage` or self |
| POST | `/v1/organizations/{org_id}/roles` | `roles:manage` — **custom roles roadmap** |

Errors: `JOBINN-AUTHZ-FORBIDDEN`, `JOBINN-AUTHZ-LAST_OWNER`, `JOBINN-AUTHZ-UNKNOWN_ROLE`, `JOBINN-AUTHZ-ENTITLEMENT`.

---

## 14. Events

| event_type | When |
|------------|------|
| `jobinn.identity.membership.role_changed.v1` | Org role change |
| `jobinn.identity.project_role.assigned.v1` | Project bind |
| `jobinn.identity.role.created.v1` | Custom role (future) |

Audit: `member.role_changed` (P3-08 catalog).

---

## 15. Security

| Control | Detail |
|---------|--------|
| Deny default | Missing permission → deny |
| Tenancy first | Permission grant never crosses org |
| Owner protection | Cannot remove last owner |
| Mapping allowlist | SSO/SCIM cannot invent permissions |
| Prod destroy | Require `prod:destroy` + future dual control |
| Confusion | API key principal must not inherit human owner rights implicitly |
| Testing | Privilege escalation suite mandatory (P10-09 ST-R05/R12 extended) |

**Prod protection (P0):** dual control or role gate for delete environment, revoke all keys, purge jobs — **SHOULD then MUST**. Approval workflows — Later.

---

## 16. Performance

| Path | Design |
|------|--------|
| Enqueue | Key scope set in memory after verify; no role table join |
| Dashboard | Expand once; middleware reads context |
| Role change | Invalidate cache; acceptable eventual consistency ≤ 60s |
| Custom roles | Cache role_permissions by role_id |

---

## 17. Testing

| Suite | Cases |
|-------|-------|
| Matrix | Role × permission × route generated tests |
| Escalation | Viewer cannot keys:manage; auditor cannot sso:manage |
| Tenancy | Org A admin cannot mutate Org B |
| Migration | owner/member dual-write consistency |
| Enqueue | Worker key without jobs:enqueue fails; with scope succeeds; latency budget |
| SSO map | Group → viewer only; attempt owner mapping without allowlist fails |
| Extends | P10-09 AuthZ fuzz nightly |

---

## 18. Future Expansion

### 18.1 Custom roles roadmap

1. Entitlement `rbac_advanced`.
2. Org-defined roles cloning from system templates.
3. Permission picker limited to catalog (no arbitrary strings from client — server allowlist).
4. `roles:manage` gated to Org Owner initially.
5. Audit every permission add/remove on role.

### 18.2 Other

- Approval workflows for `prod:destroy`.
- Environment-scoped roles (prod vs staging).
- OPA/Cedar adapter behind same `AuthzPolicyEngine` port.
- ReBAC for resource-level shares (single job share) — speculative.

---

## 19. Implementation Order

1. Freeze permission catalog package (export from P1-10 + enterprise adds).
2. Seed system roles + role_permissions.
3. Dual-write memberships.role_id; map owner/member.
4. Wire AuthzPolicyEngine on control-plane routes.
5. Project bindings + effective permissions API.
6. SSO/SCIM role_key integration.
7. Prod destroy gates.
8. Custom roles (after E2 governance).
9. Expand P10-09 matrix CI.

**Order note (P0 §14):** Advanced RBAC before or with SSO — mapping needs stable role keys.

---

## 20. Review Checklist

- [x] Purpose cites P0 §4.3 and P1-10 skeleton without buyer redefinition
- [x] Goals include PC-01 enqueue caching constraint
- [x] Scope MVP→Enterprise boundary table present
- [x] Requirements + ADR-001…003 with alternatives/tradeoffs
- [x] Architecture evaluation algorithm documented
- [x] Folder structure + component hierarchy
- [x] Data flows: dashboard, enqueue, SSO map
- [x] Sequence diagrams authorize + role change
- [x] Mermaid role hierarchy
- [x] Database roles/bindings + full permission catalog
- [x] Interfaces + API Design + Events
- [x] Security prod protection + mapping allowlist
- [x] Performance enqueue budget
- [x] Testing matrix + P10-09 extension
- [x] Custom roles future expansion
- [x] Implementation order aligns P0 (RBAC before/with SSO)
- [x] Review checklist `- [ ]`
- [x] Cross-links valid

---

---

## 21. Full Route × Role Matrix (Illustrative Control Plane)

Legend: A=allow, D=deny. Org Auditor is read-heavy.

| Action / Permission | Owner | Org Admin | Billing | Auditor | Proj Admin | Developer | Viewer |
|---------------------|-------|-----------|---------|---------|------------|-----------|--------|
| `sso:manage` | A | A | D | D | D | D | D |
| `scim:manage` | A | A | D | D | D | D | D |
| `members:manage` | A | A | D | D | D* | D | D |
| `billing:manage` | A | D/A† | A | D | D | D | D |
| `billing:read` | A | A | A | A | D | D | D |
| `audit:read` | A | A | D | A | D | D | D |
| `audit:export` | A | A | D | A | D | D | D |
| `keys:manage` | A | A | D | D | A | D | D |
| `queues:write` | A | A | D | D | A | D | D |
| `jobs:enqueue` | A | A | D | D | A | A | D |
| `jobs:read` | A | A | D | A | A | A | A |
| `jobs:retry` | A | A | D | D | A | A | D |
| `prod:destroy` | A | D‡ | D | D | D‡ | D | D |
| `roles:manage` | A | D | D | D | D | D | D |

\* Project Admin may manage project-scoped bindings only.  
† Optional policy: Org Admin billing.  
‡ Dual-control roadmap may require second Owner.

API keys: ignore human columns; evaluate key scopes only.

---

## 22. Authz Failure Modes

| Case | Result |
|------|--------|
| Permission missing | Deny |
| Permission present; wrong org | 404/403 per resource policy |
| Stale cache after role change | Deny-or-allow eventual ≤60s; critical paths may force re-expand |
| Custom role with unknown permission string | Reject at write; never persist |
| System role edit | Forbidden |

---

## 23. Dual-Control Roadmap (Prod Protection)

Phase A (SHOULD): require `prod:destroy` permission (Owner).  
Phase B (MUST): two-person approval object:

```text
DestructiveRequest { action, resource, requester, approver?, status, expires_at }
```

Events: `jobinn.identity.destructive.requested.v1` / `.approved.v1`. Audit both. UI later; API first.

#### ADR-RBAC-004 — Approvals storage

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Ticket only (external) | Simple | Weak product proof | Interim |
| **First-class approval records** | Auditable | Build cost | **Select for MUST phase** |
| Blockchain / external notarization | — | Absurd | Reject |

---

## 24. Migration Playbook (owner/member → role_id)

1. Seed system roles.
2. Backfill `role_id` from text (`owner`→owner, `member`→developer default).
3. Dual-read: prefer `role_id` else text.
4. Dual-write both.
5. Expand CHECK or drop; enforce FK.
6. Feature flag `rbac_advanced` for custom roles only after dual-read stable.

Rollback: keep text column until two stable releases.

---

## 25. Observability

| Metric | Purpose |
|--------|---------|
| `authz_decide_ms` | Middleware budget |
| `authz_deny_total{permission}` | Attacks / UX bugs |
| `role_change_total` | Governance |
| `enqueue_authz_ms` | PC-01 canary |

---

## 26. STRIDE (AuthZ)

| STRIDE | Threat | Mitigation |
|--------|--------|------------|
| Elevation | Horizontal/vertical privilege | Matrix tests; deny default |
| Tampering | Body role field | Ignore client role claims |
| Spoofing | Session theft | P4 session + IdP MFA |
| Repudiation | Silent role change | Audit + outbox |
| Info disclosure | Effective permissions leak | Self or members:manage only |
| DoS | Expand expensive custom roles | Cap permissions per role |

---

## 27. SDK / CLI Implications

Human RBAC does not change SDK enqueue. CLI org/member commands gain role_key validation against catalog. Worker identity remains key scopes (`workers:run`). Document in CLI RBAC appendix when implementing Phase 12.


---

## 28. Environment Inheritance Rules

1. Environments (prod/staging) inherit project role bindings by default.
2. `prod:destroy` never inherited to staging-only admins.
3. Optional future: environment-specific bindings table.
4. Until environments ship as first-class, treat “production project” flag as protection attribute on project row.

---

## 29. API Key Scope Bundles (Canonical)

| Bundle name | Permissions |
|-------------|-------------|
| `enqueue` | `jobs:enqueue`, `jobs:read` (optional read) |
| `worker` | `workers:run`, `jobs:read` |
| `admin_read` | `jobs:read`, `queues:read`, `workers:read`, `schedules:read`, `audit:read`? (usually session-only) |
| `full_project` | union project admin machine set — discouraged; prefer least privilege |

Human `audit:read` is session-oriented; machine admin_read should not include export sinks.

---

## 30. Reviewer Guide for PRs Touching AuthZ

- [x] New route declares permission in OpenAPI + middleware
- [x] Test added to role matrix generator
- [x] No trust of body `organization_id` / `role`
- [x] Cache bust considered on permission grant paths
- [x] Enqueue path unchanged unless key scope change with benchmark


## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 1.0 | 2026-09-09 | Principal Security / Authorization Architect | Initial enterprise RBAC spec |
