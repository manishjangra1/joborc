# JOBORC-P6-17 — Simplified Homepage & Landing Page Specification

| Field | Value |
|---|---|
| **Document ID** | `JOBORC-P6-17` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Approved — Simplified & Re-Art-Directed (2026-09-15)** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-15 |
| **Route** | Marketing `/` (`apps/dashboard/src/app/(marketing)/page.tsx`) |
| **Shell** | `MarketingShell` (`LandingNavbar` + `LandingFooter`) |
| **Core Philosophy** | **Homepage = product introduction. Documentation = technical depth.** |
| **Visual System** | Ash & Lime / Dark-first minimalist technical aesthetic with restrained orange accent |
| **Build order** | **#1** |

---

## 1. Core Principle & Art Direction

The JobOrc homepage is **not** documentation or a technical manual. It has one focused purpose: **make a developer understand JobOrc within a few seconds, become interested in the product, and want to try it.**

- **Aesthetic**: Quiet, precise, confident, minimal, spacious.
- **Visual Restraint**: Generous whitespace, large confident typography, subtle 1px borders, restrained orange punctuation.
- **Headings-Only Scannability**: A developer reading only the hero, section headlines, and CTA immediately understands the product.

---

## 2. The 6 Simplified Visual Moments

```text
1. HERO & LIVING JOB STREAM
   "Background jobs, without the infrastructure."
   Single job moving elegantly through: queued → running → completed
        ↓
2. SIMPLE PRODUCT CONCEPT
   "You write the job. JobOrc executes it."
   Your Application → JobOrc → Background Work
        ↓
3. THREE CORE PILLARS
   01. RELIABLE — Jobs keep running.
   02. FLEXIBLE — Now, later, or on a schedule.
   03. OBSERVABLE — Know what happened when it matters.
        ↓
4. ONE BEAUTIFUL PRODUCT PREVIEW
   "Everything you need to see. Nothing you don’t."
   Focused, quiet single-job execution console view
        ↓
5. FAILURE & AUTOMATIC RECOVERY
   "When things fail, JobOrc keeps going."
   4-stage resilience strip: Running → Failed → Backoff & Retry → Completed
        ↓
6. THREE LINES OF CODE & FINAL CTA
   await joborc.enqueue('send-email', { userId });
   "You build the application. JobOrc runs the work."
```

---

## 3. Component Architecture & Folder Structure

```text
apps/dashboard/src/app/(marketing)/page.tsx
apps/dashboard/src/config/landing.ts
apps/dashboard/src/features/landing/components/
├── hero-section.tsx
├── product-concept-section.tsx
├── core-benefits-section.tsx
├── product-preview-section.tsx
├── failure-recovery-section.tsx
├── simple-code-section.tsx
├── final-cta-section.tsx
├── landing-navbar.tsx
├── landing-footer.tsx
├── section-background.tsx
└── technical-card-frame.tsx
```

---

## 4. Design System Tokens & Motion Rules

- **Brand Accent**: Restrained brand orange (`--joborc-color-brand` / `#C65D2E`) used as punctuation for primary CTAs and system status highlights.
- **Surfaces**: Dark-first near-black backgrounds (`#050505` to `#0C0C0C`) with quiet 1px borders (`#2C2C2C`).
- **Typography**: Large Inter headlines with JetBrains Mono for metadata and code.
- **Motion**: Minimal product motion focused solely on the single-job lifecycle transition. Full `@media (prefers-reduced-motion: reduce)` support.
