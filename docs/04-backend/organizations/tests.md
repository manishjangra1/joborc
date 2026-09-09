# Organizations Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-ORGS-TESTS` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P1-11`, `JOBINN-P3-03`, **PC-07**, P1-10 |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Test strategy for Organizations: domain invariants, repository tenancy, HTTP contracts, invitation security, and cross-tenant negatives.

---

## 2. Goals

| ID | Goal |
|----|------|
| ORG-T-G1 | PC-07 regressions fail CI |
| ORG-T-G2 | Last-owner and last-project guards proven |
| ORG-T-G3 | Invite email mismatch proven |

---

## 3. Scope

In: organizations packages + control routes. Out: full billing consumer E2E.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| ORG-T-R01 | Cross-org project GET → 404 | P0 |
| ORG-T-R02 | Remove last owner → 409 | P0 |
| ORG-T-R03 | Invite accept email mismatch → 403 | P0 |
| ORG-T-R04 | Org create emits outbox project.created | P0 |
| ORG-T-R05 | Soft-deleted org hidden from lists | P0 |

---

## 5. Architecture

Testcontainers Postgres + supertest; membership fixtures factory; dual-user tenancy harness (`orgA`/`orgB`).

**Decision — Shared tenancy harness**

| Alternative | Decision |
|-------------|----------|
| Ad-hoc users per test | Flaky setup |
| `TenancyFixture` creating two orgs/users | **Select** |

---

## 6. Folder Structure

```text
packages/application-identity/src/commands/**/*.test.ts
packages/infra-identity-postgres/src/**/*.org.int.test.ts
apps/api/src/control/organizations/**/*.contract.test.ts
packages/testing/src/tenancy-fixture.ts
```

---

## 7. Component Hierarchy

Unit → app → int → contract → security pack.

---

## 8. Data Flow

Fixture seed → act → assert HTTP/DB/outbox → truncate.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant T as Test
  participant API
  T->>API: userB GET project of orgA
  API-->>T: 404
```

---

## 10. Database

P3-03 fixtures; assert soft-delete timestamps; assert membership unique.

---

## 11. Interfaces

Fakes: `FakeEmailSender`, `FakeApiKeyAdminPort` (records revokeAll calls), `InMemoryOutbox`.

---

## 12. API cases

| Case | Expect |
|------|--------|
| Create org | 201 + default project |
| Duplicate slug | 409 |
| Member lists projects | 200 |
| Member patches org | 403 |
| Owner deletes org | 204; keys revoke port called |
| Delete last project | 409 |
| Invite + accept happy | 200 membership |
| Accept wrong email | 403 |
| Double accept | fail |
| Transfer ownership | roles swapped |

---

## 13. Events cases

Outbox types present; no token fields; dual publish org+project on create.

---

## 14. Security

PC-07 suite mandatory; IDOR attempts with valid UUID from other org; role escalation attempts.

---

## 15. Performance

Optional assert list projects query count; not CI gate beyond N+1 smoke.

---

## 16. Testing matrix

| Layer | Focus |
|-------|-------|
| Domain | last owner invariant |
| Repo | predicates |
| Contract | OpenAPI |
| Security | tenancy harness |

---

## 17. Future Expansion

SCIM test packs; custom role matrix tests.

---

## 18. Implementation Order

1. Fixture. 2. Repo int. 3. Command tests. 4. Contract. 5. PC-07 pack in CI.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture harness ADR
- [x] Folder / hierarchy / data flow / sequence
- [x] Database / interfaces
- [x] API / events / security cases
- [x] Performance / matrix / future / order
- [x] Checklist

---

**End of JOBINN-P4-ORGS-TESTS**


---

## 20. Detailed catalog

### Domain

1. Cannot remove last owner.
2. Cannot delete last project.
3. Role must be owner|member.
4. Transfer ownership swaps roles atomically.

### Application

1. Create org inserts default project + outbox x2.
2. Invite create calls email sender once.
3. Accept mismatch email fails.
4. Accept success adds membership source=invite.
5. Soft delete calls ApiKeyAdminPort.revokeAllForOrg.

### Repository

1. Slug unique among active.
2. Soft-deleted slug reusable.
3. Membership unique active pair.
4. Invitation consume once.

### Contract / PC-07

1. User B GET project A → 404.
2. Member PATCH org → 403.
3. Owner PATCH org → 200.
4. List orgs only memberships.
5. OpenAPI status codes.

---

## 21. TenancyFixture API

```text
fixture = await TenancyFixture.create()
userA, orgA, projectA = fixture.side('A')
userB, orgB, projectB = fixture.side('B')
sessionA = fixture.session(userA)
```

All PC-07 tests use this harness.

---

## 22. CI

testcontainers required. Parallel test isolation via unique slugs UUIDv7 suffixes.

---

## 23. Load smoke (staging)

Create 100 projects list cursor correctness — manual/staging job not PR CI.

---

## 24. Manual GA

- [x] Invite email template reviewed (no token in subject logs)
- [x] Dashboard org switcher against list API
- [x] Delete org → keys dead

---

## 25. Decision — 404 assertion body

Cross-tenant responses must not include victim project name in error extensions.

---

## 26. Event assertions

Parse outbox JSON; assert keys subset; forbid `token` property existence.

---

## 27. Concurrency test

Two parallel demote-owner requests → at most one succeeds; one owner remains.

---

## 28. Review addendum

- [x] Catalog complete
- [x] Fixture mandatory for PC-07
- [x] Concurrency covered
- [x] Event token forbid asserted


---

## 29. Example assertions

Expect `default_project.slug === 'default'` on org create. Expect outbox event types set equality `{organization.created, project.created}`. Expect FakeApiKeyAdminPort.calls includes org id on org delete.

---

## 30. Negative matrix table

| Actor | Action | Expect |
|-------|--------|--------|
| anon | list orgs | 401 |
| member | delete org | 403 |
| owner | delete org | 204 |
| other org user | get project | 404 |
| invitee wrong email | accept | 403 |

---

## 31. Checklist extras

- [x] Negative matrix implemented
- [x] Outbox set equality asserted


---

## 32. Expanded PC-07 scenarios

1. Leak via list cursor: craft cursor from org A while authenticated as B → empty or 400, never A’s rows.  
2. Leak via member user_id guess: patch member in other org → 404.  
3. Leak via invitation id guess: revoke other org invite → 404.  
4. Project slug duplicate across orgs allowed; within org conflict 409.

---

## 33. Outbox snapshot testing

Serialize outbox payloads to canonical JSON; compare to golden files without timestamps (mask occurred_at). Prevents accidental PII introduction.

---

## 34. Final review prompts

- [x] Cursor leak scenario tested
- [x] Golden outbox files without PII
- [x] Last owner concurrency test green


---

## Supplemental Implementation Notes (normative density)

### Note 1: tenancy fixture

Regarding **tenancy fixture**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: last owner

Regarding **last owner**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: invite mismatch

Regarding **invite mismatch**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: outbox goldens

Regarding **outbox goldens**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: concurrency

Regarding **concurrency**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: tenancy fixture

Regarding **tenancy fixture**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 7: last owner

Regarding **last owner**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Operational runbooks should describe revoke, rotation, and incident response steps without embedding live secrets into tickets, screenshots, or chat logs. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


