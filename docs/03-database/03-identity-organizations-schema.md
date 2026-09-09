# Identity & Organizations Schema — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P3-03` |
| **Phase** | 3 — Database Design |
| **Status** | Draft complete — awaiting data architecture review greens |
| **Owner** | Principal Data Architect / Identity lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-data-architecture-tenancy.md`](./01-data-architecture-tenancy.md), [`02-core-er-diagrams.md`](./02-core-er-diagrams.md), `JOBINN-P2-02` control plane, `JOBINN-P1-02` naming, PC-03, PC-07 |
| **Blocks** | Phase 4 identity repositories; API key auth adapters; dashboard session store |
| **Quality bar** | Stripe customer/org model · GitHub org membership · Supabase auth table clarity |

---

## 1. Purpose

This document is the **normative physical schema** for Jobinn’s control-plane identity domain: organizations, users, memberships, projects, sessions, invitations, and API keys (hashed). It also records **OAuth / SSO enterprise stubs** so Phase 11 does not rewrite tenancy roots.

Identity exists to make `await jobs.enqueue(...)` trustworthy: every enqueue is bound to a **project-scoped API key** under an **organization** with memberships that govern dashboard RBAC (**PC-01**, **PC-07**, `JOBINN-P2-02`).

**Documentation only.** `CREATE TABLE` blocks are **specifications**, not runnable app migrations checked in this phase. No application TypeScript.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ID-G1 | Org → Project hierarchy durable | Tables + unique slugs + soft delete |
| ID-G2 | Secure API keys | Prefix lookup + hash; plaintext never stored |
| ID-G3 | Membership RBAC skeleton | Owner/Member roles constrained |
| ID-G4 | Dashboard sessions | Revocable hashed tokens |
| ID-G5 | Invitations | Expiring hashed invite tokens |
| ID-G6 | Enterprise stubs documented | oauth_connections / sso_configs reserved |
| ID-G7 | Plane purity | No writes into `jobs.*` from identity TX except via outbox events |

---

## 3. Scope

### 3.1 In scope

| Table | MVP |
|-------|-----|
| `identity.organizations` | Yes |
| `identity.users` | Yes |
| `identity.memberships` | Yes |
| `identity.projects` | Yes |
| `identity.sessions` | Yes |
| `identity.invitations` | Yes |
| `identity.api_keys` | Yes |
| `identity.outbox_messages` | Yes (key revoke / membership events) |
| `identity.oauth_connections` | Stub DDL optional |
| `identity.sso_configs` | Stub / doc only |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| SCIM provisioning tables depth | Phase 11 |
| Full audit_events | P3-08 |
| Billing subscriptions | P3-07 |
| Job tables | P3-04 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| ID-R01 | Create organization with unique slug | P0 |
| ID-R02 | Create default project on org create (application invariant) | P0 |
| ID-R03 | Membership unique per (org, user) among active rows | P0 |
| ID-R04 | API keys project-scoped; store hash + prefix; `revoked_at` | P0 |
| ID-R05 | Sessions hashed; expiry + revoke | P0 |
| ID-R06 | Invitations hashed token; expiry; accept once | P0 |
| ID-R07 | Soft delete via `deleted_at` for orgs/users/projects/memberships | P0 |
| ID-R08 | Emit outbox on api_key revoked | P0 |
| ID-R09 | All tenant tables include `organization_id` where applicable; projects/api_keys include both org + project as designed | P0 |
| ID-R10 | UUIDv7 primary keys | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| ID-NFR-01 | Key verify path | Prefix index + constant-time hash compare |
| ID-NFR-02 | Email uniqueness | citext unique among non-deleted users |
| ID-NFR-03 | Secrets | Never log hashes’ preimages; never store API plaintext |
| ID-NFR-04 | Naming | `snake_case` plural tables (P1-02) |

---

## 5. Architecture

### 5.1 Context placement

Identity is **control plane** (`JOBINN-P2-02`). Data plane consumes:

- Verified `TenantScope` from API key
- Integration events `jobinn.identity.api_key.revoked.v1`
- Ports: membership checks for dashboard BFF — not SQL joins from jobs

### 5.2 Decision: Auth storage (ADR-ID-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Entirely external IdP (Auth0) as SoR | Fast | Key model mismatch; vendor lock; harder PC-01 DX | Reject as sole MVP SoR |
| B. Jobinn-owned users/sessions/api_keys in Postgres | Full control; Stripe-like | Build cost | **Select** |
| C. Hybrid: social OAuth via stub tables + local users | Flexibility | Two identity sources | **Design-for**; stubs only |

### 5.3 Decision: API key hashing (ADR-ID-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. SHA-256 only | Fast | Too fast if DB leaks | Reject alone |
| B. argon2id / scrypt with parameters | KDF | CPU on verify | **Select** |
| C. Encrypt keys reversible | Show again | Catastrophic if KMS leaked | Reject |

Store `key_prefix` (first 8–12 chars of public id) for lookup candidate set, then verify hash.

### 5.4 Decision: Soft delete (ADR-ID-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Hard delete always | Simple | Undo/audit hard | Reject for orgs/users |
| B. Soft delete `deleted_at` | Undo; unique partial indexes | Query discipline | **Select** identity entities |
| C. Status enum only | Explicit | Parallel to deleted_at | Use `revoked_at` for keys; `deleted_at` for principals |

### 5.5 Roles (MVP)

| Role | Capabilities (product-level) |
|------|------------------------------|
| `owner` | Full org admin; billing later; invite; keys |
| `member` | Project use per grants; create keys if allowed |

Custom roles → Enterprise. Check constraint on `memberships.role`.

---

## 6. Folder Structure (migrations layout)

```text
packages/infra-identity-postgres/migrations/   # Phase 4+
  0001_create_schema_identity.sql
  0002_organizations.sql
  0003_users.sql
  0004_memberships.sql
  0005_projects.sql
  0006_sessions.sql
  0007_invitations.sql
  0008_api_keys.sql
  0009_outbox_messages.sql
  0010_enterprise_stubs.sql          # optional
```

Extensions (spec): `pgcrypto` optional; `citext` for email.

---

## 7. Component Hierarchy (schema package map)

```text
identity (schema)
├── organizations          # root tenant
├── users                  # global human principals
├── memberships            # org↔user + role
├── projects               # org child; job namespace
├── sessions               # dashboard auth
├── invitations            # pending org joins
├── api_keys               # machine auth
├── outbox_messages        # identity integration events
├── oauth_connections      # ENTERPRISE STUB
└── sso_configs            # ENTERPRISE STUB
```

---

## 8. Data Flow

### 8.1 Signup → first project → first API key

```text
POST signup
  → INSERT users
  → INSERT organizations
  → INSERT memberships (owner)
  → INSERT projects (default)
  → (optional) INSERT api_keys
  → COMMIT
```

### 8.2 API key verify (enqueue auth)

```text
Authorization: Bearer jk_live_xxx
  → extract prefix
  → SELECT api_keys WHERE key_prefix = $1 AND revoked_at IS NULL AND deleted soft N/A
  → verify hash
  → bind organization_id, project_id
```

### 8.3 Key revoke

```text
BEGIN
  → UPDATE api_keys SET revoked_at = now()
  → INSERT identity.outbox_messages (api_key.revoked)
COMMIT
  → relay invalidates auth caches / notifies data plane
```

---

## 9. Sequence Diagrams

### 9.1 Create API key (show once)

```mermaid
sequenceDiagram
  participant U as User/Dashboard
  participant API as api
  participant PG as identity.*

  U->>API: POST /v1/projects/{id}/api-keys
  API->>PG: BEGIN
  API->>API: generate plaintext jk_…
  API->>PG: INSERT api_keys (prefix, hash)
  API->>PG: COMMIT
  API-->>U: 201 { plaintext once, meta }
```

### 9.2 Accept invitation

```mermaid
sequenceDiagram
  participant Invitee
  participant API
  participant PG as identity.*

  Invitee->>API: POST /v1/invitations/accept {token}
  API->>PG: lookup invitation by hash
  API->>PG: BEGIN; INSERT membership; SET accepted_at; COMMIT
  API-->>Invitee: 200 membership
```

---

## 10. Mermaid ER (identity slice)

```mermaid
erDiagram
  organizations ||--o{ projects : contains
  organizations ||--o{ memberships : has
  users ||--o{ memberships : joins
  users ||--o{ sessions : has
  organizations ||--o{ invitations : issues
  projects ||--o{ api_keys : issues
  users ||--o{ api_keys : created_by
  organizations ||--o{ outbox_messages : emits
  organizations ||--o{ oauth_connections : stub
  organizations ||--o| sso_configs : stub

  organizations {
    uuid id PK
    text name
    text slug
    timestamptz deleted_at
  }
  users {
    uuid id PK
    citext email
    text password_hash
  }
  memberships {
    uuid id PK
    uuid organization_id FK
    uuid user_id FK
    text role
  }
  projects {
    uuid id PK
    uuid organization_id FK
    text slug
  }
  api_keys {
    uuid id PK
    uuid project_id FK
    text key_prefix
    text key_hash
    timestamptz revoked_at
  }
```

---

## 11. Database (full)

### 11.1 Enumerations

```sql
-- Normative specs
CREATE TYPE identity.membership_role AS ENUM ('owner', 'member');
-- Future: 'admin', 'billing', 'viewer' via migrate + expand/contract (P3-11)
```

Alternatively use `text` + `CHECK (role IN (...))` for easier evolution — **Select text+CHECK for MVP** to avoid painful enum migrations.

**Decision ADR-ID-004:** Prefer `text` + CHECK for roles and invitation status; promote to PG ENUM only when values stabilize post-GA.

### 11.2 `identity.organizations`

| Column | Type | Null | Default | Notes |
|--------|------|------|---------|-------|
| `id` | `uuid` | NO | — | UUIDv7 PK |
| `name` | `text` | NO | — | Display name |
| `slug` | `text` | NO | — | URL-safe unique among active |
| `home_region` | `text` | YES | NULL | Reserved multi-region (P2-15) |
| `created_at` | `timestamptz` | NO | `now()` | |
| `updated_at` | `timestamptz` | NO | `now()` | |
| `deleted_at` | `timestamptz` | YES | NULL | Soft delete |

**Constraints / indexes:**

- PK `(id)`
- UNIQUE partial `(slug) WHERE deleted_at IS NULL`
- Index `(created_at)`

```sql
CREATE TABLE identity.organizations (
  id            uuid PRIMARY KEY,
  name          text NOT NULL,
  slug          text NOT NULL,
  home_region   text NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz NULL,
  CONSTRAINT organizations_slug_format CHECK (slug ~ '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$')
);

CREATE UNIQUE INDEX organizations_slug_active_uidx
  ON identity.organizations (slug)
  WHERE deleted_at IS NULL;
```

### 11.3 `identity.users`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK UUIDv7 |
| `email` | `citext` | NO | Login identifier |
| `email_verified_at` | `timestamptz` | YES | |
| `password_hash` | `text` | YES | Null if magic-link / OAuth-only |
| `name` | `text` | YES | Display |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |
| `deleted_at` | `timestamptz` | YES | Soft delete |

```sql
CREATE TABLE identity.users (
  id                 uuid PRIMARY KEY,
  email              citext NOT NULL,
  email_verified_at  timestamptz NULL,
  password_hash      text NULL,
  name               text NULL,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz NULL
);

CREATE UNIQUE INDEX users_email_active_uidx
  ON identity.users (email)
  WHERE deleted_at IS NULL;
```

### 11.4 `identity.memberships`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `organization_id` | `uuid` | NO | FK → organizations |
| `user_id` | `uuid` | NO | FK → users |
| `role` | `text` | NO | owner\|member |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |
| `deleted_at` | `timestamptz` | YES | Soft remove from org |

```sql
CREATE TABLE identity.memberships (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL REFERENCES identity.organizations (id),
  user_id          uuid NOT NULL REFERENCES identity.users (id),
  role             text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz NULL,
  CONSTRAINT memberships_role_chk CHECK (role IN ('owner', 'member'))
);

CREATE UNIQUE INDEX memberships_org_user_active_uidx
  ON identity.memberships (organization_id, user_id)
  WHERE deleted_at IS NULL;

CREATE INDEX memberships_user_id_idx ON identity.memberships (user_id)
  WHERE deleted_at IS NULL;
```

### 11.5 `identity.projects`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `organization_id` | `uuid` | NO | Tenant parent |
| `name` | `text` | NO | |
| `slug` | `text` | NO | Unique per org active |
| `created_at` / `updated_at` / `deleted_at` | `timestamptz` | | Soft delete |

```sql
CREATE TABLE identity.projects (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL REFERENCES identity.organizations (id),
  name             text NOT NULL,
  slug             text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz NULL,
  CONSTRAINT projects_slug_format CHECK (slug ~ '^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$')
);

CREATE UNIQUE INDEX projects_org_slug_active_uidx
  ON identity.projects (organization_id, slug)
  WHERE deleted_at IS NULL;

CREATE INDEX projects_organization_id_idx
  ON identity.projects (organization_id)
  WHERE deleted_at IS NULL;
```

### 11.6 `identity.sessions`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `user_id` | `uuid` | NO | FK |
| `token_hash` | `text` | NO | Hash of session secret |
| `user_agent` | `text` | YES | Telemetry |
| `ip_inet` | `inet` | YES | |
| `expires_at` | `timestamptz` | NO | |
| `revoked_at` | `timestamptz` | YES | |
| `created_at` | `timestamptz` | NO | |
| `last_seen_at` | `timestamptz` | YES | |

**Soft-delete policy:** sessions use `revoked_at` + expiry; hard delete via retention job (P3-10). No `deleted_at`.

```sql
CREATE TABLE identity.sessions (
  id            uuid PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES identity.users (id),
  token_hash    text NOT NULL,
  user_agent    text NULL,
  ip_inet       inet NULL,
  expires_at    timestamptz NOT NULL,
  revoked_at    timestamptz NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NULL
);

CREATE UNIQUE INDEX sessions_token_hash_uidx ON identity.sessions (token_hash);
CREATE INDEX sessions_user_id_idx ON identity.sessions (user_id);
CREATE INDEX sessions_expires_at_idx ON identity.sessions (expires_at)
  WHERE revoked_at IS NULL;
```

### 11.7 `identity.invitations`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `organization_id` | `uuid` | NO | |
| `email` | `citext` | NO | Invitee |
| `role` | `text` | NO | owner\|member |
| `token_hash` | `text` | NO | |
| `invited_by_user_id` | `uuid` | YES | |
| `expires_at` | `timestamptz` | NO | |
| `accepted_at` | `timestamptz` | YES | |
| `revoked_at` | `timestamptz` | YES | |
| `created_at` | `timestamptz` | NO | |

```sql
CREATE TABLE identity.invitations (
  id                  uuid PRIMARY KEY,
  organization_id     uuid NOT NULL REFERENCES identity.organizations (id),
  email               citext NOT NULL,
  role                text NOT NULL,
  token_hash          text NOT NULL,
  invited_by_user_id  uuid NULL REFERENCES identity.users (id),
  expires_at          timestamptz NOT NULL,
  accepted_at         timestamptz NULL,
  revoked_at          timestamptz NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invitations_role_chk CHECK (role IN ('owner', 'member'))
);

CREATE UNIQUE INDEX invitations_token_hash_uidx ON identity.invitations (token_hash);
CREATE INDEX invitations_org_email_idx
  ON identity.invitations (organization_id, email)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;
```

### 11.8 `identity.api_keys`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `organization_id` | `uuid` | NO | Denormalized for tenant predicates / listing |
| `project_id` | `uuid` | NO | FK projects |
| `created_by_user_id` | `uuid` | YES | |
| `name` | `text` | NO | Label |
| `key_prefix` | `text` | NO | Lookup |
| `key_hash` | `text` | NO | KDF hash |
| `scopes` | `jsonb` | YES | Future fine-grained; null = full project |
| `last_used_at` | `timestamptz` | YES | |
| `expires_at` | `timestamptz` | YES | Optional TTL |
| `revoked_at` | `timestamptz` | YES | |
| `created_at` | `timestamptz` | NO | |
| `updated_at` | `timestamptz` | NO | |

**Soft-delete:** prefer `revoked_at`; do not reuse key rows. Hard delete after retention.

```sql
CREATE TABLE identity.api_keys (
  id                  uuid PRIMARY KEY,
  organization_id     uuid NOT NULL,
  project_id          uuid NOT NULL REFERENCES identity.projects (id),
  created_by_user_id  uuid NULL REFERENCES identity.users (id),
  name                text NOT NULL,
  key_prefix          text NOT NULL,
  key_hash            text NOT NULL,
  scopes              jsonb NULL,
  last_used_at        timestamptz NULL,
  expires_at          timestamptz NULL,
  revoked_at          timestamptz NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT api_keys_prefix_len CHECK (char_length(key_prefix) BETWEEN 8 AND 32)
);

CREATE UNIQUE INDEX api_keys_key_prefix_uidx ON identity.api_keys (key_prefix);
CREATE INDEX api_keys_project_id_idx ON identity.api_keys (project_id)
  WHERE revoked_at IS NULL;
CREATE INDEX api_keys_organization_id_idx ON identity.api_keys (organization_id)
  WHERE revoked_at IS NULL;
```

**Note:** `organization_id` is denormalized from `projects` to avoid joins on hot auth path and to support tenant predicates without trusting client. Application must keep it consistent with `project_id`’s org (validated at insert).

### 11.9 `identity.outbox_messages`

Mirror jobs outbox shape (P3-00 / P2-04):

```sql
CREATE TABLE identity.outbox_messages (
  id                uuid PRIMARY KEY,
  organization_id   uuid NOT NULL,
  project_id        uuid NULL,
  aggregate_type    text NOT NULL,
  aggregate_id      uuid NOT NULL,
  event_type        text NOT NULL,
  payload           jsonb NOT NULL,
  headers           jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at       timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  published_at      timestamptz NULL,
  publish_attempts  int NOT NULL DEFAULT 0,
  available_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX identity_outbox_unpublished_idx
  ON identity.outbox_messages (available_at, created_at)
  WHERE published_at IS NULL;
```

### 11.10 Enterprise stubs (optional DDL)

```sql
-- DOCUMENTATION / OPTIONAL — not required for MVP migrations
CREATE TABLE identity.oauth_connections (
  id               uuid PRIMARY KEY,
  organization_id  uuid NULL REFERENCES identity.organizations (id),
  user_id          uuid NOT NULL REFERENCES identity.users (id),
  provider         text NOT NULL,
  provider_subject text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_subject)
);

CREATE TABLE identity.sso_configs (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL REFERENCES identity.organizations (id),
  protocol         text NOT NULL, -- 'saml' | 'oidc'
  metadata         jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_enabled       boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
```

---

## 12. Interfaces (repository port field maps)

### 12.1 `ApiKeyRepository`

| Port field / method | Columns |
|---------------------|---------|
| `create(projectId, name, plaintext)` | writes `id, organization_id, project_id, name, key_prefix, key_hash, created_at` |
| `verify(plaintext)` | read by `key_prefix`; compare `key_hash`; return `{ id, organizationId, projectId }` |
| `revoke(id, orgId)` | set `revoked_at`; append outbox |
| `list(projectId, orgId)` | filter `organization_id`, `project_id`, `revoked_at IS NULL` |

### 12.2 `OrganizationRepository`

| Method | Tables |
|--------|--------|
| `create({name, slug})` | organizations |
| `get(id)` | organizations WHERE deleted_at IS NULL |
| `softDelete(id)` | set deleted_at |

### 12.3 `MembershipRepository`

| Method | Map |
|--------|-----|
| `add(orgId, userId, role)` | INSERT memberships |
| `listByUser(userId)` | memberships ⨝ organizations |
| `hasRole(orgId, userId, roles[])` | predicate |

### 12.4 `SessionRepository`

| Method | Map |
|--------|-----|
| `create(userId, tokenHash, expiresAt)` | sessions |
| `getValid(tokenHash)` | hash match AND revoked_at IS NULL AND expires_at > now() |
| `revoke(id)` | revoked_at |

### 12.5 `InvitationRepository`

| Method | Map |
|--------|-----|
| `create(...)` | invitations |
| `accept(token)` | hash → membership + accepted_at |

---

## 13. API Design (ID formats & resources)

| Resource | ID | Notes |
|----------|-----|-------|
| Organization | UUIDv7 | `/v1/organizations/{id}` |
| Project | UUIDv7 | Also addressable by org slug + project slug in UX |
| ApiKey | UUIDv7 | Plaintext `jk_live_…` only on create response |
| User | UUIDv7 | |
| Invitation | UUIDv7 + secret token in link | Token not id |

**N/A:** Full OpenAPI — Phase 4. Prefix uniqueness is DB-enforced.

---

## 14. Events

| event_type | When | payload (safe) |
|------------|------|----------------|
| `jobinn.identity.organization.created.v1` | Org create | org id, slug |
| `jobinn.identity.membership.added.v1` | Invite accept / add | org, user, role |
| `jobinn.identity.api_key.created.v1` | Key create | key id, project id — **never plaintext** |
| `jobinn.identity.api_key.revoked.v1` | Revoke | key id, project id, org id |

Outbox columns: §11.9.

---

## 15. Security

| Control | Detail |
|---------|--------|
| PC-07 | Keys bind org+project; list endpoints predicate both |
| Hashing | argon2id/scrypt for api_keys and session tokens |
| Show-once | Plaintext API key only in create response |
| Invitation tokens | High entropy; hashed at rest |
| Soft delete | Partial unique indexes prevent slug/email reuse collisions carefully — **policy:** soft-deleted slug may be reserved or freed via rename-on-delete (decide Product); MVP **keep unique among active only** allows slug reuse after delete |
| PII | email in users/invitations; retention in P3-10 |
| No jobs FK | organization_id on api_keys is uuid without cross-plane coupling beyond values |

---

## 16. Performance

| Path | Design |
|------|--------|
| API key verify | UNIQUE `key_prefix` → 1 row typical → hash verify |
| Membership list for dashboard | Index on `user_id` |
| Project list by org | Index `organization_id` WHERE deleted_at IS NULL |
| Avoid | Joining projects on every enqueue after key verify — scope already on key row |

---

## 17. Testing

| Case | Expect |
|------|--------|
| Duplicate active membership | Unique violation |
| Duplicate active org slug | Unique violation |
| Revoked key verify | Fail closed |
| Expired session | Invalid |
| Invite double-accept | Reject second |
| Soft-deleted user email | New user may reuse email (partial unique) |
| Tenant isolation | Key for project A cannot authorize project B mutations |

---

## 18. Future Expansion

| Feature | Schema impact |
|---------|---------------|
| Custom RBAC roles | `roles` + `role_permissions` tables; memberships.role_id |
| Environment-scoped keys | `environment_id` column on api_keys |
| Passkeys / WebAuthn | `webauthn_credentials` table |
| SSO/SCIM | Enable stub tables; Phase 11 |
| Org personal vs team | `organizations.kind` |

---

## 19. Implementation Order

1. Schema `identity` + extensions (`citext`).
2. organizations → users → memberships → projects.
3. sessions + invitations.
4. api_keys + outbox.
5. Optional enterprise stubs last.
6. Seed/dev fixtures: one org, one project, one owner, one key.

---

## 20. Review Checklist

- [x] Purpose cites control plane + PC-01/PC-07
- [x] Goals complete
- [x] Scope tables listed; stubs separated
- [x] Requirements ID-R01…R10 covered by DDL
- [x] Architecture ADRs for auth storage, hashing, soft delete, role CHECK
- [x] Folder structure migrations layout present
- [x] Component hierarchy complete
- [x] Data flows signup/verify/revoke present
- [x] Sequence diagrams present
- [x] Mermaid ER present
- [x] Full column dictionaries for all MVP tables
- [x] DDL specs with PK/FK/unique/indexes
- [x] Soft-delete / revoke policies explicit
- [x] Interfaces port field maps present
- [x] API Design ID formats present
- [x] Events + outbox columns present
- [x] Security hashing and show-once stated
- [x] Performance key_prefix path stated
- [x] Testing cases listed
- [x] Future expansion / enterprise stubs
- [x] Implementation order clear
- [x] organization_id denormalized on api_keys justified
- [x] No application TypeScript included

---

## 21. Soft-delete policy summary

| Table | Mechanism | Unique among active |
|-------|-----------|---------------------|
| organizations | `deleted_at` | slug |
| users | `deleted_at` | email |
| memberships | `deleted_at` | (organization_id, user_id) |
| projects | `deleted_at` | (organization_id, slug) |
| sessions | `revoked_at` + expiry | token_hash global |
| invitations | `revoked_at` / `accepted_at` | token_hash |
| api_keys | `revoked_at` | key_prefix global |

---

**End of JOBINN-P3-03**
