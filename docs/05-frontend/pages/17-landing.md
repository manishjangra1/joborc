# JOBORC-P6-17 — Master Homepage & Landing Page Specification

| Field | Value |
|---|---|
| **Document ID** | `JOBORC-P6-17` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Approved — Follow the Job Revamp (2026-09-15)** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-15 |
| **Route** | Marketing `/` (`apps/dashboard/src/app/(marketing)/page.tsx`) |
| **Shell** | `MarketingShell` (`LandingNavbar` + `LandingFooter`) |
| **Core Narrative** | **Follow the Job** — Background job execution as the primary visual language |
| **Visual System** | Ash & Lime / Dark-first technical developer infrastructure with restrained brand orange accent |
| **Build order** | **#1** |

---

## 1. Creative Concept & Narrative

JobOrc uses **job execution itself as the core visual language**. Rather than presenting a generic SaaS marketing page with repetitive cards, the homepage is an interactive product story that allows developers to **follow one background job through the entire JobOrc system**.

```text
Developer Ingestion (POST /v1/jobs)
   ↓
Durable Partition Queue Buffer
   ↓
Worker Fleet Lease Claim
   ↓
Async Handler Execution
   ↓
Transient Failure Handling (504 Timeout)
   ↓
Exponential Backoff & Full Jitter
   ↓
Automatic Retry Dispatch (Attempt #2)
   ↓
Successful Resolution & Committal
   ↓
Complete Per-Job Telemetry & Observability
```

---

## 2. Visual Rhythm & Section Architecture

Each section is art-directed with a distinct visual composition to maintain strong visual rhythm and prevent card fatigue:

```text
CENTERED HERO + LIVING TRANSIT VISUALIZATION
        ↓
SIGNATURE "FOLLOW THE JOB" 5-STAGE LIFECYCLE
        ↓
ASYMMETRIC LIVING WORKLOADS MATRIX (Emails, Payments, Cron, Webhooks, AI Data)
        ↓
LARGE DEVELOPER EXPERIENCE CODE TERMINAL (You Write vs JobOrc Handles)
        ↓
CINEMATIC FAILURE & JITTERED RETRY RECOVERY TIMELINE
        ↓
DEEP OPERATIONAL OBSERVABILITY INSPECTOR (Attempts, Logs, Payloads)
        ↓
INFRASTRUCTURE CONSOLIDATION METAPHOR (DIY Stack → JobOrc Core)
        ↓
MINIMAL HIGH-IMPACT FINAL CTA
```

---

## 3. Section Specifications

### 3.1 HeroSection (`hero-section.tsx`)
- **Headline**: *Build background jobs. JobOrc runs the rest.*
- **Subheading**: *Reliable execution infrastructure for asynchronous work.*
- **Living Job Transit Model**: Interactive 5-node pipeline (`01 DISPATCH` → `02 QUEUE` → `03 CLAIM` → `04 EXECUTE` → `05 COMMITTED`).
- **Interactive Controls**: Sample job switcher (`send-welcome-email`, `process-settlement-invoice`, `generate-export-archive`), simulate run trigger, and connected worker fleet pool.

### 3.2 FollowTheJobSection (`follow-the-job-section.tsx`)
- **Headline**: *From enqueue to completion.*
- **5-Stage Lifecycle**: `01 ENQUEUE` → `02 SCHEDULE` → `03 EXECUTE` → `04 RETRY` → `05 COMPLETE`.
- **Telemetry Inspector**: Dynamic execution state updates including timestamps, idempotency keys (`inv_881920:settle`), worker assignments, and Raft consensus invariants.

### 3.3 RealWorkloadsSection (`real-workloads-section.tsx`)
- **Headline**: *Real background work.*
- **Workload Stream**: Transactional Emails, Payment Settlement, Daily Cron Reports, Partner Webhook Dispatch, AI Vector Embeddings, and Push Notification Fanouts.
- **Partition Monitor**: Live throughput rates (`4,200/min`, `12,400/min`), p95 latencies, pending backlog counts, and tenant concurrency isolation.

### 3.4 DeveloperExperienceSection (`developer-experience-section.tsx`)
- **Headline**: *Write the job. We handle the execution.*
- **Multi-Language Terminal**: Real `@joborc/sdk` syntax for TypeScript, Python, Go, and cURL across Enqueue, Worker, Multi-Step Pipeline, and Cron Schedule actions.
- **Scope Split**:
  - *YOU WRITE*: Pure business logic (input schema, worker handlers).
  - *JOBORC HANDLES*: Durable partitioning, lease heartbeats, exponential backoff, consensus scheduling, concurrency throttling, and telemetry.

### 3.5 FailureRecoverySection (`failure-recovery-section.tsx`)
- **Headline**: *Jobs fail. Your system doesn't have to.*
- **Cinematic Timeline**: Stepped incident resolution sequence (`09:41:02 RUNNING` → `09:41:04 FAILED: 504 Timeout` → `BACKOFF: 2.34s (+340ms jitter)` → `RETRY #2` → `09:41:07 SUCCEEDED`).
- **Resilience Guarantees**: Decorrelated jitter, strict idempotency, DLQ routing, zero state loss.

### 3.6 OperationalVisibilitySection (`operational-visibility-section.tsx`)
- **Headline**: *Know exactly what happened.*
- **Execution Console**:
  - Multi-attempt switcher (`#1 Fail`, `#2 OK`) with duration metrics.
  - Decrypted JSON payload viewer with single-click copy.
  - Live log stream with level filtering (`all`, `info`, `warn`, `error`, `ack`).
  - Interactive job replay simulation.

### 3.7 InfrastructureCollapseSection (`infrastructure-collapse-section.tsx`)
- **Headline**: *Infrastructure you don't have to build.*
- **Consolidation Metaphor**: Visual collapse of 6+ fragile DIY plumbing layers (Redis buffers, SETNX locks, unjittered retries, cron daemons, Lua token buckets, scattered logs) into the unified JobOrc core engine.

### 3.8 FinalCtaSection (`final-cta-section.tsx`)
- **Headline**: *Ship the application. Let JobOrc run the work.*
- **Actions**: Copyable SDK installation snippet (`pnpm add @joborc/sdk`), primary *Start building* CTA, secondary *Read the docs* link, and GitHub repository link.

---

## 4. Component Hierarchy & Folder Structure

```text
apps/dashboard/src/app/(marketing)/page.tsx
apps/dashboard/src/config/landing.ts
apps/dashboard/src/features/landing/components/
├── hero-section.tsx
├── follow-the-job-section.tsx
├── real-workloads-section.tsx
├── developer-experience-section.tsx
├── failure-recovery-section.tsx
├── operational-visibility-section.tsx
├── infrastructure-collapse-section.tsx
├── final-cta-section.tsx
├── landing-navbar.tsx
├── landing-footer.tsx
├── section-background.tsx
└── technical-card-frame.tsx
```

---

## 5. Design System Tokens & Motion System

- **Brand Accent**: Restrained brand orange (`--joborc-color-brand` / `#C65D2E`) used strictly for active states, CTAs, and system highlights.
- **Surfaces**: Dark-first near-black backgrounds (`#050505` to `#0A0A0A`) with subtle 1px borders (`#2C2C2C`) and micro-noise textures.
- **Typography**: Inter for interface copy, JetBrains Mono for IDs, timestamps, queue names, and telemetry.
- **Motion Philosophy**: Product-motion first. Animations communicate actual system behavior (job transit, state changes, heartbeat liveness, log streaming).
- **Reduced Motion**: Full support via `@media (prefers-reduced-motion: reduce)` with instant transitions and zero decorative delay loops.

---

## 6. Accessibility & Responsive Strategy

- **Semantic HTML**: Proper `<main>`, `<header>`, `<footer>`, `<section>`, and `<button>` landmarks.
- **Contrast**: Complies with WCAG 2.2 AA contrast standards across dark and light themes.
- **Keyboard Navigation**: All interactive elements (stage selectors, workload tabs, code tabs, copy triggers, replay actions) are fully keyboard operable.
- **Responsive Layouts**:
  - **Desktop (1240px+)**: Multi-column architecture with side-by-side telemetry and split payload/log terminals.
  - **Tablet (768px - 1024px)**: Adaptive 2-column grids with horizontal overflow handling.
  - **Mobile (375px - 640px)**: Vertical stack flow preserving all product meaning, code readability, and interactive controls without horizontal overflow.
