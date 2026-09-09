# API Keys Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-KEYS-TESTS` |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P1-11`, P3-03, P1-10, **PC-07** |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Test strategy for API key lifecycle, hashing, verify middleware, scopes, cache invalidation, and tenant isolation.

---

## 2. Goals

| ID | Goal |
|----|------|
| KEY-T-G1 | Show-once proven by contract |
| KEY-T-G2 | Revoke → 401 within bust path |
| KEY-T-G3 | Cross-project key misuse denied |

---

## 3. Scope

In: api-keys packages + middleware. Out: full enqueue load tests (cite separately).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| KEY-T-R01 | Create response includes `key`; list does not | P0 |
| KEY-T-R02 | Revoked key authenticate throws | P0 |
| KEY-T-R03 | Wrong project scope cannot read other project jobs (integration) | P0 | PC-07 |
| KEY-T-R04 | Invalid scope rejected on create | P0 |
| KEY-T-R05 | Log sink never contains plaintext key | P0 |

---

## 5. Architecture

Unit hasher → repo int → middleware int → contract HTTP → security pack.

**Decision — Pepper in test**

| Alternative | Decision |
|-------------|----------|
| Disable HMAC | Reject |
| Fixed test pepper via config | **Select** |

---

## 6. Folder Structure

```text
packages/infra-identity-auth/src/api-key-hmac-hasher.test.ts
packages/infra-identity-postgres/src/api-key-repository.int.test.ts
apps/api/src/middleware/authenticate-api-key.int.test.ts
apps/api/src/control/api-keys/**/*.contract.test.ts
```

---

## 7. Component Hierarchy

Pyramid with security negatives mandatory for merge on authn paths.

---

## 8. Data Flow

Seed project → create key capture plaintext → act verify/revoke → assert.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant T as Test
  participant API
  T->>API: POST create
  T->>API: Bearer plaintext enqueue
  API-->>T: 200/accepted
  T->>API: DELETE key
  T->>API: Bearer plaintext
  API-->>T: 401
```

---

## 10. Database

P3-03 api_keys; assert no plaintext column; prefix unique conflict test.

---

## 11. Interfaces

Fake cache; spy Email unused; `RecordingOutbox`.

---

## 12. API cases

| Case | Expect |
|------|--------|
| Create | 201 has `key` |
| List | no `key` field |
| Get | no `key` |
| Delete | 204; second 204 |
| Rotate | new `key`; old 401 if revoke_existing |
| Member without keys:manage | 403 on create |
| Cross org project id | 404 |

---

## 13. Events cases

Revoke writes outbox; created payload lacks secret; consumer DEL called.

---

## 14. Security

Constant-time verify unit; redaction; scope `workers:run` cannot enqueue if routes enforce; stolen key from logs absent.

---

## 15. Performance

Microbench HMAC verify optional; CI assert verify path query ≤ 1 SELECT on miss.

---

## 16. Testing matrix

| Layer | Focus |
|-------|-------|
| Unit | HMAC |
| Repo | prefix lookup |
| Middleware | principal binding |
| Contract | show-once |
| Security | PC-07 |

---

## 17. Future Expansion

Pepper dual-version tests; expiry job tests.

---

## 18. Implementation Order

1. Hasher. 2. Repo. 3. Middleware. 4. Contract. 5. Cache bust. 6. CI gate.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture pepper ADR
- [x] Folder / hierarchy / data flow / sequence
- [x] Database / interfaces
- [x] API / events / security / performance
- [x] Matrix / future / order / checklist

---

**End of JOBINN-P4-KEYS-TESTS**


---

## 20. Detailed catalog

### Unit

1. HMAC verify success/fail.
2. Scope allowlist reject unknown.
3. Key format parser env detection.

### Repository

1. Prefix unique insert.
2. findActiveByPrefix ignores revoked.
3. revokeAllForProject count.
4. Tenant predicates on list.

### Middleware

1. Valid key → principal org/project/scopes.
2. Revoked → 401.
3. Expired → 401.
4. Malformed bearer → 401.
5. Cache hit avoids DB (mock).

### Contract

1. Create has `key`; list lacks.
2. Rotate revoke_existing old 401.
3. Invalid scope 422.
4. Cross-project 404.
5. Member without permission 403.

### Security

1. Plaintext not in logs during create.
2. Authorization header redacted.
3. Scope workers:run cannot enqueue (jobs route integration).

---

## 21. Pepper fixture

Config injects test pepper; never use production pepper in CI.

---

## 22. Cache bust test

Create → warm cache → revoke → authenticate fails even if DB mocked delayed — assert DEL invoked.

---

## 23. CI gating

Hasher+middleware+contract on PR. testcontainers for repo.

---

## 24. Manual GA

- [x] Dashboard show-once UX
- [x] SDK enqueue with new key
- [x] Revoke stops enqueue &lt; TTL

---

## 25. Decision — fuzz prefixes

Property test random secrets round-trip hash verify; fixed seed in CI.

---

## 26. Performance assertion

Middleware miss path ≤1 SELECT verified via query counter wrapper in int test.

---

## 27. Review addendum

- [x] Show-once covered
- [x] PC-07 covered
- [x] Cache bust covered
- [x] Redaction covered


---

## 29. Negative matrix

| Case | Expect |
|------|--------|
| Create as member with keys:manage | 201 |
| Create as viewer (future) | 403 |
| Verify revoked | 401 |
| Verify wrong project job access | 404/403 |
| Rotate without revoke_existing | old still valid |

---

## 30. Checklist extras

- [x] Negative matrix coded
- [x] Rotate without revoke case covered


---

## 31. Staging verification script

1. Create live key.  
2. Enqueue job.  
3. Revoke.  
4. Loop verify until 401 or timeout &lt; cache TTL+1s.  
5. Assert metric revoke counter incremented.

---

## 32. Property test sketch

For 100 random secrets: hash then verify true; mutate one byte verify false; ensure prefix uniqueness holds with mocked RNG collision retry.

---

## 33. Final review prompts

- [x] Staging script documented in runbook
- [x] Property tests for HMAC
- [x] Cache hit path unit-tested with mock


---

## Supplemental Implementation Notes (normative density)

### Note 1: HMAC tests

Regarding **HMAC tests**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: contract show-once

Regarding **contract show-once**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: middleware

Regarding **middleware**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: cache

Regarding **cache**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: staging script

Regarding **staging script**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: HMAC tests

Regarding **HMAC tests**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 7: contract show-once

Regarding **contract show-once**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Operational runbooks should describe revoke, rotation, and incident response steps without embedding live secrets into tickets, screenshots, or chat logs. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 8: middleware

Regarding **middleware**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Dashboard and SDK clients consume only public /v1 contracts; zero business logic belongs in controllers; use-cases own orchestration, domain invariants, and outbox appends in the same transaction as aggregate writes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


