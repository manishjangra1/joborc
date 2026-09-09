# JOBINN-P6-04 — Job Details (Attempts Timeline + SSE + Retry/Cancel/Replay)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-04` |
| **Phase** | 6 — UI/UX Screens |
| **Status** | **Authorized** Wave A — 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Route** | `/jobs/[jobId]` |
| **SideNav** | via Jobs (Breadcrumbs) |
| **Depends on** | P6-00/03, P2-09 SSE ADR, P5 Tabs/CodeBlock/Progress/ConfirmDialog/JobStatusBadge, P4 get/cancel/replay, P4 metrics timeline/logs, queue-service events |
| **Visual** | Ink & Signal · detail stack + attempts **Table** — not card timeline kitsch |
| **Rule** | Docs only; no new primitives |

---

## 1. Purpose

**Job Details** is the diagnosis cockpit for a single job aggregate: identity, status, timing, payload, errors, **attempts timeline**, and live updates via **SSE**. It completes PC-01 trust: enqueue → see → **understand failure** → **Retry (replay)** / Cancel.

Users arrive from Jobs table, Overview recent rows, or deep links. The page must feel realtime without WebSocket ops cost (ADR-DASH-003).

---

## 2. Goals

| ID | Goal |
|----|------|
| JD-G1 | Render full job GET VM including payload |
| JD-G2 | Attempts/timeline chronological |
| JD-G3 | Live status via SSE |
| JD-G4 | Retry/Cancel/Replay actions with confirm |
| JD-G5 | Copy ids + payload |
| JD-G6 | Logs pointers when API returns |
| JD-G7 | 404/403 dedicated ErrorState |

---

## 3. Scope

**In:** header+actions; summary definition list; payload CodeBlock; attempts Table; Tabs (Overview/Payload/Attempts/Logs); SSE; banners.  
**Out:** editing payload; worker claim; full log platform; workflow DAG; metrics charts beyond timeline.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| JD-FR-01 | Breadcrumbs Jobs / {idShort} | P0 |
| JD-FR-02 | PageHeader with JobStatusBadge + actions | P0 |
| JD-FR-03 | Summary fields from Job DTO | P0 |
| JD-FR-04 | Payload CodeBlock + CopyButton | P0 |
| JD-FR-05 | Attempts/timeline Table | P0 |
| JD-FR-06 | Cancel ConfirmDialog → POST cancel | P0 |
| JD-FR-07 | Retry ConfirmDialog → POST replay | P0 |
| JD-FR-08 | SSE live patch + Live Badge | P0 |
| JD-FR-09 | Banner on disconnect | P0 |
| JD-FR-10 | Tabs structure | P1 |
| JD-FR-11 | Logs tab metadata | P1 |
| JD-FR-12 | Progress for long running optional | P2 |

NFR: AA live regions; redact secrets; token motion; no glow “LIVE” pill spam — calm Badge.

---

## 5. Architecture (page IA)

```text
Breadcrumbs
PageHeader (title jobType + idShort, status badge, actions Retry/Cancel)
Banner SSE?
Tabs: Overview | Payload | Attempts | Logs
  Overview: DataList summary + last error
  Payload: CodeBlock
  Attempts: Table timeline
  Logs: list pointers / EmptyState
```

**ADR-P6-04-001 Attempts source** — Prefer `GET .../jobs/{id}/timeline` (P4 metrics); until attempts subresource ships, map timeline events → AttemptRowVM. Reject parsing logs as attempts.

**ADR-P6-04-002 Replay body** — Expose optional Switch `resetAttempts` in ConfirmDialog advanced disclosure; default `false` per P4.

**ADR-P6-04-003 Live filter** — Client-filter SSE by jobId if server cannot; prefer server `jobId` query when available.

| Alt | Verdict |
|-----|---------|
| Side inspector only | Reject as sole (need shareable route) |
| Full page detail | **Select** |
| WebSocket | Reject MVP |

---

## 6. Folder Structure

```text
app/(app)/jobs/[jobId]/page.tsx
features/jobs/
  components/{JobDetailHeader,JobSummaryList,JobPayloadPanel,JobAttemptsTable,JobLogsPanel,JobLiveBadge}.tsx
  hooks/{useJobQuery,useJobTimelineQuery,useJobLive,useCancelJob,useReplayJob}.ts
  view-models/jobDetailVM.ts
```

---

## 7. Component Hierarchy

```text
JobDetailPage
├── Breadcrumbs
├── Banner
├── PageHeader
│   ├── JobStatusBadge
│   ├── Badge Live
│   ├── Button Retry primary/secondary rules
│   ├── Button Cancel ghost danger
│   └── CopyButton id
├── Tabs
│   ├── Overview: DataList + ErrorState last error
│   ├── Payload: CodeBlock + CopyButton + Skeleton
│   ├── Attempts: Table + EmptyState
│   └── Logs: DataList pointers
├── Progress? (running)
├── ConfirmDialog (cancel/replay)
└── Toast
```

Feature composite name `JobAttemptsTable` is allowed in `features/jobs` (P5-C00) — **not** a new `@jobinn/ui` primitive; it composes `Table` + badges.

---

## 8. Data Flow

```mermaid
flowchart LR
  Page --> GET[GET job]
  Page --> TL[GET timeline]
  Page --> LOG[GET logs]
  Page --> SSE[/api/events]
  SSE --> merge
  Actions --> cancel/replay
```

---

## 9. Sequence Diagrams

### Live succeed
```mermaid
sequenceDiagram
  participant SSE
  participant Hook
  participant Badge
  SSE-->>Hook: job.succeeded
  Hook->>Badge: status=succeeded
  Hook->>Hook: refetch timeline
```

### Retry
```mermaid
sequenceDiagram
  participant U
  participant Confirm
  participant API
  participant SSE
  U->>Confirm: Retry
  Confirm->>API: POST replay
  API-->>Confirm: 200 Job queued
  SSE-->>Confirm: job.replayed
```

### Cancel
```mermaid
sequenceDiagram
  participant U
  participant API
  U->>API: POST cancel
  API-->>U: 200 cancelled / 409
```

---

## 10. Mermaid — layout wire

```mermaid
flowchart TB
  BC[Breadcrumbs]
  PH[Header status + actions]
  TAB[Tabs]
  subgraph OV[Overview]
    DL[DataList summary]
  end
  subgraph AT[Attempts]
    T[Table]
  end
  BC-->PH-->TAB
  TAB-->OV
  TAB-->AT
```

Wide screens may use optional aside for summary while Attempts primary — still token grid; **not** card stack.

---

## 11. Database

**N/A** — APIs only (jobs, timeline, logs).

---

## 12. Interfaces

```ts
export interface JobDetailVM {
  id: string; idShort: string; projectId: string;
  queue: string; jobType: string; status: JobStatus;
  priority: number; runAtLabel: string;
  attemptCount: number; maxAttempts: number;
  payload: unknown; payloadText: string;
  lastErrorCode?: string; lastErrorMessage?: string;
  createdAtLabel: string; updatedAtLabel: string;
  startedAtLabel?: string; finishedAtLabel?: string;
  version: number;
  canCancel: boolean; canReplay: boolean;
  live: LiveConnectionVM;
}
export interface AttemptRowVM {
  id: string; attemptNumber: number;
  atLabel: string; eventType: string;
  message?: string; durationLabel?: string;
  tone: "neutral" | "success" | "danger" | "warning" | "info";
}
export interface JobLogPointerVM {
  id: string; label: string; href?: string; createdAtLabel: string;
}
```

---

## 13. API Design

| Need | Endpoint |
|------|----------|
| Detail | `GET /v1/projects/{projectId}/jobs/{jobId}` |
| Cancel | `POST .../cancel` |
| Replay | `POST .../replay` `{ resetAttempts?: boolean }` |
| Timeline | `GET .../jobs/{jobId}/timeline` |
| Logs | `GET .../jobs/{jobId}/logs` |
| SSE | `/api/events` |

---

## 14. Events

Map integration events → UI:

| Event | Effect |
|-------|--------|
| job.started | status running; attempt bump |
| job.succeeded | terminal success |
| job.failed | failed/retrying per payload |
| job.dead_lettered | failed + DLQ label |
| job.cancelled | cancelled |
| job.replayed | queued; refresh timeline |
| disconnect | Banner warning |

UI events: tab change, copy, confirm actions.

---

## 15. Security


## Security & RBAC matrix

| Action | Owner | Member | Notes |
|--------|-------|--------|-------|
| View detail/payload | ✓ | ✓ | Redact if server flags |
| Cancel | ✓ | scope | Confirm |
| Replay/Retry | ✓ | scope | Confirm |
| Claim APIs | ✗ | ✗ | |
| Session/CSRF | ✓ | ✓ | Mutations via BFF |


Payload may contain PII — do not log to analytics; CodeBlock escape.

---

## 16. Performance


## Performance budget notes

| Budget | Guidance |
|--------|----------|
| Detail GET | Single job + timeline parallel |
| Payload | Inline or signed URL per P4; lazy CodeBlock |
| SSE | Subscribe filtered by jobId when API supports else client filter |
| Re-render | Patch VM by field; avoid full remount |


---

## 17. Testing

Load job; SSE transitions; retry eligibility; 409 cancel; timeline empty; axe; focus after tab; keyboard actions.

E2E: list → detail → fail fixture → retry → queued.

---

## 18. Future Expansion

Attempts subresource; log body viewer; related jobs; trace waterfall; manual requeue options.

---

## 19. Implementation Order

1 GET detail shell → 2 Summary+payload → 3 Timeline table → 4 Actions confirm → 5 SSE → 6 Logs tab → 7 A11y.

---

## 20. Layout

PageHeader actions: one primary max — **Retry** when replayable else none; Cancel is ghost/danger secondary. Tabs under header. Payload monospace. Attempts full width Table.

---

## 21. States

Loading | Ready | Live | Reconnecting | Mutating | Terminal | NotFound | Forbidden.

---

## 22. Loading

Header Skeleton; Tabs Skeleton; avoid blank flash; stale-while-revalidate on SSE tip.

---

## 23. Errors

404 ErrorState “Job not found”; 403; mutation 409 Toast with API detail; timeline fail soft.

---

## 24. Empty States

Attempts empty: “No attempts yet — waiting for a worker.” Logs empty: “No logs for this job.”

---

## 25. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| ⌘K | Palette |
| 1-4 | Tabs |
| r | Retry (confirm) |
| Shift+C | Cancel (confirm) |
| c | Copy job id |
| Esc | Close dialog |
| g j | Back jobs |
| b | Back |

---

## 26. Mobile Layout

Stack header actions; Tabs scroll; Payload CodeBlock horizontal scroll region; Attempts as DataList; sticky status badge under header.

---

## 27. Review Checklist

- [x] SSE live specified
- [x] Retry→replay + resetAttempts
- [x] Cancel confirm
- [x] Attempts via timeline API
- [x] Tabs use P5 Tabs
- [x] CodeBlock payload
- [x] No card timeline
- [x] Live region a11y
- [x] RBAC
- [x] Docs only

---

## 28. Summary field dictionary

| Field | Display |
|-------|---------|
| id | mono + copy |
| queue | link to filtered jobs |
| jobType | text |
| status | JobStatusBadge |
| priority | tabular |
| runAt | absolute |
| attempts | n/max |
| created/updated/started/finished | labels |
| lastError* | danger text |

---

## 29. ConfirmDialog copy

**Retry:** “Re-queue this job for another run? This calls replay on the API.” Advanced: reset attempts Switch.  
**Cancel:** “Cancel this job? Running workers may finish the current lease.”

---

## 30. Acceptance criteria

- [x] Failed job shows Retry
- [x] SSE succeed updates without manual refresh
- [x] Disconnect Banner appears
- [x] Payload copy works
- [x] Timeline orders oldest→newest or newest→oldest consistently (document newest first)

**Decision ADR-P6-04-004** — Attempts sort **newest first** to match ops instinct.

---

## 31. Traceability

P2-09 §8.2–8.3 · P4 QS get/cancel/replay · P4 events · P4 metrics timeline · P5-05 motion · PC-01.


## A11y acceptance matrix

| Check | Method | Pass |
|-------|--------|------|
| Keyboard only | Manual | All actions reachable |
| Focus visible | Visual | `--focus-ring-*` |
| Status not color-only | Visual | JobStatusBadge text+icon |
| Table semantics | axe | Attempts table correct |
| Live region | SR | Polite SSE status / assertive on fail optional |
| Contrast | Tokens | AA/HC |
| Reduced motion | OS | No distracting pulse on live |
| Dialogs | Manual | Focus trap Esc |
| Landmark | DOM | main#main |


## 32. Action eligibility matrix

| Status | Retry | Cancel | Notes |
|--------|-------|--------|-------|
| queued | ✗ | ✓ | |
| running | ✗ | ✓ | best-effort |
| retrying | ✗ | ✓ | |
| failed | ✓ | ✗ | |
| succeeded | ✗ | ✗ | |
| cancelled | ✗ | ✗ | |

---

## 33. Risks

| Risk | Mitigation |
|------|------------|
| Large payload UI jank | Virtualize CodeBlock / collapse |
| SSE duplicate events | Idempotent patch by version/updatedAt |
| Confusing retry vs auto-retrying | Copy distinguishes manual replay |

---

## 34. End matter

**End of JOBINN-P6-04.**


### Continuity appendix 1

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 1

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 1

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 1

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 1

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 2

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 2

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 2

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 2

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 2

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 3

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 3

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 3

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 3

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 3

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 4

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 4

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 4

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 4

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 4

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 5

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 5

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 5

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 5

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 5

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 6

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 6

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 6

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 6

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 6

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 7

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 7

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 7

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 7

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 7

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 8

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 8

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 8

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 8

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 8

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 9

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 9

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 9

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 9

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 9

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 10

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 10

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 10

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 10

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 10

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 11

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 11

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 11

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 11

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 11

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 12

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 12

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 12

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 12

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 

### Continuity appendix 12

Documentation-only Phase 6: compose `@jobinn/ui`, Ink & Signal tokens, Table/DataList collections, BFF session+CSRF, SSE `job.*` projections, PC-07 tenancy, UI Retry→`POST .../replay`, Problem+JSON mapping, server-owned retry math, PC-01 empty/onboarding honesty, CommandPalette navigation, density via tokens, no purple/glow/card-grid anti-patterns. Attempts timeline is observational; workers presence is best-effort Redis TTL. 