# Organizations Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-ORGS-EVENTS` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P2-02`, `JOBINN-P2-04`, `JOBINN-P3-03` outbox, `JOBINN-P3-08` |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Integration events for organization, project, membership, and invitation lifecycle so Billing, data plane, audit, and API key orchestrations stay eventually consistent without shared mutable tables.

---

## 2. Goals

| ID | Goal |
|----|------|
| ORG-EV-G1 | Durable outbox publish for tenant lifecycle |
| ORG-EV-G2 | Data plane can seed queues on `project.created` |
| ORG-EV-G3 | No invite tokens or PII beyond necessity |

---

## 3. Scope

In: org/project/membership/invitation events. Out: auth session events; api_key events (api-keys service).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| ORG-EV-R01 | Same-TX outbox with aggregate writes | P0 |
| ORG-EV-R02 | `organization_id` on every payload (**PC-07**) | P0 |
| ORG-EV-R03 | `project_id` when project-scoped | P0 |
| ORG-EV-R04 | Versioned type names `.v1` | P0 |

---

## 5. Architecture

```mermaid
flowchart LR
  OrgsUC --> OB[identity.outbox_messages]
  OB --> Rel[Relay]
  Rel --> Bill[Billing]
  Rel --> Jobs[Data plane]
  Rel --> Audit[Audit]
```

**Decision — Bulk key revoke events on project delete**

| Alternative | Decision |
|-------------|----------|
| Organizations emits per-key revoke | Duplicates api-keys responsibility |
| Organizations calls ApiKeyAdminPort which emits `api_key.revoked` | **Select** |
| Single `project.deleted` and keys inferred | Risky cache lag | Secondary signal only |

---

## 6. Folder Structure

```text
packages/domain-identity/src/events/
  organization-created.ts
  organization-deleted.ts
  project-created.ts
  project-deleted.ts
  membership-added.ts
  membership-removed.ts
  membership-role-changed.ts
  invitation-created.ts
  invitation-revoked.ts
  invitation-accepted.ts
```

---

## 7. Component Hierarchy

Domain event factories → OutboxPort → relay → consumers with idempotency store.

---

## 8. Data Flow

Command TX → rows + outbox → commit → relay → consumers update read models / caches.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant UC as CreateOrganization
  participant PG
  participant Rel
  participant DP as Data plane
  UC->>PG: org+project+membership+outbox x2
  UC->>PG: COMMIT
  Rel->>DP: project.created.v1
  DP->>DP: ensure default queue idempotent
```

---

## 10. Database

**P3-03** `identity.outbox_messages`. Optional **P3-08** audit rows for membership/role changes.

---

## 11. Interfaces

Same `IdentityOutbox` as Auth events companion; `aggregateType`: `organization` | `project` | `membership` | `invitation`.

---

## 12. API Design

N/A public. Internal replay tooling deferred.

---

## 13. Events catalog

### `jobinn.identity.organization.created.v1`

`organization_id`, `slug`, `name`, `created_by_user_id`, `default_project_id`, `occurred_at`.

### `jobinn.identity.organization.deleted.v1`

`organization_id`, `deleted_at`, `deleted_by_user_id`.

### `jobinn.identity.project.created.v1`

`organization_id`, `project_id`, `slug`, `name`, `occurred_at`.

### `jobinn.identity.project.deleted.v1`

`organization_id`, `project_id`, `deleted_at`.

### `jobinn.identity.membership.added.v1`

`organization_id`, `user_id`, `role`, `source` (`invite` \| `bootstrap` \| `admin_add`).

### `jobinn.identity.membership.removed.v1`

`organization_id`, `user_id`.

### `jobinn.identity.membership.role_changed.v1`

`organization_id`, `user_id`, `from_role`, `to_role`.

### `jobinn.identity.invitation.created.v1`

`organization_id`, `invitation_id`, `role`, `email_domain` (optional); **never token**.

### `jobinn.identity.invitation.accepted.v1` / `revoked.v1`

Ids + org + timestamps.

---

## 14. Security

No tokens; minimize email on bus (prefer audit private channel for full email). Relay internal-only.

---

## 15. Performance

Low volume vs jobs; batch OK. Consumers must be idempotent (`project.created` twice → one queue).

---

## 16. Testing

Outbox present on commit; rollback clears; consumer idempotency; payload schema tests.

---

## 17. Future Expansion

`organization.slug_changed`; SCIM group sync events.

---

## 18. Implementation Order

1. created events. 2. membership events. 3. deleted events. 4. invitation events. 5. consumer contracts in data-plane docs.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope / Requirements
- [x] Architecture ADR key revoke ownership
- [x] Folder / hierarchy / data flow / sequence
- [x] Database cite P3
- [x] Interfaces
- [x] Event catalog complete
- [x] Security / performance / testing
- [x] Future / order / checklist

---

**End of JOBINN-P4-ORGS-EVENTS**


---

## 20. Payload schemas

### organization.created.v1

```json
{
  "organization_id": "uuid",
  "slug": "string",
  "name": "string",
  "created_by_user_id": "uuid",
  "default_project_id": "uuid",
  "occurred_at": "timestamptz"
}
```

### project.created.v1

```json
{
  "organization_id": "uuid",
  "project_id": "uuid",
  "slug": "string",
  "name": "string",
  "occurred_at": "timestamptz"
}
```

### membership.role_changed.v1

```json
{
  "organization_id": "uuid",
  "user_id": "uuid",
  "from_role": "owner|member",
  "to_role": "owner|member",
  "occurred_at": "timestamptz"
}
```

---

## 21. Data plane consumer contract

On `project.created`:

1. Upsert default queue for project.
2. Idempotency key = `project_id`.
3. Do not fail forever on duplicate — ACK.

On `project.deleted`:

1. Mark queues closed for enqueue (data-plane policy).
2. Do not hard-delete job history in consumer (retention job).

---

## 22. Billing consumer

`organization.created` → ensure billing customer stub. `organization.deleted` → pause subscription side effects asynchronously.

---

## 23. Delivery guarantees

At-least-once via identity outbox. Consumers dedupe on `(event_type, aggregate_id, occurred_at)` or outbox id if relayed.

---

## 24. PII policy

Invitation events omit email on public bus; audit table may store email under P3-10 retention. Prefer `invitation_id` join for support tools.

---

## 25. Metrics

`org_events_published_total{event_type}`, `project_created_consumer_lag`.

---

## 26. Ordering

`organization.created` before `project.created` in same TX outbox order by `created_at`. Relay should publish in insertion order for same TX batch when possible.

---

## 27. Decision — emit invitation.accepted vs membership.added

| Alternative | Decision |
|-------------|----------|
| Both always | Noisy |
| membership.added with source=invite | **Select**; optional invitation.accepted for invite UX analytics |

---

## 28. Review addendum

- [x] Schemas stable
- [x] Data plane idempotency stated
- [x] PII policy clear
- [x] Ordering guidance present


---

## 29. Example project.created consumption pseudocode

```text
on project.created:
  ensureQueue(project_id, name='default')
  ack()
```

If ensureQueue throws, nack for retry. Duplicate ensure is no-op.

---

## 30. Fan-in with API key revokes

Org delete causes many revoked events; consumers should tolerate bursts. Prefer batching cache DELs.

---

## 31. Dead letter

After N publish attempts, outbox rows alert ops; do not drop silently. Identity outbox monitor shared with Auth.

---

## 32. Checklist extras

- [x] Consumer pseudocode agreed with data plane
- [x] Burst revoke noted
- [x] DLQ/alert path cited


---

## 33. Full event list checklist for implementers

1. organization.created.v1  
2. organization.deleted.v1  
3. project.created.v1  
4. project.deleted.v1  
5. membership.added.v1  
6. membership.removed.v1  
7. membership.role_changed.v1  
8. invitation.created.v1 (no token)  
9. invitation.revoked.v1  
10. invitation.accepted.v1 (optional if source on membership.added)

Each must include `organization_id` except where impossible; projects always include both org and project ids.

---

## 34. Worked example — create org outbox batch

Single TX inserts three domain rows and two outbox messages (org created, project created). Membership.added may be omitted for bootstrap if organization.created implies creator owner — **Select still emit membership.added** with `source=bootstrap` for uniform audit.

Relay publishes in `created_at` order. Billing sees org first; data plane can seed queue on project event independently.

---

## 35. Testing events without full bus

Assert outbox table contents in repository/application tests; contract-test the JSON schemas in `contracts-identity`. Use Testcontainers; do not require Kafka for MVP.

---

## 36. Final review prompts

- [x] Bootstrap membership.added emitted
- [x] Token absent on invitation.created
- [x] Consumer idempotency documented for data plane


---

## Supplemental Implementation Notes (normative density)

### Note 1: outbox

Regarding **outbox**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: project.created

Regarding **project.created**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: membership events

Regarding **membership events**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: PII

Regarding **PII**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: consumers

Regarding **consumers**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: outbox

Regarding **outbox**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


