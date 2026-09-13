# JOBORC-P6-08 — Scheduler (Schedules)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-08` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/schedules` |
| **SideNav id** | `schedules` |
| **Visual** | **Ash & Lime** — Table of schedules + create Drawer; MetricCards optional |
| **Depends on** | P4 schedules API when productized, Ash & Lime forms |
| **Auth** | Session cookie only |
| **Build order** | **#8** |

---

## 1. Purpose

**Scheduler** manages cron/interval schedules that enqueue jobs on a cadence. Operators list schedules, pause/resume, inspect next run, and create/edit via Drawer. Ash & Lime: PageFrame + Table (primary) + optional MetricCards (active/paused counts). Coming-soon gate if writers unmounted.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| SCH-G1 | List schedules cursor Table | Table |
| SCH-G2 | Create/edit Drawer RHF+Zod | POST/PATCH |
| SCH-G3 | Pause/resume | Switch |
| SCH-G4 | Show cron + next run | columns |
| SCH-G5 | Honest feature gate | EmptyState |

---

## 3. Scope

**In:** CRUD UX, filters, states, link to recent jobs of schedule type.  
**Out:** Full calendar product; timezone wizard complexity beyond Select; workflow builder.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| SCH-R01 | Columns: name, cron/interval, queue, jobType, nextRun, paused, actions | P0 |
| SCH-R02 | Create Drawer | P0 |
| SCH-R03 | Validate cron UX helper | P1 |
| SCH-R04 | Feature flag EmptyState if API 404 | P0 |
| SCH-R05 | PageFrame template | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb / Title: Scheduler / Description
  Primary Actions: Create schedule
  Filters: Search + paused
  Content: MetricCards? + Table + Drawer
```

**ADR-P6-08-001** — Table over calendar MVP.  
**ADR-P6-08-002** — Gate when backend stubbed.

---

## 6. Folder Structure

```text
app/(app)/schedules/page.tsx
features/schedules/*
```

---

## 7. Component Hierarchy

```text
SchedulesPage
├── PageFrame
│   ├── Filters
│   ├── Table + StatusBadge
│   └── ScheduleFormDrawer
└── ConfirmDialog
```

---

## 8. Data Flow

`GET/POST/PATCH .../schedules` via BFF.

---

## 9. Sequence

Create → validate → POST → invalidate list → Toast.

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  F[Filters]
  T[Schedules Table]
  D[Drawer form]
  F --> T
  T --> D
```

---

## 11. Database

N/A — cite P3 schedules schema via P4.

---

## 12. Interfaces

```ts
export interface ScheduleRowVM {
  id: string;
  name: string;
  expression: string;
  queue: string;
  jobType: string;
  nextRunAt: string | null;
  paused: boolean;
  timezone: string;
}
```

---

## 13. API Design

P4 schedules endpoints when published.

---

## 14. Events

Poll next-run; Toast on mutate.

---

## 15. Security

Session; CSRF; RBAC.

---

## 16. Performance

Cursor pages.

---

## 17. Testing

Validation, pause, feature gate, empty.

---

## 18. Future Expansion

Calendar view; catch-up policies UI.

---

## 19. Implementation Order

Build **#8** after Job Details (per frozen order).

---

## 20–21. Layout & States

PageFrame; Cards only for metrics/forms; loading/empty/error/offline/permission/no-results; realtime optional.

---

## 22–25. Checklist

Ash & Lime; Table primary; Drawer forms; build #8; SideNav Scheduler.

**End of P6-08.**
