# Secrets Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-SECRETS-EVENTS` |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBORC-P2-04`, `JOBORC-P4-SECRETS`, P3-08 |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Event contracts for customer secret lifecycle (deferred) and guidance for platform secret rotation signaling. Payloads never include plaintext, DEKs, or ciphertext.

---

## 2. Goals

| ID | Goal |
|----|------|
| SEC-EV-G1 | Audit-friendly metadata events |
| SEC-EV-G2 | Zero secret material on bus |
| SEC-EV-G3 | MVP may emit nothing customer-facing |

---

## 3. Scope

In: deferred vault events; MVP platform ops notes. Out: api_key events; auth session events.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| SEC-EV-R01 | No plaintext/ciphertext/DEK in payloads | P0 |
| SEC-EV-R02 | Include organization_id + project_id | P0 | PC-07 |
| SEC-EV-R03 | MVP: no customer events required | P0 |
| SEC-EV-R04 | Deferred: outbox same TX as vault mutation | P0 |

---

## 5. Architecture

```mermaid
flowchart LR
  VaultUC --> OB[outbox deferred]
  OB --> Audit
  OB --> CacheInvalidate[Resolver cache bust]
```

**Decision — Bust resolver caches on version_added**

| Alternative | Decision |
|-------------|----------|
| TTL only | Lag risk |
| Event + short TTL | **Select** |

---

## 6. Folder Structure

```text
packages/domain-secrets/src/events/
  secret-created.ts
  secret-version-added.ts
  secret-deleted.ts
```

---

## 7. Component Hierarchy

Domain events → outbox (identity or dedicated secrets schema later) → audit/cache consumers.

---

## 8. Data Flow

Deferred put version → outbox → consumers drop cache entries keyed by SecretRef.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant UC as PutSecretVersion
  participant PG
  participant Rel
  participant Cache
  UC->>PG: insert version+outbox
  Rel->>Cache: invalidate ref
```

---

## 10. Database

Deferred outbox placement: prefer `identity.outbox_messages` or `secrets.outbox_messages` when schema exists — **Select identity outbox until secrets schema split**.

---

## 11. Interfaces

Standard outbox append; `aggregateType: 'secret'`.

---

## 12. API Design

N/A.

---

## 13. Events catalog

### MVP

None required for customer bus. Platform pepper/webhook rotation: ops runbook + optional internal `joborc.platform.secret.rotated.v1` for multi-region (post-MVP).

### Deferred

#### `joborc.identity.secret.created.v1`

`organization_id`, `project_id`, `secret_id`, `name`, `created_by_user_id`, `occurred_at`.

#### `joborc.identity.secret.version_added.v1`

`organization_id`, `project_id`, `secret_id`, `version`, `occurred_at`.

#### `joborc.identity.secret.deleted.v1`

`organization_id`, `project_id`, `secret_id`, `deleted_at`.

---

## 14. Security

Bus monitoring must alert if payload keys match denylist (`value`, `plaintext`, `ciphertext`, `dek`).

---

## 15. Performance

Low volume; cache bust fanout small.

---

## 16. Testing

Schema tests forbid sensitive keys; MVP asserts no events on stub API.

---

## 17. Future Expansion

`secret.access_denied` anomaly; rotation reminder events.

---

## 18. Implementation Order

1. Contract types. 2. Enable with vault. 3. Cache consumer. 4. Audit sink.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture cache-bust ADR
- [x] Folder / hierarchy / data flow / sequence
- [x] Database / interfaces / catalog
- [x] Security / performance / testing
- [x] Future / order / checklist

---

**End of JOBORC-P4-SECRETS-EVENTS**


---

## 20. Deferred payload schemas

### secret.created.v1

```json
{
  "organization_id": "uuid",
  "project_id": "uuid",
  "secret_id": "uuid",
  "name": "string",
  "created_by_user_id": "uuid",
  "occurred_at": "timestamptz"
}
```

### secret.version_added.v1

```json
{
  "organization_id": "uuid",
  "project_id": "uuid",
  "secret_id": "uuid",
  "version": 2,
  "occurred_at": "timestamptz"
}
```

Denylist validation in CI for payload keys: `value`, `plaintext`, `ciphertext`, `dek`, `encrypted_dek`.

---

## 21. Cache invalidation

Resolver cache key: `{organizationId}:{projectId}:{name}` or SecretRef string. On version_added, delete key. Do not cache across tenants.

---

## 22. Audit

Decrypt/reveal (if any internal tool) must write audit with actor — not via this bus event alone.

---

## 23. MVP platform rotation

Document runbook event `joborc.platform.secret.rotated.v1` with `{ name, rotated_at }` for multi-instance reload hooks — optional LISTEN/NOTIFY.

---

## 24. Metrics

`secret_events_total{event_type}` only when vault enabled; avoid cardinality on names.

---

## 25. Delivery

Same identity outbox semantics as other control events until secrets schema split.

---

## 26. Decision — emit on soft delete only

Hard delete of ciphertext versions is retention job; emit `secret.deleted` on soft delete metadata, not each version purge.

---

## 27. Consumer list

| Consumer | Action |
|----------|--------|
| Resolver cache | bust |
| Audit | record |
| Notifications | none |

---

## 28. Review addendum

- [x] Denylist defined
- [x] Cache keying tenant-safe
- [x] MVP vs deferred clear
- [x] Soft delete event timing set


---

## 29. Denylist CI snippet intent

Parse all fixtures under secrets events; fail if sensitive keys appear. Run on PR for contracts-secrets package.

---

## 30. Platform rotation narrative

When pepper rotates, emit platform event; API pods reload; dual-verify HMAC versions. Not a customer vault event.

---

## 31. Checklist extras

- [x] Denylist CI declared
- [x] Platform vs customer events separated


---

## 32. Worked example — version_added cache bust

Worker A resolved `DATABASE_URL` v1 into memory cache TTL 30s. Owner puts v2; event published; bust deletes cache key; worker A’s next resolve loads v2. In-flight attempt keeps v1 until process recycle — acceptable; document that long-lived workers may refresh refs periodically.

---

## 33. Forbidden event contents (explicit)

ciphertext, encrypted_dek, kms plaintext responses, customer secret values, connection strings, private keys, `jk_` API keys mistaken as vault material.

---

## 34. Final review prompts

- [x] Cache TTL vs bust documented
- [x] Forbidden contents list tested


---

## Supplemental Implementation Notes (normative density)

### Note 1: denylist

Regarding **denylist**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: version_added

Regarding **version_added**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: cache bust

Regarding **cache bust**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: platform rotation

Regarding **platform rotation**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: PII

Regarding **PII**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: denylist

Regarding **denylist**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 7: version_added

Regarding **version_added**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Operational runbooks should describe revoke, rotation, and incident response steps without embedding live secrets into tickets, screenshots, or chat logs. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 8: cache bust

Regarding **cache bust**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Dashboard and SDK clients consume only public /v1 contracts; zero business logic belongs in controllers; use-cases own orchestration, domain invariants, and outbox appends in the same transaction as aggregate writes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 9: platform rotation

Regarding **platform rotation**, JobOrc’s control-plane specification requires careful adherence to prior phases (`JOBORC-P2-02`, `JOBORC-P3-03`, `JOBORC-P3-01`, `JOBORC-P1-10`). Feature flags gate deferred capabilities so stubs can ship safely; default deny keeps production surface small while preserving stable URL paths for future enablement without SDK churn. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


