---
name: Remaining backend UI management
overview: Jobs/Queues/Workers appear empty because there is no tenant data yet—those list pages are already wired to live /v1 APIs. This plan adds the missing management write-flows (enqueue, create queue, schedule edit, etc.) so the dashboard can populate and operate against the existing backend without relying only on the SDK.
todos:
  - id: phase-0-seed-verify
    content: Document empty-state vs unbuilt; add local seed/smoke path (API key + enqueue or worker) to prove list UIs with real rows
    status: completed
  - id: phase-1-jobs-mgmt
    content: "Jobs management UI: enqueue dialog, richer filters, bulk-safe cancel/replay from list where API allows"
    status: completed
  - id: phase-2-queues-mgmt
    content: "Queues management UI: create queue dialog; keep pause/resume; optional depth metrics on cards from list payload"
    status: completed
  - id: phase-3-schedules-mgmt
    content: "Schedules management UI: edit schedule (PATCH), delete/disable clarity, run history polish"
    status: completed
  - id: phase-4-dlq-workers
    content: Dead-letter actions from list (open job + replay/cancel CTAs); workers list empty-state with copy linking to worker docs/run command
    status: completed
  - id: phase-5-team-webhooks-metrics
    content: "Fill remaining partials: invite accept flow, org edit, webhook endpoint edit, metrics export status refresh"
    status: completed
  - id: phase-6-polish
    content: Black/white control chrome consistency; empty states with primary CTAs into create/enqueue flows; smoke checklist
    status: completed
isProject: false
---

# Remaining backend-backed management UI

## Important clarification

Screenshots of **Jobs / Queues / Workers** showing empty states do **not** mean those pages are stubs.

| Page | Status today | Why it looks empty |
|------|--------------|--------------------|
| `/app/jobs` (+ detail) | Live list, status tabs, cancel/replay on detail, timeline/logs | No jobs enqueued for the project |
| `/app/queues` (+ detail) | Live list, pause/resume | No queues registered / no worker or enqueue yet |
| `/app/workers` (+ detail) | Live presence list | No worker process connected |
| `/app/dead-letter` | Live list | No exhausted jobs |
| `/app/schedules` | Live list, create, pause/resume, runs | No schedules created (create dialog exists) |
| `/app/metrics`, webhooks, team, billing, settings, API keys | Live | Independent of job volume |

**Backend already supports** (among others): `POST .../jobs` (enqueue), `POST .../queues`, schedule `PATCH`, webhook `PATCH`, invitation accept, org update/delete.

This plan builds **dashboard write/management UIs** for those APIs so operators are not SDK-only, and tightens empty states with clear CTAs.

```mermaid
flowchart LR
  subgraph today [Today]
    ListUI[List / detail / refresh]
    Empty[EmptyState when API returns]
    SDK[SDK / worker creates data]
  end
  subgraph next [This plan]
    EnqueueUI[Enqueue job dialog]
    CreateQueue[Create queue dialog]
    EditSchedule[Edit schedule]
    AcceptInvite[Accept invitation]
    EditWebhook[Edit webhook]
  end
  SDK --> Empty
  Empty --> ListUI
  EnqueueUI --> ListUI
  CreateQueue --> ListUI
  EditSchedule --> ListUI
```

## Locked decisions

- **No new nav pages** for worker-runtime, Stripe ingress, storage admin, or cut screens (workflows / alerts / audit / standalone logs).
- **Visual:** black/white primary chrome (primary buttons, fg focus); lime reserved for brand mark / sidebar accent only if product still wants it—management forms stay ash/black.
- **No mocks:** every create/edit hits live `/v1` via existing `api.ts` (extend only when a client method is missing).
- **Empty states** gain a primary CTA into the new create/enqueue flow when the API supports it.

## Phase 0 — Prove lists with real data (1 session)

**Goal:** Separate “unbuilt” from “no data” for the team.

1. Document a minimal local path:
   - Create API key in UI
   - Run or document `worker` + one enqueue (CLI/SDK or temporary curl against `POST .../jobs`)
2. Confirm Jobs / Queues / Workers tables render rows (filters, detail links, pause/resume).
3. Optional: small **Dev seed** script in repo (not shipped UI) that enqueues N jobs—only if curl/SDK docs are too heavy.

**Exit:** Screenshots of non-empty Jobs + Queues (or Workers) with live API data.

## Phase 1 — Jobs management

**Backend:** `POST .../jobs`, list filters, cancel, replay, timeline, logs (already on detail).

| UI | Notes |
|----|--------|
| **Enqueue job** dialog on `/app/jobs` | Fields: queue, jobType, payload (JSON), optional priority / maxAttempts / delay if API schema allows |
| Primary CTA on empty state | “Enqueue job” → same dialog |
| List actions (optional stretch) | Row menu: Open, Replay, Cancel where status allows (reuse detail mutations) |
| Filters polish | Keep status tabs; add queue filter if list API supports `queue` query |

**Files (expected):** `apps/dashboard/src/app/app/jobs/page.tsx`, new `features/jobs/enqueue-job-dialog.tsx`, `lib/api.ts` (`jobsApi.create` if missing), `config/operate.ts`.

## Phase 2 — Queues management

**Backend:** `POST .../queues`, list, get, pause/resume `PATCH`.

| UI | Notes |
|----|--------|
| **Create queue** dialog | name, concurrency, description, defaultPriority per API body |
| Empty-state CTA | “Create queue” |
| Cards/detail | Keep pause/resume; surface depth/throughput only if present on list/get payload (no fake metrics) |

**Files:** `queues/page.tsx`, `features/queues/create-queue-dialog.tsx`, `queue-cards.tsx`, `queuesApi.create` wiring.

## Phase 3 — Schedules management

**Backend:** create (exists), pause/resume (exists), `GET`/`PATCH .../schedules/{id}`, runs list.

| UI | Notes |
|----|--------|
| **Edit schedule** dialog | cron, queue, jobType, name—call `schedulesApi.update` |
| Detail clarity | Selected schedule panel: Edit + Pause/Resume + runs table (already partial) |
| Empty-state CTA | Keep “Create schedule”; ensure create uses same form fields as edit |

## Phase 4 — Dead letter + Workers (operator clarity)

| Area | Work |
|------|------|
| Dead letter | List row → job detail; optional inline Replay/Cancel using job APIs; empty copy stays honest |
| Workers | Empty state: short “how to run a worker” copy (command from docs/env)—no fake presence; no claim/heartbeat UI |

## Phase 5 — Remaining partials (Manage / Observe)

| Feature | UI |
|---------|-----|
| Invitation accept | Public or authenticated `/invitations/accept` (token query) → `POST /v1/invitations/accept` |
| Org settings | Edit name/slug; delete org with confirm (owner-only) on Team or Settings |
| Webhooks | Edit endpoint URL/filters/description (`PATCH`) |
| Metrics exports | Poll `getExport` while `pending` so status/download updates without full-page refresh |

## Phase 6 — Polish + smoke

- Empty states: icon + copy + **one primary CTA** where a write API exists.
- Controls: shared `Input` / `Select` / `Dialog` / black primary—no lime CTAs.
- Smoke checklist: enqueue → appears in Jobs → pause queue → create schedule → fire/run visible → DLQ path only if forced fail.

## Out of scope (still)

- Workflows, alerts, audit, standalone logs explorer  
- OAuth social login  
- Worker claim/heartbeat/complete UI  
- Stripe / storage admin UIs  
- Inventing queue depth charts if API does not return series

## Suggested order of delivery

1. Phase 0 (unblocks “empty page” confusion)  
2. Phase 1 Jobs enqueue (highest leverage to fill Operate)  
3. Phase 2 Create queue  
4. Phase 3 Edit schedule  
5. Phase 4–5 as follow-ups  
6. Phase 6 sweep  

## Success criteria

- [ ] With no SDK, an operator can **create a queue** and **enqueue a job** from the dashboard and see them listed.  
- [ ] Schedules can be **edited** after create.  
- [ ] Empty states for Jobs/Queues point at those CTAs; Workers empty state explains running a worker.  
- [ ] Invitation accept and webhook/org edit work for the APIs already routed.  
- [ ] No new mock data layers; black/white UI pattern preserved.
