# Auth Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-AUTH-EVENTS` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P2-04` communication, `JOBINN-P3-03` outbox, `JOBINN-P3-08` audit |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Defines integration and domain events emitted by Auth so Billing, Audit, analytics, and cache invalidators consume a stable contract without reading `identity.users` from foreign transactions.

---

## 2. Goals

| ID | Goal |
|----|------|
| AUTH-EV-G1 | Outbox-backed durable publish for security-relevant auth actions |
| AUTH-EV-G2 | Zero secrets in payloads |
| AUTH-EV-G3 | Idempotent consumer keys (`event_id` / aggregate+version) |

---

## 3. Scope

In: user registration, session lifecycle, password change. Out: org/project/key events (other services).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-EV-R01 | Commit outbox in same TX as aggregate mutation | P0 |
| AUTH-EV-R02 | Payloads exclude passwords, session secrets, magic tokens | P0 |
| AUTH-EV-R03 | Version suffix `.v1` on event types | P0 |
| AUTH-EV-R04 | Include `organization_id` only when known (signup bootstrap) | P0 | PC-07 |

---

## 5. Architecture

```mermaid
flowchart LR
  UC[Auth use-case] --> TX[Postgres TX]
  TX --> Row[users/sessions]
  TX --> OB[identity.outbox_messages]
  OB --> Rel[Outbox relay]
  Rel --> Bus[Bus / HTTP fanout]
  Bus --> Audit
  Bus --> Billing
  Bus --> Cache
```

**Decision — Auth events via identity outbox (not jobs outbox)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Jobs schema outbox | One table | Cross-plane pollution | Reject |
| Identity outbox | Plane purity | Two relays or shared poller with schema filter | **Select** |
| Sync HTTP to Billing on signup | Simple | Coupled failure | Reject |

---

## 6. Folder Structure

```text
packages/domain-identity/src/events/
  user-registered.ts
  session-created.ts
  session-revoked.ts
  user-password-changed.ts
packages/contracts-identity/src/events/
  schemas.ts
```

---

## 7. Component Hierarchy

Domain event builders → application OutboxPort → `identity.outbox_messages` → relay → consumers.

---

## 8. Data Flow

Mutation → append outbox row (`event_type`, `payload`, `headers`, `occurred_at`) → commit → relay sets `published_at`.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant UC as SignupUser
  participant PG as Postgres
  participant Rel as Relay
  participant Bill as Billing ACL

  UC->>PG: INSERT user + session + outbox user.registered
  UC->>PG: COMMIT
  Rel->>PG: SELECT unpublished
  Rel->>Bill: jobinn.identity.user.registered.v1
  Bill->>Bill: ensure customer idempotent
  Rel->>PG: mark published
```

---

## 10. Database

Cite **P3-03** `identity.outbox_messages`. Optional dual-write to `audit.audit_logs` (P3-08) in same TX for `session.revoked` / `password_changed`.

---

## 11. Interfaces

```ts
interface IdentityOutbox {
  append(msg: {
    organizationId?: string;
    projectId?: string;
    aggregateType: 'user' | 'session';
    aggregateId: string;
    eventType: string;
    payload: Record<string, unknown>;
    headers?: Record<string, string>;
    occurredAt: Date;
  }): Promise<void>;
}
```

---

## 12. API Design

N/A for public HTTP. Internal relay may expose admin replay — out of Auth MVP.

---

## 13. Events (catalog)

### 13.1 `jobinn.identity.user.registered.v1`

| Field | Type | Notes |
|-------|------|-------|
| `user_id` | uuid | |
| `email_domain` | string | optional analytics; prefer not full email in bus if avoidable — **Decision:** include full email only on private audit channel; bus gets `email_hash` or omit |
| `organization_id` | uuid \| null | set when bootstrap org created |
| `project_id` | uuid \| null | default project |
| `registered_at` | timestamptz | |

**Decision — PII on bus**

| Alternative | Decision |
|-------------|----------|
| Full email on all consumers | Reject for general bus |
| `user_id` only + Audit private | **Select** for integration bus; Audit TX may store email under retention policy |

### 13.2 `jobinn.identity.session.created.v1`

`session_id`, `user_id`, `expires_at`, `ip_inet` (optional), `user_agent` (optional truncated). No token.

### 13.3 `jobinn.identity.session.revoked.v1`

`session_id`, `user_id`, `reason` (`logout` \| `user_revoke` \| `password_change` \| `admin` \| `expiry_job`).

Consumers: Redis principal cache delete by `session_id` mapping.

### 13.4 `jobinn.identity.user.password_changed.v1`

`user_id`, `changed_at`. May trigger revoke-all policy in same command TX before event.

### 13.5 Non-events (explicit)

| Action | Why not event |
|--------|----------------|
| Failed login | High volume; metrics counter + optional audit sample |
| Magic link requested | Metric; avoid email spam signals on bus |

---

## 14. Security

- No secrets in payloads or headers.
- Relay auth mutual TLS / internal network only.
- Consumers must not echo events to public webhooks without redaction policy.

---

## 15. Performance

Batch poll outbox; backoff on `publish_attempts`. Auth event volume low vs jobs — shared poller OK.

---

## 16. Testing

- Outbox row present after signup commit; absent on rollback.
- Payload schema contract tests.
- Consumer idempotency double-delivery.

---

## 17. Future Expansion

Risk signals (`login.anomalous`); step-up completed events; SSO assertion events (Phase 11).

---

## 18. Implementation Order

1. Schema contracts. 2. Append on signup/login/revoke. 3. Relay wiring. 4. Cache consumer for revoke. 5. Billing ensure on register.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope
- [x] Requirements outbox+PII
- [x] Architecture ADR identity outbox
- [x] Folder structure
- [x] Component hierarchy
- [x] Data flow
- [x] Sequence diagram
- [x] Database cite P3-03
- [x] Interfaces
- [x] API N/A noted
- [x] Event catalog complete
- [x] Security
- [x] Performance
- [x] Testing
- [x] Future expansion
- [x] Implementation order
- [x] Checklist ready for sign-off

---

**End of JOBINN-P4-AUTH-EVENTS**


---

## 20. Payload JSON Schema sketches

### user.registered.v1

```json
{
  "user_id": "uuid",
  "organization_id": "uuid|null",
  "project_id": "uuid|null",
  "registered_at": "timestamptz"
}
```

### session.revoked.v1

```json
{
  "session_id": "uuid",
  "user_id": "uuid",
  "reason": "logout|user_revoke|password_change|admin|expiry_job",
  "revoked_at": "timestamptz"
}
```

Headers may include `correlation_id`, `producer=identity-auth`, `schema_version=1`.

---

## 21. Consumer contracts

| Consumer | Event | Behavior |
|----------|-------|----------|
| Billing ACL | user.registered | ensure Stripe customer idempotent when org present |
| Auth cache | session.revoked | delete principal cache entries |
| Audit | all | append audit row if not dual-written |
| Analytics | user.registered | funnel metrics; no email |

Consumers must ignore unknown fields (forward compatibility).

---

## 22. Ordering and delivery

Outbox relay provides at-least-once, roughly ordered per aggregate id but not globally. Consumers cannot assume login event arrives before signup for the same user across partitions — use idempotent upserts.

---

## 23. Retention

Outbox published rows retained per P3-10 / P3-11 policies. Event bus logs redacted. Do not store magic-link tokens in any event store.

---

## 24. Metrics

`identity_outbox_publish_lag_seconds`, `identity_auth_events_published_total{event_type}`.

---

## 25. Failure handling

If Billing consumer down, outbox retries with backoff; signup still succeeded. Do not synchronously call Billing from Auth use-case.

---

## 26. Decision — dual-write audit vs event-only audit

| Alternative | Decision |
|-------------|----------|
| Audit only via events | Lag / loss risk if consumer bug |
| Audit row in same TX + events | **Select** for password_changed and session.revoked |

---

## 27. Versioning policy

Breaking payload changes require `.v2` and dual-publish window. Additive fields allowed in `.v1`.

---

## 28. Review addendum

- [x] Schemas exclude secrets
- [x] Consumers listed
- [x] At-least-once acknowledged
- [x] Audit dual-write decision accepted


---

## 29. Example outbox row

```json
{
  "aggregate_type": "session",
  "aggregate_id": "…",
  "event_type": "jobinn.identity.session.revoked.v1",
  "payload": { "session_id": "…", "user_id": "…", "reason": "logout", "revoked_at": "…" },
  "organization_id": null,
  "project_id": null
}
```

Session events may omit organization_id because sessions are user-scoped — consumers must not invent tenants.

---

## 30. Replay tooling

Support engineers may republish from outbox by id after fixing consumer bugs. Replay must remain idempotent. Never re-email magic links via event replay.

---

## 31. Schema evolution example

Adding `session.user_agent_hash` is additive `.v1` compatible. Renaming `reason` enums requires `.v2` dual publish.

---

## 32. Security monitoring consumers

Future fraud service subscribes to session.created bursts per user; Auth still does not emit failed logins as events (metrics only) to control volume.

---

## 33. Cross-service diagram narrative

Signup may emit user.registered and organization.created (from org command) in one TX. Billing should wait for org id presence before creating customer; if only user.registered without org, no-op.

---

## 34. Checklist extras

- [x] Null org on session events accepted
- [x] Replay policy written
- [x] Failed login non-event confirmed


---

## 35. End-to-end narrative — password change

User submits password change → use-case verifies current password → updates hash → appends `user.password_changed.v1` → optionally revokes other sessions each emitting `session.revoked.v1` with reason `password_change` → audit rows dual-written. Cache consumers drop all principal entries for those session ids. Dashboard forces re-login only if current session revoked.

This narrative validates multi-event TX ordering expectations for consumers that correlate security incidents.

---

## 36. Non-goals restated for event authors

Do not invent `user.email_changed` until email change command exists. Do not put geo-IP enrichment on the bus without privacy review. Do not use events as RPC for synchronous Billing create.

---

## 37. Final review prompts

- [x] Are session events correctly org-less?
- [x] Is failed login correctly metrics-only?
- [x] Can Billing ignore user.registered without organization_id?
