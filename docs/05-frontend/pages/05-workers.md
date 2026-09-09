# JOBINN-P6-05 — Workers (Connections / Heartbeats Status)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-05` |
| **Phase** | 6 — UI/UX Screens |
| **Status** | **Authorized** Wave A — 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Route** | `/workers` |
| **SideNav id** | `workers` |
| **Depends on** | P6-00, P2-09, P5 Table/EmptyState/Banner, [`../../04-backend/worker-runtime/api.md`](../../04-backend/worker-runtime/api.md), worker-runtime events (presence TTL, no per-heartbeat outbox), PC-01 execution half |
| **Visual** | Ink & Signal · workers **Table/list** — not server card grid |
| **Rule** | Docs only; dashboard never calls claim/heartbeat/complete |

---

## 1. Purpose

**Workers** shows **best-effort presence** of pull workers connected to the project: who is online, last heartbeat / last seen, queues subscribed (if exposed), and concurrency hints. It explains “jobs stuck queued” when Overview shows **0 workers**. It is observational — the SDK owns claim/heartbeat (P4 WR). Heartbeats are **not** streamed as outbox storms (ADR-EVT-WR-001); UI polls `GET /workers` and optionally listens for coarse connected/disconnected tips.

---

## 2. Goals

| ID | Goal |
|----|------|
| W-G1 | List workers presence Table |
| W-G2 | Communicate staleness of presence data |
| W-G3 | EmptyState when none online with run-worker guidance |
| W-G4 | Link to docs / jobs queued filter |
| W-G5 | Auto-refresh poll |
| W-G6 | Never expose lease tokens |

---

## 3. Scope

**In:** presence list; last seen; status online/stale; empty; polling; banners.  
**Out:** claim controls; killing workers remotely; SSH; metrics heatmaps; registering workers manually if API lacks register.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| W-FR-01 | Table: workerId, status, lastSeen, queues?, version? | P0 |
| W-FR-02 | Poll every N seconds (default 10s) while visible | P0 |
| W-FR-03 | EmptyState with worker quickstart | P0 |
| W-FR-04 | Banner “Presence is best-effort” | P1 |
| W-FR-05 | Stale if lastSeen > threshold | P0 |
| W-FR-06 | Copy workerId | P1 |
| W-FR-07 | Optional SSE worker.* | P2 |
| W-FR-08 | RBAC read | P0 |

NFR: no lease tokens; AA; tokens; pause poll when tab hidden.

---

## 5. Architecture

```text
PageHeader Workers
Banner info presence semantics
Toolbar refresh + auto-refresh Switch
Table workers
EmptyState
```

**ADR-P6-05-001 Transport** — Select **polling** primary for presence; SSE optional tip. Reject WebSocket. Reject inventing heartbeat event firehose in UI.

**ADR-P6-05-002 Status derivation** — `online` if lastSeen within 3× default heartbeat (30s if HB=10s per WR-NFR); else `stale`/`offline`.

**ADR-P6-05-003 Actions** — No terminate button MVP (no API).

| Alt | Verdict |
|-----|---------|
| Card per worker | Reject |
| Table + poll | **Select** |

---

## 6. Folder Structure

```text
app/(app)/workers/page.tsx
features/workers/
  components/{WorkersTable,WorkersEmpty,WorkersPresenceBanner}.tsx
  hooks/{useWorkersQuery,useWorkersPoll}.ts
  view-models/workerVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
WorkersPage
├── Banner info
├── PageHeader
│   └── Button ghost Refresh
├── Toolbar Switch auto-refresh + Select interval
├── Table
│   ├── Badge online/stale
│   ├── CopyButton workerId
│   └── Skeleton
├── EmptyState
│   └── CodeBlock worker run snippet
├── ErrorState
└── Toast (refresh fail soft)
```

---

## 8. Data Flow

```mermaid
flowchart LR
  Poll --> GET[GET .../workers]
  GET --> VM --> Table
  Vis[Page Visibility] --> Poll
```

---

## 9. Sequence Diagrams

### Poll
```mermaid
sequenceDiagram
  participant Page
  participant API
  loop every 10s while visible
    Page->>API: GET workers
    API-->>Page: presence[]
  end
```

### Empty diagnose
```mermaid
sequenceDiagram
  participant U
  participant W as Workers Empty
  participant Jobs
  U->>W: sees empty
  U->>Jobs: queued jobs still waiting
  Note over U: start worker SDK
  U->>W: refresh sees row
```

---

## 10. Mermaid — layout wire

```mermaid
flowchart TB
  H[PageHeader]
  B[Banner best-effort]
  T[Table]
  E[Empty XOR Table]
  H-->B-->E
  E-->T
```

---

## 11. Database

**N/A** — Redis presence via API; no dashboard DB.

---

## 12. Interfaces

```ts
export type WorkerPresenceStatus = "online" | "stale" | "offline";
export interface WorkerRowVM {
  workerId: string;
  status: WorkerPresenceStatus;
  lastSeenLabel: string;
  lastSeenAgeSeconds: number;
  queues?: string[];
  meta?: Record<string, string>; // version, host — only if API provides
}
export interface WorkersPageVM {
  rows: WorkerRowVM[];
  onlineCount: number;
  asOf: string;
  polling: boolean; intervalMs: number;
  empty: boolean;
  error?: ProblemVM;
}
```

If API returns opaque objects, mapper keeps unknown fields out of UI until specified.

---

## 13. API Design

| Need | Endpoint |
|------|----------|
| Presence | `GET /v1/projects/{projectId}/workers` |
| Forbidden | `POST .../worker/claim|heartbeat|complete|fail` — **never from dashboard** |

Document response shape as best-effort array; empty array ≠ error.

---

## 14. Events

UI poll ticks; optional `worker.connected/disconnected` SSE; no per-heartbeat UI events. Page Visibility pause/resume.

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


Never display leaseToken. workerId may be sensitive-ish — still OK to show to project members.

---

## 16. Performance


## Performance budget notes

| Budget | Guidance |
|--------|----------|
| Detail GET | Single job + timeline parallel |
| Payload | Inline or signed URL per P4; lazy CodeBlock |
| SSE | Subscribe filtered by jobId when API supports else client filter |
| Re-render | Patch VM by field; avoid full remount |


Poll ≤1 rps default; backoff on 429.

---

## 17. Testing

Empty; online row; stale derivation; hidden tab stops poll; error; axe; keyboard refresh.

---

## 18. Future Expansion

Register API; region column; inflight counts per worker; admin drain; SSE presence channel.

---

## 19. Implementation Order

1 GET list Table → 2 Poll+visibility → 3 Empty+CodeBlock → 4 Stale Badge → 5 Banner → 6 A11y.

---

## 20. Layout

Full-width Table; Banner under header; no map visualization; numeric ages tabular.

---

## 21. States

Loading | Populated | Empty | Error | Polling paused (hidden) | Stale-only rows.

---

## 22. Loading

Skeleton rows first fetch; subsequent polls silent unless error.

---

## 23. Errors

5xx ErrorState with Retry; treat empty 200 as EmptyState not error.

---

## 24. Empty States

EmptyState title “No workers online”; description “Queued jobs wait until a worker claims them.”; primary docs “Run a worker”; CodeBlock sample `jobinn worker` / SDK listen; secondary link `/jobs?status=queued`.

---

## 25. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| ⌘K | Palette |
| g w | Go workers |
| r | Refresh now |
| / | Focus filter if added |
| Enter | Copy focused workerId |

---

## 26. Mobile Layout

DataList; status Badge prominent; auto-refresh Switch in toolbar wrap; CodeBlock in empty scrollable.

---

## 27. Review Checklist

- [x] Poll not heartbeat firehose
- [x] No claim APIs from UI
- [x] Table not cards
- [x] Empty teaches run worker
- [x] Stale threshold documented
- [x] Visibility pause
- [x] Banner best-effort
- [x] Security no lease tokens
- [x] Docs only

---

## 28. Column dictionary

| Column | Content |
|--------|---------|
| Worker | workerId mono + copy |
| Status | Badge online/stale/offline |
| Last seen | relative + absolute title |
| Queues | chip text list or “—” — **not** pill spam; muted text separators |
| Meta | optional version |

---

## 29. Acceptance criteria

- [x] 0 workers EmptyState
- [x] Appearance after starting worker within poll interval
- [x] Hidden tab does not hammer API
- [x] Overview online count matches list length approximately

---

## 30. Traceability

P4 WR list workers · ADR no heartbeat outbox · P2-09 workers presence · PC-01 execute half · P5 Table/EmptyState · P6-01 health link.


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


## 31. Relationship to Jobs stuck in queued

Docs callout: if many `queued` and workers empty → start worker; if workers online and queued → check pause on Queues, rate limits, or claim errors in worker logs (outside dashboard MVP).

---

## 32. Risks

| Risk | Mitigation |
|------|------------|
| Users think presence is authoritative lease truth | Banner copy |
| Poll cost | Visibility + interval Select |
| Fake rich worker telemetry | Stick to API fields |

---

## 33. Copy guidelines

Status labels: Online / Stale / Offline. Avoid “Dead”. Empty tone calm, instructional.

---

## 34. End matter

**End of JOBINN-P6-05.**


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

## 35. Operator runbook (dashboard-facing)

| Symptom | Check Workers | Next |
|---------|---------------|------|
| Jobs stuck queued | onlineCount=0 | EmptyState run worker |
| Jobs stuck queued | online + stale | Restart worker process |
| Jobs stuck queued | online fresh | Queues paused? rate limit? |
| Heartbeat confusion | — | Dashboard does not show lease heartbeats per tick |

## 36. Token & component citation lock

Uses only: `PageHeader`, `Banner`, `Table`, `DataList`, `Badge`, `Button`, `Switch`, `Select`, `EmptyState`, `ErrorState`, `Skeleton`, `CodeBlock`, `CopyButton`, `Toast`, `Tooltip`, `IconButton`, `AppShell` — from Phase 5 docs 01–03 + layout 10. No `WorkerCard`.

**End appendix.**
