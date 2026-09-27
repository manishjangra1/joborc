# Platform Deferred Capabilities — Architecture Notes

**Date:** 2026-09-27  
**Status:** Production foundation for realtime, RBAC, audit, workflows, alerts, job logs, and operator isolation. Not a visual workflow editor, global log search product, or full SRE console.

Related: [`ADMIN_PANEL_PROGRESS.md`](./ADMIN_PANEL_PROGRESS.md), [`ADMIN_PANEL_MASTER_PLAN.md`](./ADMIN_PANEL_MASTER_PLAN.md)

---

## Architecture

```text
Dashboard (/app/*)
    ↓ BFF /api/proxy  (blocks internal/ and webhooks/)
Public /v1 API
    ↓
application-* / application-platform
    ↓
infra-platform-postgres / infra-jobs-redis / existing jobs + metrics adapters
    ↓
Postgres + Redis
```

Operator console remains separate: `/operator` + `/api/operator/*` with `joborc_operator` cookie.

No second AuthZ engine, event bus, or job engine.

---

## Realtime / SSE

| Piece | Behavior |
|-------|----------|
| Envelope | `@joborc/contracts-platform` `PlatformEventEnvelope` |
| Hub | Redis when `REDIS_URL` set; in-memory otherwise |
| SSE | Unnamed `message` events; JSON `eventType` discriminator |
| Replay | Bounded Last-Event-ID backlog (`JOBORC_REALTIME_REPLAY_BUFFER`, default 64) |
| Gap | `joborc.platform.realtime.gap.v1` → dashboard refetch |
| Limits | `JOBORC_REALTIME_MAX_CONNECTIONS`, `…_PER_ORG`, heartbeat, pending buffer |
| Production | `NODE_ENV/JOBORC_ENV=production` + `JOBORC_FF_REALTIME=true` **requires** `REDIS_URL` (fail startup) |

**Semantics:** best-effort / at-least-once notifications. Not exactly-once.

**Coverage:** jobs/queues outbox lifecycle, workflow lifecycle, alert lifecycle. Membership/billing/webhook/schedule changes are audited but not all are realtime today.

**Payloads:** allowlisted scalars only (ids, status, names, severity, state). No job bodies or secrets.

---

## Enterprise RBAC

Canonical catalog: `packages/domain-identity/src/role.ts`  
- Roles: owner | admin | developer | member | viewer | billing  
- `PERMISSION_CATALOG` + `listPermissionCatalog()`  
- Assignment: `assertRoleAssignmentAllowed` for invite, accept, and change-role  
- Owner only via ownership-transfer  
- Navigation/command palette hide by permission; **API AuthZ remains authoritative**  
- Members list still uses `jobs:read` (any project collaborator can see the roster). Mutations require `members:manage`.  
- `logs:read` remains a catalog permission; job log APIs authorize with `jobs:read`.

---

## Audit

| Concern | Behavior |
|---------|----------|
| Storage | `audit.audit_events` |
| Writes | Always on for mapped mutations (not gated by list flag) |
| List API | `JOBORC_FF_AUDIT` + `audit:read` |
| Filters | action, actorId, resourceType, resourceId, projectId, from, to, cursor |
| Retention | Worker batch delete: `JOBORC_AUDIT_RETENTION_DAYS` (default 90), batch size/interval via `loadPlatformRuntimeConfig` |
| Secrets | `safeAuditMetadata` allowlist — never passwords/tokens/API secrets |

---

## Workflows

Durable foundation on existing jobs:

- Definitions: draft → publish (active) → pause  
- Validated step graph (jobType + dependsOn). No executable expressions.  
- Trigger (manual, idempotent) creates `workflows.executions` and enqueues ready steps as jobs with `__workflow` metadata  
- `onJobTerminal` advances the DAG from the jobs outbox fan-out  
- Cancel execution; concurrency policy `forbid` | `allow`  
- Realtime + audit on lifecycle  

**Not included:** visual DAG editor, arbitrary DSLs, AI generation, schedule auto-trigger wiring beyond `trigger_kind` storage.

---

## Alerts

- Conditions: `job_failures`, `job_executions`, `dlq_depth` only  
- States: normal/pending/firing/resolved/silenced (`ok` normalized to normal)  
- Cooldown prevents duplicate firing notifications  
- Worker `AlertEvaluatorRunner` ticks on `JOBORC_ALERT_EVAL_INTERVAL_MS` when `JOBORC_FF_ALERTS=true`  
- Realtime + audit on transitions  

**Not included:** arbitrary SQL/expressions, multi-channel marketplace, full notification UX beyond channel IDs.

---

## Logs

- Job-scoped `logRefs` via existing metrics API (`jobs:read`)  
- Optional short-lived signed download URL: `GET …/jobs/{jobId}/logs/{logRefId}/access`  
- Not a global full-text index or log analytics product  

---

## Operator

- Timing-safe `operatorTokensMatch` before session cookie  
- Cookie: HttpOnly, SameSite=strict, configurable max-age  
- Tenant BFF cannot reach `/v1/internal/*`  
- Minimal tools (storage orphans). Not a raw SQL console  

---

## Feature flags

`parseFeatureFlag`: only exact `true` / `false`; unset → default; other values → disabled.

| Flag | Default |
|------|---------|
| `JOBORC_FF_AUDIT` / `NEXT_PUBLIC_FEATURE_AUDIT` | false |
| `JOBORC_FF_REALTIME` / `NEXT_PUBLIC_FEATURE_SSE` | false |
| `JOBORC_FF_WORKFLOWS` / `NEXT_PUBLIC_FEATURE_WORKFLOWS` | false |
| `JOBORC_FF_ALERTS` / `NEXT_PUBLIC_FEATURE_ALERTS` | false |
| Schedules / metrics compact/export | true |

Flags are not authorization.

---

## Configuration

Centralized in `loadPlatformRuntimeConfig` (`@joborc/config`): realtime limits, audit retention, workflow max steps/concurrency, alert eval interval, operator session age, log body max bytes.

---

## Migrations

| Migration | Notes |
|-----------|-------|
| `1736450011000_…` | Initial audit/workflows/alerts/RBAC — `down()` refused |
| `1736450012000_platform_runtime_foundation` | Expand columns + indexes — `down()` refused |

Local applied 2026-09-27. Staging/production still need `migrate:up`.

---

## Known limitations

- Playwright intentionally not implemented  
- No visual workflow editor  
- No global log search index  
- Operator is minimal, not an SRE console  
- Login/logout not in org audit table (no organization id)  
- Not every domain mutation is realtime  
- Alert notifications reuse channel IDs; full multi-provider UX is deferred  
