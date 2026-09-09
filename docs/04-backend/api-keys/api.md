# API Keys API

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-KEYS-API` |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P1-09`, `JOBINN-P3-03`, `JOBINN-P4-KEYS` |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

HTTP contract for API key create/list/get/revoke/rotate. Session-authenticated mutations; plaintext only on create/rotate responses.

---

## 2. Goals

| ID | Goal |
|----|------|
| KEY-API-G1 | Stripe-like DX |
| KEY-API-G2 | Metadata-safe list/get |
| KEY-API-G3 | OpenAPI scope enums |

---

## 3. Scope

In: `/v1/projects/{project_id}/api-keys*`. Out: Bearer verify middleware (internal), Auth sessions.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| KEY-API-R01 | Never return `key_hash` or plaintext on GET/LIST | P0 |
| KEY-API-R02 | Create returns `key` plaintext field once | P0 |
| KEY-API-R03 | Cursor pagination on list | P0 |
| KEY-API-R04 | `keys:manage` on mutating routes | P0 |
| KEY-API-R05 | Cross-tenant project → 404 | P0 | PC-07 |

---

## 5. Architecture

Controller → Authorize(`keys:manage` \| read) → use-case → DTO. Env `live`/`test` from project config or request field defaulting to `live` in prod.

**Decision — Response field name**

| Alternative | Decision |
|-------------|----------|
| `secret` | OK |
| `key` / `plaintext` | **Select `key`** for Stripe familiarity + `key_prefix` separate |

---

## 6. Folder Structure

```text
apps/api/src/control/api-keys/
  api-keys.controller.ts
  dto/create-api-key.dto.ts
  openapi/api-keys.paths.yaml
```

---

## 7. Component Hierarchy

HTTP → Create/Revoke/Rotate/List/Get commands → ApiKeyRepository.

---

## 8. Data Flow

Validate scopes allowlist → resolve project org → create → map response (strip hash).

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant D as Dashboard
  participant API
  D->>API: POST api-keys {name, scopes}
  API-->>D: 201 {id, key, key_prefix, ...}
  D->>API: GET api-keys
  API-->>D: 200 {data:[{id,key_prefix,...}]} 
```

---

## 10. Database

Cite **P3-03** `identity.api_keys`.

---

## 11. Interfaces

Parent README §12.

---

## 12. API Design

### `POST /v1/projects/{project_id}/api-keys`

Request:

```json
{
  "name": "CI",
  "scopes": ["jobs:enqueue", "jobs:read"],
  "expires_at": null,
  "env": "live"
}
```

Response `201`:

```json
{
  "id": "…",
  "name": "CI",
  "key_prefix": "jk_live_ab12cd",
  "key": "jk_live_ab12cd…FULLSECRET…",
  "scopes": ["jobs:enqueue", "jobs:read"],
  "expires_at": null,
  "created_at": "…",
  "revoked_at": null
}
```

### `GET /v1/projects/{project_id}/api-keys`

Cursor page; fields exclude `key`. Include `last_used_at`, `created_by_user_id`.

### `GET /v1/projects/{project_id}/api-keys/{id}`

Metadata; 404 if wrong project/org.

### `DELETE /v1/projects/{project_id}/api-keys/{id}`

`204`; idempotent if already revoked (204 or 404 — **Select 204 idempotent revoke**).

### `POST /v1/projects/{project_id}/api-keys/{id}/rotate`

Request: `{ "revoke_existing": true, "name": optional }`. Response like create with new id + `rotated_from_id`.

### Errors

`422 JOBINN-KEYS-INVALID-SCOPE`, `404 JOBINN-KEYS-NOT-FOUND`, `403 JOBINN-AUTH-FORBIDDEN`, `401`.

### Idempotency

`Idempotency-Key` on create recommended for CI.

---

## 13. Events

Use-cases emit created/revoked — [`events.md`](./events.md).

---

## 14. Security

No key in query strings; HTTPS only; dashboard show-once modal; clipboard APIs OK; never localStorage persistence of `key`.

---

## 15. Performance

List lightweight; create rare vs verify.

---

## 16. Testing

Contract: create has `key`; list lacks `key`; revoke idempotent — [`tests.md`](./tests.md).

---

## 17. Future Expansion

Bulk revoke; key reveal disabled forever; expiry patch forbidden (rotate instead).

---

## 18. Implementation Order

1. Create/list. 2. Get/delete. 3. Rotate. 4. OpenAPI CI.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture field-name ADR
- [x] Folder / hierarchy / data flow / sequence
- [x] Database / interfaces
- [x] Full endpoints
- [x] Events / security / performance / testing
- [x] Future / order / checklist

---

**End of JOBINN-P4-KEYS-API**


---

## 20. Field dictionary

| Field | On create | On list/get |
|-------|-----------|-------------|
| `id` | yes | yes |
| `name` | yes | yes |
| `key` | **yes once** | **never** |
| `key_prefix` | yes | yes |
| `scopes` | yes | yes |
| `expires_at` | yes | yes |
| `created_at` | yes | yes |
| `last_used_at` | null | yes |
| `revoked_at` | null | yes if include_revoked |
| `created_by_user_id` | yes | yes |

Query `include_revoked=true` owner-only optional for audit UX — default false.

---

## 21. Scope enum in OpenAPI

Publish exact allowlist matching README. Reject empty array vs null: empty → 422; null → defaults.

---

## 22. Rotate request/response

Request:

```json
{ "revoke_existing": true, "name": "CI rotated" }
```

Response includes `rotated_from_id` and new `key`.

---

## 23. Error examples

Invalid scope:

```json
{
  "code": "JOBINN-KEYS-INVALID-SCOPE",
  "status": 422,
  "title": "Invalid API key scope",
  "detail": "Unknown scope workers:admin"
}
```

---

## 24. Idempotency

Create with Idempotency-Key returns same key metadata on replay **including plaintext only if original response cached in idempotency store** — security risk.

**Decision — Idempotency replay for create**

| Alternative | Decision |
|-------------|----------|
| Replay includes plaintext | Convenient; dangerous store |
| Replay returns meta only 409 to re-fetch | Awkward |
| Disallow Idempotency-Key on create | Safer |
| Store plaintext encrypted short TTL in idempotency | Complex |
| **Select: allow idempotency storing only key id; replay returns 200 meta without plaintext** | Clients must persist plaintext on first 201 |

Document clearly in API.

---

## 25. Rate limits

Key create limited per project/hour to reduce abuse. Verify path rate limited at edge per key prefix.

---

## 26. Dashboard UX contract

First 201 must display modal; closing loses secret. API cannot recover — by design.

---

## 27. CLI

`jobinn keys create` prints secret to stdout once; warn not to log CI outputs.

---

## 28. Review addendum

- [x] Show-once matrix clear
- [x] Idempotency decision accepted
- [x] Scope enum frozen
- [x] Rotate fields documented


---

## 29. Example create curl

```text
curl -X POST "$API/v1/projects/$PID/api-keys" \
  -H "Cookie: jobinn_session=…" \
  -d '{"name":"ci","scopes":["jobs:enqueue","jobs:read"]}'
```

Store `key` immediately; subsequent GET omits it.

---

## 30. List response shape

```json
{
  "data": [
    {
      "id": "…",
      "name": "ci",
      "key_prefix": "jk_live_ab12cd34ef",
      "scopes": ["jobs:enqueue", "jobs:read"],
      "last_used_at": null,
      "created_at": "…",
      "revoked_at": null
    }
  ],
  "next_cursor": null
}
```

---

## 31. Checklist extras

- [x] Curl example sanitized
- [x] List shape has no key field


---

## 32. Validation rules detailed

| Field | Rule |
|-------|------|
| name | 1–64 chars; trimmed |
| scopes | null or non-empty subset of allowlist; no duplicates |
| expires_at | null or future timestamptz |
| env | `live` \| `test` |

---

## 33. Authorization matrix

| Role bundle | list/get | create/revoke/rotate |
|-------------|----------|----------------------|
| owner | yes | yes |
| member | yes | yes (ADR-ORG-005) |
| api_key principal | no | no |

---

## 34. Final review prompts

- [x] Validation table matches zod schemas
- [x] Member manage keys still audited
- [x] include_revoked default false


---

## Supplemental Implementation Notes (normative density)

### Note 1: show-once

Regarding **show-once**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: idempotency

Regarding **idempotency**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: rotate API

Regarding **rotate API**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: errors

Regarding **errors**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: authz matrix

Regarding **authz matrix**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: show-once

Regarding **show-once**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


