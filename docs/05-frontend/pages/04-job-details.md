# JOBINN-P6-04 — Job Details

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-04` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/jobs/[jobId]` |
| **SideNav** | via Jobs (breadcrumb) |
| **Depends on** | [`03-jobs.md`](./03-jobs.md), P2-09 SSE, P4 jobs/timeline APIs, P5 Ash & Lime patterns (Timeline, JSONViewer, LogViewer, Tabs) |
| **Visual** | **Ash & Lime** — **two-column enterprise layout**; Cards for panels (16px); not a job card gallery |
| **Build order** | **#7** |
| **Rule** | Documentation only. |

---

## 1. Purpose

**Job Details** is the diagnosis surface of PC-01: inspect a single job’s overview, timeline, logs, payload, metadata, attempts, and dependencies; then **Retry** (replay), **Cancel**, or **Replay**-labeled flows as API allows. Live status updates via SSE while the page is mounted.

Layout is **two-column enterprise**: primary column (overview + timeline + logs/payload tabs), secondary column (metadata, attempts, dependencies, actions). Ash & Lime Cards wrap panels; the job itself is never presented as a masonry card among peers.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| JD-G1 | Full job observation without leaving shell | Overview + tabs |
| JD-G2 | Attempt timeline honest | Timeline pattern |
| JD-G3 | Logs + payload inspectable | LogViewer + JSONViewer |
| JD-G4 | Mutations Retry/Cancel with confirm | ConfirmDialog + Toast |
| JD-G5 | SSE live status | Live chip |
| JD-G6 | Two-column ≥ lg; stack mobile | P5-10 |

---

## 3. Scope

**In:** header actions; overview; timeline; logs; payload JSON; metadata; attempts; dependencies; states; keyboard.  
**Out:** Editing payload as source of truth; inventing retry math; Grafana embeds.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| JD-FR-01 | Load job by id; 404 ErrorState | P0 |
| JD-FR-02 | StatusBadge + queue + type + timestamps | P0 |
| JD-FR-03 | Primary actions: Retry, Cancel (RBAC) | P0 |
| JD-FR-04 | Timeline from API | P0 |
| JD-FR-05 | Logs panel (attempt-scoped) | P0 |
| JD-FR-06 | Payload JSONViewer read-only | P0 |
| JD-FR-07 | Metadata key/value | P0 |
| JD-FR-08 | Attempts list/table | P0 |
| JD-FR-09 | Dependencies section if present | P1 |
| JD-FR-10 | SSE update status/timeline tips | P0 |
| JD-FR-11 | Breadcrumb Jobs → preserve filters | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb: Overview / Jobs / {jobId short}
  Title: Job {shortId} + StatusBadge
  Description: jobType · queue
  Primary Actions: Retry | Cancel | Copy id
  Filters: none (Tabs act as section switch on narrow)
  Content two-column:
    Main (8): Overview Card | Tabs(Timeline, Logs, Payload)
    Aside (4): Actions Card | Metadata | Attempts | Dependencies
```

**ADR-P6-04-001** — Two-column enterprise (aside ≥ lg).  
**ADR-P6-04-002** — Retry label → `POST .../replay`.  
**ADR-P6-04-003** — Payload never editable in MVP detail.

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(app)/jobs/[jobId]/page.tsx
apps/dashboard/src/features/jobs/
  components/{JobDetailHeader,JobOverview,JobTimeline,JobLogs,JobPayload,JobMetaAside,JobAttempts}.tsx
  hooks/{useJobDetailQuery,useJobDetailLive,useJobMutations}.ts
  view-models/jobDetailVM.ts
```

---

## 7. Component Hierarchy

```text
JobDetailsPage
├── PageFrame
│   ├── Breadcrumb
│   ├── Title + StatusBadge + LiveChip
│   ├── Description
│   ├── Primary Actions (Button, Button danger)
│   └── Content Grid
│       ├── Col main
│       │   ├── Card Overview
│       │   └── Card Tabs
│       │       ├── Timeline
│       │       ├── LogViewer
│       │       └── JSONViewer
│       └── Col aside
│           ├── Card Actions summary
│           ├── Card Metadata
│           ├── Card Attempts Table
│           └── Card Dependencies
└── ConfirmDialog
```

---

## 8. Data Flow

```mermaid
flowchart LR
  Page --> Q[useJobDetailQuery]
  Q --> Job[GET job]
  Q --> TL[GET timeline]
  Q --> Logs[GET logs/attempts]
  Live --> SSE
  Mut --> cancel/replay
```

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as JobDetail
  participant A as /v1
  participant S as SSE
  U->>P: open job
  P->>A: GET job + timeline
  S-->>P: job.failed
  P-->>U: status badge updates
  U->>P: Retry confirm
  P->>A: POST replay
  A-->>P: new attempt / Toast
```

---

## 10. Layout Mermaid

```mermaid
flowchart LR
  subgraph lg["≥ lg 12-col"]
    M[Main 8 — overview + tabs]
    A[Aside 4 — meta + attempts]
  end
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface JobDetailVM {
  id: string;
  jobType: string;
  queue: string;
  status: JobStatus;
  payload: unknown;
  metadata: Record<string, string | number | boolean | null>;
  attempts: AttemptVM[];
  dependencies?: DependencyVM[];
  timeline: TimelineEventVM[];
  live: LiveConnectionVM;
  permissions: { canCancel: boolean; canReplay: boolean };
}
```

---

## 13. API Design

| Call | Use |
|------|-----|
| `GET .../jobs/{jobId}` | Detail |
| `GET .../jobs/{jobId}/timeline` | Timeline |
| Attempt logs endpoints as P4 | LogViewer |
| `POST .../cancel` | Cancel |
| `POST .../replay` | Retry |

---

## 14. Events

SSE `job.*` merges into detail VM. Toast on mutation success/fail.

---

## 15. Security

Session; CSRF; RBAC; escape JSON/logs; no API keys.

---

## 16. Performance

Parallel fetch; don’t refetch full payload on every SSE (status/timeline only); large JSON virtualize/collapse.

---

## 17. Testing

404, retry confirm, cancel, SSE, forbidden actions, tab a11y, reduced motion.

---

## 18. Future Expansion

Diff payloads across attempts; flame charts (Growth); related workflow run link.

---

## 19. Implementation Order

Build **#7** after Jobs list. Overview+actions → timeline → logs/payload → SSE.

---

## 20. Layout

PageFrame; Cards 16px; aside sticky optional on xl.

---

## 21. States

| State | Behavior |
|-------|----------|
| Loading | Skeleton two-column |
| Empty | N/A (404 instead) |
| Error / 404 | ErrorState |
| Offline | Banner; last known |
| Permission | Actions disabled |
| No results | Empty logs / empty deps sections |
| Realtime | Live chip |

---

## 22. Loading / Errors / Empty

Section empty for logs (“No logs for this attempt”). Global 404 for missing job.

---

## 23. Keyboard

| Key | Action |
|-----|--------|
| `r` | Retry (if allowed) |
| Esc | Close dialog |
| `[` | Back to jobs |
| Tabs arrow | Tablist |

---

## 24. Mobile

Stack aside below main; actions sticky bottom bar optional; Tabs full width.

---

## 25. Review Checklist

- [ ] Two-column enterprise  
- [ ] Retry→replay  
- [ ] JSONViewer / LogViewer / Timeline from catalog  
- [ ] Ash & Lime Cards for panels only  
- [ ] SSE documented  

**End of P6-04.**
