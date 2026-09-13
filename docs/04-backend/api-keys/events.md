# API Keys Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-KEYS-EVENTS` |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBORC-P2-02`, `JOBORC-P2-04`, `JOBORC-P3-03`, `JOBORC-P3-08` |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Events for API key lifecycle enabling auth cache invalidation, audit, and analytics without exposing secrets.

---

## 2. Goals

| ID | Goal |
|----|------|
| KEY-EV-G1 | Revoke event drives multi-node cache bust |
| KEY-EV-G2 | Created event never contains plaintext |
| KEY-EV-G3 | Tenant fields always present (**PC-07**) |

---

## 3. Scope

In: created/revoked/(optional) rotated. Out: session events; project deleted (orgs orchestrates revokeAll which emits many revoked).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| KEY-EV-R01 | Outbox same TX as revoke/create | P0 |
| KEY-EV-R02 | Payload includes `organization_id`, `project_id`, `api_key_id` | P0 |
| KEY-EV-R03 | Include `key_prefix` for cache addressing — not secret | P0 |
| KEY-EV-R04 | No `key`, `key_hash`, Authorization material | P0 |

---

## 5. Architecture

```mermaid
flowchart LR
  RevokeUC --> OB[identity.outbox]
  OB --> Rel
  Rel --> CacheBust[Auth cache consumers]
  Rel --> Audit
```

**Decision — Cache bust payload**

| Alternative | Decision |
|-------------|----------|
| Bust by key_hash only | Hash not on bus ideally |
| Bust by `api_key_id` + `key_prefix` | **Select**; cache keys include both |

---

## 6. Folder Structure

```text
packages/domain-identity/src/events/
  api-key-created.ts
  api-key-revoked.ts
packages/contracts-identity/src/events/api-key.ts
```

---

## 7. Component Hierarchy

Domain builders → OutboxPort → relay → Redis DEL subscribers / audit writers.

---

## 8. Data Flow

Revoke TX → outbox → publish → consumers idempotent.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant UC as RevokeApiKey
  participant PG
  participant Rel
  participant Cache
  UC->>PG: revoke+outbox
  Rel->>Cache: DEL principal:prefix:*
```

---

## 10. Database

**P3-03** outbox; optional **P3-08** `api_key.created` / `api_key.revoked` audit actions.

---

## 11. Interfaces

`IdentityOutbox.append` with `aggregateType: 'api_key'`.

---

## 12. API Design

N/A.

---

## 13. Events catalog

### `joborc.identity.api_key.created.v1`

| Field | Notes |
|-------|-------|
| `organization_id` | |
| `project_id` | |
| `api_key_id` | |
| `key_prefix` | public |
| `scopes` | copy |
| `created_by_user_id` | |
| `occurred_at` | |

### `joborc.identity.api_key.revoked.v1`

| Field | Notes |
|-------|-------|
| `organization_id` | |
| `project_id` | |
| `api_key_id` | |
| `key_prefix` | |
| `reason` | `user` \| `rotate` \| `project_deleted` \| `org_deleted` \| `expiry_job` |
| `revoked_at` | |

### `joborc.identity.api_key.rotated.v1` (optional)

`old_api_key_id`, `new_api_key_id`, org, project — or rely on created+revoked pair (**Select pair for MVP**; skip composite).

---

## 14. Security

Never secrets; internal relay; audit RBAC for reads.

---

## 15. Performance

Revoke rare; ensure bust path &lt; revoke SLO window.

---

## 16. Testing

Outbox on revoke; payload schema; double-delivery cache DEL safe; no plaintext keys in JSON fixtures.

---

## 17. Future Expansion

`api_key.expiring_soon` notification event.

---

## 18. Implementation Order

1. revoked. 2. created. 3. cache consumer. 4. audit sink.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture ADR
- [x] Folder / hierarchy / data flow / sequence
- [x] Database / interfaces / catalog
- [x] Security / performance / testing
- [x] Future / order / checklist

---

**End of JOBORC-P4-KEYS-EVENTS**


---

## 20. Payload schemas

### api_key.created.v1

```json
{
  "organization_id": "uuid",
  "project_id": "uuid",
  "api_key_id": "uuid",
  "key_prefix": "string",
  "scopes": ["jobs:enqueue"],
  "created_by_user_id": "uuid",
  "occurred_at": "timestamptz"
}
```

### api_key.revoked.v1

```json
{
  "organization_id": "uuid",
  "project_id": "uuid",
  "api_key_id": "uuid",
  "key_prefix": "string",
  "reason": "user|rotate|project_deleted|org_deleted|expiry_job",
  "revoked_at": "timestamptz"
}
```

---

## 21. Cache consumer algorithm

```text
on revoked:
  DEL apikey:prefix:{key_prefix}
  DEL apikey:id:{api_key_id}
  PUBLISH optional local bus for in-process caches
```

Nodes without pub/sub rely on TTL — keep TTL short.

---

## 22. Audit mapping

P3-08 actions `api_key.created` / `api_key.revoked` with actor user id; resource_type `api_key`.

---

## 23. Analytics

Funnel `api_key_created` per success metrics doc — prefix only.

---

## 24. Ordering

Rotate emits created then revoked (or reverse). Consumers treat independently. Prefer created first so dashboards show new key before old disappears.

---

## 25. Metrics

`api_key_revoked_total{reason}`, `auth_cache_bust_total`.

---

## 26. Failure

If cache bust fails, TTL saves eventual consistency; page on bust failure rate.

---

## 27. Decision — include scopes on revoked

| Alternative | Decision |
|-------------|----------|
| Omit | Smaller |
| Include copy for audit convenience | **Select** optional; created has scopes; revoked may omit |

---

## 28. Review addendum

- [x] Schemas have org/project
- [x] Cache algorithm documented
- [x] TTL fallback acknowledged
- [x] No plaintext fields


---

## 29. Burst revoke scenario

Project with 50 keys deleted → 50 revoked events. Cache consumer should pipeline Redis DEL. Metrics should not page per key if possible — use summary.

---

## 30. Schema deny properties

CI jq test: `.payload | keys | any(. == "key" or . == "plaintext" or . == "key_hash") | not`.

---

## 31. Checklist extras

- [x] Burst noted
- [x] CI deny properties defined


---

## 32. Headers on outbox messages

Recommended headers: `producer=api-keys`, `schema_version=1`, `correlation_id` from request when user-initiated; `system` for project_deleted bulk.

---

## 33. Idempotent consumer example

```text
bust(prefix):
  redis.del("apikey:prefix:"+prefix)
  redis.del("apikey:id:"+api_key_id)
```

Calling twice is safe. Do not require distributed locks.

---

## 34. Relationship to audit schema

When dual-writing audit, use actor_type `user` and action `api_key.revoked`. Event bus remains separate for cache.

---

## 35. Final review prompts

- [x] Headers documented
- [x] Consumer idempotent
- [x] Audit dual-write optional path clear


---

## Supplemental Implementation Notes (normative density)

### Note 1: revoked event

Regarding **revoked event**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: cache consumer

Regarding **cache consumer**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: audit

Regarding **audit**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: payload schema

Regarding **payload schema**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: burst revoke

Regarding **burst revoke**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: revoked event

Regarding **revoked event**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 7: cache consumer

Regarding **cache consumer**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Operational runbooks should describe revoke, rotation, and incident response steps without embedding live secrets into tickets, screenshots, or chat logs. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 8: audit

Regarding **audit**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Dashboard and SDK clients consume only public /v1 contracts; zero business logic belongs in controllers; use-cases own orchestration, domain invariants, and outbox appends in the same transaction as aggregate writes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 9: payload schema

Regarding **payload schema**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Feature flags gate deferred capabilities so stubs can ship safely; default deny keeps production surface small while preserving stable URL paths for future enablement without SDK churn. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


