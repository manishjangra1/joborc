# Organizations Service — JobOrc Control Plane

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-ORGS` |
| **Phase** | 4 — Backend Services |
| **Status** | Spec complete — awaiting Staff Backend + Security review |
| **Owner** | Staff Backend Engineer (Identity / Tenancy) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../02-architecture/02-control-plane.md`](../../02-architecture/02-control-plane.md) (`JOBORC-P2-02`), [`../../03-database/03-identity-organizations-schema.md`](../../03-database/03-identity-organizations-schema.md) (`JOBORC-P3-03`), [`../../03-database/01-data-architecture-tenancy.md`](../../03-database/01-data-architecture-tenancy.md) (**PC-07**, ADR-TA-001/002), [`../../01-engineering/10-security-standards.md`](../../01-engineering/10-security-standards.md) (RBAC skeleton), [`../auth/README.md`](../auth/README.md) |
| **Blocks** | API keys project scope; dashboard org switcher; billing customer binding; data-plane project seed events |
| **Companions** | [`api.md`](./api.md) · [`events.md`](./events.md) · [`repositories.md`](./repositories.md) · [`tests.md`](./tests.md) |
| **Quality bar** | GitHub org membership · Vercel project model · Stripe customer boundary |

**Documentation only.** Normative specs for Phase 12 implementation.

---

## 1. Purpose

The Organizations service is the control-plane **tenancy and collaboration** bounded context: organizations (billing/membership roots), projects (API key and job namespaces), memberships (RBAC role bindings), and invitations (pending joins).

It answers **which tenant hierarchy a human may administer** and enforces **PC-07** isolation predicates for all control mutations that create or alter tenant-owned resources. Data-plane job tables are never written here; project creation emits integration events so the data plane can seed default queues (`JOBORC-P2-02`, `JOBORC-P2-03`).

Together with Auth (who) and API Keys (machine credentials), Organizations completes the MVP control triangle that makes `await jobs.enqueue(...)` safely scoped to a project under an org.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ORG-G1 | Org → Project hierarchy durable and API-complete | CRUD subset + defaults on org create |
| ORG-G2 | Membership RBAC skeleton enforceable | Owner/Member checks on mutations |
| ORG-G3 | Invitations secure and single-accept | Hashed tokens; expiry; idempotent accept |
| ORG-G4 | Tenant predicates in every repository method | Cross-org access fails closed |
| ORG-G5 | Events for downstream planes | `organization.created`, `project.created`, `membership.*` |
| ORG-G6 | Slug UX | Unique active slugs; URL-friendly |
| ORG-G7 | Zero BL in controllers | Use-cases + AuthzPolicyEngine |

### 2.1 Non-goals

- Custom roles / ReBAC (Phase 11).
- SCIM provisioning.
- Multi-environment children of projects (Growth; P2-02 notes).
- Billing subscription writes (Billing BC).
- Soft-delete GDPR erase automation depth (P3-10 playbook).

---

## 3. Scope

### 3.1 In scope (MVP)

| Resource | Operations |
|----------|------------|
| Organizations | create, get, list (for user), update name/slug (owner), soft-delete (owner) |
| Projects | create, get, list by org, update, soft-delete |
| Memberships | list, change role (owner), remove member (owner; last-owner guard) |
| Invitations | create, list pending, revoke, accept (token) |
| AuthZ helpers | `requireMembership`, `requireRole`, permission expansion |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Sessions / passwords | Auth |
| API key CRUD | API Keys |
| Customer secrets vault | Secrets |
| Queue physical seed SQL | Data plane consumer of events |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| ORG-R01 | Create org with unique active slug | P0 | P3-03 ID-R01 |
| ORG-R02 | Org create creates default project (`slug=default` or configurable) | P0 | P3-03 ID-R02, P2-02 CP-R01 |
| ORG-R03 | Creator becomes `owner` membership | P0 | P2-02 |
| ORG-R04 | Membership unique per (org, user) among active | P0 | P3-03 |
| ORG-R05 | Roles constrained to `owner` \| `member` MVP | P0 | P1-10 / P3-03 CHECK |
| ORG-R06 | Invitations hashed token; expiry; accept once | P0 | P3-03 ID-R06 |
| ORG-R07 | Soft delete orgs/projects/memberships via `deleted_at` | P0 | P3-03 |
| ORG-R08 | All list/get mutate paths apply tenant predicates from auth context | P0 | **PC-07**, P3-01 |
| ORG-R09 | Emit outbox on org/project/membership lifecycle | P0 | P2-02 |
| ORG-R10 | At least one active owner per org invariant | P0 | P2-02 aggregates |
| ORG-R11 | Permission checks use P1-10 names (`members:manage`, `org:admin`, …) | P0 | P1-10 |
| ORG-R12 | Cross-org project ID access returns 404/403 fail-closed consistently | P0 | P1-10 T-3 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| ORG-NFR01 | Stateless API | Any replica |
| ORG-NFR02 | List endpoints cursor-paginated | P1-09 |
| ORG-NFR03 | Invitation email async | 202 after persist |
| ORG-NFR04 | Auditability | Security actions logged redacted |

---

## 5. Architecture

### 5.1 Context placement

```mermaid
flowchart TB
  Auth[Auth Principal user] --> Orgs[Organizations application]
  Orgs --> Authz[RBAC Policy Engine]
  Orgs --> PG[(identity.organizations memberships projects invitations)]
  Orgs --> OB[identity.outbox_messages]
  OB --> DP[Data plane project.created consumer]
  OB --> Bill[Billing org.created consumer]
  Keys[API Keys] --> Orgs
  Orgs -->|TenantScope validation| Keys
```

### 5.2 Decision: Default project on org create (ADR-ORG-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Org without project until explicit create | Flexible | Broken key/enqueue TTFV | Reject |
| B. Always create `default` project in same TX | Matches Vercel mental model; CP-R01 | Extra row | **Select** |
| C. Lazy project on first key | Hidden magic | Racey | Reject |

### 5.3 Decision: Invitation accept binds email (ADR-ORG-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Token alone grants any logged-in user | Simple | Token forward attack joins wrong account | Reject |
| B. Accept requires session email match invite email | Safer | Email change edge cases | **Select** |
| C. Allow email mismatch with warning | UX | Account takeover risk | Reject |

### 5.4 Decision: Last owner protection (ADR-ORG-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Allow zero owners | Simple | Orphan org | Reject |
| B. Forbid demote/remove last owner | Safe | Transfer UX needed | **Select** |
| C. Auto-promote another member | Magical | Surprising | Reject MVP |

Owner transfer: explicit `transferOwnership` command (promote target + demote self) in one TX.

### 5.5 Decision: Soft delete cascade policy (ADR-ORG-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Soft-delete org only; leave children active | Simple | Inconsistent queries | Reject |
| B. Soft-delete org → soft-delete projects + memberships in app TX; revoke keys via API Keys port | Consistent API hide | Multi-aggregate TX | **Select** |
| C. DB CASCADE triggers | Easy | Hidden BL | Reject for control plane |

API key revoke on project/org delete: call `RevokeAllKeysForProject` port (api-keys) inside orchestrator — emits `api_key.revoked` per key or bulk event (see api-keys events).

### 5.6 RBAC mapping (MVP)

From `JOBORC-P1-10` role bundles compressed to P3 roles:

| Role | Permissions (MVP bundle) |
|------|--------------------------|
| `owner` | `org:admin`, `members:manage`, `keys:manage`, all project config, billing later |
| `member` | `jobs:read` (dashboard), create keys if product allows — **Decision:** members may `keys:manage` within projects for MVP DX **or** owner-only — **Select owner+member both `keys:manage`** with audit (Stripe-like team keys); tighten later |

**Decision — Member can manage keys (ADR-ORG-005)**

| Alternative | Decision |
|-------------|----------|
| Owner-only keys | Safer; slower teams |
| Owner + member `keys:manage` | **Select MVP** for PLG; audit all creates |

Deny-by-default: missing permission → `403 JOBORC-AUTH-FORBIDDEN`.

---

## 6. Folder Structure

```text
packages/
  domain-identity/
    src/
      organization.ts
      project.ts
      membership.ts
      invitation.ts
      role.ts
      events/
  application-identity/
    src/
      commands/
        create-organization.ts
        update-organization.ts
        soft-delete-organization.ts
        create-project.ts
        update-project.ts
        soft-delete-project.ts
        invite-member.ts
        accept-invitation.ts
        revoke-invitation.ts
        change-member-role.ts
        remove-member.ts
        transfer-ownership.ts
      queries/
        get-organization.ts
        list-organizations-for-user.ts
        list-projects.ts
        list-members.ts
        list-invitations.ts
      ports/
        organization-repository.ts
        project-repository.ts
        membership-repository.ts
        invitation-repository.ts
        authorize.ts
        email-sender.ts
        api-key-admin-port.ts   # revoke on delete
  infra-identity-postgres/
  contracts-identity/

apps/api/src/control/organizations/
  organizations.controller.ts
  projects.controller.ts
  invitations.controller.ts
  members.controller.ts
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  HTTP[HTTP adapters] --> UC[Application commands/queries]
  UC --> Authz
  UC --> OrgAgg[Organization]
  UC --> ProjAgg[Project]
  UC --> MemAgg[Membership]
  UC --> InvAgg[Invitation]
  OrgAgg --> OrgRepo
  ProjAgg --> ProjRepo
  MemAgg --> MemRepo
  InvAgg --> InvRepo
  UC --> Outbox
  UC --> KeyPort[ApiKeyAdminPort]
```

| Aggregate | Invariants |
|-----------|------------|
| `Organization` | Active slug unique; soft-deleted hidden |
| `Project` | Belongs to one org; slug unique per org among active |
| `Membership` | One active row per (org, user); role in set; ≥1 owner |
| `Invitation` | Token hashed; not accepted+revoked; email+org pending index |

---

## 8. Data Flow

### 8.1 Create organization

```text
POST /v1/organizations (session)
  → authorize authenticated user
  → BEGIN
      INSERT organizations
      INSERT memberships (owner)
      INSERT projects (default)
      INSERT outbox organization.created + project.created
  → COMMIT
  → 201
```

### 8.2 Invite member

```text
POST /v1/organizations/{org_id}/invitations
  → authorize members:manage
  → generate token; store hash; email link
  → 201 metadata (no plaintext token in list later)
```

Show plaintext token only in create response if product needs copy-link; email contains token. Prefer email-only delivery of secret.

### 8.3 Accept invitation

```text
POST /v1/invitations/accept {token}
  → session required
  → hash token; load invitation
  → assert not expired/revoked/accepted
  → assert session.user.email == invitation.email
  → BEGIN INSERT membership; SET accepted_at; outbox membership.added; COMMIT
```

### 8.4 Soft-delete organization

```text
DELETE /v1/organizations/{org_id}
  → owner only
  → soft-delete org, projects, memberships
  → revoke API keys for projects (port)
  → outbox organization.deleted
```

---

## 9. Sequence Diagrams

### 9.1 Create org + default project

```mermaid
sequenceDiagram
  participant U as User
  participant API as Orgs API
  participant UC as CreateOrganization
  participant PG as identity.*
  participant Rel as Outbox relay
  participant DP as Data plane

  U->>API: POST /v1/organizations
  API->>UC: execute
  UC->>PG: TX org + membership + project + outbox
  UC-->>API: 201
  Rel->>DP: project.created.v1
  DP->>DP: seed default queue (idempotent)
```

### 9.2 Invite → accept

```mermaid
sequenceDiagram
  participant Owner
  participant API
  participant Mail
  participant Invitee
  participant PG

  Owner->>API: POST invitations
  API->>PG: INSERT invitation hash
  API->>Mail: send link
  Invitee->>API: POST accept {token} (session)
  API->>PG: INSERT membership; accepted_at
  API-->>Invitee: 200 membership
```

### 9.3 Cross-tenant deny

```mermaid
sequenceDiagram
  participant Attacker
  participant API
  participant Authz
  Attacker->>API: GET /v1/projects/{victim_project}
  API->>Authz: require membership on project's org
  Authz-->>API: deny
  API-->>Attacker: 404 JOBORC-ORG-NOT-FOUND
```

**Decision — 404 vs 403 for cross-tenant**

| Alternative | Decision |
|-------------|----------|
| Always 403 | Reveals existence |
| 404 for resource id digs | **Select** for get-by-id (P1-10 T-3 consistency) |
| 403 for explicit org-scoped list filters | OK when org id already authorized |

---

## 10. Mermaid Diagrams

### 10.1 Tenant hierarchy

```mermaid
flowchart TB
  Org[Organization] --> Mem[Memberships]
  Org --> Proj[Projects]
  Org --> Inv[Invitations]
  Proj --> Keys[API Keys]
  Proj --> Jobs[Data plane jobs namespace]
```

### 10.2 Permission evaluation

```mermaid
flowchart LR
  P[Principal user] --> M[Load membership]
  M --> R[Role bundle]
  R --> Perm[Permission set]
  Perm --> Dec{permission + TenantScope?}
  Dec -->|yes| Allow
  Dec -->|no| Deny
```

---

## 11. Database (cite Phase 3)

Normative tables in **`JOBORC-P3-03`**:

| Table | Usage |
|-------|-------|
| `identity.organizations` | Root tenant; slug; soft delete |
| `identity.projects` | Child; org+slug unique active |
| `identity.memberships` | RBAC bindings |
| `identity.invitations` | Pending joins |
| `identity.outbox_messages` | Events |
| `identity.users` | Read via Auth ports for email match on accept |

**PC-07 / P3-01:** Every org-scoped query includes `organization_id` from authz-resolved scope, never solely from client body. Projects always filtered by org. Repository methods take `TenantScope` or `organizationId` verified upstream.

Indexes: `organizations_slug_active_uidx`, `projects_org_slug_active_uidx`, `memberships_org_user_active_uidx`, `invitations_token_hash_uidx` (P3-03, P3-09).

No writes into `jobs.*` from Organizations TX.

---

## 12. Interfaces

```ts
interface TenantScope {
  organizationId: string;
  projectId?: string;
}

interface OrganizationRepository {
  create(input: { id: string; name: string; slug: string }): Promise<Organization>;
  getActive(id: string): Promise<Organization | null>;
  getActiveBySlug(slug: string): Promise<Organization | null>;
  update(id: string, patch: { name?: string; slug?: string }): Promise<Organization>;
  softDelete(id: string): Promise<void>;
  listForUser(userId: string, cursor: Cursor): Promise<Page<Organization>>;
}

interface ProjectRepository {
  create(input: { id: string; organizationId: string; name: string; slug: string }): Promise<Project>;
  getActive(organizationId: string, projectId: string): Promise<Project | null>;
  listByOrg(organizationId: string, cursor: Cursor): Promise<Page<Project>>;
  update(organizationId: string, projectId: string, patch: { name?: string; slug?: string }): Promise<Project>;
  softDelete(organizationId: string, projectId: string): Promise<void>;
}

interface MembershipRepository {
  add(input: { id: string; organizationId: string; userId: string; role: 'owner' | 'member' }): Promise<Membership>;
  listByOrg(organizationId: string, cursor: Cursor): Promise<Page<Membership>>;
  listByUser(userId: string): Promise<Membership[]>;
  getActive(organizationId: string, userId: string): Promise<Membership | null>;
  changeRole(organizationId: string, userId: string, role: 'owner' | 'member'): Promise<void>;
  softDelete(organizationId: string, userId: string): Promise<void>;
  countActiveOwners(organizationId: string): Promise<number>;
}

interface InvitationRepository {
  create(input: InvitationCreate): Promise<Invitation>;
  findValidByTokenHash(tokenHash: string): Promise<Invitation | null>;
  markAccepted(id: string, at: Date): Promise<void>;
  revoke(organizationId: string, id: string): Promise<void>;
  listPending(organizationId: string, cursor: Cursor): Promise<Page<Invitation>>;
}

interface Authorize {
  assert(principal: Principal, permission: string, scope: TenantScope): Promise<void>;
}
```

Error codes:

| Code | HTTP | When |
|------|------|------|
| `JOBORC-ORG-NOT-FOUND` | 404 | Missing or cross-tenant hide |
| `JOBORC-ORG-SLUG-TAKEN` | 409 | Slug conflict |
| `JOBORC-ORG-LAST-OWNER` | 409 | Would remove last owner |
| `JOBORC-ORG-INVITE-INVALID` | 400/401 | Bad invite |
| `JOBORC-ORG-INVITE-EMAIL-MISMATCH` | 403 | Session email ≠ invite |
| `JOBORC-AUTH-FORBIDDEN` | 403 | RBAC deny |
| `JOBORC-AUTH-UNAUTHORIZED` | 401 | No session |

---

## 13. API Design

Summary (detail [`api.md`](./api.md)):

| Method | Path | Permission |
|--------|------|------------|
| `POST` | `/v1/organizations` | authenticated |
| `GET` | `/v1/organizations` | list memberships |
| `GET` | `/v1/organizations/{org_id}` | member+ |
| `PATCH` | `/v1/organizations/{org_id}` | `org:admin` |
| `DELETE` | `/v1/organizations/{org_id}` | `org:admin` |
| `POST` | `/v1/organizations/{org_id}/projects` | `org:admin` or member create policy |
| `GET` | `/v1/organizations/{org_id}/projects` | member+ |
| `GET` | `/v1/projects/{project_id}` | member of owning org |
| `PATCH/DELETE` | `/v1/projects/{project_id}` | `org:admin` |
| `GET` | `/v1/organizations/{org_id}/members` | member+ |
| `PATCH` | `/v1/organizations/{org_id}/members/{user_id}` | `members:manage` |
| `DELETE` | `/v1/organizations/{org_id}/members/{user_id}` | `members:manage` |
| `POST` | `/v1/organizations/{org_id}/invitations` | `members:manage` |
| `GET` | `/v1/organizations/{org_id}/invitations` | `members:manage` |
| `POST` | `/v1/organizations/{org_id}/invitations/{id}/revoke` | `members:manage` |
| `POST` | `/v1/invitations/accept` | session |

Slug format CHECK from P3-03: `^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$`.

---

## 14. Events

See [`events.md`](./events.md). Core:

| Event | Consumers |
|-------|-----------|
| `joborc.identity.organization.created.v1` | Billing ensure customer |
| `joborc.identity.organization.deleted.v1` | Billing pause; audit |
| `joborc.identity.project.created.v1` | Data plane default queue seed |
| `joborc.identity.project.deleted.v1` | Data plane drain/hide |
| `joborc.identity.membership.added.v1` | Audit |
| `joborc.identity.membership.removed.v1` | Audit; session org switcher |
| `joborc.identity.membership.role_changed.v1` | Audit |
| `joborc.identity.invitation.created.v1` | Audit (no token) |

---

## 15. Security

| Topic | Rule |
|-------|------|
| **PC-07** | Repository predicates mandatory; Authz before mutate |
| Invitations | High-entropy tokens; hashed; email bind on accept |
| RBAC | Deny default; P1-10 permissions |
| Enumeration | 404 on cross-tenant get-by-id |
| Logs | No invite tokens; org ids OK |
| Last owner | Enforced in domain |
| STRIDE | Tampering org_id in body; elevation via role change — mitigate with authz + tests |

---

## 16. Performance

| Path | Strategy |
|------|----------|
| List orgs for user | `memberships_user_id_idx` |
| List projects | `projects_organization_id_idx` |
| Accept invite | token_hash unique lookup |
| Authz | Cache membership per request context; not cross-request without version |

Organizations is not on enqueue hot path; still keep p99 comfortable for dashboard.

---

## 17. Testing

See [`tests.md`](./tests.md). Highlights: last-owner deny; invite email mismatch; soft-delete hides projects; cross-org 404; default project created; event outbox on create.

---

## 18. Future Expansion

| Feature | Hook |
|---------|------|
| Custom roles | `roles` + `role_permissions`; memberships.role_id |
| Teams / projects ACLs | Grant table project_id × user |
| Environments | Child of project; keys scoped |
| SCIM | Provisioning → Membership commands |
| Org kinds personal/team | `organizations.kind` |
| Domain-restricted invites | SSO domain allowlists (Phase 11) |

---

## 19. Implementation Order

1. Organization + Project repositories + create org command.
2. Membership queries + Authz wiring.
3. HTTP org/project routes.
4. Invitations create/accept/revoke.
5. Member role change / remove / transfer ownership.
6. Soft-delete orchestrations + ApiKeyAdminPort.
7. Outbox events + data-plane consumer contract.
8. Contract tests + PC-07 suite.
9. STRIDE sign-off.

---

## 20. Review Checklist

- [x] Purpose covers tenancy + collaboration; cites P2-02 / P3-03 / PC-07 / P1-10
- [x] Goals include RBAC and events
- [x] Scope excludes Auth keys secrets billing writes
- [x] Requirements ORG-R01–R12 complete
- [x] ADRs: default project, invite email bind, last owner, soft-delete, member keys
- [x] Alternatives + tradeoffs recorded
- [x] Folder structure Clean Architecture
- [x] Component hierarchy + invariants
- [x] Data flows create/invite/accept/delete
- [x] Sequences including cross-tenant deny
- [x] Mermaid hierarchy + permission flow
- [x] Database cites P3-03 only
- [x] Interfaces + error codes
- [x] API table complete
- [x] Events listed
- [x] Security PC-07 + invite hashing
- [x] Performance indexes
- [x] Testing companion linked
- [x] Future expansion
- [x] Implementation order
- [x] Companions present

---

## 21. Deep Dive — AuthZ request path

```text
session → Principal(user)
  → load resource (project) WITH organization_id predicate candidate
  → Authorize.assert(principal, permission, { organizationId })
       → MembershipRepository.getActive(org, user)
       → role → permissions.contains(permission)
  → proceed use-case with TenantScope from membership+resource, not from raw body
```

Client may send `organization_id` for convenience; server **re-derives** from resource row and membership. Treating body org as authoritative is a Sev-1 bug.

---

## 22. Deep Dive — Signup vs explicit org create

Auth signup bootstrap (AUTH ADR-003) calls `CreateOrganization` internally. Explicit `POST /v1/organizations` allows additional orgs for the same user (multi-org). Both share the same command — no duplicated invariants.

---

## 23. Configuration

| Key | Meaning |
|-----|---------|
| `orgs.default_project.slug` | default |
| `orgs.default_project.name` | Default |
| `orgs.invitation.ttl_hours` | e.g. 168 |
| `orgs.slug.max_length` | 64 (aligned CHECK) |
| `orgs.allow_member_create_project` | boolean feature |

---

**End of JOBORC-P4-ORGS**


---

## 24. Deep Dive — Slug lifecycle and reuse

Partial unique indexes allow a soft-deleted org or project to free its slug for a new active row (`JOBORC-P3-03`). Product risk: phishing via slug reuse on public URLs.

**Decision — Slug reuse after soft-delete**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Free immediately | Simple | Impersonation UX | Accept with delay |
| B. Rename-on-delete append `~deleted-<id>` | Prevents reuse | Ugly rows | **Select Growth hardening** |
| C. Global forever unique including deleted | Safest | Exhaustion | Reject |

MVP: free among active only (P3). Dashboard should not promise permanent public slug URLs without verification. When public pages exist, prefer immutable ids in paths.

---

## 25. Deep Dive — Invitation rate limits and spam

`members:manage` users can spam invites. Apply per-org and per-actor limits; identical email pending invite returns the existing invitation metadata (`200`/`409` — **Select 409 JOBORC-ORG-INVITE-PENDING**) rather than sending duplicate emails silently.

Accept path must be idempotent if network retries: second accept with same token after success → `409` already member or `401` invalid token. Prefer detecting active membership and returning `200` with membership if email matches (**Select idempotent 200** for accept when already member).

---

## 26. Deep Dive — Project as job namespace

Data plane consumers of `project.created` seed a default queue name (e.g. `default`) idempotently. Organizations must not insert into `jobs.*`. If seed fails, outbox retry handles it — org create still succeeds (customer can enqueue once seed completes). Document this eventual consistency in SDK errors if enqueue hits missing queue early (data-plane concern).

Deleting a project emits `project.deleted` and revokes keys; in-flight jobs continue under retention policy (P3-10) but new auth with revoked keys fails. Organizations does not CANCEL all jobs synchronously (avoid control→data write). Optional future: emit command event for drain.

---

## 27. Deep Dive — RBAC evolution path

P1-10 lists `admin`, `developer`, `viewer` roles beyond MVP `owner`/`member`. Organizations service keeps permission checks — not role string switches — so Growth can map:

```text
owner → all
member → keys:manage + jobs:read + …
admin → org:admin + members:manage + keys:manage without billing
viewer → *:read only
```

Custom roles (Phase 11) replace bundle tables; `Authorize` interface stays stable. Controllers never hardcode `if role === 'owner'`.

---

## 28. Deep Dive — Concurrent membership mutations

Two owners demoting each other can race below one owner. `countActiveOwners` must run in the same TX as `changeRole`/`softDelete` with `SELECT … FOR UPDATE` on membership rows for that org (or advisory lock `org:<id>:membership`). Tests include concurrent demotion.

Transfer ownership is the supported UX for handoff: single command locks, promotes target, demotes self, emits one `role_changed` or two events — **Select two `role_changed` events** for audit clarity.

---

## 29. Deep Dive — List authorization

`GET /v1/organizations` returns only orgs where the user has an active membership — not a global directory. Search by slug for join is not public. Invitation remains the join path for MVP (no open discovery).

`GET /v1/projects/{id}` loads project, then authz membership on `organization_id`. Missing membership → 404. Never return project metadata cross-tenant.

---

## 30. Cross-references index

| Concern | Doc |
|---------|-----|
| Hierarchy ADR | `JOBORC-P2-02` §5.3 |
| DDL | `JOBORC-P3-03` |
| Tenancy enforcement | `JOBORC-P3-01` ADR-TA-002 |
| PC-07 | Phase 0 / P3-00 |
| Permissions | `JOBORC-P1-10` |
| Auth signup bootstrap | `../auth/` |
| Key revoke on delete | `../api-keys/` |



---

## 31. Worked example — Team onboarding

1. Alice signs up (Auth) → org `acme` + project `default` + owner membership.
2. Alice `POST /v1/organizations/…/invitations` for Bob as `member`.
3. Bob creates account with same email, redeems invite token while logged in.
4. Bob lists projects, creates API key (keys:manage allowed for member per ADR-ORG-005).
5. Bob’s CI uses key for `jobs.enqueue`; Alice’s dashboard lists jobs via session.
6. Alice transfers ownership to Bob before leaving; last-owner guard prevents accidental lockout.

Failure injection: if Bob accepts with different email account, `JOBORC-ORG-INVITE-EMAIL-MISMATCH` — he must use the invited email identity (Auth account linking deferred).

---

## 32. Worked example — Soft-delete blast radius

Alice deletes project `staging`:

1. Organizations soft-deletes project row.
2. ApiKeyAdminPort revokes all keys for that project; per-key outbox revoke events fire.
3. `project.deleted` informs data plane to stop accepting new enqueues for that project id.
4. Job history remains until retention (P3-10).
5. Org remains; `default` project still active (last-project guard blocked deleting it if sole).

Alice deletes entire org: memberships soft-deleted, invites revoked, all projects soft-deleted, all keys revoked, billing consumer pauses. Auth user accounts remain (global users) — they simply lose memberships.

---

## 33. Interface collaboration with AuthzPolicyEngine

```text
authorize(principal, 'members:manage', { organizationId })
  → if principal.type != user: deny for invite routes (api keys cannot invite)
  → load membership
  → expand permissions
  → allow/deny
```

API key principals are not used for Organizations admin HTTP routes in MVP. Future machine-to-machine org admin would need scoped control tokens — out of scope.

---

## 34. Observability fields (allowlist)

`organization_id`, `project_id`, `invitation_id`, `membership_role`, `request_id`, `actor_user_id`. Deny: invite tokens, emails in high-cardinality metrics (use domain only if needed).

Traces: span names `orgs.create`, `orgs.invite.accept`, `orgs.project.delete`.

---

## 35. Comparison to GitHub / Vercel mental models

| Concept | GitHub | Vercel | JobOrc |
|---------|--------|--------|--------|
| Tenant root | Org | Team | Organization |
| Namespace | Repo | Project | Project |
| Join | Invite | Invite | Invite hashed |
| Roles | Rich | Owner/member-ish | owner/member MVP |

JobOrc deliberately stays closer to Vercel project + Stripe customer boundary than to GitHub’s repo-centric ACL for MVP.

---

## 36. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Cross-tenant IDOR | PC-07 tests + 404 |
| Last owner lockout | Guard + transfer command |
| Invite token leak in logs | Hash + redaction tests |
| Orphan projects after bugs | TX invariants + checklist |
| Eventual queue seed lag | Idempotent consumer + SDK retry guidance |

---

## 37. Implementation acceptance criteria

- [x] Create org returns default project id
- [x] Invite accept email bind enforced
- [x] Soft delete hides resources from GET
- [x] Outbox contains project.created
- [x] Cross-org GET project 404 in CI
- [x] OpenAPI published for org routes
