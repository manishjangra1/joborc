# P6-09 — Workflows (POST-MVP entry)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-09` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 · **MVP ships Coming soon** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/orgs/[orgId]/projects/[projectId]/workflows` · future detail `/workflows/[workflowId]` · builder [`11-workflow-builder.md`](./11-workflow-builder.md) |
| **Visual** | **Ink & Signal** — tokens only; no hardcoded colors |
| **Depends on** | Phase 5 `@jobinn/ui`, [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`JOBINN-P4-WF-API`](../../04-backend/workflow-engine/api.md), Phase 0 MVP WON’T workflows ([`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md)), P3 workflows stubs |
| **Auth model** | Session cookie only. Never browser API keys. |
| **MVP writers** | **None** — API unmounted / 404; UI EmptyState roadmap |

---

## 1. Purpose

Specify the **Workflows** project surface for Jobinn’s dashboard: what MVP shows today, and the **full future list/detail entry** that unlocks the Workflow Builder ([`11-workflow-builder.md`](./11-workflow-builder.md)) without redesigning IA later.

MVP product stance (Phase 0 WON’T + P4 workflow-engine stub): **no durable DAG product**. Public `/v1/.../workflows*` is **unmounted** and returns **404** / feature-disabled behavior ([`JOBINN-P4-WF-API`](../../04-backend/workflow-engine/api.md)). Therefore MVP UI may be a single **EmptyState “Workflows coming soon”** with roadmap CTA — but this document still freezes future Tables, Tabs, RBAC, and navigation so Phase 12 Growth does not invent card canvases or privileged APIs.

Compose **Phase 5 Ink & Signal** only. Future collections are **Tables/DataLists**, not workflow card mosaics. Builder canvas is specified separately; this page is the **catalog + runs entry**.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| WF-UI-G1 | MVP does not fake a working DAG product | Coming-soon EmptyState + honest copy |
| WF-UI-G2 | Future list/detail IA frozen (Definitions / Runs) | Tabs + Tables specified |
| WF-UI-G3 | Clear path into Workflow Builder | CTA → builder route when entitled |
| WF-UI-G4 | Entitlement + 404 handling consistent with schedules flag ADR | Hide or Empty — no 501 marketing page |
| WF-UI-G5 | Feel: Linear empty calm + Stripe product honesty | Anti-patterns rejected |
| WF-UI-G6 | P5-only composition; session auth | Checklist |

---

## 3. Scope

### 3.1 In scope (MVP)

- Route registered under project ops; SideNav item visible as “Workflows” **or** hidden behind Growth flag (product choice — see Decisions).
- EmptyState Coming soon + secondary CTA to docs/roadmap / notify interest (mailto or HubSpot — product).
- Optional Banner: “Jobs & schedules cover MVP automation.”

### 3.2 In scope (future spec — design now)

- List workflows `GET /v1/projects/{projectId}/workflows`.
- Create shell `POST .../workflows`; publish definition versions.
- Runs list `GET .../workflow-runs`; run detail + steps; cancel.
- Entry Button “Open builder” → [`11-workflow-builder.md`](./11-workflow-builder.md).
- Entitlement `workflows` from billing features.

### 3.3 Out of scope

- Implementing writers in MVP (P4 gate).  
- Visual builder details (owned by P6-11).  
- Compensating transaction math in UI.  
- Embedding Camunda/Temporal UIs.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| WF-UI-R01 | MVP EmptyState honest; no mock DAG data | P0 | Phase 0 WON’T |
| WF-UI-R02 | Phase 5 components only; tokens only | P0 | P5 |
| WF-UI-R03 | Session auth only | P0 | P2-09 |
| WF-UI-R04 | Future lists = Table/DataList — ban workflow card grids | P0 | P5-10 |
| WF-UI-R05 | Future APIs cite P4-WF-API paths; Idempotency-Key on start run | P0 | P4-WF-API |
| WF-UI-R06 | Public disabled → 404 UX / entitlement Empty | P0 | P4-WF ADR |
| WF-UI-R07 | Builder entry only when entitlement + flag allow | P0 | Billing features |
| WF-UI-R08 | SSE future: `workflow.*` when events exist — ignore on MVP empty | P2 | P2-09 / P4 events |
| WF-UI-R09 | WCAG AA+ EmptyState actions labeled | P0 | P5-09 |
| WF-UI-R10 | Problem+JSON when APIs mount | P1 | P1 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  subgraph MVP["MVP"]
    E[EmptyState Coming soon]
  end
  subgraph Future["Growth"]
    List[Workflows Table]
    Detail[Workflow detail Tabs]
    Detail --> Defs[Definitions]
    Detail --> Runs[Runs Table]
    List --> Builder[Workflow Builder P6-11]
  end
  MVP -.->|entitlement| Future
  Future --> API["P4-WF-API /v1/.../workflows*"]
```

**IA decisions:** Keep route stable from MVP→Growth so bookmarks survive. Detail uses Tabs. Builder is separate full-page route, not nested Modal (canvas needs viewport).

---

## 6. Layout

### 6.1 MVP

```text
PageFrame
├── Breadcrumbs: Project / Workflows
├── PageHeader title Workflows
└── EmptyState
    title: Workflows coming soon
    body: Durable multi-step workflows ship after jobs & schedules. Use jobs for MVP automation.
    primary: Read roadmap (link)
    secondary: Notify me (optional)
```

No fake Table skeletons implying data.

### 6.2 Future list

```text
PageHeader actions: Create workflow · Open docs
toolbar: Search name · Refresh
Table: name, latestVersion, updatedAt, actions (Open, Builder)
```

### 6.3 Future detail

```text
PageHeader: name · Badge version · Open builder · Start run
Tabs: Definitions | Runs
Definitions: Table of immutable versions + publish Dialog
Runs: Table status, created, finished, link steps Drawer
```

**Anti-patterns:** Fake progress DAG preview on EmptyState; purple “AI workflows” hero; card grid of templates MVP.

---

## 7. Folder Structure

```text
app/.../workflows/page.tsx                 # MVP Empty or future list
app/.../workflows/[workflowId]/page.tsx    # future detail
features/workflows/
  components/ WorkflowsComingSoon, WorkflowListTable, WorkflowRunsTable, StartRunDialog
  hooks/ useWorkflowsQuery, useWorkflowRuns, useStartRun  # Growth
  view-models/
  api.ts  # mounts only when FF on
```

MVP may ship only `WorkflowsComingSoon.tsx` composition.

---

## 8. Component Hierarchy

### MVP

```text
WorkflowsPage
├── Breadcrumbs + PageHeader
└── EmptyState + Button link + optional Button notify
    Banner? optional
```

### Future

```text
WorkflowListPage → Table|Empty|Error|Pagination + Create Dialog
WorkflowDetailPage → Tabs Definitions/Runs + StartRunDialog + Confirm cancel
→ Button Open builder navigates P6-11
```

**@jobinn/ui:** EmptyState, Button, PageHeader, Breadcrumbs, Banner, Table, DataList, Skeleton, ErrorState, Pagination, Dialog, ConfirmDialog, Toast, Tabs, FormField, Input, Select, Badge, Spinner, Tooltip, AppShell, PageFrame.

---

## 9. Data Flow

**MVP:** No `/v1` workflows calls required if entitlement map from `auth/me` says disabled — render EmptyState locally. If nav probes GET and receives 404, same Empty.

**Future:**

```mermaid
flowchart LR
  Page --> Hook --> BFF --> API["/v1/.../workflows*"]
  API --> VM --> Table
```

Start run: POST + Idempotency-Key → Toast → Runs tab invalidate.

---

## 10. Sequence Diagrams

### 10.1 MVP open

```mermaid
sequenceDiagram
  participant U as User
  participant UI as WorkflowsPage
  participant Me as auth/me entitlements
  U->>UI: Open /workflows
  UI->>Me: features.workflows?
  alt disabled
    UI-->>U: EmptyState coming soon
  else enabled Growth
    UI->>UI: Load list Table
  end
```

### 10.2 Future start run

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Detail
  participant API as P4-WF
  U->>UI: Start run + input JSON
  UI->>API: POST .../runs + Idempotency-Key
  API-->>UI: 201 Run
  UI-->>U: Toast; Runs tab refresh
```

### 10.3 Future cancel

```mermaid
sequenceDiagram
  participant U as User
  participant UI as RunsTable
  participant API
  U->>UI: Cancel → ConfirmDialog
  UI->>API: POST .../cancel
  API-->>UI: 200
  UI-->>U: Status cancelled
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph mvpView["MVP viewport"]
    PH[PageHeader Workflows]
    ES[EmptyState Coming soon + CTAs]
  end
```

Ink background; teal text link/button; no decorative DAG SVG clutter.

---

## 12. Database

**N/A at UI.** Future maps to `workflows.*` stubs (P3) via P4 DTOs. MVP writers forbidden.

---

## 13. Interfaces (view-models)

```ts
export interface WorkflowSummaryVM {
  id: string;
  name: string;
  latestVersion: number;
  updatedAtLabel: string;
  canOpenBuilder: boolean;
}

export interface WorkflowRunVM {
  id: string;
  workflowId: string;
  definitionVersion: number;
  status: 'pending'|'running'|'completed'|'failed'|'compensating'|'compensated'|'cancelled';
  createdAtLabel: string;
  finishedAtLabel?: string;
}

export interface WorkflowStepVM {
  id: string;
  name: string;
  status: string;
  attempt: number;
}
```

MVP EmptyState needs no VM list.

---

## 14. API Design (endpoints consumed)

Future catalog from [`JOBINN-P4-WF-API`](../../04-backend/workflow-engine/api.md):

| Method | Path |
|--------|------|
| POST | `/v1/projects/{projectId}/workflows` |
| POST | `/v1/projects/{projectId}/workflows/{workflowId}/definitions` |
| GET | `/v1/projects/{projectId}/workflows` |
| POST | `/v1/projects/{projectId}/workflows/{workflowId}/runs` + Idempotency-Key |
| GET | `/v1/projects/{projectId}/workflow-runs` |
| GET | `/v1/projects/{projectId}/workflow-runs/{runId}` |
| POST | `/v1/projects/{projectId}/workflow-runs/{runId}/cancel` |
| GET | `/v1/projects/{projectId}/workflow-runs/{runId}/steps` |

MVP: do not call; if called → 404 / FEATURE_DISABLED handling.

---

## 15. Events (SSE — P2-09)

MVP: no subscription required. Future: subscribe `workflow.*` when outbox events exist (P4-WF events) to patch Runs Table; reconnect Banner per shell standards. Do not invent event names beyond backend docs.

---

## 16. States

| State | Presentation |
|-------|----------------|
| MVP disabled / not entitled | EmptyState Coming soon — **success path**, not an error |
| MVP misconfig 5xx on probe | ErrorState retry (rare); prefer entitlement bit over probing |
| Future loading | Skeleton Table matching columns |
| Future empty entitled | EmptyState Create workflow → Dialog → builder |
| Future results | Table populated; Builder actions visible per RBAC |
| Future forbidden | ErrorState 403; hide Create/Start |
| Future not found | ErrorState workflow/run not found |
| Starting run | Dialog Button loading; Idempotency-Key stable |
| Cancelling | ConfirmDialog + loading |
| SSE reconnect (future detail) | Banner live paused |
| Offline | ErrorState retry |

Never show a Skeleton Table on MVP Coming soon — that implies data exists.

---

## 17. Loading

- MVP: PageHeader + EmptyState immediately; no fake delay.  
- Future list: Skeleton rows on first load; stale-while-revalidate afterward.  
- Future detail Tabs: Skeleton only for uncached tab.  
- Start run / cancel: Button loading; do not unmount Tables.  
- Builder navigation may show route-level pending indicator from Next.js — keep Jobs-like calm, no full-screen marketing loader.

---

## 18. Errors

| Condition | UI |
|-----------|-----|
| MVP not entitled | EmptyState (not ErrorState) |
| 401 | Login redirect |
| 403 | ErrorState |
| 404 when entitled | Not found ErrorState |
| 404 when not entitled | Treat as Coming soon |
| 409 idempotency | Toast; show existing run if returned |
| 422 validation | FormField in Start run Dialog |
| 429 | Toast retry-after |
| 5xx / network | ErrorState retry |
| FEATURE_DISABLED internal | EmptyState Coming soon |

Map Problem+JSON `title`/`detail` for Growth. MVP should not surface FEATURE_DISABLED codes to end users — translate to Coming soon copy.

---

## 19. Empty

**MVP copy (normative):**

| Slot | Copy |
|------|------|
| Title | Workflows coming soon |
| Body | Durable multi-step workflows ship after jobs and schedules. Use `jobs.enqueue` and schedules for automation today. |
| Primary | View roadmap |
| Secondary | Back to Jobs |

**Future empty (entitled, zero workflows):**

| Slot | Copy |
|------|------|
| Title | Create your first workflow |
| Body | Define a durable graph of steps, then start runs from this project. |
| Primary | Create workflow |

Icons: `GitBranch` or `Workflow` only if in Lucide allowlist (`06-icons.md`); otherwise `Boxes`. No emoji.

---

## 20. Keyboard

| Behavior | Spec |
|----------|------|
| MVP Tab | PageHeader → primary CTA → secondary CTA |
| Enter | Activates focused CTA |
| Future | Match Schedules: Create opens Dialog; Esc closes; Cmd/Ctrl+K “Workflows” |
| Future table | Header sort buttons; row action IconButtons labeled |
| Builder | Handled in P6-11 — this page only navigates |

---

## 21. Mobile

- MVP EmptyState stacks CTAs full-width; readable on narrow.  
- Future lists use DataList below `--bp-md`.  
- **Open builder** on small screens: Banner or Toast “The workflow builder needs a desktop viewport” + still allow detail/runs read.  
- Touch targets for Start/Cancel meet token minimums.  
- Do not ship a separate mobile canvas.

---

## 22. Security

Session only; future scopes `workflows:read|write`; entitlement before AuthZ soft-allow; cross-tenant 404.

---

## 23. Performance

MVP: zero network to WF API preferred. Future: cursor pages 25; defer steps fetch.

---

## 24. Testing

MVP: EmptyState renders; nav present/hidden per flag matrix. Future: MSW list/start/cancel; a11y Empty. Ensure no accidental writer calls in MVP build (lint forbidden import of write hooks behind FF).

---

## 25. Observability

Span `ui.workflows.view_mvp_empty`; future `ui.workflows.list|start`. Funnel metric: notify CTA clicks.

---

## 26. CI/CD

Storybook Coming soon light/dark/HC; gate FF tests; typecheck WF client only in Growth package optional.

---

## 27. Compatibility

Same browser matrix; tolerate unknown run statuses with raw Badge text.

---

## 28. Migration / rollout

1. MVP Empty route.  
2. Entitlement true → read-only list.  
3. Create + builder.  
4. Start/cancel runs.  
Never enable writers before P4 removes stub gate.

---

## 29. Future Expansion

- Template gallery (still Table/list, not card spam — or cards only as interaction for “Use template”).  
- Compensations visualization on run detail.  
- Alerts on workflow.failed ([`10-alerts.md`](./10-alerts.md)).

---

## 30. Implementation Order

1. Route + EmptyState MVP.  
2. Entitlement wiring.  
3. List Table.  
4. Detail Tabs + runs.  
5. Builder link + start/cancel.  
6. SSE.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Show SideNav item in MVP? | **Show** with Coming soon — discoverability |
| OQ-2 | Notify me mechanism | Product; Button may link status page |
| OQ-3 | Create vs jump builder | Create shell then builder |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| MVP Empty vs hide nav | Hide completely | **Show Coming soon** | Honest roadmap; fewer “where is DAG?” tickets |
| Full future spec now | Spec only at Growth | **Spec now** | Unblocks P6-11 + Phase 12 |
| 404 vs 501 page | 501 | **404/Empty** | Align P4 |
| Tables for catalog | Template card grid | **Table** | P5 law |

**Tradeoff:** Showing nav to a non-product may disappoint; mitigated by excellent Empty copy pointing to Jobs/Schedules.

---

## 33. References

- [`../../04-backend/workflow-engine/api.md`](../../04-backend/workflow-engine/api.md)  
- [`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md)  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md)  
- [`11-workflow-builder.md`](./11-workflow-builder.md)  
- [`08-schedules.md`](./08-schedules.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md)

---

## 34. Review Checklist

- [ ] Purpose: MVP coming soon + future IA frozen
- [ ] Goals cite Phase 0 WON’T / P4 stub
- [ ] Scope splits MVP vs future clearly
- [ ] Requirements P5-only, session, Table ban cards, P4-WF paths
- [ ] Architecture mermaid MVP→Growth
- [ ] Layout Empty + future list/detail
- [ ] Folder structure
- [ ] Component hierarchy
- [ ] Data flow (MVP no writers)
- [ ] Sequences MVP + start/cancel
- [ ] Mermaid layout
- [ ] Database N/A writers deferred
- [ ] View-models future
- [ ] API table P4-WF
- [ ] SSE future stance
- [ ] States/Loading/Errors/Empty
- [ ] Keyboard + Mobile (builder desktop note)
- [ ] Security entitlement
- [ ] Performance/Testing/Obs/CI
- [ ] Rollout order respects stub gate
- [ ] Decisions/tradeoffs
- [ ] References + link to builder
- [ ] Checklist `- [ ]` unchecked

---

## 35. Appendix — Entitlement matrix

| features.workflows | UI |
|--------------------|-----|
| absent/false | Coming soon Empty |
| limited/true Growth | List + builder per plan |

---

## 36. Appendix — Copy deck

| Surface | Copy |
|---------|------|
| Title | Workflows |
| MVP Empty title | Workflows coming soon |
| MVP Empty body | Durable multi-step workflows ship after jobs and schedules. Use jobs.enqueue and schedules today. |
| Primary CTA | View roadmap |
| Secondary | Back to Jobs |
| Future Empty | Create your first workflow |
| Start run | Start run |
| Cancel Confirm | Cancel this run? In-flight steps may finish or compensate per definition. |

---

## 37. Appendix — Acceptance scenarios

1. MVP user opens Workflows → sees Coming soon; no network errors.  
2. CTA Back to Jobs navigates.  
3. HC theme Empty readable.  
4. Future flag: list loads Table.  
5. Start run Idempotency double-click one run.  
6. Mobile list works; builder warns desktop.  
7. 404 probe doesn’t flash ErrorState before Empty.  
8. Member without write: hide Create.  
9. Keyboard Tab to roadmap link.  
10. Session 401 → login.

---

## 38. Appendix — Anti-patterns

- Fake DAG screenshots as if live.  
- Card template marketplace as only IA.  
- Calling write APIs in MVP.  
- Purple AI glow.  
- Embedding third-party BPMN without ADR.

---

## 39. Appendix — Accessibility

EmptyState primary Button labeled; roadmap link descriptive; future status not color-only; Tabs a11y per P5.

---

## 40. Appendix — Engineering rationale

Workflows are strategically important and product-dangerous if shipped half-real. An honest EmptyState protects PC-01 focus (jobs first) while freezing IA for builder entry. P4’s no-writers gate is a hard backend fact — UI must not paper over it with mocks that train wrong API shapes.

When Growth mounts APIs, this page becomes a boring excellent Table catalog — the right boring. Builder complexity stays in P6-11. Schedules remain the MVP time automation story.

---

## 41. Appendix — Nav discovery copy

CommandPalette: “Workflows (coming soon)” in MVP to set expectation in the result subtitle. Do not offer “Create workflow” command until FF on.

---

## 42. Appendix — Relationship map

| Surface | Role |
|---------|------|
| Jobs | Unit of work |
| Schedules | Time → enqueue job |
| Workflows | Multi-step durable graph (Growth) |
| Builder | Edit graph |
| Alerts | Notify on failures including future workflow.failed |

---

## 43. Appendix — Risk register

| Risk | Mitigation |
|------|------------|
| Users think product incomplete | Empty points to Jobs/Schedules value |
| Early builder curiosity | Link disabled or docs only |
| Spec drift vs P4 | Dual-update PR rule |

---

## 44. Appendix — Phase 12 stub test

Assert production MVP build contains Coming soon string and zero calls to `POST .../workflows` in network HAR on page load.


## 45. Appendix — MVP vs Growth wireframes (text)

### MVP
Operator lands on Workflows and sees a calm EmptyState. No skeleton table. No disabled Create that looks broken. CTAs route energy back to Jobs and Schedules — the real MVP automation surfaces.

### Growth list
Operator sees a dense Table of workflow names and versions. Create opens a minimal Dialog (name only) then navigates to Builder. Actions column: Open detail, Open builder.

### Growth detail
Tabs split definition history from run operations. Start run Dialog accepts optional JSON input. Cancel uses ConfirmDialog. Steps Drawer uses Table/DataList — not a mini-canvas.

---

## 46. Appendix — Why EmptyState is a feature

Coming soon is not a shrug; it is a product boundary control. Shipping a clickable fake builder would:

1. Train support that DAGs exist.  
2. Force stub API shapes that fight P4.  
3. Distract from PC-01 enqueue excellence.  

Honest Empty + roadmap CTA converts disappointment into expectation management. Measure CTA clicks as a Growth signal.

---

## 47. Appendix — Builder handoff contract

| From Workflows | To Builder (P6-11) |
|----------------|--------------------|
| Create shell returns `workflowId` | `/workflows/{id}/builder` |
| Open builder row action | same |
| Entitlement false | Builder route redirects to Coming soon |
| Mobile | Banner use desktop; list still works |

Builder must not invent a second catalog UI — back link returns here.

---

## 48. Appendix — Start run Dialog (future)

```text
Dialog: Start run
├── read-only workflow name + version Select (default latest)
├── FormField input Textarea JSON optional
├── help: Idempotent retries safe with same key
└── Start (primary)
```

Generate Idempotency-Key on open. On 201, close Dialog, switch to Runs tab, Toast with run id CopyButton.

---

## 49. Appendix — Steps Drawer (future)

Drawer title: Run {id}. DataList summary status/timings. Table steps: name, status, attempt, updated. Row expands optional error CodeBlock. Link “View job” when step maps to job id. SSE patches step rows when `workflow.*` events available.

---

## 50. Appendix — SSE future policy

Subscribe only on detail/runs views. Ignore high-cardinality per-step spam if backend emits too hot — debounce 500ms. MVP Empty page: no EventSource.

---

## 51. Appendix — Billing feature matrix notes

Billing API may return `features.workflows: "limited" | "full" | false`. UI:

- false → Coming soon  
- limited → list + builder with Banner upgrade for advanced nodes (if product defines)  
- full → all controls  

Never invent feature strings; read OpenAPI enum.

---

## 52. Appendix — Expanded acceptance (Growth)

1. Entitled user creates workflow shell → lands builder.  
2. Publish definition version → Definitions Table increments.  
3. Start run twice with same Idempotency-Key → one run.  
4. Cancel running → Confirm → compensated/cancelled per API.  
5. Steps Drawer shows failed step error text.  
6. Member read-only cannot Start.  
7. FF disable mid-session → Banner + Empty fallback.  
8. Deep link detail 404 → ErrorState.  
9. Mobile builder CTA → desktop message.  
10. Axe clean on Empty and list.

---

## 53. Appendix — Anti-pattern deep dive

Reject “Workflow studio” marketing heroes inside AppShell. Reject template card carousels as the only catalog (optional Growth templates must still offer Table/search). Reject calling Temporal Cloud UI iframes. Reject storing workflow definitions only in localStorage. Reject emoji status. Reject purple “AI generate workflow” as MVP affordance without separate ADR.

---

## 54. Appendix — Accessibility for Coming soon

EmptyState must include:

- `h1` via PageHeader still “Workflows”.  
- Empty title as `h2` or aria relationship per P5 EmptyState.  
- Primary CTA focusable; roadmap link has discernible name “View Jobinn workflows roadmap”.  
- Do not aria-live spam on mount.  
- HC theme: body text contrast on `--bg`.

---

## 55. Appendix — Engineering rationale (extended)

Phase 4 explicitly designs workflow-engine with **no MVP writers**. Frontend Phase 6 must mirror that honesty. Specifying future Tables now prevents a second IA redesign when Growth opens the gate. The builder doc (P6-11) absorbs canvas complexity so this page stays a catalog — Stripe-like list discipline.

Operators should feel Jobs are complete without workflows. Schedules cover time. Workflows cover multi-step durability later. Keeping SideNav visible with Coming soon answers “do you have Airflow?” with “not yet — here is the path,” which is better than a 404 route.

Phase 12 MVP implements Empty only. Growth PR flips entitlement and mounts hooks. Lint rule: `features/workflows` write hooks behind `ff_workflows_ui`.

---

## 56. Appendix — Copy variants A/B (optional)

Primary Empty body may A/B:

- A: “Durable multi-step workflows ship after jobs and schedules…”  
- B: “Today, automate with jobs and schedules. Workflow graphs are on the roadmap.”  

Both must mention jobs/schedules. Do not promise dates unless Product locks them.

---

## 57. Appendix — Traceability matrix

| UI element | Spec owner | API |
|------------|------------|-----|
| Coming soon Empty | P6-09 | none / auth me |
| Workflows Table | P6-09 | GET workflows |
| Start run | P6-09 | POST runs |
| Canvas | P6-11 | definitions publish |
| Job step link | P6-09/11 | jobs GET |

---



## 58. Appendix — Operator FAQ (normative answers)

**Q: Can I build Airflow-style DAGs in MVP?**  
A: No. Use jobs and schedules. Workflows are on the roadmap (this page).

**Q: Why is Workflows in the nav if it is empty?**  
A: Discoverability and honest roadmap. The EmptyState routes you to Jobs.

**Q: Will my Coming soon bookmarks break later?**  
A: No. The route stays `/workflows` and grows into the catalog.

**Q: Where do I edit graphs?**  
A: Workflow Builder ([`11-workflow-builder.md`](./11-workflow-builder.md)) after entitlement.

**Q: Do workflow step attempts bill as executions?**  
A: When enabled, billing meters step attempts per pricing docs — UI may Banner link Billing.

---

## 59. Appendix — Implementation snare checklist

- [ ] No MSW fixtures returning fake workflows in MVP e2e  
- [ ] No Create button without FF  
- [ ] No localStorage definition drafts presented as server truth  
- [ ] No card grid templates without Table alternative  
- [ ] Cite P4-WF-API on every Growth PR  


## 60. Appendix — Closing note for reviewers

Approve this screen when MVP EmptyState is unmistakably honest, future Table IA is complete enough for Phase 12 Growth, and the handoff to [`11-workflow-builder.md`](./11-workflow-builder.md) is explicit. Reject any PR that mounts workflow writers before Phase 4 lifts the stub gate or that replaces the catalog with card spam.


**End of JOBINN-P6-09**
