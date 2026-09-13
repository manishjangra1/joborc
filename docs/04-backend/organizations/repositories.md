# Organizations Repositories

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-ORGS-REPOS` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBORC-P3-03`, `JOBORC-P3-01` (**PC-07**), `JOBORC-P1-04` |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Repository ports and Postgres adapter rules for organizations, projects, memberships, and invitations — enforcing tenant predicates and soft-delete partial uniques from Phase 3.

---

## 2. Goals

| ID | Goal |
|----|------|
| ORG-RP-G1 | Every method takes verified `organizationId` where tenant-owned |
| ORG-RP-G2 | Soft-delete filters consistent |
| ORG-RP-G3 | No cross-plane SQL |

---

## 3. Scope

In: Org/Project/Membership/Invitation repositories. Out: users/sessions (Auth), api_keys (API Keys).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| ORG-RP-R01 | Column maps match P3-03 | P0 |
| ORG-RP-R02 | Active filters `deleted_at IS NULL` | P0 |
| ORG-RP-R03 | Project ops require `organization_id` predicate | P0 | PC-07 |
| ORG-RP-R04 | Invitation token stored hashed only | P0 |
| ORG-RP-R05 | Unique violations mapped to domain errors | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  UC --> OrgRepo
  UC --> ProjRepo
  UC --> MemRepo
  UC --> InvRepo
  OrgRepo --> PG[(identity.*)]
```

**Decision — Denormalization**

Projects carry `organization_id`. API keys denormalize org id at key create (api-keys). Organizations repos never write `api_keys`.

---

## 6. Folder Structure

```text
packages/application-identity/src/ports/
  organization-repository.ts
  project-repository.ts
  membership-repository.ts
  invitation-repository.ts
packages/infra-identity-postgres/src/
  organization-repository.pg.ts
  project-repository.pg.ts
  membership-repository.pg.ts
  invitation-repository.pg.ts
```

---

## 7. Component Hierarchy

Ports → PG adapters → mappers. Shared `assertOrgScope(row.organizationId, scope)` helper.

---

## 8. Data Flow

UoW.begin → multi-repo writes → outbox → commit.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant UC as SoftDeleteOrganization
  participant OR as OrgRepo
  participant PR as ProjRepo
  participant MR as MemRepo
  participant KP as ApiKeyAdminPort
  UC->>OR: softDelete
  UC->>PR: softDeleteAllForOrg
  UC->>MR: softDeleteAllForOrg
  UC->>KP: revokeAllForOrg
```

---

## 10. Database

Cite **P3-03** DDL. Additional helper methods may use:

```sql
UPDATE identity.projects SET deleted_at = now()
 WHERE organization_id = $1 AND deleted_at IS NULL;
```

---

## 11. Interfaces

### OrganizationRepository

| Method | Predicate notes |
|--------|-----------------|
| `create` | INSERT |
| `getActive(id)` | `deleted_at IS NULL` |
| `getActiveBySlug` | partial unique |
| `update` | active only |
| `softDelete` | set deleted_at |
| `listForUser` | join memberships on user_id |

### ProjectRepository

| Method | Predicate |
|--------|-----------|
| `create` | set organization_id from trusted scope |
| `getActive(orgId, projectId)` | **both** ids |
| `getActiveById(projectId)` | returns org id for authz; still verify membership |
| `listByOrg(orgId)` | org predicate |
| `softDelete(orgId, projectId)` | both |
| `countActive(orgId)` | last-project guard |
| `softDeleteAllForOrg(orgId)` | bulk |

### MembershipRepository

| Method | Notes |
|--------|-------|
| `add` | unique (org,user) active |
| `getActive` | |
| `listByOrg` / `listByUser` | |
| `changeRole` | |
| `softDelete` | |
| `countActiveOwners` | last-owner guard |
| `softDeleteAllForOrg` | on org delete |

### InvitationRepository

| Method | Notes |
|--------|-------|
| `create` | hash precomputed |
| `findValidByTokenHash` | not accepted/revoked; expires_at > now() |
| `markAccepted` | |
| `revoke(orgId, id)` | org predicate |
| `listPending(orgId)` | |

---

## 12. API Design

N/A.

---

## 13. Events

Repos append outbox; repositories remain ignorant of event types beyond optional transactional hooks discouraged — keep in use-cases.

---

## 14. Security

Prepared statements; least-privilege DB user; never accept client org without authz; integration tests for missing `organization_id` predicate regressions.

---

## 15. Performance

Use P3 indexes; bulk soft-delete single statement; avoid N+1 on list members (join users once).

---

## 16. Testing

Partial unique slug reuse after soft-delete; concurrent invite accept; last owner count under race (transaction serialization).

---

## 17. Future Expansion

RLS session GUCs (P3-01 target state); environment repository.

---

## 18. Implementation Order

1. Org+Project. 2. Membership. 3. Invitation. 4. Bulk delete helpers. 5. Int tests.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements (PC-07)
- [x] Architecture
- [x] Folder / hierarchy / data flow / sequence
- [x] Database
- [x] Interface method tables
- [x] Security / performance / testing
- [x] Future / order / checklist

---

**End of JOBORC-P4-ORGS-REPOS**


---

## 20. SQL sketches

### list projects

```sql
SELECT id, organization_id, name, slug, created_at, updated_at
FROM identity.projects
WHERE organization_id = $1 AND deleted_at IS NULL
ORDER BY created_at DESC, id DESC
LIMIT $2;
```

### count owners

```sql
SELECT count(*) FROM identity.memberships
WHERE organization_id = $1 AND deleted_at IS NULL AND role = 'owner';
```

### valid invitation by hash

```sql
SELECT * FROM identity.invitations
WHERE token_hash = $1
  AND accepted_at IS NULL
  AND revoked_at IS NULL
  AND expires_at > now();
```

---

## 21. Tenant predicate lint

CI rule (future): ban raw SQL strings in identity repos missing `organization_id` for project/membership/invitation org-scoped updates. Document as engineering standard reference to PC-07.

---

## 22. Soft-delete bulk

`softDeleteAllForOrg` updates projects and memberships in same TX as org. Invitation pending rows should be revoked (`revoked_at`) rather than left redeemable.

---

## 23. Join for members list

```sql
SELECT m.user_id, m.role, m.created_at, u.email, u.name
FROM identity.memberships m
JOIN identity.users u ON u.id = m.user_id
WHERE m.organization_id = $1 AND m.deleted_at IS NULL AND u.deleted_at IS NULL
ORDER BY m.created_at ASC;
```

Users soft-deleted should not appear; membership should have been soft-deleted in account deletion playbook (P3-10).

---

## 24. Unit of Work with ApiKeyAdminPort

Port calls must participate in same TX if revoke writes api_keys + outbox — pass `tx` into port implementation. Avoid dual commits.

---

## 25. Fakes

In-memory org/project maps keyed by id; enforce unique slug per active set; count owners accurately for tests.

---

## 26. Performance anti-patterns

Avoid selecting all orgs then filtering in app. Always join memberships for listForUser. Avoid N+1 per member email — join once.

---

## 27. Decision — getActiveById for projects

| Alternative | Decision |
|-------------|----------|
| Require org id always in repo get | Safer signatures |
| getById then authz compares org | **Select** with mandatory authz in use-case |

Repo may provide both; use-cases must not skip authz.

---

## 28. Review addendum

- [x] SQL sketches match indexes
- [x] Bulk delete revokes invites
- [x] UoW key port noted
- [x] PC-07 lint intent recorded


---

## 29. Locking example for transfer

```sql
SELECT id, role FROM identity.memberships
WHERE organization_id = $1 AND deleted_at IS NULL
FOR UPDATE;
```

Then update roles; assert target exists; assert self is owner.

---

## 30. Invitation revoke SQL

```sql
UPDATE identity.invitations SET revoked_at = now()
WHERE organization_id = $1 AND id = $2
  AND accepted_at IS NULL AND revoked_at IS NULL;
```

---

## 31. Checklist extras

- [x] FOR UPDATE transfer path specified
- [x] Invite revoke predicates include org id


---

## 32. Method permission pairing (informational)

Repositories do not authorize; nonetheless document which use-cases call which methods so reviewers spot missing predicates:

| Method | Caller use-case | Must pass |
|--------|-----------------|-----------|
| project.getActive | GetProject | orgId from authz |
| membership.changeRole | ChangeMemberRole | orgId + locks |
| invitation.revoke | RevokeInvitation | orgId |

---

## 33. Nullability map

`invited_by_user_id` nullable for system invites future. `home_region` on orgs nullable MVP. Soft-delete columns null means active.

---

## 34. Final review prompts

- [x] Every project write includes organization_id predicate
- [x] Bulk org delete revokes invitations
- [x] Transfer uses FOR UPDATE


---

## Supplemental Implementation Notes (normative density)

### Note 1: predicates

Regarding **predicates**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: soft delete

Regarding **soft delete**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: locking

Regarding **locking**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: UoW

Regarding **UoW**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


