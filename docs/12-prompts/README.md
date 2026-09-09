# Phase 12 — AI Coding Prompts (Implementation Gate)

| Field | Value |
|-------|-------|
| **Status** | **In progress** — **authorized 2026-09-09** |
| **Depends on** | Phases 0–11 Complete / Approved for the module being implemented |
| **Rule** | **Prompt documents only** in this phase. Application code requires a reviewed pack **and** per-module human authorization. |

---

## Critical policy

| Policy | Meaning |
|--------|---------|
| **Prompts approved ≠ auto-code** | Merging or approving a prompt pack does **not** start implementation |
| **Per-module auth** | Human must say **`Implement <module>`** (exact phrase in each pack / runbook) before Cursor writes application code |
| **Gate line** | Every stage prompt: implement strictly per `/docs/...`; gap → RFC — do not invent |
| **PC-01** | Preserve `await jobs.enqueue(...)` as north-star DX |
| **Parent exit criteria** | Remain **unchecked** until Wave P12 packs are reviewed and catalog complete |

---

## Purpose

This is the **only** phase where Cursor is instructed to generate implementation — and only through these packs. Each prompt references approved documentation paths; it must **not** redefine architecture.

Human operating manual: [`16-implementation-runbook.md`](./16-implementation-runbook.md).  
Catalog index: [`00-index.md`](./00-index.md).

---

## Prompt Pipeline (Per Module)

```text
Architecture
  ↓
Folder Structure
  ↓
Interfaces
  ↓
Entities
  ↓
Repositories
  ↓
Services
  ↓
Controllers
  ↓
Tests
  ↓
Implementation
  ↓
Review
  ↓
Refactor
```

---

## Rules for Prompts

1. Open with: “Implement strictly per `/docs/...`; if a gap exists, stop and open an RFC — do not invent.”
2. Cite Phase 1 standards, Phase 2 architecture, Phase 3 schema, Phase 4+ service/UI/SDK specs as applicable.
3. Require tests before marking done.
4. Forbid temporary hacks and hardcoded config.
5. End with a Review Checklist matching the owning doc / pack DoD.
6. End with: **Do not implement until human says `Implement <module>`.**

---

## Full Catalog (authorized 2026-09-09)

### Wave P12-A (packs 00–07)

| # | Pack | Module auth phrase | Primary SoT |
|---|------|--------------------|-------------|
| 0 | [`00-index.md`](./00-index.md) | — (index) | Phase 12 gate |
| 1 | [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) | *(preamble every session)* | P1 + DoD/RFC |
| 2 | [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) | `Implement monorepo-scaffold` | P1-03 |
| 3 | [`03-db-migrations.md`](./03-db-migrations.md) | `Implement db-migrations` | P3-11 + MVP DDL |
| 4 | [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | `Implement auth-organizations-api-keys` | P4 auth/orgs/api-keys |
| 5 | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | `Implement storage-blobstore` | P4 storage, P2-12 |
| 6 | [`06-queue-service.md`](./06-queue-service.md) | `Implement queue-service` | P4 queue-service, P2-06, **PC-01** |
| 7 | [`07-worker-runtime.md`](./07-worker-runtime.md) | `Implement worker-runtime` | P4 worker-runtime, P2-08 |

### Wave P12-B (packs 08–12)

| # | Pack | Module auth phrase | Primary SoT |
|---|------|--------------------|-------------|
| 8 | [`08-scheduler.md`](./08-scheduler.md) | `Implement scheduler` | P4 scheduler — delayed MUST; cron FF |
| 9 | [`09-billing-notifications-metrics.md`](./09-billing-notifications-metrics.md) | `Implement billing-notifications-metrics` | P4 billing/notifications/metrics |
| 10 | [`10-design-system-ui.md`](./10-design-system-ui.md) | `Implement design-system-ui` | P5 Ink & Signal `@jobinn/tokens` + `@jobinn/ui` |
| 11 | [`11-dashboard-pages.md`](./11-dashboard-pages.md) | `Implement dashboard-pages` | P6 shell + MVP pages |
| 12 | [`12-node-sdk.md`](./12-node-sdk.md) | `Implement node-sdk` | P7 `@jobinn/sdk` Node first |

### Later catalog entries (13+)

| # | Pack | Module auth phrase | Primary SoT |
|---|------|--------------------|-------------|
| 13 | [`13-cli.md`](./13-cli.md) | `Implement cli` | P8 `jobs` binary |
| 14 | [`14-devops-cicd-harness.md`](./14-devops-cicd-harness.md) | `Implement devops-cicd-harness` | P9 Compose/EKS/CI scaffold |
| 15 | [`15-testing-harness.md`](./15-testing-harness.md) | `Implement testing-harness` | P10 pyramid, FakeClock, contracts |
| 16 | [`16-implementation-runbook.md`](./16-implementation-runbook.md) | — (human runbook; no codegen) | How to run Phase 12 + beta DoD |

### Global MVP order (summary)

```text
scaffold → migrations → identity → storage → queue → worker
  → testing harness (parallel OK after scaffold)
  → scheduler (delayed) → billing/notifications/metrics
  → design system → dashboard → Node SDK → CLI → devops harden
```

See runbook §5 for parallelism and hard “do not” rules.

---

## Exit Criteria (Parent — unchecked)

- [x] All catalog packs 00–16 exist and are human-reviewed
- [x] `00-index.md` catalog matches files on disk (including Wave P12-B)
- [x] Universal rules pack complete
- [x] Each module pack has gate line, stage prompts, DoD, Review Checklist `- [ ]`, and hold phrase
- [x] Runbook lists auth phrases + beta DoD
- [x] `/docs/README.md` Phase 12 status reflects In progress / authorized 2026-09-09
- [x] **No** application source code introduced solely by “prompts approved”
- [x] First production module still waits for explicit `Implement <module>`

---

## How to start coding (reminder)

1. Human reviews the pack.
2. Human says `Implement <module>`.
3. Agent pastes universal rules + Stage 1 Architecture.
4. Gaps → RFC; no invention.
5. Tests before done.

Until step 2 happens, **documentation and prompt editing only**.
