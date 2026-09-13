# Organizations API — Orgs, Members, Invitations, Projects

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-ORGS-API` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBORC-P1-09`, `JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P4-ORGS` |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

HTTP contract for organizations, projects, members, and invitations. Session-authenticated; Problem+JSON; cursor pagination; zero business logic in controllers.

---

## 2. Goals

| ID | Goal |
|----|------|
| ORG-API-G1 | Stable `/v1` shapes for dashboard + CLI |
| ORG-API-G2 | Permission requirements declared per route |
| ORG-API-G3 | No secrets (invite tokens only once if returned) |

---

## 3. Scope

In: org/project/member/invitation routes. Out: auth session, API keys, secrets.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| ORG-API-R01 | Plural nouns; nested under org where natural | P0 |
| ORG-API-R02 | Cursor pagination on all lists | P0 |
| ORG-API-R03 | Cross-tenant get → 404 | P0 |
| ORG-API-R04 | Slug validation matches P3 CHECK | P0 |
| ORG-API-R05 | OpenAPI SoT | P0 |

---

## 5. Architecture

```text
Controller → Authorize → Query/Command → Response DTO
```

**Decision — Project addressability**

| Alternative | Decision |
|-------------|----------|
| Only nested `/organizations/{org}/projects/{id}` | Verbose |
| Top-level `/projects/{id}` + org nested lists | **Select** both: list nested; get/patch by project id with authz |

---

## 6. Folder Structure

```text
apps/api/src/control/organizations/
  organizations.controller.ts
  projects.controller.ts
  members.controller.ts
  invitations.controller.ts
  dto/*.ts
  openapi/*.yaml
```

---

## 7. Component Hierarchy

HTTP adapters → application-identity commands/queries → repositories. Shared `parseCursor` utility from API kit.

---

## 8. Data Flow

JSON validate → map to command → execute → serialize public fields (`id`, `name`, `slug`, `role`, timestamps). Never `token_hash`.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant D as Dashboard
  participant API
  participant Authz
  participant UC as CreateProject
  D->>API: POST /v1/organizations/{org}/projects
  API->>Authz: org:admin or policy
  API->>UC: execute
  UC-->>API: project
  API-->>D: 201
```

---

## 10. Database

Cite **P3-03** for all persisted fields. API does not expose `deleted_at` rows.

---

## 11. Interfaces

Route handlers call interfaces from parent README §12 only.

---

## 12. API Design

### 12.1 Organizations

**`POST /v1/organizations`**

```json
{ "name": "Acme", "slug": "acme" }
```

`201`: `{ "id", "name", "slug", "created_at", "default_project": { "id", "slug", "name" } }`

Conflicts: `409 JOBORC-ORG-SLUG-TAKEN`.

**`GET /v1/organizations`** — orgs for current user via memberships; cursor.

**`GET /v1/organizations/{org_id}`** — member+.

**`PATCH /v1/organizations/{org_id}`** — `{ name?, slug? }` owner/`org:admin`.

**`DELETE /v1/organizations/{org_id}`** — soft delete; `204`.

### 12.2 Projects

**`POST /v1/organizations/{org_id}/projects`**

```json
{ "name": "Production", "slug": "prod" }
```

**`GET /v1/organizations/{org_id}/projects`** — cursor list.

**`GET /v1/projects/{project_id}`** — authz via owning org.

**`PATCH /v1/projects/{project_id}`** — name/slug.

**`DELETE /v1/projects/{project_id}`** — soft delete; revoke keys via port; forbid deleting last project? **Decision:** allow if org remains (keys revoked); product may require ≥1 project — **Select enforce ≥1 active project per org** (409 `JOBORC-ORG-LAST-PROJECT`).

### 12.3 Members

**`GET /v1/organizations/{org_id}/members`** — `{ user_id, email, name, role, created_at }`.

**`PATCH /v1/organizations/{org_id}/members/{user_id}`** — `{ "role": "member" }`; last-owner guard.

**`DELETE /v1/organizations/{org_id}/members/{user_id}`** — soft remove; cannot remove self if last owner.

**`POST /v1/organizations/{org_id}/transfer-ownership`** — `{ "user_id": "…" }` atomic.

### 12.4 Invitations

**`POST /v1/organizations/{org_id}/invitations`**

```json
{ "email": "new@acme.com", "role": "member" }
```

`201`: `{ "id", "email", "role", "expires_at", "created_at" }` — token only in email (or optional `invite_url` once if feature flag).

**`GET /v1/organizations/{org_id}/invitations`** — pending only.

**`POST /v1/organizations/{org_id}/invitations/{id}/revoke`** — `204`.

**`POST /v1/invitations/accept`** — `{ "token": "…" }` session required; email match.

### 12.5 Error map

Align with parent §12 error codes + `422` validation + `429` rate limits on invite create.

### 12.6 Idempotency

`Idempotency-Key` supported on org create and invite create (P1-09).

---

## 13. Events

Emitted by use-cases; HTTP layer does not publish directly — [`events.md`](./events.md).

---

## 14. Security

Session required; CSRF for cookie; rate-limit invites per org; do not leak whether email already member beyond `409` when appropriate (`JOBORC-ORG-ALREADY-MEMBER`).

---

## 15. Performance

Cursor by UUIDv7/`created_at`; avoid offset. Membership list join users bounded.

---

## 16. Testing

Contract tests per route; see [`tests.md`](./tests.md).

---

## 17. Future Expansion

SCIM routes under `/v1/scim`; project environments nested resources.

---

## 18. Implementation Order

1. Org CRUD. 2. Projects. 3. Members. 4. Invitations. 5. Transfer ownership. 6. OpenAPI CI.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture dual addressability ADR
- [x] Folder structure
- [x] Component hierarchy
- [x] Data flow
- [x] Sequence diagram
- [x] Database cite P3
- [x] Interfaces link
- [x] Full endpoint catalog
- [x] Events link
- [x] Security
- [x] Performance
- [x] Testing
- [x] Future / order / checklist

---

**End of JOBORC-P4-ORGS-API**


---

## 20. Field dictionary

| Resource | Fields returned |
|----------|-----------------|
| Organization | `id`, `name`, `slug`, `created_at`, `updated_at` |
| Project | `id`, `organization_id`, `name`, `slug`, `created_at`, `updated_at` |
| Member | `user_id`, `email`, `name`, `role`, `created_at` |
| Invitation | `id`, `email`, `role`, `expires_at`, `created_at`, `invited_by_user_id` |

Never return `deleted_at` for active APIs; never return `token_hash`.

---

## 21. Pagination

Cursor opaque; typically `created_at + id`. Query params: `limit` (default 25, max 100), `cursor`. Response: `{ data, next_cursor }`. Stable ordering required for UUIDv7 friendliness.

---

## 22. Nested vs top-level examples

Create project:

`POST /v1/organizations/org_123/projects` → `201` project body.

Fetch:

`GET /v1/projects/proj_456` → must authz org of project.

Patch slug collision → `409 JOBORC-ORG-SLUG-TAKEN`.

---

## 23. Invitation accept edge matrix

| Condition | Code |
|-----------|------|
| Bad token | 401/400 INVITE-INVALID |
| Expired | INVITE-INVALID |
| Revoked | INVITE-INVALID |
| Email mismatch | 403 EMAIL-MISMATCH |
| Already member | 200 idempotent |
| Soft-deleted org | NOT-FOUND |

---

## 24. OpenAPI security

All routes except none — invitations accept still needs session. security: sessionCookie | sessionBearer. Permissions documented via `x-joborc-permission`.

---

## 25. Example create org response

```json
{
  "id": "…",
  "name": "Acme",
  "slug": "acme",
  "created_at": "…",
  "default_project": { "id": "…", "name": "Default", "slug": "default" }
}
```

---

## 26. CLI considerations

CLI may call same `/v1` with session bearer from `joborc login`. Machine automation should use API keys for data plane, not org admin routes (unless future machine org tokens — deferred).

---

## 27. Deprecation policy

If slug-in-path aliases added later, keep uuid paths canonical. Sunset headers per P1-09.

---

## 28. Decision — member create project

| Alternative | Decision |
|-------------|----------|
| Owner only | Safer |
| Config `allow_member_create_project` | **Select** default true for PLG |

Document default in OpenAPI description.

---

## 29. Validation rules

Slug regex from P3 CHECK enforced in DTO before DB for clearer 422. Name length 1–100. Invitation email format validated.

---

## 30. Review addendum

- [x] Pagination cursor rules agreed
- [x] Accept edge matrix complete
- [x] Permission extensions in OpenAPI
- [x] Member create project default recorded


---

## 31. Worked request: invite member

`POST /v1/organizations/{org}/invitations` with `{ "email": "bob@acme.com", "role": "member" }` → 201 without token. Email contains link `https://app…/invites/accept?token=…`. Accept: `POST /v1/invitations/accept` `{ "token": "…" }` with Bob’s session.

---

## 32. Worked request: transfer ownership

`POST /v1/organizations/{org}/transfer-ownership` `{ "user_id": "…" }` → 200 memberships reflecting new owner. Emits two role_changed events.

---

## 33. Filtering and sorting

MVP lists sort by created_at desc. No arbitrary sort fields. Future `?role=owner` filter on members allowed as additive.

---

## 34. Partial update semantics

PATCH replaces only provided fields; null slug rejected; empty name rejected. Optimistic concurrency via `updated_at` If-Match optional Growth.

---

## 35. Checklist extras

- [x] Invite examples match email bind
- [x] Transfer documented
- [x] PATCH semantics clear


---

## 36. Status code summary table

| Operation | 200 | 201 | 204 | 401 | 403 | 404 | 409 | 422 |
|-----------|-----|-----|-----|-----|-----|-----|-----|-----|
| create org | | ✓ | | ✓ | | | slug | val |
| get org | ✓ | | | ✓ | | ✓ | | |
| delete org | | | ✓ | ✓ | ✓ | ✓ | | |
| create project | | ✓ | | ✓ | ✓ | ✓ | slug/last | val |
| invite | | ✓ | | ✓ | ✓ | ✓ | pending | val |
| accept | ✓ | | | ✓ | email | | | |

---

## 37. Final review prompts

- [x] Status table matches implementation
- [x] Cursor pagination on all lists
- [x] Token never in invitation JSON


---

## Supplemental Implementation Notes (normative density)

### Note 1: pagination

Regarding **pagination**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: invitations

Regarding **invitations**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


