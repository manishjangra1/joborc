# JOBORC-P6-17 — Landing Page

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-17` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | Marketing `/` (may live in `apps/marketing` or `apps/dashboard/(marketing)`) |
| **Shell** | **Not** AppShell — marketing layout per P5-10 §13 |
| **Depends on** | Ash & Lime design-system, P0 product messaging, PC-01 |
| **Visual** | **Ash & Lime** — technical, enterprise; brand lime scarce; full-bleed hero allowed |
| **Build order** | **#1** |
| **Rule** | Documentation only. Technical landing — not fluff. |

---

## 1. Purpose

Specify JobOrc’s **marketing landing** so Phase 12 ships a technical, credible first impression: **“Build background jobs. JobOrc runs the rest.”** The page must sell the **enqueue → observe → diagnose → retry** loop with honest product language — not generic AI-SaaS purple gradients or cream/terracotta clichés.

Landing introduces Ash & Lime (monochrome + `#D9FF3F`), drives **Sign in / Start building**, and deep-links docs/SDK. It does **not** redefine the authenticated ops shell.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| L-G1 | Brand-first first viewport | JobOrc name hero-level |
| L-G2 | One composition, not a dashboard | Hero budget honored |
| L-G3 | Technical proof (code enqueue snippet) | CodeViewer |
| L-G4 | Clear CTAs to Auth | Primary black / Accent lime sparingly |
| L-G5 | Token-only styling | `@joborc/tokens` |

---

## 3. Scope

**In:** Hero, value props (few sections), code sample, trust/ops signals, footer, responsive, a11y, SEO basics.  
**Out:** Authenticated data; fake live metrics; card spam; pricing maze (link Billing later); AppShell SideNav.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| L-FR-01 | First viewport: brand, one headline, one sentence, CTA group, one dominant visual | P0 |
| L-FR-02 | CTAs: Start building → signup; Sign in → login | P0 |
| L-FR-03 | Code sample: `await jobs.enqueue(...)` | P0 |
| L-FR-04 | Sections each one job (how it works / observe / reliability) | P0 |
| L-FR-05 | No purple gradients; no cream-terracotta; no glow stacks | P0 |
| L-FR-06 | Footer: docs, status, legal | P1 |

---

## 5. Architecture

```text
MarketingShell
  LandingNavbar (brand lockup, navigation links, GitHub, ThemeToggle, Sign in, Get started)
  HeroSection (eyebrow, title, subheading, primary & secondary CTAs, interactive 4-stage Execution Transit Model)
  WorkflowFlowSection (deterministic 5-stage lifecycle flow: Enqueue → Schedule → Execute → Retry → Complete + Raft Consensus State Transitions explorer)
  CapabilitiesSection (asymmetric bento grid: Distributed Execution with active partition switcher, Exponential Backoff & Jitter, Consensus Cron Schedulers, Worker Fleet Heartbeats, Concurrency Limits, Per-Job Tracing)
  DeveloperExperienceSection (multi-language SDK code terminal for TypeScript, Python, Go, cURL with Enqueue, Worker, DAG Workflow, and Schedule actions)
  OperationalVisibilitySection (real-world execution console inspector: duration, attempts, worker, payload viewer with copy, log level filters, instant execution replay)
  ReliabilitySection (failure handling trace: 504 Timeout → Socket Hangup → 200 Success + core fault-tolerance guarantees)
  InfrastructureScopeSection (comparative matrix: DIY plumbing vs JobOrc engine)
  FinalCtaSection (high-contrast callout with copyable SDK install command, quick console and repo jump)
  LandingFooter (structured links, legal, cluster status indicator)
```

**ADR-P6-17-001** — Technical developer infrastructure storytelling over generic lifestyle/SaaS marketing.  
**ADR-P6-17-002** — Primary brand CTA uses restrained orange accent; dark-first technical surfaces with 1px borders.

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(marketing)/page.tsx
apps/dashboard/src/features/landing/components/
├── hero-section.tsx
├── workflow-flow-section.tsx
├── capabilities-section.tsx
├── developer-experience-section.tsx
├── operational-visibility-section.tsx
├── reliability-section.tsx
├── infrastructure-scope-section.tsx
├── final-cta-section.tsx
├── landing-navbar.tsx
├── landing-footer.tsx
├── section-background.tsx
└── technical-card-frame.tsx
```

---

## 7. Component Hierarchy

```text
LandingPage
├── LandingNavbar
├── HeroSection
│   ├── HeroCopy
│   └── ExecutionTransitPreview
├── WorkflowFlowSection
│   ├── LifecycleSteps
│   └── RaftStateMachineExplorer
├── CapabilitiesSection
│   └── CapabilityCards (Queue Buffer, Backoff, Scheduler, Fleet, Concurrency, Telemetry)
├── DeveloperExperienceSection
│   └── SdkCodeTerminal
├── OperationalVisibilitySection
│   └── ExecutionTraceInspector
├── ReliabilitySection
│   └── RetryRecoveryTimeline
├── InfrastructureScopeSection
│   └── ComparisonMatrixTable
├── FinalCtaSection
│   └── InstallCommandBar
└── LandingFooter
```

Compose `@joborc/ui` primitives where shared; marketing-only layout composites may live in `features/landing` without inventing new atoms (no GlowHero).

---

## 8. Data Flow

Static/CMS optional. **No** tenant APIs. Auth links only.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as Visitor
  participant L as Landing
  participant A as Auth
  U->>L: view
  U->>A: Start building
  A-->>U: signup → Overview
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  H[Full-bleed hero]
  H --> W[How it works]
  W --> C[Code]
  C --> O[Observe]
  O --> F[Footer]
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface LandingContentVM {
  brand: string;
  headline: string;
  subcopy: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  enqueueSnippet: string;
  sections: { id: string; title: string; body: string }[];
}
```

---

## 13. API Design

None required. Optional CMS later.

---

## 14. Events

Analytics only (privacy-aware). No SSE.

---

## 15. Security

Public page; no secrets; CSP; external links `rel` safe.

---

## 16. Performance

Static generation; optimize hero image; minimal JS.

---

## 17. Testing

CTA hrefs, a11y landmarks, contrast on lime accents, mobile hero.

---

## 18. Future Expansion

Customer logos; changelog; regional pages.

---

## 19. Implementation Order

Build order **#1**. Ship before Auth polish if needed for brand, but Auth (#2) should follow immediately.

---

## 20. Layout

Marketing rules from P5-10 §13: full-bleed hero; brand-first; no detached promo stickers on hero media; avoid card-heavy first viewport.

---

## 21. States

| State | Behavior |
|-------|----------|
| Loading | Minimal skeleton / static |
| Empty | N/A |
| Error | Fallback static copy |
| Offline | Browser default |
| Permission | N/A |
| No results | N/A |
| Realtime | N/A |

---

## 22. Loading / Errors / Empty

Prefer static resilience over spinners.

---

## 23. Keyboard

Skip link to main; focusable CTAs.

---

## 24. Mobile Layout

Stack hero; CTAs full width; code horizontal scroll.

---

## 25. Review Checklist

- [ ] Brand-first hero  
- [ ] Technical not fluff  
- [ ] Ash & Lime anti-cliché  
- [ ] CTAs to Auth  
- [ ] No AppShell leakage  

**End of P6-17.**
