# JOBINN-P6-07 — Logs Explorer

> **CUT — deferred.** No standalone logs-explorer backend in MVP alignment. Remove from SideNav and §19 build order. Job-detail attempt logs remain on [`04-job-details.md`](./04-job-details.md). Do not ship coming-soon theater.

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-07` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Cut / deferred** — no backend in MVP alignment |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/logs` — **not shipped** |
| **SideNav id** | `logs` (removed from nav) |
| **Visual** | **Ash & Lime** — filters + **LogViewer** / Table; mono JetBrains for lines |
| **Depends on** | P5 LogViewer, P4 logs/metrics APIs, Job Details logs first-path |
| **Auth** | Session cookie only |
| **Build order** | **Not in §19** (cut) |

---

## 1. Purpose

**Logs Explorer** lets operators search and stream **product job/attempt logs** across the project — denser than Job Details alone. Attempt-centric diagnosis remains available on Job Details; this page is the cross-job explorer. Not Loki/Grafana.

Ash & Lime: PageFrame, filter toolbar (optional Card wrap), LogViewer pattern, link-out to Job Details.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| LOG-G1 | Filter by queue, job, level, time | URL sync |
| LOG-G2 | Readable mono log lines | LogViewer |
| LOG-G3 | Deep link to job | `/jobs/[id]` |
| LOG-G4 | Honest empty / no-results | EmptyState |
| LOG-G5 | No ops log backends in chrome | P2-13 |

---

## 3. Scope

**In:** search, filters, virtualized log list, cursor/time pagination, states.  
**Out:** Cluster syslog; editing logs; rainbow severity themes beyond semantic tokens.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| LOG-R01 | Filters: q, level, queue, jobId, range | P0 |
| LOG-R02 | LogViewer with level Badge | P0 |
| LOG-R03 | Click job id → detail | P0 |
| LOG-R04 | Session auth | P0 |
| LOG-R05 | Soft-gate if API not ready | P1 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb / Title: Logs / Description
  Primary Actions: Refresh
  Filters: Search, level, queue, time
  Content: Card → LogViewer | Table hybrid
```

**ADR-P6-07-001** — Product logs only.  
**ADR-P6-07-002** — Prefer Job Details for single-attempt deep dive.

---

## 6. Folder Structure

```text
app/(app)/logs/page.tsx
features/logs/*
```

---

## 7. Component Hierarchy

```text
LogsPage
├── PageFrame
│   ├── Filters
│   └── Card → LogViewer / virtual list
└── EmptyState | ErrorState
```

---

## 8. Data Flow

BFF → logs list/query API (P4 when published). Optional live tail later.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as Logs
  participant A as /v1
  U->>P: filter level=error
  P->>A: GET logs
  A-->>P: lines
  U->>P: open job
```

---

## 10. Layout

Full-width LogViewer under filters; sticky filter bar.

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface LogLineVM {
  id: string;
  ts: string;
  level: "debug" | "info" | "warn" | "error";
  message: string;
  jobId?: string;
  queue?: string;
}
```

---

## 13. API Design

Cite P4 logs endpoints when SoT; else soft-gate UI.

---

## 14. Events

Poll or manual refresh; future SSE log tail carefully rate-limited.

---

## 15. Security

Redact secrets in viewer; session; RBAC.

---

## 16. Performance

Virtualize long lists; cap page size.

---

## 17. Testing

No-results vs empty; deep link; a11y mono contrast.

---

## 18. Future Expansion

Live tail; saved queries.

---

## 19. Implementation Order

Build **#14** after Metrics.

---

## 20–21. Layout & States

PageFrame; loading skeleton lines; empty; error; offline; permission; no-results; realtime optional.

---

## 22–25. Checklist

Ash & Lime; LogViewer from catalog; no Grafana; build #14.

**End of P6-07.**
