# JOBORC-P6-20 — Worker Details

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-20` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/workers/[workerId]` |
| **SideNav** | via Workers |
| **Depends on** | [`05-workers.md`](./05-workers.md), P4 worker-runtime, Ash & Lime |
| **Visual** | **Ash & Lime** — MetricCards + metadata Cards + optional active claims Table |
| **Build order** | **#12** |

---

## 1. Purpose

**Worker Details** inspects one worker connection: identity, presence, heartbeat freshness, queues, concurrency vs active claims, version, and recent claim activity. Supports stall diagnosis alongside Job Details — without exposing Redis internals.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| WD-G1 | Presence + heartbeat clarity | StatusBadge + relative time |
| WD-G2 | Capacity vs claims | MetricCards |
| WD-G3 | Queues served | QueueBadge list |
| WD-G4 | Active/recent claims Table | link Job Details |
| WD-G5 | Poll freshness | indicator |

---

## 3. Scope

**In:** overview, metrics, metadata, claims table, states.  
**Out:** SSH, remote config push, killing PIDs, worker card mosaics as primary.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| WD-FR-01 | Load worker by id; 404 | P0 |
| WD-FR-02 | MetricCards: active claims, concurrency, heartbeat age | P0 |
| WD-FR-03 | Metadata: version, host label, connectedAt | P0 |
| WD-FR-04 | Claims Table → job detail | P1 |
| WD-FR-05 | Breadcrumb Workers / {id} | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb / Title + StatusBadge / Description
  Primary Actions: View Jobs (filtered if API supports worker) | Docs
  Content: MetricCards | Cards meta | Table claims
```

**ADR-P6-20-001** — Read-only ops presence; no infra control plane in MVP.

---

## 6. Folder Structure

```text
app/(app)/workers/[workerId]/page.tsx
features/workers/components/{WorkerDetailMetrics,WorkerClaimsTable}.tsx
```

---

## 7. Component Hierarchy

```text
WorkerDetailsPage
├── PageFrame
│   ├── MetricCard × N
│   ├── Card Metadata
│   └── Card → Table claims
└── ErrorState / Empty claims
```

---

## 8. Data Flow

`GET .../workers/{id}` (+ claims if published). Poll while mounted.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as WorkerDetail
  participant A as /v1
  U->>P: open
  loop poll
    P->>A: GET worker
  end
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  M[MetricCards]
  Meta[Metadata Card]
  C[Claims Table]
  M --> Meta --> C
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface WorkerDetailVM {
  id: string;
  displayName: string;
  status: "online" | "stale" | "offline" | "busy";
  queues: string[];
  concurrency: number;
  activeClaims: number;
  lastHeartbeatAt: string;
  connectedAt?: string;
  version?: string;
  claims: { jobId: string; queue: string; startedAt: string }[];
}
```

---

## 13. API Design

`GET /v1/projects/{id}/workers/{workerId}` (+ related as P4 allows).

---

## 14. Events

Poll; optional SSE tip.

---

## 15. Security

Session; redact host secrets; no raw keys.

---

## 16. Performance

Poll hidden-tab backoff.

---

## 17. Testing

404, stale state, claims navigation, empty claims.

---

## 18. Future Expansion

Drain; label edit; metrics sparkline.

---

## 19. Implementation Order

Build **#12** after Workers list (#11).

---

## 20. Layout

PageFrame; Cards 16px; Table for claims.

---

## 21. States

Loading; empty claims; error; offline; permission; realtime poll indicator.

---

## 22–25. Checklist

Ash & Lime; no Redis; PageFrame; build #12; link from Workers.

**End of P6-20.**
