# Deferred Capabilities — Deep Production Audit

**Date:** 2026-09-27  
**Scope:** SSE / realtime, Enterprise RBAC, Audit, Command Palette, Workflows, Alerts, Logs Explorer, Operator Console  
**Mode:** Audit only — no code, schema, flag, or test changes  
**Source of truth:** Current repository (not prior implementation summaries)

Related docs: [`PLATFORM_DEFERRED_CAPABILITIES.md`](./PLATFORM_DEFERRED_CAPABILITIES.md), [`ADMIN_PANEL_PROGRESS.md`](./ADMIN_PANEL_PROGRESS.md), [`ADMIN_PANEL_MASTER_PLAN.md`](./ADMIN_PANEL_MASTER_PLAN.md)

---

## Executive Summary

Deferred capabilities were shipped as **feature-flagged MVPs** on the existing Dashboard → BFF → `/v1` architecture. Hexagonal package layering for new platform packages is largely correct. **P0 Admin Panel security regressions were not found** in the spot-checks performed (jobs/queues/billing AuthZ, `keys:manage` on API key list, PG plan-change idempotency when pool present, BFF `internal/`/`webhooks/` blocklist).

The deferred surfaces are **not uniformly production-grade engines**. Several **verified functional and policy gaps** must be fixed before enabling flags broadly:

| Severity | Count (this audit) | Headline |
|----------|--------------------|----------|
| **P0** | **0** | No unauthenticated / cross-tenant bypass confirmed |
| **P1** | **3** | Invite privilege escalation; audit UI empty; logs explorer empty |
| **P2** | **~12** | SSE client/event mismatch; incomplete audit write coverage; FF skew; ops limits |
| **P3** | **~10** | Nav without permission filter; destructive migration `down`; observability gaps |

Honest product stance (preserved): workflows and alerts are **list + schema**, not executors/evaluators; logs are **job-scoped refs**, not a global explorer; operator console is **minimal**.

---

## Critical Findings (P0)

**None verified.**

No finding in this pass meets P0 criteria (cross-tenant data access without authz, authentication bypass, operator exposure through tenant BFF, secret leakage of API keys/session tokens in audit/SSE payloads with confirmed exposure path, destructive `up` migration).

---

## High Findings (P1)

### P1-01 — Invite path bypasses enterprise role-assignment guards (privilege escalation)

**Location**

- `packages/application-identity/src/commands/organizations/invite-member.ts` (`InviteMemberCommand.execute`)
- `apps/api/src/control/organizations/invitations.controller.ts` (`invite` — only `members:manage`)
- Contrast: `packages/application-identity/src/commands/organizations/change-member-role.ts` (`assertActorCanAssignRole`, forbid `owner` except transfer)

**Evidence**

`InviteMemberCommand` persists `dto.role` with **no** `isRole` / `assertActorCanAssignRole` / owner forbid:

```44:52:packages/application-identity/src/commands/organizations/invite-member.ts
    const record = await this.invitationRepo.create({
      id: invitationId,
      organizationId,
      email: emailLower,
      role: dto.role,
      tokenHash,
      invitedByUserId,
      expiresAt,
    });
```

`ChangeMemberRoleCommand` explicitly blocks assigning `owner` and checks assignability:

```33:48:packages/application-identity/src/commands/organizations/change-member-role.ts
    if (newRole === 'owner' && !opts?.ownershipTransfer) {
      // ...
      throw err;
    }
    // ...
    if (!opts?.ownershipTransfer) {
      assertActorCanAssignRole(actorMembership.role as Role, newRole);
    }
```

**Impact**

An actor with `members:manage` (e.g. **admin**) can invite a user as **`owner`** (or `billing` / other roles they could not assign via PATCH), bypassing transfer-ownership and permission-subset rules. After accept, the invitee becomes owner without the guarded transfer flow.

**Architecture boundary:** Application identity / org RBAC policy.

**Recommended remediation**

Apply the same role validation on invite (and accept): `isRole`, forbid `owner`, `assertActorCanAssignRole(actorRole, invitedRole)`. Add regression tests mirroring `rbac.test.ts`.

---

### P1-02 — Audit UI always renders empty (response shape vs `asList`)

**Location**

- API: `apps/api/src/control/platform/audit.controller.ts` returns `{ events, nextCursor }`
- Client: `apps/dashboard/src/lib/api.ts` `asList()` — keys include `data`/`items`/… but **not** `events`
- Page: `apps/dashboard/src/app/app/audit/page.tsx` uses `auditApi.list` → `asList`

**Evidence**

```41:49:apps/dashboard/src/lib/api.ts
export function asList<T = unknown>(res: unknown): T[] {
  // ...
    for (const key of ['data', 'items', /* ... */, 'runs']) {
      if (Array.isArray(o[key])) return o[key] as T[];
    }
  return [];
}
```

```79:97:apps/api/src/control/platform/audit.controller.ts
    return {
      events: result.events.map((e) => ({ /* ... */ })),
      nextCursor: result.nextCursor,
    };
```

**Impact**

With `JOBORC_FF_AUDIT` + dashboard audit flag enabled, the audit page shows empty state even when events exist. **Misleading compliance UX**; not a security bypass (API still returns data to authorized clients that parse `events`).

**Recommended remediation**

Parse `events` in `auditApi.list` (or extend `asList`); add a dashboard/API contract test.

---

### P1-03 — Logs explorer always renders empty (response shape vs `asList`)

**Location**

- API/use-case: `getJobLogs` returns `{ object: 'job_logs', logRefs: [...] }`
- Page: `apps/dashboard/src/app/app/logs/page.tsx` uses `asList(res)` — **`logRefs` not recognized**
- Contrast: job detail panel uses `mapLogRefs()` correctly

**Impact**

Logs explorer is non-functional when enabled. Copy claims structured logs while API only returns blob **metadata pointers**.

**Recommended remediation**

Use `mapLogRefs` / read `logRefs`; relabel UI as “log object refs”; optional content/presigned fetch later.

---

## Medium Findings (P2)

### P2-01 — SSE typed events vs `EventSource.onmessage`

**Location:** `RealtimeSseHandler` emits `event: ${event.eventType}`; `realtime-provider.tsx` only sets `source.onmessage`.

**Impact:** Named SSE events typically do **not** fire `onmessage` in browsers → query invalidation likely never runs when realtime is enabled. Reliability failure for the SSE feature.

**Remediation:** Omit custom `event:` for dashboard stream, or `addEventListener` per type / use unnamed `message` events.

---

### P2-02 — No `Last-Event-ID` / reconnect backlog

**Location:** `realtime-sse.handler.ts` — no Last-Event-ID handling.

**Impact:** Disconnects miss events; combined with buffer drop (P2-03), gaps are silent.

---

### P2-03 — SSE pending buffer drops oldest events (`MAX_PENDING_EVENTS = 64`)

**Location:** `apps/api/src/control/platform/realtime-sse.handler.ts`

**Impact:** Slow clients lose events without signal; memory bounded but correctness degraded.

---

### P2-04 — Realtime fan-out only from jobs outbox

**Location:** `composition-root.ts` `JobsOutboxRelay` fan-out → `realtimePublishUseCase`

**Impact:** Membership/role/billing/webhook mutations do not drive SSE unless also on jobs outbox.

---

### P2-05 — Realtime payload sanitization is key-name heuristic only

**Location:** `packages/application-platform/src/integration-event-mapper.ts` `sanitizePlatformPayload`

**Impact:** Job payload bodies under benign keys may reach any org member with `jobs:read` on the SSE stream.

---

### P2-06 — Multi-instance realtime requires Redis; otherwise in-memory hub

**Location:** `composition-root.ts` — `REDIS_URL` → `RedisRealtimeHub`, else `InMemoryRealtimeHub`

**Impact:** Process-local events in multi-instance deploy without Redis; silent correctness failure.

---

### P2-07 — Incomplete audit **write** coverage

| Action | Audit event? | Notes |
|--------|--------------|-------|
| Login / Logout | No | Not observed |
| Role change (`ChangeMemberRole`) | No | Identity outbox only |
| Member invite/remove | No | Outbox only |
| API key create/revoke | No | Not observed |
| Billing plan change | **Yes** | via `billingAudit` → `AuditUseCases` |
| Webhook CRUD/rotate | **Yes** | via notifications audit adapter |
| Job/queue/worker/schedule mutations | No | Not observed |
| Workflow/alert mutations | N/A | No mutate APIs yet |

**Impact:** Audit table ≠ enterprise audit completeness.

---

### P2-08 — `JOBORC_FF_AUDIT` gates list API only; writes continue when flag off

**Impact:** Events accumulate without API/UI; may surprise operators.

---

### P2-09 — Invite vs changeRole RBAC inconsistency (also enables P1-01)

Admin cannot assign `billing` via changeRole (`assertActorCanAssignRole`) but can invite as `billing`/`owner`.

---

### P2-10 — Server vs dashboard feature-flag parsing skew

- Server platform: `env === 'true'` only  
- Dashboard: `1` / `true` / `yes`  
- Schedules: opt-out (`!== 'false'`) vs platform opt-in  

**Impact:** UI enabled / API 404; ops confusion.

---

### P2-11 — Nav + command palette gated by FF, not permissions

Members see Workflows/Alerts/Audit when FF on even without `workflows:read` / `alerts:read` / `audit:read` → API 403. Not auth bypass; poor UX / noise.

---

### P2-12 — Operator session route does not validate token against env

**Location:** `apps/dashboard/src/app/api/operator/session/route.ts` — sets cookie from body without comparing to `JOBORC_OPERATOR_TOKEN`.

**Impact:** Not an API bypass (API still timing-safe compares). Weak session UX; any viewer can store a junk cookie when operator FF is on.

---

### P2-13 — Migration `down()` destructive + role CHECK shrink unsafe

**Location:** `1736450011000_…` `down` drops schemas; restores role CHECK to `owner|member` only — fails if expanded roles exist.

**Impact:** Production rollback via `down` is unsafe (documented expand/contract culture; still a risk if someone runs it).

---

## Low Findings (P3)

| ID | Finding |
|----|---------|
| P3-01 | `RolesController` / members import `@joborc/domain-identity` from API control layer (boundary purity) |
| P3-02 | No per-tenant/global SSE connection limits |
| P3-03 | Project-scoped SSE still receives org-level events without `projectId` |
| P3-04 | `members.list` authorized with `jobs:read` (viewers see roster) |
| P3-05 | Notification audit metadata includes webhook URL (not secret) |
| P3-06 | `/operator` reachable when FF on without tenant session (by design of split auth) |
| P3-07 | Side-nav logo hardcodes `/app` vs `ROUTES.app` |
| P3-08 | No SSE/audit metrics instrumentation |
| P3-09 | Logs API uses `jobs:read` not `logs:read` |
| P3-10 | Alerts page description slightly oversells thresholds/anomalies without evaluator |
| P3-11 | `workflows.executions` / `alerts.states` tables unused by application code |

---

## Feature-by-Feature Assessment

### SSE / Realtime

| Dimension | Assessment |
|-----------|------------|
| Architecture | Sound pipeline: jobs outbox → fan-out → hub → SSE → BFF stream → EventSource. Typed envelope in `@joborc/contracts-platform`. |
| Security | Server AuthZ (`jobs:read`); org/project from header/query then permission-checked; BFF cookie forward. Not fail-open on missing org. |
| Reliability | **Broken client listener (P2-01)**; no resume (P2-02); buffer drops (P2-03); jobs-only source (P2-04). |
| Scaling | Redis required for multi-instance (P2-06); no connection caps (P3-02). |
| Gaps | Heartbeat comments only; no Last-Event-ID; no metrics. |

**Production-grade when FF on?** **No** until P2-01 (and preferably P2-02/P2-06) addressed.

---

### Enterprise RBAC

| Dimension | Assessment |
|-----------|------------|
| Authorization | Built on `AuthzPolicyEngine` / `requirePermission` — no second engine. Six roles in `role.ts`. |
| Privilege escalation | **P1-01 invite path** critical gap; changeRole path is guarded and tested. |
| Scope | Org-scoped membership; foreign org denied in `rbac.test.ts`. |
| Role management | Catalog API + Team UI; assignment via changeRole OK. |
| Gaps | Invite/accept not aligned; API keys correctly cannot get `roles:manage`/`audit:read`. |

**Production-grade for enterprise role assignment?** **No** until invite path fixed.

---

### Audit

| Dimension | Assessment |
|-----------|------------|
| Coverage | Billing + webhook notifications only (matrix above). |
| Integrity | Append-only repo; no mutate/delete HTTP API. |
| Privacy | No passwords observed; webhook URLs in metadata; billing `details` passed through — review needed. |
| Query isolation | Path org id + `audit:read` — sound. |
| Gaps | **P1-02 UI empty**; sparse write coverage; FF only on read. |

**Production-grade compliance audit?** **No**.

---

### Command Palette

| Dimension | Assessment |
|-----------|------------|
| Security | Uses `ROUTES`/`getAppNav`; does **not** expose `/operator`. FF-gated. No permission filter (P2-11). |
| Accessibility | Dialog + keyboard shortcut present; not deeply a11y-audited in this pass. |
| Architecture | No duplicate route registry. |
| Gaps | Permission-aware filtering optional. |

**Production-grade navigation aid?** **Mostly yes** (low risk, FF default on).

---

### Workflows

| Dimension | Assessment |
|-----------|------------|
| What works | Additive schema; list API; tenant SQL; FF fail-closed; UI list/empty/error without fake run buttons. |
| What does **not** | Step engine, triggers, retries, cancel, execution API, use of `workflows.executions`. |
| Risks | FF/permission skew; product overclaim if marketing implies full workflows. |

**Production-grade workflow engine?** **No** — correctly an MVP list surface.

---

### Alerts

| Dimension | Assessment |
|-----------|------------|
| What works | Schema; list API; tenant filter; FF; conservative empty UI. |
| What does **not** | Evaluator, FIRING/OK transitions, notifications, use of `alerts.states`. |
| Risks | Mild copy oversell (P3-10). |

**Production-grade alerting?** **No**.

---

### Logs Explorer

| Dimension | Assessment |
|-----------|------------|
| Scope | Job-id search → existing `getJobLogs` refs. |
| Security | Org/project/job SQL scoped; wrong ID → empty. |
| Performance | Single-job query; not unbounded global search. |
| Gaps | **P1-03 empty UI**; no log body; `jobs:read` vs `logs:read`. |

**Production-grade logs product?** **No**.

---

### Operator Console

| Dimension | Assessment |
|-----------|------------|
| Isolation | Separate `/api/operator/*`; tenant BFF still blocks `internal/`. |
| Authentication | Cookie stores token; **API** timing-safe compare (verified pattern in `v1-router`). |
| Authorization | Operator token ≠ tenant RBAC. |
| Dangerous capabilities | Proxies storage admin (orphans/sweep/objects) — intentional, high sensitivity. |
| Gaps | Session route no pre-validation (P2-12); minimal UI. |

**Production-grade SRE console?** **No** — acceptable as **minimal internal tool** if token is tightly controlled and FF off by default.

---

## Database Assessment

**Migration `1736450011000`**

- **Up:** Additive (`IF NOT EXISTS`); indexes on audit (org+time, org+action) and workflow executions; role CHECK expanded. **Safe for forward deploy.**
- **Down:** Destructive drops + unsafe role shrink (P2-13). Do not use in production rollback — use expand/contract forward fixes.
- **Growth:** Audit unbounded without retention; executions/states unused but will grow once engines exist.
- **Local:** Applied per progress docs; staging/prod must run `migrate:up`.

---

## Architecture Assessment

- Dashboard → BFF → `/v1` intact; no dashboard→domain/application/infra/`apps/api` imports found.
- New packages: contracts → application → infra direction correct.
- BFF remains free of domain business logic (header forward + blocklist + SSE stream).
- No second AuthZ engine; no second job engine.
- Minor: API controllers importing domain helpers (P3-01).

---

## Frontend Assessment

- Shared chrome used on new pages; Ash & Lime tokens generally respected.
- Hardcoding low (P3-07).
- Query keys factories extended.
- **Contract bugs** in `asList` for audit/logs (P1).
- Feature flags client-only for page gates; APIs enforce separately where FFs exist.

---

## Regression Assessment (P0)

| Check | Result |
|-------|--------|
| Jobs/queues/billing `requirePermission` | Intact |
| API keys list/get `keys:manage` | Intact |
| Plan-change PG store when pool | Intact |
| Production `DATABASE_URL` ship gate | Intact |
| BFF blocklist `internal/`, `webhooks/` | Intact |
| User-session IDOR tests still present | Intact (`admin-panel-authz.test.ts`) |

**Conclusion:** Deferred work did **not** appear to reopen closed P0 IDOR / keys / billing / BFF issues in static review.

---

## Test Coverage Assessment

**Present:** `platform-api.test.ts` (audit/realtime FF), `rbac.test.ts` (changeRole / catalog), migration DDL contract, existing AuthZ/billing suites.

**Important untested paths (do not add tests in this audit — list only):**

- Invite-as-owner / invite role assert (P1-01)
- Audit HTTP + dashboard `events` parsing
- Logs HTTP + `logRefs` parsing / foreign jobId
- SSE AuthZ negatives + happy path with named events
- `JOBORC_FF_WORKFLOWS` / `JOBORC_FF_ALERTS`
- Operator session + proxy isolation e2e
- Privilege matrix for viewer/developer vs nav

---

## Production Readiness

```text
Security readiness:
  PARTIAL — P0 regressions not found; P1 invite escalation blocks “enterprise RBAC ready”;
  SSE/audit/logs isolation mostly sound on API; operator API gated by token.

Reliability readiness:
  PARTIAL — SSE client likely non-functional (P2-01); no resume; Redis required for multi-instance;
  workflows/alerts are storage-only.

Architecture readiness:
  GOOD — boundaries, BFF, package layering, FF fail-closed on platform APIs.

Data/migration readiness:
  GOOD for forward `up`; BAD for naive `down`; retention strategy missing for audit.

Frontend readiness:
  PARTIAL — command palette OK; audit/logs explorers broken (P1); MVP pages otherwise honest.

Operational readiness:
  PARTIAL — flags documented; observability thin; staging migrate + careful FF enablement required.
```

---

## Recommended Next Work (priority order — do not implement here)

1. **P1-01** — Align invite/accept with `assertActorCanAssignRole` + forbid owner invite; regression tests.  
2. **P1-02 / P1-03** — Fix `asList` / client parsing for `events` and `logRefs`; contract tests.  
3. **P2-01** — Fix SSE EventSource event-type handling.  
4. **P2-09 / P2-10** — Unify invite RBAC + FF parsing.  
5. **P2-07** — Expand audit writes for identity/API-key mutations before calling audit “complete.”  
6. **P2-06 / P2-02 / P2-03** — Document Redis requirement; resume/backpressure strategy.  
7. **P2-12** — Validate operator token at session route or document API-only enforcement.  
8. Only then: workflow executor / alert evaluator as separate product epics (not implied by current MVP).

---

## Explicit Non-Claims

This audit does **not** claim:

- Workflows are a production orchestration engine  
- Alerts evaluate or notify  
- Logs explorer searches globally or shows log bodies  
- Operator console is a full SRE platform  
- Playwright coverage exists  

Those remain deferred or MVP-limited as documented in `PLATFORM_DEFERRED_CAPABILITIES.md`, and the code matches that honesty — aside from the **broken list parsing** and **invite RBAC gap**, which undercut the MVP’s own intended behavior.
