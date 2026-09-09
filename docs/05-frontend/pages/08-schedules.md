# P6-08 — Schedules

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-08` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/orgs/[orgId]/projects/[projectId]/schedules` · detail `/schedules/[scheduleId]` |
| **Visual** | **Ink & Signal** — cool ink/slate + electric teal; tokens only; no hardcoded colors |
| **Depends on** | Phase 5 `@jobinn/ui`, [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`JOBINN-P4-SCH-API`](../../04-backend/scheduler/api.md), [`JOBINN-P3-05`](../../03-database/05-schedules-workflows-schema.md) (schedules tables), product flag `JOBINN_FF_SCHEDULES` |
| **Auth model** | **Session cookie only** (`jobinn_session`). Never browser API keys. |

---

## 1. Purpose

Specify the **Schedules** ops surfaces so engineers can implement cron/once schedule CRUD, pause/resume, and run history without inventing calendar card mosaics or bypassing the Jobs enqueue path. Schedules exist to fire `jobs.enqueue` on a clock — the dashboard must make **next run**, **overlap policy**, and **last run status** scannable in a **Table**, then editable in Dialogs/detail.

Contracts come from [`JOBINN-P4-SCH-API`](../../04-backend/scheduler/api.md). When the feature flag is off, public API returns **404** (non-enumeration); UI soft-hides nav or shows EmptyState “Schedules not enabled” without probing endlessly. Compose **Phase 5 Ink & Signal** only. Cards only as create/edit Dialog interaction containers — collections are Tables/DataLists.

Optional SSE: soft-refresh run rows on job events correlated to latest run `jobId` ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)); list remains poll/focus-revalidate primary.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SCH-UI-G1 | List/create/pause/resume/edit schedules in project scope | Table + Dialogs + row actions |
| SCH-UI-G2 | Cron + timezone validation fails closed with inline errors | FormField maps `JOBINN-VALIDATION-CRON/TIMEZONE` |
| SCH-UI-G3 | Run history cursor list links to Jobs | Runs Table → job deep link |
| SCH-UI-G4 | Flag-off UX is calm 404 Empty — no fake cron builder | EmptyState / hide nav |
| SCH-UI-G5 | Feel: Stripe scheduled jobs clarity + GitHub Actions cron density | Anti-pattern review |
| SCH-UI-G6 | Idempotent create; ConfirmDialog on destructive/pause | Toast + confirm patterns |

---

## 3. Scope

### 3.1 In scope

- List `GET /v1/projects/{projectId}/schedules` with status/kind filters + cursor.
- Create `POST .../schedules` + `Idempotency-Key` (cron | once).
- Get/Patch schedule; Pause/Resume POSTs.
- Runs `GET .../schedules/{id}/runs`.
- Detail route or Drawer: overview FormFields + Runs tab.
- Flag-disabled EmptyState; RBAC hide write.
- Mobile DataList; keyboard; themes.

### 3.2 Out of scope

- Scheduler leader/tick internals.
- Delayed jobs UI (queue enqueue `run_at` — Jobs).
- Workflow DAGs ([`09-workflows.md`](./09-workflows.md)).
- Calendar month grid MVP (Future).
- Prometheus for tick lag (ops).

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SCH-UI-R01 | Phase 5 components only; tokens only | P0 | P5 |
| SCH-UI-R02 | Session auth only | P0 | P2-09 |
| SCH-UI-R03 | Tables/DataLists for schedules + runs — no schedule card grids | P0 | P5-10 |
| SCH-UI-R04 | Idempotency-Key on create | P0 | P4-SCH-API |
| SCH-UI-R05 | Cron/timezone/once validation UX fail-closed | P0 | P4-SCH-API |
| SCH-UI-R06 | Pause/Resume via ConfirmDialog when overlap risk copy needs it; always Toast | P0 | P5-C03 |
| SCH-UI-R07 | Feature flag off → EmptyState or hide SideNav; treat 404 as disabled | P0 | P4-SCH 404 ADR |
| SCH-UI-R08 | Runs link to job when `jobId` present | P0 | P4 DTO |
| SCH-UI-R09 | Problem+JSON mapping | P0 | P1 |
| SCH-UI-R10 | Cursor pagination | P0 | P5-C02 |
| SCH-UI-R11 | WCAG 2.2 AA+ | P0 | P5-09 |
| SCH-UI-R12 | overlapPolicy / catchUpPolicy Selects with help Tooltip | P1 | P4 DTO |
| SCH-UI-R13 | SSE optional soft invalidate runs when jobId matches | P2 | P2-09 |
| SCH-UI-R14 | Payload editor = Textarea/CodeBlock JSON with size caps mirroring jobs | P0 | P4 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  subgraph Shell["AppShell"]
    Nav[SideNav Schedules]
    Main[Main]
  end
  Main --> List["/schedules list"]
  Main --> Detail["/schedules/[id]"]
  List --> Create[Dialog CreateSchedule]
  Detail --> Tabs[Overview | Runs]
  List --> BFF
  Detail --> BFF
  BFF --> API["/v1/.../schedules*"]
  SSE -.->|optional| Detail
```

**IA decisions:** Separate detail route for deep links; Tabs for overview vs runs; create in Dialog; edit on detail Overview; pause/resume as PageHeader actions.

---

## 6. Layout

### 6.1 List

```text
PageFrame
├── Breadcrumbs: Project / Schedules
├── PageHeader title Schedules · actions: Create schedule
├── Banner? (flag / entitlement)
├── toolbar: Select status · Select kind · Refresh
└── Table: name, kind, cron/runAt, timezone, nextRunAt, status, actions
    md-: DataList
Pagination cursor
Dialog CreateSchedule
```

### 6.2 Detail

```text
PageFrame
├── Breadcrumbs: Schedules / {name}
├── PageHeader: status Badge · Pause/Resume · Edit overflow
├── Tabs
│   ├── Overview — FormFields (cron, tz, queue, jobType, policies, payload)
│   └── Runs — Table firedAt, status, jobId link, Pagination
└── ConfirmDialog pause/resume/cancel
```

**Anti-patterns:** Big calendar card wall; pill soup of next-five fires in header; glow “LIVE CRON”.

---

## 7. Folder Structure

```text
apps/dashboard/src/app/(app)/orgs/[orgId]/projects/[projectId]/schedules/
  page.tsx
  [scheduleId]/page.tsx
features/schedules/
  components/ ScheduleListTable, CreateScheduleDialog, ScheduleOverviewForm, ScheduleRunsTable, PauseResumeControls
  hooks/ useSchedulesQuery, useScheduleDetail, useCreateSchedule, usePauseResume, useScheduleRuns
  view-models/ schedule.vm.ts, run.vm.ts
  api.ts
```

---

## 8. Component Hierarchy

```text
ScheduleListPage
├── PageHeader + Button Create
├── Banner?
├── toolbar Selects
├── Table|DataList|Skeleton|EmptyState|ErrorState|Pagination
└── CreateScheduleDialog
    Dialog → FormField name, kind Select, cron Input, timezone Select, runAt, queue, jobType,
             overlapPolicy, catchUpPolicy, maxCatchUp, payload Textarea, submit loading

ScheduleDetailPage
├── PageHeader + Badge + Pause/Resume Buttons + ConfirmDialog
├── Tabs
│   ├── Overview FormFields + Save
│   └── Runs Table + JobStatus-ish Badge for run status + link
└── ToastRegion
```

**@jobinn/ui:** Button, Input, Select, Textarea, Badge, IconButton, Spinner, Tooltip, Table, DataList, EmptyState, ErrorState, Skeleton, Pagination, Dialog, ConfirmDialog, Toast, Tabs, FormField, CodeBlock (payload), Breadcrumbs, PageHeader, Banner, AppShell, PageFrame.

---

## 9. Data Flow

```mermaid
flowchart LR
  Page --> Hook --> BFF --> API["schedules CRUD/runs"]
  API --> VM --> Table
```

React Query keys by projectId + filters. Mutations invalidate list+detail. Create sends Idempotency-Key (uuid per Dialog open). Flag-off: single probe or config from `/v1/auth/me` entitlements — prefer entitlements over hammering 404.

---

## 10. Sequence Diagrams

### 10.1 Create cron

```mermaid
sequenceDiagram
  participant U as User
  participant UI as CreateDialog
  participant API as P4 Scheduler
  U->>UI: Submit cron schedule
  UI->>API: POST /schedules + Idempotency-Key
  alt invalid cron
    API-->>UI: 400 VALIDATION-CRON
    UI-->>U: FormField error
  else ok
    API-->>UI: 201 Schedule
    UI-->>U: Toast; navigate detail
  end
```

### 10.2 Pause

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Detail
  participant API
  U->>UI: Pause → ConfirmDialog
  UI->>API: POST .../pause
  API-->>UI: 200 paused
  UI-->>U: Badge paused; Toast
```

### 10.3 Flag disabled

```mermaid
sequenceDiagram
  participant UI as ListPage
  participant API
  UI->>API: GET /schedules
  API-->>UI: 404
  UI-->>U: EmptyState Schedules not enabled
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph listViewport["List first viewport"]
    PH[PageHeader + Create]
    T[Schedules Table]
  end
  subgraph overlays["Overlays"]
    D[Create Dialog]
    C[ConfirmDialog]
    TO[Toasts]
  end
  listViewport -.-> overlays
```

---

## 12. Database

**N/A at UI.** Maps to `schedules.schedules` / `schedules.schedule_runs` via P4 DTOs only.

---

## 13. Interfaces (view-models)

```ts
export type ScheduleKind = 'cron' | 'once';
export type ScheduleStatus = 'active' | 'paused' | 'completed' | 'cancelled';
export type OverlapPolicy = 'forbid' | 'allow' | 'replace';
export type CatchUpPolicy = 'skip' | 'fire_once' | 'fire_all_capped';

export interface ScheduleRowVM {
  id: string;
  name: string;
  kind: ScheduleKind;
  scheduleLabel: string; // cron expr or runAt label
  timezoneLabel?: string;
  nextRunAtLabel?: string;
  status: ScheduleStatus;
  canPause: boolean;
  canResume: boolean;
  canEdit: boolean;
}

export interface ScheduleDetailVM extends ScheduleRowVM {
  queue: string;
  jobType: string;
  payloadText: string;
  overlapPolicy: OverlapPolicy;
  catchUpPolicy: CatchUpPolicy;
  maxCatchUp?: number;
}

export interface ScheduleRunRowVM {
  id: string;
  fireBucket: string;
  firedAtLabel: string;
  status: 'started' | 'enqueued' | 'skipped' | 'failed';
  jobId?: string | null;
  jobHref?: string;
}
```

---

## 14. API Design (endpoints consumed)

| Action | Path |
|--------|------|
| Create | `POST /v1/projects/{projectId}/schedules` + Idempotency-Key |
| List | `GET .../schedules?status&kind&cursor&limit` |
| Get | `GET .../schedules/{scheduleId}` |
| Patch | `PATCH .../schedules/{scheduleId}` |
| Pause/Resume | `POST .../pause` · `POST .../resume` |
| Runs | `GET .../schedules/{scheduleId}/runs?cursor&limit` |

Errors: `JOBINN-VALIDATION-CRON`, `JOBINN-VALIDATION-TIMEZONE`, `JOBINN-CONFLICT-STATE`, `JOBINN-NOT_FOUND-SCHEDULE`, auth errors. Public flag-off: **404**.

---

## 15. Events (SSE — P2-09)

| Event | Handling |
|-------|----------|
| `job.updated` | If detail Runs contains jobId → patch row status |
| `billing.entitlement.changed` | Banner if schedules entitlement flips |
| Domain `schedule.*` outbox | Not required on UI MVP |

Primary freshness: focus revalidate + manual Refresh.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Default | Table of active/paused/completed rows; Create enabled per RBAC |
| Loading initial | Skeleton rows matching column count (name, kind, schedule, next run, status, actions) |
| Refreshing | Keep previous rows; Spinner on Refresh IconButton (`aria-busy`) |
| Empty (enabled, none) | EmptyState Create CTA — product still available |
| Flag off / public 404 | EmptyState “Schedules not enabled” + docs; **no** Create button |
| Forbidden | ErrorState 403; hide mutation controls |
| Not found (detail) | ErrorState “Schedule not found” — do not leak other tenants |
| Validation | Inline FormField errors on cron/timezone/runAt/payload; Dialog stays open |
| Conflict (`JOBINN-CONFLICT-STATE`) | Toast danger; revert optimistic Badge |
| Submitting create/patch | Primary Button `loading`; block Dialog dismiss |
| Pausing / resuming | ConfirmDialog open; action Button loading |
| Runs empty | EmptyState in Runs tab with nextRunAt hint when active |
| Offline | ErrorState + retry |
| Entitlement flipped mid-session | Banner from `billing.entitlement.changed` |

Status Badge tones use semantic tokens (`--tone-success` active, `--tone-warning` paused, `--tone-neutral` completed) — never raw hex. Role/permission denial prefers **hide** over disabled mystery controls, with Tooltip when an icon affordance must remain for layout stability.

---

## 17. Loading

- First paint: PageHeader and Breadcrumbs immediate; table region Skeleton using P5 `variant="row"`.  
- Create Dialog: no full-page skeleton; FormFields idle until submit.  
- Detail Overview: show cached schedule if navigated from list; otherwise Skeleton form.  
- Runs tab: fetch on select; Skeleton only when no cache.  
- Prefer stale-while-revalidate after pause/resume so operators see prior `nextRunAt` until server responds.  
- Do not use Progress pattern for CRUD (reserved for long-running jobs — P5-C03).

---

## 18. Errors

| HTTP / code | UI |
|-------------|-----|
| 401 | Shell redirect to login (middleware) |
| 403 | ErrorState + Toast on mutation |
| 404 list + entitlement false | Flag-off EmptyState (not generic not-found) |
| 404 detail | ErrorState schedule not found |
| 400 `JOBINN-VALIDATION-CRON` | FormField on cronExpression; focus field |
| 400 `JOBINN-VALIDATION-TIMEZONE` | FormField on timezone Select |
| 409 `JOBINN-CONFLICT-STATE` | Toast with Problem detail; keep prior status |
| 422 | Field map from Problem extensions |
| 429 | Toast with retry-after when present |
| Network | ErrorState retry |

Never render stack traces. Capture `X-Request-Id` for client telemetry only. Distinguish **flag-off 404** from **missing schedule 404** using entitlement/feature payload from `auth/me` or billing features — do not ask operators to interpret raw status codes.

---

## 19. Empty

EmptyState props (P5): icon `CalendarClock` from Lucide allowlist; title + one sentence; single primary action. No illustration packs, no emoji.

| Case | Title | Body | CTA |
|------|-------|------|-----|
| No schedules | Create a schedule | Enqueue jobs on a clock with cron or a one-shot time. | Create schedule |
| No runs | No fires yet | Next run {nextRunAtLabel}. Runs appear after the scheduler ticks. | — |
| Flag off | Schedules not enabled | This project cannot use schedules yet. Jobs and delayed enqueue still work. | View docs |
| Filtered empty | No schedules match | Try clearing status or kind filters. | Clear filters |

Tone stays operational: schedules exist to serve `jobs.enqueue`, not as a separate product hero.

---

## 20. Keyboard

| Shortcut / behavior | Spec |
|---------------------|------|
| Tab order | Header actions → toolbar filters → table → row actions |
| Enter on Create | Opens Dialog; focus name FormField |
| Esc | Closes Dialog/Confirm when allowed (dirty policy per P5 Dialog) |
| ConfirmDialog | Focus **Cancel** by default for pause when next run is imminent; otherwise OK to focus Pause |
| Table sort | Header buttons; `aria-sort` |
| Cmd/Ctrl+K | CommandPalette “Schedules” / “Create schedule” |
| `r` | Refresh list when focus not in input (optional; document if implemented) |

No custom single-key pause/delete. Cron Textarea/Input must not capture global shortcuts while focused.

---

## 21. Mobile

Per [`08-responsive-rules.md`](../design-system/08-responsive-rules.md):

- SideNav drawer; PageHeader stacks Create below title.  
- Schedules Table → DataList below `--bp-md` (title=name, meta=kind + status + nextRunAt).  
- Runs Table → DataList with job link as secondary action.  
- Create Dialog full-width within safe padding tokens; timezone Select must be usable with on-screen keyboard.  
- Touch targets ≥ tokenized minimum for IconButtons (pause/resume).  
- ConfirmDialog required before pause — swipe-dismiss must not skip confirm.  
- Avoid horizontal-only cron editing without wrap; show cron on its own mono line.

---

## 22. Security

Session only; scopes `schedules:read|write`; server AuthZ; payload may contain secrets — treat like job payload (no analytics logging of body). Cross-tenant 404.

---

## 23. Performance

Page size 25–50; defer Runs fetch until tab; no tick polling every second; Refresh manual.

---

## 24. Testing

Unit: cron field visibility by kind; VM labels. Component: CreateDialog validation. Integration: create→list→pause→runs. A11y: Dialog trap. Contract: MSW flag 404 vs 200. RBAC: member readonly.

---

## 25. Observability

Spans `ui.schedules.list|create|pause`; record validation error codes rates.

---

## 26. CI/CD

Storybook Table states; lint no hex; Playwright smoke create; typecheck OpenAPI.

---

## 27. Compatibility

Modern browsers; `/v1`; unknown fields ignored; density/theme providers.

---

## 28. Migration / rollout

1. Read-only list if flag on.  
2. Create + detail overview.  
3. Pause/resume + runs.  
4. Patch policies.  
Nav item hidden when entitlement false.

---

## 29. Future Expansion

- Next N fires preview API.  
- Calendar attachments.  
- Bulk pause.  
- Dry-run.  
- Timezone helper Wizard.

---

## 30. Implementation Order

1. List Table + flag Empty.  
2. Create Dialog cron/once.  
3. Detail Overview + Patch.  
4. Pause/Resume Confirm.  
5. Runs Table + job links.  
6. Mobile + a11y.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Drawer vs detail route | **Detail route** for runs deep link |
| OQ-2 | Show payload always | Mask large JSON behind Toggle |
| OQ-3 | Pause needs Confirm always? | Confirm when active with nextRun soon |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| 404 flag-off UX | Show 501 page | **Empty + hide nav** | Matches P4 public ADR |
| Table vs calendar | Month grid MVP | **Table** | Density; calendar Growth |
| Dialog create | Full page wizard | **Dialog** | Faster; Stripe-like |
| SSE primary | Poll runs 1s | **Focus revalidate** | Calm ops |

**Tradeoff:** Less visual “when does it fire?” than a calendar; mitigated by `nextRunAt` column + timezone clarity.

---

## 33. References

- [`../../04-backend/scheduler/api.md`](../../04-backend/scheduler/api.md)  
- [`../../04-backend/scheduler/events.md`](../../04-backend/scheduler/events.md)  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md)  
- [`03-jobs.md`](./03-jobs.md), [`09-workflows.md`](./09-workflows.md)

---

## 34. Review Checklist

- [ ] Purpose ties schedules to enqueue-on-clock; P5-only composition
- [ ] Goals + Ink & Signal
- [ ] Scope excludes tick internals / workflows
- [ ] Requirements cite P4-SCH-API, Idempotency-Key, 404 flag ADR, P2-09
- [ ] Architecture list/detail + Tabs
- [ ] Layout Table not calendar card spam
- [ ] Folder structure P2-09
- [ ] Component hierarchy `@jobinn/ui` only
- [ ] Data flow session/BFF
- [ ] Sequences create/pause/flag-off
- [ ] Mermaid layout
- [ ] Database N/A cited
- [ ] View-models complete
- [ ] API table complete
- [ ] SSE stance
- [ ] States/Loading/Errors/Empty
- [ ] Keyboard + Mobile
- [ ] Security session + payload caution
- [ ] Performance/Testing/Obs/CI
- [ ] Rollout/future/order
- [ ] Open questions + decisions/tradeoffs
- [ ] References
- [ ] Checklist unchecked `- [ ]`

---

## 35. Appendix — RBAC matrix (UI)

| Action | admin+ | member | UI if denied |
|--------|--------|--------|--------------|
| List/get | ✓ | ✓ | — |
| Create/patch | ✓ | — | Hide Create/Save |
| Pause/resume | ✓ | — | Hide buttons |
| View runs | ✓ | ✓ | — |

---

## 36. Appendix — Copy deck

| Surface | Copy |
|---------|------|
| Title | Schedules |
| Create | Create schedule |
| Empty | Create a schedule to enqueue jobs on a clock |
| Flag off | Schedules are not enabled for this project |
| Pause Confirm | Pause {name}? Future fires will not enqueue until resumed. |
| Resume Toast | Schedule resumed |
| Cron help | Standard five-field cron; timezone required (IANA) |
| Once help | runAt must be in the future (API max horizon) |
| Validation cron | Cron expression is invalid |
| Validation tz | Unknown timezone |

---

## 37. Appendix — Acceptance scenarios

1. Create cron nightly → appears active with nextRunAt.  
2. Invalid cron → FormField error; Dialog open.  
3. Pause → Confirm → status paused; Resume works.  
4. Runs tab shows enqueued row with job link.  
5. Flag off → Empty; no Create.  
6. Member readonly.  
7. Mobile DataList.  
8. Idempotent double-submit Create → single row.  
9. Theme HC badges.  
10. 401 → login.

---

## 38. Appendix — Anti-patterns

- Calendar card grids for MVP.  
- Polling ticks every 1s.  
- Browser API keys.  
- Hex colors / purple glow.  
- Editing payload without size cap.  
- Treating 404 detail and flag-off identically without entitlement bit.  
- `window.confirm`.

---

## 39. Appendix — Accessibility

One h1; Tabs arrows; labeled Selects “Timezone”; Announce status change polite; Confirm focus Cancel; mono for cron strings; reduced motion Dialog.

---

## 40. Appendix — Engineering rationale

Schedules are a thin clock over Jobs. UI must never imply a separate execution runtime — queue + jobType + payload mirror enqueue. P4’s 404-when-disabled keeps beta surfaces non-enumerable; EmptyState teaches without a fake builder. Tables beat calendars for ops scanning nextRunAt and pause state. Idempotency on create prevents double nightly jobs from double-clicks — a real outage class.

Ink & Signal keeps the page operational: ink surfaces, teal Create, Plex Mono for cron. SSE remains optional because schedule definition changes are human-paced; run status can soft-follow jobs when useful.

Phase 12 should implement list→create→pause→runs before any calendar flourish. Cite this checklist when design proposes card mosaics.

---

## 41. Appendix — Field validation UX map

| Field | Client hint | Server code |
|-------|-------------|-------------|
| name | 1–64 | VALIDATION |
| cronExpression | show only if kind=cron | VALIDATION-CRON |
| timezone | IANA Select | VALIDATION-TIMEZONE |
| runAt | datetime-local/ISO | VALIDATION |
| maxCatchUp | 1..100 if capped | VALIDATION |
| payload | JSON parse client-side | VALIDATION |

---

## 42. Appendix — Overlap & catch-up help

Provide Tooltip / helper text under Selects:

- **forbid** — skip fire if prior run still open.  
- **allow** — concurrent fires permitted.  
- **replace** — cancel/supersede per API semantics.  
- **skip / fire_once / fire_all_capped** — catch-up behavior after downtime; capped requires maxCatchUp.

Never invent policy math in UI beyond labels.


## 43. Appendix — SideNav & CommandPalette

SideNav id `schedules` under project ops cluster (after Jobs/Queues/Workers/Metrics). When entitlement/flag false, **omit** item (preferred) or show disabled with Tooltip “Not enabled”. CommandPalette entries: “Schedules”, “Create schedule” (if write). Breadcrumbs always Project / Schedules [/ name].

---

## 44. Appendix — Payload editing rules

Payload Textarea uses IBM Plex Mono. Client JSON.parse on blur; invalid JSON blocks submit with FormField error before network. Size cap mirrors jobs API (show remaining bytes). Do not pretty-print on every keystroke (perf); format on blur optional. Secrets in payload are tenant responsibility — Banner once: “Payload is stored like job data; avoid embedding long-lived credentials — use Secrets.”

---

## 45. Appendix — Correlation with Jobs

When a run enqueues, `jobId` appears on Runs Table. Link uses Job Details route. Optional Badge mirrors job status via small GET or SSE patch — never block Runs Table on job fan-out. If job deleted, show plain id text without link.

Schedule does not own attempts UI — deep link only. This preserves PC-01 single mental model: schedules enqueue jobs; jobs are observed on Jobs surfaces.

---

## 46. Appendix — Failure taxonomy

1. Validation (cron/tz/once) → FormField.  
2. Conflict state (pause while cancelled) → Toast.  
3. Flag/entitlement → Empty/Banner.  
4. AuthZ → ErrorState.  
5. Transport → ErrorState retry.

---

## 47. Appendix — Density & numeric columns

`nextRunAt`, `firedAt` use tabular-nums. Status Badge uses tone tokens. Compact density reduces row padding for 100+ schedules on Team plans. Sticky header on Table; optional sticky first column for name on horizontal scroll.

---

## 48. Appendix — Internationalization readiness

Copy keys should be externalizable; cron examples remain English tokens. Timezone Select lists IANA ids untranslated. Date labels respect locale from Settings when Phase 6 settings define it — until then ISO + relative “in 3h”.

---

## 49. Appendix — Threat notes (UX)

- Double-create storms mitigated by Idempotency-Key per Dialog session.  
- Pause Confirm reduces accidental stop of revenue cron.  
- Payload exfiltration via XSS still requires session cookie HttpOnly + CSP (platform) — UI avoids `dangerouslySetInnerHTML` for payload.

---

## 50. Appendix — Engineering close

Implement list and create before polish. Do not build a visual cron builder MVP. Do not embed Grafana for tick lag. Cite P4-SCH-API as SoT when OpenAPI drifts from this screen doc — update both in one PR.

Schedules UI success = operator trusts nextRunAt and can pause without ceremony. Everything else is decoration.


## 51. Appendix — Create Dialog field layout

```text
Dialog title: Create schedule
├── FormField name
├── FormField kind Select (cron | once)
├── if cron: FormField cronExpression (mono) + Tooltip help
├── if cron: FormField timezone Select (IANA, searchable)
├── if once: FormField runAt (datetime)
├── FormField queue Select (from project queues)
├── FormField jobType Input
├── FormField overlapPolicy Select + help
├── FormField catchUpPolicy Select + help
├── if fire_all_capped: FormField maxCatchUp
├── FormField payload Textarea (mono JSON)
└── actions: Cancel · Create (primary, loading)
```

Kind switches must clear irrelevant fields from submit body (do not send cronExpression for once). Idempotency-Key generated when Dialog opens; regenerating on kind change is allowed but document as new attempt.

---

## 52. Appendix — Detail Overview save semantics

Patch sends only dirty fields when API supports partial PATCH; otherwise send full editable snapshot. Disable Save until dirty. On success Toast “Schedule updated” and refresh `nextRunAtLabel`. Changing cron on an active schedule should Preview warning Banner: “Next run will recompute after save.”

Cancel/completed schedules: Overview read-only; show Banner why.

---

## 53. Appendix — Runs status tones

| Run status | Badge tone | Operator meaning |
|------------|------------|------------------|
| started | info | Tick began |
| enqueued | success | Job created |
| skipped | warning | Overlap/catch-up skip |
| failed | danger | Tick/enqueue failed |

Link `jobId` only when present. Skipped rows need Tooltip with server reason if DTO provides it.

---

## 54. Appendix — SSE merge policy (optional)

If implementing SSE on detail Runs:

1. Subscribe `projectId` + `job.*`.  
2. Filter client-side to jobIds currently in the loaded runs page.  
3. Patch status cell only — do not reorder rows.  
4. On SSE disconnect, Banner in detail only.  
5. Debounce patches 250ms to avoid flicker.

Definition list page ignores job SSE.

---

## 55. Appendix — Comparison to delayed jobs

| | Schedule | Delayed job |
|-|----------|-------------|
| Recurrence | Cron or once definition | Single enqueue `run_at` |
| UI home | Schedules | Jobs |
| Pause | Pause schedule | Cancel job |
| History | schedule_runs | job attempts |

EmptyState for schedules should not tell users to “use cron in enqueue” incorrectly — delayed jobs remain valid MVP without this page.

---

## 56. Appendix — QA script (expanded)

1. Flag on, empty project → Empty Create.  
2. Create cron `0 0 * * *` America/New_York → row nextRunAt populated.  
3. Double-click Create → one row (Idempotency).  
4. Invalid cron `not a cron` → FormField.  
5. Bad timezone `Mars/Phobos` → FormField.  
6. Pause with Confirm → paused; Resume → active.  
7. Runs tab pagination cursor.  
8. Job link opens Job Details.  
9. Member cannot Create.  
10. Flag off entitlement → Empty; SideNav hidden or disabled.  
11. Mobile DataList pause via Confirm.  
12. Dark/HC Badge contrast.  
13. Patch catch-up to capped without maxCatchUp → validation.  
14. 401 mid-edit → login.  
15. CommandPalette navigation lands list.

---

## 57. Appendix — Ink & Signal visual QA

- No purple gradients on Create.  
- No glow on nextRunAt.  
- Cron strings Plex Mono.  
- Table row hover `--bg-row-hover` only.  
- Dialog elevation ≤ token max (≤2 levels).  
- Avoid pill clusters of “next 5 fires” in header.

---

## 58. Appendix — Continuity for Phase 12 prompts

When scaffolding `features/schedules`, paste: session BFF only; Table primary; Idempotency-Key create; map VALIDATION-CRON/TIMEZONE; flag-off Empty; runs link jobs; cite JOBINN-P6-08 + JOBINN-P4-SCH-API. Reject calendar MVP scope creep in the same PR.

---

**End of JOBINN-P6-08**
