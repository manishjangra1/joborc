# JOBORC-P6-17 — Homepage & Landing Page Specification

| Field | Value |
|---|---|
| **Document ID** | `JOBORC-P6-17` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Approved — Product-led scale revamp (2026-09-16)** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-16 |
| **Route** | Marketing `/` (`apps/dashboard/src/app/(marketing)/page.tsx`) |
| **Shell** | `MarketingShell` (`LandingNavbar` + `LandingFooter`) |
| **Core Philosophy** | **SHOW THE PRODUCT. DO NOT EXPLAIN THE PRODUCT.** |
| **Visual System** | Theme tokens · burnt-orange accent `#C65D2E` · large authentic product visuals · job-state motion |
| **Build order** | **#1** |

---

## 1. Design philosophy

JobOrc’s homepage is a polished developer-infrastructure product story.

**Signature identity:** a job moving through a precise black/white interface, with burnt orange marking active execution.

| Do | Don’t |
|----|-------|
| Large readable product moments | Tiny diagrams / microscopic UI |
| Content-driven spacing | Huge empty viewport padding |
| Job lifecycle as primary motion | Generic fade-in everywhere |
| Real statuses via `JobStatusBadge` | Fake dashboards / invented features |
| Short copy | Architecture essays |
| Black/white inverse surfaces + orange state | White cards with faint gray borders everywhere |
| Structured section variation | Random asymmetry for its own sake |

Avoid both failure modes:

1. Generic AI SaaS template (cards, glows, gradients, pills)
2. Over-minimal sparse page (tiny elements + dead space)

---

## 2. Visual scale rules

| Role | Scale |
|------|--------|
| Primary visual (hero job, failure flow, product UI) | Large — readable without zooming |
| Secondary visual | Medium |
| Decorative detail | Small |

Whitespace creates breathing room — never artificial page length.

Section padding varies from `py-12` to `sm:py-20` by chapter. Composition—not uniform spacing—sets the rhythm.

---

## 3. Section rhythm

| # | Section | Composition |
|---|---------|-------------|
| 1 | Hero | Centered type + dense inverse-surface horizontal lifecycle |
| 2 | Core concept | Connected App → JobOrc → Work flow with JobOrc as the inverse anchor |
| 3 | Benefits | Full-width dark reliable chapter, split schedule, centered event stream |
| 4 | Product | Strong heading + framed job-detail execution surface |
| 5 | Failure | Centered heading + connected 4-state recovery sequence |
| 6 | Code | Split composition + compact inverse-surface enqueue block |
| 7 | CTA | Compact inverse-surface close |

Copy/data: `apps/dashboard/src/config/landing.ts`.

---

## 4. Tokens & color

Use `@joborc/tokens` via Tailwind (`bg-bg`, `text-fg`, `bg-surface`, `bg-surface-inverse`, `text-surface-inverse-fg`, `border-border`, `text-brand`, …).

Orange (`#C65D2E`) marks CTA, running/retrying execution, active paths, and small emphasis.

Light mode deliberately combines off-white canvas, black inverse product objects, white interiors, dark text, and orange state. Dark mode remaps the same tokens to a near-black canvas with intentional off-white inverse objects and dark interiors.

The shell owns one quiet, static diagonal diamond grid built from two theme-aware repeating linear gradients. A single SVG execution signal splits from the center along the existing navbar bottom border, turns onto the existing left/right rails, and follows both rails to the page bottom. Chapters flow without repeated horizontal divider borders; the reliable chapter supplies the deliberate light → black → light rhythm.

---

## 5. Animation system

`apps/dashboard/src/features/landing/motion/`

| Primitive | Role |
|-----------|------|
| `ExecutionStages` | Shared readable job-state sequence |
| `useJobLifecycle` | Hero queued → running → succeeded |
| `useStagedSequence` | Multi-step demos |
| `useInViewport` | Start/pause when visible |
| `usePrefersReducedMotion` | Gate continuous motion |
| `GlobalExecutionSignal` | Measured navbar → rails → section network |

Primary motion language: **job state transitions**.

Reduced motion: lifecycle hooks expose complete static information; the global network remains visible as neutral infrastructure while signal movement and node activation stop.

Normal motion is state-driven rather than a page-wide fade recipe:

- Hero: a moving orange marker advances queued → running → succeeded
- Core concept: application → JobOrc → background work
- Reliable/failure: an orange recovery marker advances running → failed → retrying → succeeded
- Flexible: an orange job marker traverses now → today → tomorrow → Friday
- Observable/product: an orange event marker and product values update in order
- Code: enqueue resolves to “Job queued”, then executes queued → running → succeeded
- CTA: succeeded provides the final lifecycle punctuation
- Global signal: a 14-second navbar-origin cycle splits along the navbar border, travels both measured page rails, activates section-aligned nodes, and resolves to success at the bottom

---

## 6. Product authenticity

- Statuses: `queued` · `running` · `succeeded` · `failed` · `retrying` · `cancelled`
- Prefer `JobStatusBadge`
- Terminology: `jobType`, queue, attempts, workerId, payload, timeline
- Mirror job detail panel patterns (header, meta strip, timeline, payload)

---

## 7. Component tree

```text
apps/dashboard/src/features/landing/
├── components/
│   ├── hero-section.tsx
│   ├── product-concept-section.tsx
│   ├── core-benefits-section.tsx
│   ├── product-preview-section.tsx
│   ├── failure-recovery-section.tsx
│   ├── simple-code-section.tsx
│   ├── final-cta-section.tsx
│   ├── global-execution-signal.tsx
│   ├── landing-navbar.tsx
│   ├── landing-footer.tsx
│   ├── marketing-shell.tsx
│   ├── public-page.tsx
│   ├── public-pricing-catalog.tsx
│   └── section-background.tsx
└── motion/
    ├── execution-stages.tsx
    ├── use-in-viewport.ts
    ├── use-job-lifecycle.ts
    ├── use-prefers-reduced-motion.ts
    ├── use-staged-sequence.ts
    └── index.ts
```

---

## 8. QA checklist (abbreviated)

- [ ] 10-second test: “JobOrc runs background jobs”
- [ ] Primary visuals large enough to read
- [ ] No microscopic UI + huge empty space
- [ ] No AI SaaS decoration
- [ ] Design holds with motion disabled
- [ ] Responsive 1440 / 1024 / 768 / 390
- [ ] Typecheck / lint / tests / build pass

Run from the repository root:

```bash
pnpm --filter @joborc/dashboard typecheck
pnpm --filter @joborc/dashboard lint
pnpm --filter @joborc/dashboard test
pnpm --filter @joborc/dashboard build
pnpm test:boundary
```
