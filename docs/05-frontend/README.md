# Phase 5–6 — Frontend Gate (Design System + UI/UX)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-GATE` |
| **Phase 5 Status** | **Revised — Redesign 2026-09-10** |
| **Phase 6 Status** | **Revised — Redesign 2026-09-10** (screen catalog expanding; Ash & Lime SoT) |
| **Last updated** | 2026-09-10 |
| **Depends on** | [`JOBINN-P2-09`](../02-architecture/09-dashboard-architecture.md), Phase 0 personas / MVP, Phase 1 naming + folders |
| **Blocks** | Phase 12 dashboard reimplementation until redesign docs are green |
| **Visual system** | **Ash & Lime** (monochrome + neon-lime `#D9FF3F`) — **supersedes Ink & Signal** |
| **Rule** | **Docs before code.** Redesign docs are source of truth before Phase 12 reimplementation |

---

## 1. Purpose

This README is the **top-level frontend gate** for Jobinn.

It answers:

1. What visual system and stack Phase 5–6 now lock (**Ash & Lime** + Next/Tailwind/shadcn stack)
2. Where design-system, component, and page specs live
3. Which UX decisions are frozen for Phase 12
4. What must be true before any dashboard application code is regenerated

**MOST IMPORTANT RULES**

- Design system **before** pages. Never build pages first.
- **Docs before code.** Ash & Lime redesign documentation supersedes prior Ink & Signal page/token assumptions; Phase 12 must cite these docs — not invent a third palette.
- Pages compose **`@jobinn/ui`** (and tokenized Tailwind/shadcn utilities) only — no one-off primitives, no hardcoded hex/spacing/type/routes/API URLs.
- Never hardcode colors, spacing, icons, labels, sizes, routes, typography, or API URLs. Use tokens, config, theme, i18n, API clients, reusable components, and typed models only.

**Documentation only.** No React/TSX application implementation in this phase folder.

Parent architecture: [`JOBINN-P2-09`](../02-architecture/09-dashboard-architecture.md). Redesign ADR summary: [`design-system/11-redesign-ash-lime.md`](./design-system/11-redesign-ash-lime.md).

---

## 2. Visual system — Ash & Lime

| Layer | Normative choice |
|-------|------------------|
| Neutrals | Monochrome **ash** foundation (cool paper, white surfaces, charcoal text) |
| Brand accent | Neon-lime **`#D9FF3F`** — exposed only via semantic tokens (`--brand` / `--accent`); never hardcode hex in components |
| Typography | **Inter** (UI) + **JetBrains Mono** (IDs, metrics, code) |
| Modes | Light default; dark + high-contrast first-class via `data-theme` / **next-themes** |
| Feel targets | Stripe Dashboard · Linear · GitHub · Vercel · Supabase (discipline only — no IP copy) |

**Supersedes:** ADR-VIS-001 **Ink & Signal** (cool slate + electric teal + Geist Sans + IBM Plex Mono). Do not reintroduce `ink-*` / `signal-*` primitives, teal-as-brand, or Geist/IBM Plex as product defaults.

Authoritative brand ADR: [`design-system/00-index.md`](./design-system/00-index.md) (**ADR-VIS-002**). Colors: [`design-system/03-colors.md`](./design-system/03-colors.md).

---

## 3. Normative frontend stack

| Layer | Choice |
|-------|--------|
| App framework | **Next.js App Router** + **TypeScript** (`apps/dashboard`) |
| Styling | **Tailwind CSS** + semantic CSS vars from **`@jobinn/tokens`** |
| Accessible primitives | **shadcn/ui** (Radix-based), skinned to Jobinn tokens |
| Jobinn patterns | **`@jobinn/ui`** — wrappers/composites on top of shadcn |
| Server state | **TanStack Query** (features only — never inside `@jobinn/ui`) |
| Tables | **TanStack Table** |
| Forms | **React Hook Form** + **Zod** |
| Charts | **Recharts** (palette constrained to Ash & Lime chart tokens) |
| Icons | **Lucide** via `@jobinn/ui` registry |
| Motion | **Framer Motion** (honor `prefers-reduced-motion`) |
| Themes | **next-themes** |

### Packages

| Package | Role |
|---------|------|
| `@jobinn/tokens` | Primitive → semantic → component tokens; CSS sheets + TS mirrors |
| `@jobinn/ui` | Tokenized primitives/patterns/nav; shadcn re-exports skinned to Jobinn |

Local shadcn scaffolding lives under `apps/dashboard/components/ui/` (see P2-09 folder tree). Features own data fetching, SSE, and BFF clients — not the UI package.

---

## 4. Structure

```text
05-frontend/
├── README.md                 ← this gate (JOBINN-P5-GATE)
├── design-system/            Phase 5 — tokens, type, color, motion, layout, redesign ADR
├── components/               Phase 5 — primitives, patterns, navigation/feedback
└── pages/                    Phase 6 — screen specs (compose @jobinn/ui only)
```

| Area | Index | Notes |
|------|-------|-------|
| Design system | [`design-system/00-index.md`](./design-system/00-index.md) | **ADR-VIS-002 Ash & Lime**; tokens → Tailwind/shadcn |
| Redesign note | [`design-system/11-redesign-ash-lime.md`](./design-system/11-redesign-ash-lime.md) | What was superseded; pointer map |
| Components | [`components/00-index.md`](./components/00-index.md) | Primitives → patterns → nav/feedback |
| Pages | [`pages/00-index.md`](./pages/00-index.md) | Route catalog + IA |

---

## 5. Page catalog

All Phase 6 page specs are **Revised — Redesign 2026-09-10** (Ash & Lime). Authority: [`pages/00-index.md`](./pages/00-index.md). Do not invent page-local UI outside `@jobinn/ui`.

### 5.1 Screen specs (`00`–`21`)

| Doc | Route | Notes |
|-----|-------|-------|
| [`pages/00-index.md`](./pages/00-index.md) | — | Phase 6 index + frozen build order |
| [`01-dashboard.md`](./pages/01-dashboard.md) | `/` (app overview) | Greeting, MetricCards, chart, recent jobs |
| [`02-queues.md`](./pages/02-queues.md) | `/queues` | Queue cards or table+metrics hybrid |
| [`03-jobs.md`](./pages/03-jobs.md) | `/jobs` | Jobs **table** |
| [`04-job-details.md`](./pages/04-job-details.md) | `/jobs/[jobId]` | Two-column detail + SSE |
| [`05-workers.md`](./pages/05-workers.md) | `/workers` | Presence list |
| [`06-metrics.md`](./pages/06-metrics.md) | `/metrics` | MetricCards + constrained Recharts |
| [`07-logs.md`](./pages/07-logs.md) | `/logs` | Logs explorer |
| [`08-schedules.md`](./pages/08-schedules.md) | `/schedules` | Scheduler |
| [`09-workflows.md`](./pages/09-workflows.md) | `/workflows`, `/workflows/[id]` | List + Workflow Details |
| [`10-alerts.md`](./pages/10-alerts.md) | `/alerts` | Alerts inbox + rules |
| [`11-workflow-builder.md`](./pages/11-workflow-builder.md) | `/workflows/[id]/builder` | Canvas builder |
| [`12-organizations.md`](./pages/12-organizations.md) | `/org` | Team & organization |
| [`13-settings.md`](./pages/13-settings.md) | `/settings` | Settings hub |
| [`14-billing.md`](./pages/14-billing.md) | `/settings/billing` | Billing |
| [`15-api-keys.md`](./pages/15-api-keys.md) | `/settings/api-keys` | API keys |
| [`16-audit.md`](./pages/16-audit.md) | `/audit` | Soft-gate / Ent |
| [`17-landing.md`](./pages/17-landing.md) | marketing `/` | Technical landing |
| [`18-authentication.md`](./pages/18-authentication.md) | `/login`, `/signup` | Session auth |
| [`19-queue-details.md`](./pages/19-queue-details.md) | `/queues/[queueName]` | Queue detail |
| [`20-worker-details.md`](./pages/20-worker-details.md) | `/workers/[workerId]` | Worker detail |
| [`21-integrations.md`](./pages/21-integrations.md) | `/integrations` | Integration catalog cards |

### 5.2 Recommended Phase 12 build order (frozen in P6-00 §19)

1. Landing → 2. Authentication → 3. Dashboard → 4. Queues → 5. Queue Details → 6. Jobs → 7. Job Details → 8. Scheduler → 9. Workflow Builder → 10. Workflow Details → 11. Workers → 12. Worker Details → 13. Metrics → 14. Logs → 15. Alerts → 16. API Keys → 17. Integrations → 18. Team & Organization → 19. Billing → 20. Settings → 21. Audit Logs

Matches [`pages/00-index.md`](./pages/00-index.md) §19 and [`JOBINN-P2-09`](../02-architecture/09-dashboard-architecture.md).

---

## 6. Locked UX decisions

| Decision | Choice | Cite |
|----------|--------|------|
| Visual system | **Ash & Lime** — Phase 5 tokens only; Ink & Signal superseded | ADR-VIS-002 |
| Cards | **Allowed** for metrics (MetricCard), queue summary tiles, integration connect cards, settings containers | ADR-P5-PAT-001 |
| Job collections | **Table / DataList** — never job card grids | P5 patterns · P6 |
| Live updates | **SSE** on job detail (and list merge) via BFF proxy | ADR-DASH-003 |
| Auth in browser | **Session cookies** — **no API keys in JS** | ADR-DASH-004 |
| UI Retry | Label **Retry** → `POST .../jobs/{jobId}/replay` | ADR-P6-00-003 |
| API surface | Public `/v1` + thin BFF only — no privileged shadow admin API | ADR-DASH-002 |
| Framework | Next.js App Router | ADR-DASH-001 |
| Workflows | Coming-soon MVP; builder fully specified for later | P6-09 / P6-11 |

---

## 7. Implementation rule — Docs before code

```text
Ash & Lime redesign docs (Phase 5–6)
        ↓
Phase 12 prompts cite approved docs by Document ID
        ↓
apps/dashboard + packages/tokens + packages/ui reimplementation
```

| Allowed before Phase 12 | Forbidden before Phase 12 |
|-------------------------|---------------------------|
| Documentation PRs under `/docs` | Dashboard/app UI implementation PRs |
| Engineering standards / OpenAPI contract docs | Inventing a third visual system in code |
| Token/component/page **specs** | Hardcoded hex, one-off Button/Card, job card mosaics |

Redesign docs are the **source of truth**. Phase 6 pages `00`–`21` are revised to Ash & Lime — implementers follow those specs + this gate.

---

## 8. Quality checklist (from Master Prompt)

Frontend work (docs now; code in Phase 12) must satisfy:

- [ ] Complete design system before pages — never build pages first  
- [ ] Everything uses reusable components (`@jobinn/ui` / shadcn wrappers)  
- [ ] Everything uses design tokens (`@jobinn/tokens` → CSS vars → Tailwind/shadcn)  
- [ ] Dark mode supported (first-class; light default)  
- [ ] Accessibility path (WCAG 2.2 AA; keyboard navigation)  
- [ ] Responsive layouts (ops laptop first; density tokens)  
- [ ] Never duplicate components / invent page-local primitives  
- [ ] Never hardcode colors or spacing  
- [ ] Feel targets: Stripe Dashboard, Linear, GitHub, Vercel, Raycast/Supabase discipline — no proprietary IP copy  
- [ ] Ash & Lime only — no purple/indigo SaaS cliché, cream+terracotta editorial kits, broadsheet defaults, glow-as-affordance, or Ink & Signal teal revival  

Document-level sections for major specs remain: Purpose, Goals, Scope, Requirements, Architecture, Folder Structure, Component Hierarchy, Data Flow, Sequence Diagrams, Mermaid, Database, Interfaces, API Design, Events, Security, Performance, Testing, Future Expansion, Implementation Order, Review Checklist (`docs/MASTER_PROMPT.md`).

---

## 9. Exit / gate status

| Gate | Status |
|------|--------|
| Phase 5 design-system (Ash & Lime) | **Revised — Redesign 2026-09-10** — tokens/components being aligned |
| Phase 6 pages | **Revised — Redesign 2026-09-10** — `00`–`21` Ash & Lime; build order frozen |
| Phase 12 dashboard reimplementation | **Blocked** until redesign docs are the cited SoT |

**Next:** Peer-review Phase 6 page checklists, then Phase 12 prompts may reimplement `apps/dashboard` against this gate.
