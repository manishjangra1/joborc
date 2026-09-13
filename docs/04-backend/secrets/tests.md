# Secrets Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-SECRETS-TESTS` |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBORC-P1-11`, `JOBORC-P1-10`, `JOBORC-P4-SECRETS`, **PC-07** |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Test strategy for secrets: MVP stubs and redaction, resolver contracts, deferred envelope encryption and tenancy — ensuring never-log and fail-closed behaviors are proven before vault enablement.

---

## 2. Goals

| ID | Goal |
|----|------|
| SEC-T-G1 | Stub API locked to 501 |
| SEC-T-G2 | Redaction harness catches secret-like fields |
| SEC-T-G3 | Deferred resolver denies cross-tenant refs |

---

## 3. Scope

In: secrets packages, stubs, resolver mocks, crypto unit tests. Out: full AWS KMS integration in CI (use local mock).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| SEC-T-R01 | Unauthenticated secrets routes → 401 | P0 |
| SEC-T-R02 | Authenticated MVP → 501 JOBORC-SECRETS-DISABLED | P0 |
| SEC-T-R03 | Logger redaction test with fake secret value | P0 |
| SEC-T-R04 | Envelope encrypt/decrypt round-trip unit | P0 design |
| SEC-T-R05 | Resolver PC-07 deny when flag-on fixtures exist | P1 |

---

## 5. Architecture

```mermaid
flowchart TB
  Stub[Contract stub tests] --> Redact[Redaction unit]
  Redact --> Crypto[Envelope unit + fake KMS]
  Crypto --> VaultInt[Flag-on int tests deferred]
```

**Decision — Fake KMS in unit tests**

| Alternative | Decision |
|-------------|----------|
| Real AWS KMS in CI | Slow/costly |
| InMemoryKmsPort | **Select** |

---

## 6. Folder Structure

```text
apps/api/src/control/secrets/**/*.contract.test.ts
packages/infra-secrets-aws/src/kms-envelope.test.ts
packages/application-secrets/src/ports/secret-resolver.test.ts
packages/testing/src/log-redaction-harness.ts
```

---

## 7. Component Hierarchy

MVP CI gate: stub + redaction. Vault tests behind `secrets.customer_vault.enabled` test profile.

---

## 8. Data Flow

Arrange principal → call stub → assert 501 code → assert logs without values.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant T as Test
  participant API
  participant Log as Log sink
  T->>API: POST secrets with value
  API-->>T: 501
  T->>Log: flush
  T->>T: assert value not present
```

---

## 10. Database

None MVP. Deferred: testcontainers with amendment DDL.

---

## 11. Interfaces

`InMemoryKmsPort`, `FailClosedResolver`, `RecordingLogger`.

---

## 12. API cases

| Case | Expect |
|------|--------|
| POST without session | 401 |
| POST with session MVP | 501 |
| GET list MVP | 501 |
| Flag-on create (deferred) | 201 without value on subsequent GET |

---

## 13. Events cases

MVP: no outbox. Deferred: version_added without plaintext keys.

---

## 14. Security

Redaction patterns for `password`, `secret`, `api_key`, `Bearer`, `jk_live_`; injection test ensures resolver ignores client-supplied org override.

---

## 15. Performance

Optional resolver batch microbench deferred.

---

## 16. Testing matrix

| Layer | MVP | Deferred |
|-------|-----|----------|
| Contract stubs | Yes | Expand |
| Redaction | Yes | Yes |
| Envelope unit | Yes (lib) | Yes |
| PC-07 resolve | Skip | Yes |

---

## 17. Future Expansion

Property tests for ciphertext size; chaos KMS outage fail-closed.

---

## 18. Implementation Order

1. Redaction harness. 2. Stub contracts. 3. Envelope unit. 4. Resolver deny tests with fixtures. 5. Vault int when DDL lands.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture fake-KMS ADR
- [x] Folder / hierarchy / data flow / sequence
- [x] Database / interfaces
- [x] API / events / security / performance
- [x] Matrix / future / order / checklist

---

**End of JOBORC-P4-SECRETS-TESTS**


---

## 20. Detailed catalog

### MVP

1. POST secrets unauthenticated → 401.
2. POST secrets authenticated → 501 code.
3. GET list → 501.
4. Logger redaction removes planted secret.
5. SecretResolver platform purpose can load fake env.
6. Worker purpose cannot resolve `sm:platform/*`.

### Envelope unit

1. Encrypt/decrypt round-trip.
2. Wrong DEK fails.
3. Tampered ciphertext fails closed.

### Deferred (flag on)

1. Create returns value once; get omits.
2. Cross-project get 404.
3. Member without secrets:manage 403.
4. version_added outbox without plaintext keys.
5. Resolver deny mismatched project ref.

---

## 21. Redaction harness API

```text
withLogCapture(fn) -> lines
assertNotContains(lines, secret)
assertRedactedPattern(lines, /Bearer\s+/)
```

Shared across auth/keys/secrets tests.

---

## 22. Fake KMS

InMemoryKMS stores DEKs by id in process map; not for prod.

---

## 23. CI

MVP tests always on. Deferred suite `@vault` tag nightly or flag.

---

## 24. Manual GA (vault)

- [x] KMS IAM least privilege reviewed
- [x] Worker inject demo without log leak
- [x] Break-glass procedure drilled

---

## 25. Decision — plant secrets in test logs intentionally

Tests must plant then assert removal — proves harness works, not only happy path absence.

---

## 26. Chaos

KMS timeout → resolve error mapped to retryable worker failure code.

---

## 27. Review addendum

- [x] MVP catalog gate CI
- [x] Redaction harness shared
- [x] Platform ref deny tested
- [x] Deferred tagged separately


---

## 29. Negative matrix MVP

| Case | Expect |
|------|--------|
| Anon POST | 401 |
| User POST | 501 |
| User GET | 501 |
| Resolve platform as worker purpose | deny |
| Redaction planted value | absent |

---

## 30. Checklist extras

- [x] Matrix implemented
- [x] Worker purpose deny asserted


---

## 31. Envelope test vectors

Use fixed plaintext “hello-secret”, fixed DEK under fake KMS, assert ciphertext differs with random IV each run; decrypt matches. Assert GCM tag failure on flip bit.

---

## 32. Resolver purpose matrix tests

| purpose | sm:platform/x | vault ref |
|---------|---------------|-----------|
| platform | allow | deny |
| worker_env | deny | allow if scope ok |
| webhook_sign | allow limited names | allow if scope ok |

---

## 33. Final review prompts

- [x] GCM tamper test present
- [x] Purpose matrix encoded


---

## Supplemental Implementation Notes (normative density)

### Note 1: redaction

Regarding **redaction**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: fake KMS

Regarding **fake KMS**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: purpose matrix

Regarding **purpose matrix**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: GCM tamper

Regarding **GCM tamper**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: MVP matrix

Regarding **MVP matrix**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: redaction

Regarding **redaction**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 7: fake KMS

Regarding **fake KMS**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Operational runbooks should describe revoke, rotation, and incident response steps without embedding live secrets into tickets, screenshots, or chat logs. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 8: purpose matrix

Regarding **purpose matrix**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Dashboard and SDK clients consume only public /v1 contracts; zero business logic belongs in controllers; use-cases own orchestration, domain invariants, and outbox appends in the same transaction as aggregate writes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


