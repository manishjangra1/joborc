# P5-11 — Redesign Note: Ash & Lime

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-11` |
| **Phase** | 5 — Frontend Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Type** | ADR-style summary (pointer map) |
| **Depends on** | [`00-index.md`](./00-index.md) (**ADR-VIS-002**), [`01-design-tokens.md`](./01-design-tokens.md), [`../components/00-index.md`](../components/00-index.md), [`../README.md`](../README.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) |
| **Blocks** | Phase 12 dashboard reimplementation that would revive Ink & Signal |

---

## 1. Decision

**Selected:** **Ash & Lime** as Jobinn’s product visual system (**ADR-VIS-002**).

| Layer | Choice |
|-------|--------|
| Neutrals | Monochrome ash / graphite |
| Brand | Neon-lime `#D9FF3F` (semantic tokens only in UI code) |
| Type | Inter + JetBrains Mono |
| Radius | **Border-first, low-radius** — cards `none`/`sm` (0–4px); controls `sm`/`md` (4–8px); scale none/4/8/8/12/999; **no glassmorphism / backdrop-blur** |
| Stack bridge | `@jobinn/tokens` → Tailwind + shadcn/ui CSS vars → `@jobinn/ui` |
| App | Next.js App Router, TanStack Query/Table, RHF+Zod, Recharts, Lucide, Framer Motion, next-themes |

**Supersedes:** **ADR-VIS-001 Ink & Signal** (cool slate + electric teal + Geist Sans + IBM Plex Mono), approved 2026-09-09 and replaced 2026-09-10.

---

## 2. Why

Jobinn is developer infrastructure. Ash neutrals read as precision tooling; a single lime accent signals “live ops” without teal SaaS overlap, purple AI cliché, or warm editorial cream kits. Typography intentionally uses Inter (redesign reverses the prior Geist-only ban) while differentiation stays in color + layout discipline.

Full alternatives table and anti-patterns: [`00-index.md` §5.1](./00-index.md).

---

## 3. What still applies from P2-09

These architecture ADRs are **unchanged** by the visual redesign:

| ADR | Decision |
|-----|----------|
| ADR-DASH-001 | Next.js App Router |
| ADR-DASH-002 | Thin BFF over public `/v1` — no privileged shadow API |
| ADR-DASH-003 | SSE for realtime (BFF proxy preferred) |
| ADR-DASH-004 | Session cookies in browser; API keys for SDK only |
| ADR-DASH-005 | Presentation-only UI; policies server-side |

UI label **Retry** still maps to `POST .../replay` (P6 ADR). Cards are allowed for metrics / queue tiles / webhooks / settings at **none/sm** radius (border-first; **no glass**); jobs remain tables.

---

## 4. Pointer map

| Topic | Doc |
|-------|-----|
| Frontend gate | [`../README.md`](../README.md) (`JOBINN-P5-GATE`) |
| Brand ADR (full) | [`00-index.md`](./00-index.md) |
| Tokens / Tailwind / shadcn | [`01-design-tokens.md`](./01-design-tokens.md) |
| Colors | [`03-colors.md`](./03-colors.md) |
| Typography | [`02-typography.md`](./02-typography.md) |
| Component stack | [`../components/00-index.md`](../components/00-index.md) |
| Card vs table rules | [`../components/02-patterns.md`](../components/02-patterns.md) |
| Dashboard architecture | [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) |
| Page catalog | [`../pages/00-index.md`](../pages/00-index.md) |

---

## 5. Implementation rule

**Docs before code.** Treat Ash & Lime redesign docs as source of truth before Phase 12 reimplements `apps/dashboard`, `@jobinn/tokens`, and `@jobinn/ui`. Do not reintroduce Ink & Signal primitives (`ink-*`, `signal-*`, teal-as-brand, Geist/IBM Plex as defaults).

---

## 6. Review Checklist

- [x] ADR-VIS-002 named and dated 2026-09-10  
- [x] Ink & Signal explicitly superseded  
- [x] P2-09 security/auth/API-first ADRs preserved  
- [x] Low-radius / no-glass note (cards none/sm; controls 4–8px)  
- [x] Pointers to gate, tokens, components, pages  
- [x] Documentation only  
