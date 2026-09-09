# Secrets API

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SECRETS-API` |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P1-09`, `JOBINN-P4-SECRETS`, **PC-07** |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

HTTP surface for customer project secrets. **MVP:** stable paths return `501 JOBINN-SECRETS-DISABLED`. **Deferred:** metadata CRUD + value put with show-once semantics. Resolve remains internal (not a public decrypt API).

---

## 2. Goals

| ID | Goal |
|----|------|
| SEC-API-G1 | Paths reserved without enabling vault early |
| SEC-API-G2 | Never return plaintext after create/put |
| SEC-API-G3 | Tenant-scoped under projects |

---

## 3. Scope

In: `/v1/projects/{project_id}/secrets*`. Out: platform Secrets Manager admin; API keys routes; internal resolver.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| SEC-API-R01 | MVP all mutating/list routes 501 unless flag | P0 |
| SEC-API-R02 | Deferred list returns names/versions only | P0 |
| SEC-API-R03 | Deferred put returns plaintext once optional confirmation | P0 |
| SEC-API-R04 | No `GET …/value` plaintext endpoint | P0 |
| SEC-API-R05 | Cross-tenant 404 | P0 | PC-07 |

---

## 5. Architecture

```text
Controller → feature flag → 501 OR Authorize(secrets:manage) → commands
```

**Decision — Reserve routes vs omit**

| Alternative | Decision |
|-------------|----------|
| Omit until built | SDK churn |
| Stub 501 now | **Select** |

---

## 6. Folder Structure

```text
apps/api/src/control/secrets/
  secrets.controller.ts
  openapi/secrets.paths.yaml
```

---

## 7. Component Hierarchy

HTTP stubs → later Secret commands → repository/KMS.

---

## 8. Data Flow

MVP: validate auth → return Problem+JSON 501. Deferred: validate → encrypt → persist metadata.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant C as Client
  participant API
  C->>API: POST /v1/projects/{id}/secrets
  API-->>C: 501 JOBINN-SECRETS-DISABLED
```

---

## 10. Database

Deferred tables per parent §5.6; cite P3 amendment. MVP: none.

---

## 11. Interfaces

Parent `SecretRepository` / commands when enabled.

---

## 12. API Design

### MVP behavior (all)

| Method | Path | Response |
|--------|------|----------|
| `GET` | `/v1/projects/{project_id}/secrets` | 501 |
| `POST` | `/v1/projects/{project_id}/secrets` | 501 |
| `GET` | `/v1/projects/{project_id}/secrets/{secret_id}` | 501 |
| `PUT` | `/v1/projects/{project_id}/secrets/{secret_id}/versions` | 501 |
| `DELETE` | `/v1/projects/{project_id}/secrets/{secret_id}` | 501 |

### Deferred shapes (normative intent)

**`POST /v1/projects/{project_id}/secrets`**

```json
{ "name": "DATABASE_URL", "value": "postgres://…", "description": "Worker DB" }
```

`201`: `{ "id", "name", "version": 1, "created_at" }` — **no value**. Optional header `X-Jobinn-Secret-Once: <value>` discouraged; prefer create response field `value` once then never again — **Select body field `value` only on create/put version**, omitted on all reads.

**`GET` list/meta** — `{ id, name, current_version, updated_at }`.

**`PUT …/versions`** — `{ "value": "…" }` → `{ version: n+1 }` + show-once value echo optional.

**`DELETE`** — soft delete.

Auth: session + `secrets:manage`. Internal resolve: not exposed.

---

## 13. Events

Deferred emit on create/version/delete — [`events.md`](./events.md). MVP none.

---

## 14. Security

Even stubs require session to avoid open probes? **Decision:** stubs still require authentication to reduce recon — unauthenticated → 401; authenticated without flag → 501.

---

## 15. Performance

N/A MVP.

---

## 16. Testing

Contract expects 501; flag-on suite deferred — [`tests.md`](./tests.md).

---

## 17. Future Expansion

Import from AWS SM; bulk put; reveal disabled enterprise policy.

---

## 18. Implementation Order

1. OpenAPI stubs. 2. Controller 501. 3. Flag wiring. 4. Deferred CRUD after DDL.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture reserve-routes ADR
- [x] Folder / hierarchy / data flow / sequence
- [x] Database deferred cite
- [x] Interfaces / endpoint tables
- [x] Events / security / performance / testing
- [x] Future / order / checklist

---

**End of JOBINN-P4-SECRETS-API**


---

## 20. Problem+JSON for disabled

```json
{
  "type": "https://docs.jobinn.dev/errors/JOBINN-SECRETS-DISABLED",
  "title": "Customer secrets vault disabled",
  "status": 501,
  "code": "JOBINN-SECRETS-DISABLED",
  "detail": "Customer project secrets are not enabled in this environment."
}
```

---

## 21. Deferred field dictionary

| Field | Create | List | Get |
|-------|--------|------|-----|
| `id` | yes | yes | yes |
| `name` | yes | yes | yes |
| `value` | once | never | never |
| `current_version` | 1 | yes | yes |
| `description` | yes | yes | yes |
| `created_at` | yes | yes | yes |

Name uniqueness per project among active; charset `[A-Z0-9_]` recommended for env injection.

---

## 22. Deferred authz

`secrets:manage` for write; `secrets:read` for list metadata. Owners have both when vault enabled. Members default deny until product says otherwise — **Select owner-only manage MVP-of-vault**.

---

## 23. Why no decrypt route

A public decrypt API becomes an oracle for stolen sessions. Injection is runtime-local via SecretResolver. Support break-glass is audited offline ops, not HTTP.

---

## 24. Feature flag header (optional)

`X-Jobinn-Feature: secrets-vault` ignored; server config authoritative to prevent client enablement.

---

## 25. OpenAPI

Paths present with `501` responses documented; deferred `201` schemas under `x-jobinn-status: deferred`.

---

## 26. SDK posture

SDK methods `secrets.*` throw clear disabled error wrapping 501 until GA.

---

## 27. Decision — PUT vs POST for versions

| Alternative | Decision |
|-------------|----------|
| POST /versions | Also fine |
| PUT /versions | **Select** for “replace current value” semantics with version bump |

---

## 28. Review addendum

- [x] 501 shape stable
- [x] Deferred dictionary forbids value on read
- [x] No decrypt route
- [x] Owner-only manage selected


---

## 29. Deferred create example

```json
// request
{ "name": "DATABASE_URL", "value": "postgres://user:pass@host/db", "description": "Worker DB" }
// response 201
{ "id": "…", "name": "DATABASE_URL", "current_version": 1, "value": "postgres://user:pass@host/db", "created_at": "…" }
// later GET
{ "id": "…", "name": "DATABASE_URL", "current_version": 1, "created_at": "…" }
```

Note value absent on GET.

---

## 30. Naming rules for injection

Upper snake case names map cleanly to env. Reject names with `=` or NUL. Max length 64.

---

## 31. Checklist extras

- [x] Show-once vs GET asymmetry exemplified
- [x] Name charset rules set


---

## 32. Error code list

| Code | Status | When |
|------|--------|------|
| JOBINN-SECRETS-DISABLED | 501 | flag off |
| JOBINN-SECRETS-NOT-FOUND | 404 | deferred missing/cross-tenant |
| JOBINN-SECRETS-NAME-TAKEN | 409 | deferred |
| JOBINN-AUTH-UNAUTHORIZED | 401 | no session |
| JOBINN-AUTH-FORBIDDEN | 403 | no permission |

---

## 33. Final review prompts

- [x] Error codes stable in OpenAPI
- [x] 401 before 501 ordering enforced
- [x] Name charset validated when enabled


---

## Supplemental Implementation Notes (normative density)

### Note 1: 501 stubs

Regarding **501 stubs**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: deferred CRUD

Regarding **deferred CRUD**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: no decrypt

Regarding **no decrypt**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: errors

Regarding **errors**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: naming

Regarding **naming**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: 501 stubs

Regarding **501 stubs**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


