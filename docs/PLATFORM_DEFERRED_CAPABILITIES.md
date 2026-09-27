# Platform Deferred Capabilities — Architecture Notes

**Date:** 2026-09-27  
**Status:** MVP foundations shipped behind feature flags  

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

---

## Enterprise RBAC

Roles: `owner` | `admin` | `developer` | `member` | `viewer` | `billing`  
Source of truth: `packages/domain-identity/src/role.ts`  
Assignment protected by `roles:manage` + `assertActorCanAssignRole` (no self-escalation to owner via changeRole).  
Catalog: `GET /v1/organizations/:orgId/roles`

---

## Audit

Table: `audit.audit_events` (append-oriented)  
API: `GET /v1/organizations/:orgId/audit` (requires `audit:read`, `JOBORC_FF_AUDIT=true`)  
Billing audit writes now persist through `AuditUseCases` when PG is available.

---

## Workflows / Alerts

Schemas: `workflows.*`, `alerts.*` (migration `1736450011000_…`)  
List APIs gated by `JOBORC_FF_WORKFLOWS` / `JOBORC_FF_ALERTS`.  
MVP is list + durable storage; full orchestration/evaluation engines are intentionally limited (see Known Limitations).

---

## Feature flags

### Server (`JOBORC_FF_*` must be exactly `true`)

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
3. For realtime fan-out across instances, set `REDIS_URL` and `JOBORC_FF_REALTIME=true`.
4. Enable only the dashboard/server flags for surfaces you intend to expose.

---

## Known limitations

- Workflows: definition list/storage only — no full step engine / DAG executor yet.
- Alerts: rule list/storage only — no continuous evaluator / notification loop yet.
- Logs explorer: job-scoped refs via existing metrics/logs API — not a global search index.
- Audit UI: list + filters; retention/archival policy not automated.
- SSE: invalidates TanStack Query; not a full state sync protocol.
- Browser Playwright remains intentionally deferred.
