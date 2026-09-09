# P6-11 — Workflow Builder

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-11` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 · **MVP: Coming soon gate** · Full builder UX specified for Phase 12 / Growth when [`JOBINN-P4-WF-API`](../../04-backend/workflow-engine/api.md) writers mount |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/workflows/[workflowId]/builder` (canonical); entry from workflows list [`09-workflows.md`](./09-workflows.md) “Open builder” |
| **Visual** | **Ink & Signal** — cool ink/slate + electric teal; tokens only; no hardcoded colors; no purple node glow |
| **Depends on** | Phase 5 `@jobinn/ui` ([`../components/01-primitives.md`](../components/01-primitives.md)–[`03-navigation-feedback.md`](../components/03-navigation-feedback.md), [`../design-system/`](../design-system/)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`JOBINN-P4-WF-API`](../../04-backend/workflow-engine/api.md), [`JOBINN-P4-WF`](../../04-backend/workflow-engine/README.md), [`JOBINN-P3-05`](../../03-database/05-schedules-workflows-schema.md), [`JOBINN-P4-AUTH-API`](../../04-backend/auth/api.md) |
| **Auth model** | **Session cookie only** for dashboard (`jobinn_session` HttpOnly). **Never** store or send project API keys from the browser. Programmatic start/publish from CI uses API keys outside this UI. |

---

## 1. Purpose

Specify the **Workflow Builder** so Phase 12 implementers inherit a complete canvas UX without inventing IA under delivery pressure. Jobinn’s north star remains `await jobs.enqueue(...)`; workflows are a **Growth durable graph** over job steps ([`JOBINN-P4-WF`](../../04-backend/workflow-engine/README.md)). Backend MVP ships **stub / no writers**; public routes return **404 / feature-disabled**. Therefore:

1. **MVP dashboard behavior:** route may exist behind entitlement flag but must render an **EmptyState / Coming soon gate** — no fake editable canvas that posts to dead APIs.  
2. **This document:** normative **full builder** design (palette, canvas, inspector, validate, publish version) for when writers and OpenAPI mount.  
3. **Composition rule:** Prefer Phase 5 primitives (Button, Drawer, FormField, Dialog, Badge, Banner, Tabs, Toast). A **feature-local canvas** may live under `features/workflows` (SVG/div graph). Do **not** invent new `@jobinn/ui` atoms (`WorkflowNode`, `GlowEdge`) for MVP of the design system—compose primitives + local graph.

Linked from [`09-workflows.md`](./09-workflows.md) (list/runs). Builder is the **definition editor**; list page owns run tables.

**Documentation only.** No React page implementations in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| WFB-UI-G1 | Full builder IA documented before writers ship | Phase 12 can implement without redesign |
| WFB-UI-G2 | MVP gate is honest EmptyState, not a broken canvas | No calls to unmounted `/v1/.../workflows` writers |
| WFB-UI-G3 | Graph editing maps to P4 definition JSON (steps, next, compensate, fan-out) | Publish payload validates against caps |
| WFB-UI-G4 | Inspector uses FormFields in Drawer — not floating property cards | Drawer + FormField only |
| WFB-UI-G5 | Keyboard-primary edit paths for power users | Shortcut appendix + focus model |
| WFB-UI-G6 | Mobile: read-only preview or “Use desktop to edit” — no finger-paint graph MVP | Responsive rules |
| WFB-UI-G7 | Ink & Signal; tokens only; Table elsewhere for versions — no card spam | Review checklist |
| WFB-UI-G8 | Session-only browser auth | No `jk_` in builder fetches |

---

## 3. Scope

### 3.1 In scope (design now / implement when enabled)

- Route `/workflows/[workflowId]/builder` inside AppShell.  
- **MVP Coming soon gate** when entitlement off or API stubbed.  
- When enabled: three-pane builder — **Node palette** | **Canvas** | **Inspector Drawer** (Drawer may overlay right on smaller desktop).  
- Node types aligned to P4 graph model: job step, fan-out, join, sleep/wait (as delayed job), compensate edge metadata.  
- Validate client pre-check + server validate on publish.  
- Publish immutable definition version (`POST .../definitions`).  
- Version history Table (read) with open-as-read-only.  
- Dirty-state leave guards; keyboard shortcuts; a11y for palette/inspector.  
- Deep link from [`09-workflows.md`](./09-workflows.md).  
- SideNav: Workflows parent; builder not a separate top-level nav item.

### 3.2 Out of scope

- Enabling workflow writers in MVP API composition (forbidden — P4 CI gate).  
- Realtime multiplayer cursors / CRDT canvas.  
- Arbitrary custom node React components uploaded by customers.  
- BPMN 2.0 full interchange, Camunda parity.  
- Embedding Metrics/Alerts widgets on the canvas.  
- Card grids of “workflow templates” as the primary builder chrome (template picker may be a Dialog later).  
- Direct Postgres; all persistence via future `/v1/projects/{projectId}/workflows*` session BFF.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| WFB-UI-R01 | Compose Phase 5 `@jobinn/ui` for chrome; feature-local canvas only | P0 | P5-C00 |
| WFB-UI-R02 | Tokens only; no hex; no purple/glow node styles | P0 | P5-01/03 |
| WFB-UI-R03 | Session cookie auth for all builder fetches/mutations | P0 | P2-09, P4-AUTH |
| WFB-UI-R04 | MVP: if writers disabled / 404 / `JOBINN-FEATURE-DISABLED` → Coming soon EmptyState | P0 | P4-WF-API |
| WFB-UI-R05 | Publish uses Idempotency-Key; definitions immutable versions | P0 | P4-WF-API, P1-09 |
| WFB-UI-R06 | Respect definition caps: max steps 100, fan-out width 50, 256 KiB | P0 | P4-WF-API §21 |
| WFB-UI-R07 | Inspector is Drawer + FormField stack; not card mosaic | P0 | P5-C02 |
| WFB-UI-R08 | Collections (versions, validation errors) use Table/DataList | P0 | P5-10 |
| WFB-UI-R09 | Destructive discard / overwrite draft uses ConfirmDialog | P0 | P5-C03 |
| WFB-UI-R10 | Validate surfaces Problem+JSON / field errors in Inspector + error list Table | P0 | P1-06 |
| WFB-UI-R11 | Mobile `<md`: read-only graph snapshot or Banner “Use desktop to edit” | P0 | P5-08 |
| WFB-UI-R12 | No SSE required for builder MVP; optional run highlight later from P2-09 | P1 | P2-09 |
| WFB-UI-R13 | Cross-tenant / missing workflow → 404 ErrorState | P0 | PC-07 |
| WFB-UI-R14 | WCAG 2.2 AA+ for palette, inspector, dialogs; canvas has textual fallback list | P0 | P5-09 |
| WFB-UI-R15 | Link affordance from workflows list page documented in 09-workflows | P0 | P6-09 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  subgraph Shell["AppShell — P5-10"]
    Top[TopBar + Org/Project switcher]
    Nav[SideNav — Workflows]
    Main[Main#main]
  end
  Main --> Gate{Entitlement + API writers?}
  Gate -->|No MVP| Soon[EmptyState Coming soon]
  Gate -->|Yes Growth| Builder[WorkflowBuilderPage]
  Builder --> Palette[Node palette]
  Builder --> Canvas[Feature-local canvas]
  Builder --> Inspector[Drawer Inspector FormFields]
  Builder --> PublishBar[PageHeader actions Validate / Publish]
  ListPage["/workflows — 09-workflows.md"] -->|Open builder| Builder
```

**IA decisions**

| Concern | Decision |
|---------|----------|
| Builder vs list | Separate route; list owns runs Table; builder owns definition graph |
| Inspector | **Drawer** docked right on `xl+`; toggleable; FormFields only |
| Palette | Left rail inside PageFrame — not a floating glow toolbox |
| MVP gate | EmptyState with docs link; hide canvas chrome entirely |
| Draft model | Client draft until publish; server stores immutable versions only (no infinite autosave SoR unless API adds drafts later) |

---

## 6. Layout

### 6.1 MVP Coming soon gate

```text
PageFrame
├── Breadcrumbs: Workflows / {name?} / Builder
├── PageHeader title: Workflow builder
└── EmptyState
    ├── title: Workflow builder is coming soon
    ├── description: Durable multi-step workflows are designed; API writers are not mounted in MVP.
    └── secondary Button: Back to workflows (or Docs)
```

Optional Banner: “Schema and contracts exist (P3-05 / P4-WF); enablement is entitlement-gated.”

### 6.2 Full builder (Growth / Phase 12)

```text
PageFrame (flush content region allowed for canvas)
├── Breadcrumbs: Workflows / {workflow.name} / Builder
├── PageHeader
│   ├── title: {workflow.name}
│   ├── description: Definition draft · last published v{n} · project slug mono
│   └── actions: Button secondary Validate · Button primary Publish · IconButton overflow (versions, discard)
├── optional Banner (validation errors summary / entitlement / read-only mobile)
└── BuilderWorkspace CSS grid
    ├── PaletteRail (fixed width token)
    │   └── Node type list Buttons / DataList of types
    ├── CanvasRegion
    │   ├── toolbar: zoom, fit, snap toggle (IconButtons)
    │   └── feature-local canvas (SVG/HTML)
    └── Inspector host
        └── Drawer or persistent aside FormFields for selected node/edge
```

**Spacing:** Canvas background `--bg` with subtle `--border-subtle` grid (tokenized opacity)—not neon. Selected node outline `--accent` 2px; no drop-shadow glow stacks. Versions UI opens as Dialog with **Table**, not cards.

**Anti-patterns:** Node card libraries with purple gradients; minimap chrome spam; metric pills in PageHeader; embedding Alerts webhook forms on canvas.

---

## 7. Folder Structure

Per `JOBINN-P2-09` + App Router:

```text
apps/dashboard/src/
├── app/(app)/workflows/
│   ├── page.tsx                         # list — see 09-workflows.md
│   └── [workflowId]/
│       ├── page.tsx                     # workflow detail / runs (09)
│       └── builder/
│           └── page.tsx                 # composition only
└── features/workflows/
    ├── components/
    │   ├── WorkflowBuilderGate.tsx      # MVP EmptyState
    │   ├── BuilderWorkspace.tsx
    │   ├── NodePalette.tsx
    │   ├── WorkflowCanvas.tsx           # feature-local; NOT @jobinn/ui atom
    │   ├── CanvasToolbar.tsx
    │   ├── NodeInspectorDrawer.tsx
    │   ├── ValidationErrorsTable.tsx
    │   ├── PublishDefinitionDialog.tsx
    │   ├── VersionHistoryDialog.tsx
    │   └── MobileBuilderBanner.tsx
    ├── hooks/
    │   ├── useWorkflowQuery.ts
    │   ├── useDefinitionDraft.ts
    │   ├── useValidateDefinition.ts
    │   ├── usePublishDefinition.ts
    │   └── useDefinitionVersionsQuery.ts
    ├── graph/
    │   ├── draftToApiDefinition.ts
    │   ├── apiDefinitionToDraft.ts
    │   ├── validateClient.ts
    │   └── layout.ts                   # auto-layout helper
    ├── view-models/
    │   ├── builder.vm.ts
    │   └── versionList.vm.ts
    └── api.ts                           # session BFF wrappers; gated
```

**Rule:** Pages compose. Canvas is feature-local. Do not publish `WorkflowCanvas` into `@jobinn/ui` until a second consumer exists and P5 governance agrees. No hardcoded colors.

---

## 8. Component Hierarchy

```text
WorkflowBuilderPage
├── Breadcrumbs + PageHeader
├── Banner?
├── WorkflowBuilderGate? → EmptyState
└── BuilderWorkspace
    ├── NodePalette
    │   └── Buttons / list items (Job step, Fan-out, Join, Sleep, Note)
    ├── CanvasToolbar + WorkflowCanvas
    │   └── nodes + edges (local)
    ├── NodeInspectorDrawer
    │   └── Drawer
    │       ├── FormField Input (step key)
    │       ├── FormField Input (jobType)
    │       ├── FormField Select (next / compensate)
    │       ├── FormField Input number (retry overrides if API allows)
    │       └── FormField Textarea (notes — non-SoR OK if stripped on publish)
    ├── ValidationErrorsTable (Table | Empty)
    ├── PublishDefinitionDialog
    │   └── Dialog + Confirm changelog Input optional + Button Publish
    ├── VersionHistoryDialog
    │   └── Table versions + Button “View read-only”
    └── ToastRegion (shell)
```

**Named `@jobinn/ui`:** Button, Input, Select, Textarea, Badge, IconButton, Spinner, Tooltip, Table, DataList, EmptyState, ErrorState, Skeleton, Dialog, Drawer, Toast, FormField, Banner, Breadcrumbs, PageHeader, ConfirmDialog, Tabs (if inspector subsections).

Canvas internals may use `div`/`svg` with token CSS variables—still not new design-system primitives.

---

## 9. Data Flow

```mermaid
flowchart LR
  Page --> Gate{writers enabled?}
  Gate -->|no| Empty
  Gate -->|yes| DraftHook
  DraftHook --> BFF
  BFF --> API["/v1/projects/{projectId}/workflows*"]
  API --> DefDTO
  DefDTO --> GraphVM
  GraphVM --> Canvas
  GraphVM --> Inspector
  Publish --> API
  Publish --> Toast
```

- Load workflow shell + latest published definition into draft VM.  
- Edits mutate draft only.  
- Validate: client `validateClient` then optional `POST` validate if API exposes; else validate on publish.  
- Publish: `POST .../workflows/{workflowId}/definitions` + Idempotency-Key → new `version`.  
- **SSE:** Not required while editing. Future: overlay run status on nodes via P2-09 job events — separate mode “Run playback,” not default edit.

---

## 10. Sequence Diagrams

### 10.1 MVP gate

```mermaid
sequenceDiagram
  participant U as User
  participant UI as BuilderPage
  participant BFF
  participant API as P4 WF (stub)
  U->>UI: Open /workflows/{id}/builder
  UI->>BFF: GET workflow or entitlement probe
  BFF->>API: forward
  API-->>BFF: 404 or FEATURE_DISABLED
  BFF-->>UI: disabled
  UI-->>U: EmptyState Coming soon
```

### 10.2 Publish definition version (Growth)

```mermaid
sequenceDiagram
  participant U as Author
  participant UI as Builder
  participant API as P4-WF-API
  U->>UI: Validate
  UI->>UI: validateClient caps + connectivity
  alt client errors
    UI-->>U: Errors Table + Inspector highlights
  else ok
    U->>UI: Publish
    UI->>API: POST .../definitions + Idempotency-Key
    API-->>UI: 201 { version }
    UI-->>U: Toast “Published v{n}”; clear dirty
  end
```

### 10.3 Select node → inspect

```mermaid
sequenceDiagram
  participant U as Author
  participant C as Canvas
  participant D as Inspector Drawer
  U->>C: Click node
  C->>D: selection = nodeId
  D-->>U: FormFields bound to draft step
  U->>D: Edit jobType
  D->>C: draft update; edge labels refresh
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart LR
  subgraph desktop["Desktop builder viewport"]
    P[Palette]
    C[Canvas]
    I[Inspector Drawer]
  end
  PH[PageHeader Validate Publish] --> desktop
```

```mermaid
flowchart TB
  subgraph mvp["MVP viewport"]
    H[PageHeader]
    E[EmptyState Coming soon]
  end
```

Ink surfaces: `--bg`, `--bg-elevated` for Drawer/Dialog, `--border-subtle` grid, `--accent` selection. No purple, no glow, no cream/terracotta.

---

## 12. Database

**N/A at UI.** Persist via workflow-engine → `workflows.*` per [`JOBINN-P3-05`](../../03-database/05-schedules-workflows-schema.md) when writers enabled. UI maps definition JSON sketch from P4 README §25.1 (`entry`, `steps`, `fanOut`, `join`). Do not invent columns like `canvas_x` into SoR unless API accepts layout metadata; prefer storing layout in a namespaced `ui` field **only if** OpenAPI documents it—otherwise keep layout client-ephemeral or in local draft storage keyed by workflow id (document privacy: no secrets in localStorage drafts).

---

## 13. Interfaces (view-models)

```ts
export type BuilderGate = 'coming_soon' | 'ready' | 'forbidden' | 'not_found';

export type NodeKind = 'job' | 'fan_out' | 'join' | 'sleep' | 'note';

export interface CanvasNodeVM {
  id: string;                 // stable client id
  kind: NodeKind;
  stepKey: string;            // definition key
  jobType?: string;
  label: string;
  x: number;
  y: number;
  selected: boolean;
  validationErrorIds: string[];
}

export interface CanvasEdgeVM {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  edgeKind: 'next' | 'compensate' | 'fan' | 'join';
}

export interface BuilderDraftVM {
  workflowId: string;
  name: string;
  entryStepKey: string | null;
  nodes: CanvasNodeVM[];
  edges: CanvasEdgeVM[];
  dirty: boolean;
  basedOnVersion: number | null;
}

export interface ValidationErrorVM {
  id: string;
  path: string;               // e.g. steps.validate.jobType
  message: string;
  nodeId?: string;
}

export interface DefinitionVersionRowVM {
  version: number;
  publishedAtLabel: string;
  publishedByLabel: string;
  stepCount: number;
  canOpenReadOnly: boolean;
}

export interface PublishResultVM {
  version: number;
}
```

Align `jobType` / step keys with API definition sketch; strip `note` nodes on publish unless API supports comments.

---

## 14. API Design (endpoints consumed — future)

Cite [`JOBINN-P4-WF-API`](../../04-backend/workflow-engine/api.md). **MVP: unmounted.**

| Action | Method / path | Notes |
|--------|---------------|-------|
| Get workflow | `GET /v1/projects/{projectId}/workflows/{workflowId}` | Shell metadata |
| List workflows | `GET /v1/projects/{projectId}/workflows` | From 09 list page |
| Create workflow shell | `POST /v1/projects/{projectId}/workflows` | List page primarily |
| Publish definition | `POST .../workflows/{workflowId}/definitions` | Immutable version; builder primary |
| List runs | `GET .../workflow-runs` | 09-workflows, not builder |
| Start run | `POST .../workflows/{workflowId}/runs` | Idempotency-Key; list/detail CTA |
| Cancel run | `POST .../workflow-runs/{runId}/cancel` | 09 |
| Steps | `GET .../workflow-runs/{runId}/steps` | Detail |

Errors: `JOBINN-FEATURE-DISABLED`, `JOBINN-VALIDATION-*`, `JOBINN-CONFLICT-STATE`, `JOBINN-NOT_FOUND-WORKFLOW_RUN`, 404 hide strategy for public beta.

Builder must treat 404 on probe as Coming soon during MVP—not a scary crash.

---

## 15. Events

| Kind | Handling |
|------|----------|
| UI | `draft.dirty`, `definition.published`, `validation.failed` → Toast / Banner |
| Domain outbox | `jobinn.workflows.*` Growth only — builder does not subscribe for edit |
| SSE | Optional future run-playback mode merges job step updates per P2-09; off by default |

Audit on publish server-side when enabled; UI does not POST audit.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Coming soon (MVP) | EmptyState gate; no canvas |
| Loading | Skeleton PageHeader + muted canvas placeholder |
| Ready clean | Canvas + palette; Publish disabled or secondary “Published” |
| Ready dirty | Publish enabled; leave guard |
| Validating | Validate Button loading |
| Validation failed | Banner + errors Table; nodes marked; Inspector shows first error |
| Publishing | Primary Button loading; block navigation |
| Read-only version | Banner “Viewing v{n}”; palette disabled; “Restore to draft” Confirm |
| Forbidden | ErrorState 403 |
| Not found | ErrorState 404 |
| Mobile edit attempt | Banner + read-only snapshot or Empty “Use desktop to edit” |
| Offline | ErrorState retry |
| Feature disabled mid-session | Revert to Coming soon Banner |

Selection Badge/outline uses `--accent`; error outline `--tone-danger`.

---

## 17. Loading

- Gate probe first (entitlement + GET).  
- If ready: load definition into draft; show Skeleton until graph hydrated.  
- Version Dialog: Skeleton Table.  
- No fake Progress for publish under a few seconds; Button loading sufficient.  
- Prefer keeping canvas mounted on Inspector open (Drawer overlay) to avoid relayout flash.

---

## 18. Errors

| HTTP / code | UI |
|-------------|-----|
| 401 | Shell login redirect |
| 403 | ErrorState |
| 404 / FEATURE_DISABLED | Coming soon EmptyState (MVP) or not found if entitlement says enabled but missing id |
| 422 validation | Errors Table + node highlights |
| 409 conflict | Toast; offer reload published version |
| 413 / size cap | Toast citing 256 KiB / max steps |
| Network | ErrorState retry |

Never show stack traces. Never send draft via API key header from browser.

---

## 19. Empty

- **MVP gate:** primary EmptyState (see §6.1).  
- **Palette empty search:** “No node types match.”  
- **No selection:** Inspector Empty “Select a step on the canvas.”  
- **No validation errors:** hide errors Table or Empty “No issues.”  
- **Version history empty:** “No published versions yet.”  

Icons: `GitBranch` / `Workflow` from Lucide allowlist; no emoji.

---

## 20. Keyboard

| Shortcut / behavior | Spec |
|---------------------|------|
| Tab | Palette → canvas region → inspector fields → header actions |
| Arrow keys in palette | Move type highlight; Enter places node at canvas center / last drop |
| Delete / Backspace | Deletes selected node/edge with Confirm if connected |
| Cmd/Ctrl+S | Validate + prompt Publish (or Publish if clean validate) — prevent browser save |
| Cmd/Ctrl+Enter | Publish when dirty and valid |
| Esc | Clear selection; close Drawer if focus inside and policy allows |
| Cmd/Ctrl+Z / Shift+Z | Undo/redo draft local stack (document depth limit e.g. 50) |
| `?` | Shortcuts Dialog |
| Cmd/Ctrl+K | CommandPalette “Workflows” / current workflow |

Canvas must not trap focus forever; provide “Skip to inspector” link for a11y.

---

## 21. Mobile

Per [`08-responsive-rules.md`](../design-system/08-responsive-rules.md):

- **`<md`:** Do **not** ship freeform graph editing. Show Banner: “Workflow editing requires a desktop browser.” Offer read-only list of steps as **DataList** (step key, jobType, next) generated from draft/published definition.  
- Primary actions: Back to workflows; optional “Open published version details.”  
- Touch canvas editing deferred Growth.  
- Dialogs for version history still usable.

---

## 22. Security

- Session only; CSRF on mutations.  
- No API keys in builder.  
- Definition JSON may reference job types and compensate chains — treat as org-sensitive; no public share links MVP.  
- Local draft cache: if used, origin-scoped; purge on logout; never store secrets/payloads with credentials.  
- RBAC: write requires workflows:write / admin per OpenAPI; read-only users get Banner + disabled Publish.  
- Cross-tenant ids → 404.  
- Validate client caps to avoid huge POST bodies.

---

## 23. Performance

- Virtualize palette if types grow large (unlikely MVP).  
- Canvas: prefer transform-based pan/zoom; avoid re-rendering entire SVG on each Inspector keystroke—bind FormField debounce ~100–150ms into draft.  
- Cap undo stack.  
- Definition size warning before hitting 256 KiB.  
- Do not open EventSource per builder tab.

---

## 24. Testing

| Layer | Cases |
|-------|-------|
| Unit | draft↔API definition mappers; validateClient caps; entry connectivity |
| Component | Gate EmptyState; Inspector FormFields; Publish Dialog |
| Integration | (Growth) edit → validate → publish → version Table |
| A11y | axe on gate + inspector; keyboard delete confirm |
| Contract | MSW FEATURE_DISABLED; Growth OpenAPI fixtures |
| RBAC | Member read-only |
| Mobile | Banner + DataList steps |

Reducer/graph pure tests may live alongside; do not require writers in MVP CI beyond gate.

---

## 25. Observability

Spans: `ui.workflows.builder.open`, `ui.workflows.builder.validate`, `ui.workflows.builder.publish` with `project_id`, `workflow_id`, `definition_version`, `request_id`. Measure Coming soon hit rate to know demand. Do not log full definition bodies at info.

---

## 26. CI/CD

- Lint ban hex in `features/workflows`.  
- Typecheck against contracts when OpenAPI package exists (may be empty MVP).  
- Visual Storybook: Gate EmptyState; Inspector Drawer light/dark/HC.  
- Guardrail: builder page must not import disabled writer ports from server packages.  
- Playwright: MVP asserts EmptyState; Growth tagged `@growth` publish path.

---

## 27. Compatibility

- Last two Chrome/Firefox/Safari/Edge **desktop** for edit.  
- Safari mobile: read-only path.  
- Tolerate unknown definition fields on read.  
- Density affects Inspector FormField spacing; canvas grid remains tokenized.

---

## 28. Migration / rollout

1. Ship route + Coming soon gate behind `ff_workflows_nav` (list may also soft-hide).  
2. When P4 writers + entitlement: enable read-only definition view.  
3. Enable palette + canvas edit + validate client.  
4. Enable publish + version history.  
5. Optional run-playback SSE mode later.  

Never enable Publish while API returns FEATURE_DISABLED.

---

## 29. Future Expansion

- Auto-layout algorithms beyond simple layered.  
- Template Dialog (still Table/list, not card mall).  
- Collaborative editing.  
- Simulate run dry-run API.  
- Visual compensate path highlighter.  
- Link step → job type catalog from workers.  
- Open node → Metrics deep link filtered by jobType.

---

## 30. Implementation Order

1. Route + gate EmptyState + breadcrumbs link from [`09-workflows.md`](./09-workflows.md).  
2. Read-only definition → DataList steps (shared with mobile).  
3. Canvas render published graph (no edit).  
4. Palette + create/select nodes + Inspector Drawer.  
5. Edges next/compensate + entry marker.  
6. validateClient + errors Table.  
7. Publish Dialog + Idempotency-Key.  
8. Version history Table + read-only open.  
9. Keyboard undo/redo + a11y skip links.  
10. Mobile Banner lock.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Persist canvas x/y in definition `ui` metadata? | Only if OpenAPI allows; else ephemeral |
| OQ-2 | Separate draft resource API? | Client draft until publish MVP Growth |
| OQ-3 | Validate endpoint distinct from publish? | Prefer publish-time validation if no dedicated route |
| OQ-4 | Note nodes in SoR? | Strip on publish unless documented |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Spec full builder before writers | Wait for Phase 12 blank slate | **Spec now** | Prevents IA thrash; MVP gate honest |
| New `@jobinn/ui` WorkflowNode | Design-system atom early | **Feature-local canvas** | One consumer; P5 governance |
| Mobile full editor | Touch graph MVP | **Read-only / use desktop** | Precision + a11y cost |
| Autosave server drafts | Every keystroke POST | **Publish versions only** | Matches immutable definition model |
| Card template gallery as home | Template cards | **Reject as primary** | P5 card policy; Dialog list OK later |
| SSE while editing | Live multiplayer | **Off** | P2-09 budget for jobs observation |
| Fake canvas posting to 404 | Demo theater | **Coming soon EmptyState** | Trust |

---

## 33. References

- [`./09-workflows.md`](./09-workflows.md) — list/runs; entry CTA “Open builder”  
- [`../../04-backend/workflow-engine/api.md`](../../04-backend/workflow-engine/api.md) — `JOBINN-P4-WF-API`  
- [`../../04-backend/workflow-engine/README.md`](../../04-backend/workflow-engine/README.md) — definition sketch, caps, disabled writers  
- [`../../03-database/05-schedules-workflows-schema.md`](../../03-database/05-schedules-workflows-schema.md)  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md) — Drawer, Table, Dialog, FormField  
- [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md), [`08-responsive-rules.md`](../design-system/08-responsive-rules.md)

---

## 34. Review Checklist

- [ ] Purpose states MVP gate + full builder for Phase 12
- [ ] Goals measurable; Ink & Signal; no purple/glow
- [ ] Scope excludes enabling writers in MVP
- [ ] Requirements cite P4-WF-API deferred writers and P5
- [ ] Architecture links 09-workflows list → builder
- [ ] Layout includes Coming soon + three-pane builder
- [ ] Folder structure: feature-local canvas, not new ui atoms
- [ ] Component hierarchy names Phase 5 pieces + local canvas
- [ ] Data flow / gate / publish clear
- [ ] Sequence diagrams for gate, publish, inspect
- [ ] Mermaid layout present
- [ ] Database N/A; P3-05 / definition sketch cited
- [ ] View-models map to definition JSON
- [ ] API table matches P4-WF-API future catalog
- [ ] Events / SSE stance documented
- [ ] States / Loading / Errors / Empty specified
- [ ] Keyboard + Mobile (desktop-only edit) covered
- [ ] Security session-only; caps enforced
- [ ] Performance / Testing / Observability / CI
- [ ] Compatibility / rollout / future / order
- [ ] Open questions + decisions with tradeoffs
- [ ] References include 09-workflows.md
- [ ] Checklist left unchecked for parent Phase 6 gate

---

**End of JOBINN-P6-11**


---

## 35. Appendix — Node palette catalog

| Palette item | Kind | Maps to definition | Inspector fields |
|--------------|------|--------------------|------------------|
| Job step | `job` | `steps[key].jobType`, `next`, `compensate?` | stepKey, jobType, next, compensate |
| Fan-out | `fan_out` | `fanOut` + child jobType | stepKey, childJobType, width hint |
| Join | `join` | `join` policy | stepKey, policy `all_succeeded` \| `all_settled` \| `quorum_n` |
| Sleep / wait | `sleep` | step that enqueues delayed resume job | duration FormField → ISO duration / seconds per API |
| Note | `note` | UI-only | text; stripped on publish unless API says otherwise |

Entry step: Badge on canvas + Select in PageHeader or Inspector workflow-level section “Entry step.”

Compensation: edge kind `compensate` drawn with dashed `--border-subtle` stroke (token), not red glow.

---

## 36. Appendix — Copy deck (Ink & Signal tone)

| Surface | Copy |
|---------|------|
| Coming soon title | Workflow builder is coming soon |
| Coming soon body | Durable multi-step workflows are specified in Jobinn’s workflow engine. API writers are not mounted in MVP—enqueue jobs today; compose graphs when enabled. |
| Back CTA | Back to workflows |
| Validate Toast ok | Definition looks valid |
| Validate failed Banner | Fix {n} issues before publishing |
| Publish Dialog title | Publish definition version |
| Publish body | Publishing creates immutable version v{n+1}. In-flight runs keep their pinned version. |
| Publish success | Published definition v{n} |
| Discard Confirm | Discard draft changes? Unpublished edits will be lost. |
| Mobile Banner | Use a desktop browser to edit this workflow. You can review steps below. |
| Inspector empty | Select a step on the canvas to edit its properties. |
| Forbidden | You do not have permission to edit workflows in this project. |
| Cap error | Definitions allow at most 100 steps (or 256 KiB). |

Tone: calm, precise. No “magic AI workflow” hype. No emoji.

---

## 37. Appendix — Definition mapping example

P4 sketch:

```json
{
  "name": "onboard-user",
  "version": 1,
  "entry": "validate",
  "steps": {
    "validate": { "jobType": "user.validate", "next": "provision" },
    "provision": { "jobType": "user.provision", "next": "notify", "compensate": "deprovision" },
    "notify": { "jobType": "user.notify", "next": null },
    "deprovision": { "jobType": "user.deprovision", "next": null }
  },
  "fanOut": {},
  "join": {}
}
```

Builder draft shows four job nodes + compensate edge `provision → deprovision`. Publish increments version; `name` remains workflow shell property when API separates shell vs definition.

---

## 38. Appendix — Acceptance scenarios

1. **MVP gate:** User opens builder → EmptyState; network tab shows no infinite retry storm.  
2. **Link from list:** From `/workflows`, “Open builder” navigates to `/workflows/{id}/builder`.  
3. **Growth edit:** Add job nodes, connect next, set entry, Validate ok.  
4. **Cap breach:** 101st node → client error before POST.  
5. **Publish:** Idempotent publish returns version; dirty clears; versions Table lists row.  
6. **Read-only version:** Open v1 → Banner; cannot Publish without “Restore to draft.”  
7. **Keyboard:** Delete node → Confirm; Cmd+S opens publish path when valid.  
8. **Mobile:** Banner + DataList steps; no drag handles.  
9. **SESSION 401:** Mid-edit → login; draft loss Confirm messaging if local draft exists.  
10. **Theme:** Dark/HC; selection accent remains tokenized teal, not purple glow.  
11. **Member:** Can view read-only; Publish hidden.  
12. **FEATURE_DISABLED flip:** Entitlement removed → soft Banner + gate without wiping nav entirely if list still visible.

---

## 39. Appendix — Anti-patterns (reject in review)

- Shipping an editable canvas that POSTs to 404 and swallows errors.  
- Adding `WorkflowNode` to `@jobinn/ui` without a second consumer / RFC.  
- Purple neon edges, particle glow, glassmorphism toolbars.  
- Card grid of templates as the first viewport of the builder.  
- Embedding webhook Alerts configuration inside inspector.  
- Using project API keys from the browser to “preview runs.”  
- Offset pagination for versions if API is cursor-based.  
- `window.confirm` instead of ConfirmDialog.  
- Hardcoded hex grid lines.  
- Infinite autosave hammering definitions endpoint.  
- Mobile finger-paint MVP that fails a11y.

---

## 40. Appendix — Accessibility deep dive

- One `h1` via PageHeader.  
- Palette items are Buttons with names “Add job step,” not icon-only.  
- Canvas: provide parallel **Steps DataList** always available via Tabs “Canvas | List” for AT users (recommended P0 for Growth).  
- Inspector FormField labels include step key.  
- Validation errors Table rows are links that focus the node + inspector field.  
- Focus return after Dialogs.  
- Reduced motion: disable canvas inertia pan animations when `prefers-reduced-motion`.  
- Contrast: dashed compensate edges still ≥ 3:1 against `--bg` or add non-color label.

---

## 41. Appendix — Engineering rationale

Workflow Builder is the highest-risk Phase 6 surface for design theater: empty canvases, fake nodes, and glow kits that fight Ink & Signal. By specifying the full UX now—while mandating an honest Coming soon gate—we let Phase 12 implement against a frozen IA the moment [`JOBINN-P4-WF-API`](../../04-backend/workflow-engine/api.md) writers mount.

Feature-local canvas keeps `@jobinn/ui` lean. Inspector-as-Drawer keeps property editing consistent with Jobs payload inspection patterns. Immutable publish matches the engine’s pinned `definition_version` on runs, preventing silent graph edits from rewriting history mid-flight.

Session-only auth keeps XSS from becoming a workflow-definition supply-chain incident. Mobile read-only acknowledges that graph editors are precision tools; forcing a degraded touch editor would create support debt without Growth demand proof.

SSE remains the live observation path for jobs ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)); the builder is an authoring surface first. Run playback can layer later without changing publish semantics.

Implementers should treat Coming soon as a product feature, not a placeholder bug. When enabling edit mode, follow implementation order and caps. Link persistently from [`09-workflows.md`](./09-workflows.md) so list and builder never diverge in naming or RBAC expectations. Prefer Problem+JSON text over custom error novels. Prefer tokens over trend colors. Prefer Tables for versions over trophy cards.

Ship the gate in MVP. Ship the canvas when writers are real. Do not mix those milestones.

---

## 42. Appendix — Relationship to 09-workflows & Alerts

| Surface | Owns | Builder interaction |
|---------|------|---------------------|
| [`09-workflows.md`](./09-workflows.md) | List, run Table, start/cancel | CTA **Open builder**; shows published version badge |
| This doc | Definition graph authoring | Publishes versions consumed by start run |
| [`10-alerts.md`](./10-alerts.md) | Webhook endpoints | May filter `jobinn.jobs.job.failed.v1` including workflow step jobs later — not configured inside builder |
| Job Details | Attempt logs | Deep link from run step row (09), not from canvas MVP |

Builder PageHeader must not duplicate the runs Table—send users back to 09 for execution ops.

