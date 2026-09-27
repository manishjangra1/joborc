# Platform Deferred Capabilities — Architecture Notes

**Date:** 2026-09-27  
**Status:** MVP foundations plus 2026-09-27 audit remediation. Not a full workflow engine, alert evaluator, global logs product, or SRE console.  

This document describes the deferred Admin Panel capability expansion built on top of the completed P0 audit work. It does **not** replace [`ADMIN_PANEL_MASTER_PLAN.md`](./ADMIN_PANEL_MASTER_PLAN.md).

---

## Architecture

```text
Dashboard (/app/*)
    ↓ BFF /api/proxy  (blocks internal/)
Public /v1 API
    ↓
application-* / application-platform
    ↓
infra-platform-postgres / infra-jobs-redis / existing adapters
    ↓
Postgres (audit, workflows, alerts) + Redis (realtime fanout)
```

Operator console is **separate**: `/operator` + `/api/operator/*` with `joborc_operator` cookie. Tenant BFF blocklist for `internal/` remains intact.

---

## Event / realtime foundation

| Piece | Location |
|-------|----------|
| Envelope + event types | `@joborc/contracts-platform` |
| Publish / subscribe ports + audit use cases | `@joborc/application-platform` |
| Audit PG repository | `@joborc/infra-platform-postgres` |
| Redis realtime hub | `@joborc/infra-jobs-redis` `RedisRealtimeHub` |
| Jobs outbox → platform fan-out | `apps/api` composition-root (when `JOBORC_FF_REALTIME=true`) |
| SSE | `GET /v1/realtime/events` + BFF streaming proxy |

SSE auth: session cookie via BFF; org/project from headers **or** query (EventSource cannot set headers). Authorization is always server-side (`jobs:read`).

The dashboard stream writes unnamed SSE `message` events (`id` + `data`). Browsers deliver those to `EventSource.onmessage`. `eventType` stays on the JSON envelope.

Reconnect sends `Last-Event-ID`. Each hub keeps a backlog of 64 events. If the id is gone, the server emits `joborc.platform.realtime.gap.v1` and the dashboard refetches queries. A full pending-buffer overflow does the same instead of silently dropping events. This is not an unbounded replay log.

**Multi-instance realtime requires `REDIS_URL`.** Production ship checks already require `REDIS_URL`. If the realtime flag is on without Redis outside production, the API logs that delivery is process-local and is not multi-instance support.

Realtime payloads are an allowlist of operational scalars (ids, status, names). Job payload bodies and credential fields are not broadcast.

### What is realtime today

Jobs outbox fan-out: job cancel, replay, fail, dead-letter, start, and queue create/update/pause, after the same allowlist.

### What is not realtime

Membership and role changes, billing, webhooks, schedules, workflow execution, and alert state. Those are documented here so the UI does not imply a live stream for them. Audit rows for several of those mutations exist separately.

---

## Enterprise RBAC

Roles: `owner` | `admin` | `developer` | `member` | `viewer` | `billing`  
Source of truth: `packages/domain-identity/src/role.ts`  
Assignment uses one policy, `assertRoleAssignmentAllowed` in `@joborc/domain-identity`: valid role, owner only via transfer-ownership, and the actor must hold every permission of the target role. Invite creation and invite acceptance both call it. Change-role uses the same function. Catalog: `GET /v1/organizations/:orgId/roles`. API keys cannot invite.

---

## Audit

Table: `audit.audit_events` (append-oriented)  
API: `GET /v1/organizations/:orgId/audit` (requires `audit:read`, `JOBORC_FF_AUDIT=true`)  
Billing and webhook notification audits persist through `AuditUseCases`. Identity outbox events and selected jobs-outbox events record through the same use case (invite, accept, revoke invite, role change, ownership transfer, member removal, API key create/revoke, job cancel/replay/fail/dead-letter, worker job start, queue create/update/pause). Schedule create/update/pause/resume record from the schedules controller without storing the job payload. Passwords, API secrets, session tokens, and webhook secrets are not stored. Login/logout are omitted because those events have no organization id. The list API is flag-gated; writes are not, so a later enable still has history.

---

## Workflows / Alerts

Schemas: `workflows.*`, `alerts.*` (migration `1736450011000_…`)  
List APIs gated by `JOBORC_FF_WORKFLOWS` / `JOBORC_FF_ALERTS`.  
MVP is list + durable storage; full orchestration/evaluation engines are intentionally limited (see Known Limitations).

---

## Feature flags

### Parsing

Shared helper: `parseFeatureFlag` in `@joborc/config`.

- unset or blank → the flag's default
- `true` → enabled
- `false` → disabled
- any other value (`1`, `yes`, `TRUE`) → disabled

Schedules and metrics compact/export default **on**. Platform audit, realtime, workflows, and alerts default **off**. Dashboard flags use the same parser. Flags are not authorization.

### Server (`JOBORC_FF_*`)

| Flag | Capability |
|------|------------|
| `JOBORC_FF_AUDIT` | Audit list API |
| `JOBORC_FF_REALTIME` | SSE + outbox fan-out to hub |
| `JOBORC_FF_WORKFLOWS` | Workflows list API |
| `JOBORC_FF_ALERTS` | Alerts list API |

### Dashboard (`NEXT_PUBLIC_FEATURE_*`)

| Flag | Default |
|------|---------|
| `COMMAND_PALETTE` | true |
| `SSE`, `ENTERPRISE_RBAC`, `AUDIT`, `WORKFLOWS`, `ALERTS`, `LOGS_EXPLORER`, `OPERATOR_CONSOLE` | false |

---

## Deployment requirements

1. Apply migration `1736450011000_platform_audit_realtime_rbac_workflows_alerts` via normal `migrate:up`.
2. Ensure production has `DATABASE_URL` (already required) so audit/workflows/alerts use Postgres.
3. For realtime fan-out across instances, set `REDIS_URL` and `JOBORC_FF_REALTIME=true`. Without Redis, realtime is process-local only.
4. Enable only the dashboard/server flags for surfaces you intend to expose. Use `true` or `false`, not `1` or `yes`.
5. Do not run `down` for `1736450011000`. That migration is forward-only; `down()` throws. Roll forward with a new migration.

---

## Known limitations

### Complete (implemented and covered by tests)

- Invite and change-role share `assertRoleAssignmentAllowed`. Owner invites are rejected on create and on accept.
- Audit UI reads `{ events, nextCursor }`.
- Job log reference page reads `logRefs` via `mapLogRefs`.
- SSE `onmessage` receives events; gap/refetch on backlog miss or buffer overflow.
- One feature-flag parser for server and dashboard.
- Operator session cookie is set only after `operatorTokensMatch` (`@joborc/config/operator-token`). That module is not on the client config barrel, so the dashboard bundle does not import `node:crypto`.

### MVP (foundation / list / storage only)

- Workflows: definition list and schema. No DAG executor, triggers, retries, cancellation, or execution API. `workflows.executions` is unused.
- Alerts: rule list and schema. No evaluator, state transitions, or notifications. `alerts.states` is unused.
- Logs: one job's object references. Not a global search index and not a log body viewer.
- Audit: append-only list. No retention job. Coverage is the mutation set above, not every HTTP request.
- Operator console: token session and storage orphan tools. Not an SRE console.
- SSE: query invalidation for jobs-outbox events. Not a second state store.

### Deferred

- Full workflow engine
- Full alert evaluator
- Global logs explorer and log body viewer
- Rich operator / SRE console
- Playwright
- Login/logout rows in the organization audit log
- Realtime for membership, billing, schedules, workflows, and alerts
