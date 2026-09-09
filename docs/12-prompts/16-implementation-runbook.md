# Phase 12 — Implementation Runbook (Human Operating Manual)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-16` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect |
| **Audience** | Humans authorizing Cursor / engineers implementing Jobinn beta |
| **Depends on** | Full `docs/12-prompts/` catalog; Phases 0–11 Complete/Approved |
| **Quality bar** | Clear next pack · exact auth phrases · beta DoD · prompts≠auto-code |

---

## Gate (binding for every implementation session)

> Implement strictly per cited `/docs/...` paths in the active prompt pack; if a gap exists, stop and open an RFC — do not invent.

**Prompts approved ≠ permission to write application code.**  
Each module still requires an explicit human phrase: `Implement <module>`.

---

## 1. Purpose

This runbook tells a human **how to run Phase 12** end-to-end:

1. Which prompt pack to open next
2. Exact authorization phrases
3. How to run the Architecture→Refactor pipeline in Cursor
4. When to stop for RFCs
5. **Definition of Done for public beta**

It does not replace product MVP scope ([`/docs/00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md)) or engineering law (Phase 1). It sequences Phase 12 packs only.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RB-G1 | Zero ambiguity on “what next” | Ordered table §5 |
| RB-G2 | Prevent unauthorized codegen | Phrase checklist §4 |
| RB-G3 | Preserve PC-01 through beta | Enqueue→execute→observe proven |
| RB-G4 | Beta exit is checklist-driven | §8 |
| RB-G5 | RFCs don’t get skipped | Gap protocol §6 |

---

## 3. Non-Negotiable Rules

| Rule | Detail |
|------|--------|
| Docs SoT | Code follows `/docs/**`; prompts only cite |
| Pack review | Pack markdown reviewed before first `Implement` |
| Upstream green | Owning phase Review Checklists green for that slice |
| Universal preamble | Always paste [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) |
| Stage order | Do not jump to Implementation before Tests stage |
| No hacks | No temporary dual-writes, hardcoded secrets/URLs/limits |
| PC-01 | `await jobs.enqueue(...)` remains canonical DX |
| Enterprise later | SSO/SCIM/residency not beta blockers unless product says otherwise (Phase 11) |

---

## 4. Authorization Phrases (copy exactly)

| Pack | Human must say |
|------|----------------|
| Universal rules (read-only preamble) | *(no implement — always prepend)* |
| [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) | `Implement monorepo-scaffold` |
| [`03-db-migrations.md`](./03-db-migrations.md) | `Implement db-migrations` |
| [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | `Implement auth-organizations-api-keys` |
| [`05-storage-blobstore.md`](./05-storage-blobstore.md) | `Implement storage-blobstore` |
| [`06-queue-service.md`](./06-queue-service.md) | `Implement queue-service` |
| [`07-worker-runtime.md`](./07-worker-runtime.md) | `Implement worker-runtime` |
| [`08-scheduler.md`](./08-scheduler.md) | `Implement scheduler` |
| [`09-billing-notifications-metrics.md`](./09-billing-notifications-metrics.md) | `Implement billing-notifications-metrics` *(or sub-phrases in pack)* |
| [`10-design-system-ui.md`](./10-design-system-ui.md) | `Implement design-system-ui` |
| [`11-dashboard-pages.md`](./11-dashboard-pages.md) | `Implement dashboard-pages` |
| [`12-node-sdk.md`](./12-node-sdk.md) | `Implement node-sdk` |
| [`13-cli.md`](./13-cli.md) | `Implement cli` |
| [`14-devops-cicd-harness.md`](./14-devops-cicd-harness.md) | `Implement devops-cicd-harness` |
| [`15-testing-harness.md`](./15-testing-harness.md) | `Implement testing-harness` |

**Refuse** agent code changes if the human message lacks the matching phrase (EM/Principal exception only for pure docs typos).

---

## 5. Which Pack Next? (Global MVP Order)

Aligned with [`00-index.md`](./00-index.md), P0-10, and P4 implementation order:

```text
0.  Read 01-universal-implementation-rules.md (every session)
1.  Implement monorepo-scaffold
2.  Implement db-migrations
3.  Implement auth-organizations-api-keys
4.  Implement storage-blobstore
5.  Implement queue-service          ← PC-01 critical
6.  Implement worker-runtime
7.  Implement testing-harness        ← may start earlier in parallel AFTER scaffold; must exist before claiming beta
8.  Implement scheduler              ← delayed MUST; cron FF off
9.  Implement billing-notifications-metrics  ← entitlements before fair public beta
10. Implement design-system-ui
11. Implement dashboard-pages
12. Implement node-sdk
13. Implement cli
14. Implement devops-cicd-harness    ← Compose/CI may scaffold earlier; prod EKS gated
15. Harden: re-run critical e2e + contracts; freeze beta
```

```mermaid
flowchart TB
  U[Universal rules] --> S[Scaffold]
  S --> M[Migrations]
  M --> I[Identity]
  I --> ST[Storage]
  ST --> Q[Queue PC-01]
  Q --> W[Worker]
  S --> T[Testing harness]
  W --> SCH[Scheduler delayed]
  W --> B[Billing/Notify/Metrics]
  B --> DS[Design system]
  DS --> D[Dashboard]
  Q --> SDK[Node SDK]
  SDK --> CLI[CLI]
  W --> OPS[DevOps scaffold]
  D --> BETA[Beta DoD]
  SDK --> BETA
  CLI --> BETA
  T --> BETA
```

### Parallelism (allowed)

| Parallel OK | Constraint |
|-------------|------------|
| Testing harness after scaffold | Don’t block queue on perfect e2e |
| DevOps Compose early | Must not invent topology beyond P9 |
| Design system after worker correctness preferred | May parallel once API shapes stable — **do not** polish UI before enqueue works (P0-10) |

### Hard “do not”

- Do not start second SDK language before Node excellence.
- Do not enable cron FF in public beta by default (scheduler pack).
- Do not build workflow writers (P4 INV).
- Do not ship dashboard card grids or new atoms.

---

## 6. How to Run One Module in Cursor

1. **Confirm prerequisites** in pack “Depends on.”
2. Say **`Implement <module>`** in chat.
3. Paste **Universal rules** preamble.
4. Paste **Stage 1 — Architecture** from the pack; require cited `/docs` list before files change.
5. On gap: agent drafts RFC under `docs/rfc/` (or path Phase 1 review process specifies); **human accepts/rejects**; no invention.
6. Proceed stages 2→11 in order; tick the pack DoD checkboxes in the PR description.
7. Human code review using pack Review Checklist + Phase docs checklists.
8. Merge only with tests green (harness gates).

### Session hygiene

| Practice | Why |
|----------|-----|
| One module per long-running agent thread | Prevents cross-pack invention |
| Link ADR/RFC in PR | Traceability |
| Reject “while we’re here” scope | Beta focus |

---

## 7. RFC Protocol (short)

When docs lack a column, route, limit, or event name:

1. **Stop** implementation.
2. Open RFC with alternatives + tradeoffs (template in `/docs/01-engineering/15-review-process.md`).
3. On accept: ADR + doc patch **before** or **with** code.
4. On reject: continue without the invented feature.

Unauthorized invention is an architecture violation even for demos.

---

## 8. Definition of Done — Public Beta

Beta is ready when **all** below are true (product may add go-to-market checks outside this list):

### 8.1 Trust loop (PC-01)

- [x] Developer can `await jobs.enqueue(...)` via `@jobinn/sdk` against deployed staging
- [x] Worker executes job; retries follow **server** policy
- [x] Dashboard shows job + attempts; cancel/replay work
- [x] CLI `jobs jobs enqueue` works with profile auth
- [x] Delayed jobs (`run_at`) promote correctly
- [x] Cron product remains feature-flagged off unless explicitly enabled

### 8.2 Control plane

- [x] Signup/login/session (as auth pack)
- [x] Org/project tenancy isolation proven (PC-07 tests)
- [x] API keys create/revoke; show-once secret
- [x] Free tier hard-cap returns clear `JOBINN-*` error

### 8.3 Platform

- [x] BlobStore payload path works for large payloads per storage pack
- [x] Outbox/notifications path: at least signed webhooks OR documented deferral with product sign-off
- [x] Product metrics timeline API feeds job detail
- [x] Compose local DX documented; CI lint/test/build/scan green on main

### 8.4 Quality

- [x] Coverage floors met on domain packages for queue/worker/auth
- [x] OpenAPI contract tests gate merges
- [x] Critical-path e2e green on staging
- [x] No known P0 security issues open; secrets not in git
- [x] Flake quarantine empty or within ≤48h policy

### 8.5 Docs / prompts discipline

- [x] Behavior changes updated docs in same PR
- [x] Phase 12 packs exist for all shipped modules
- [x] No module shipped without `Implement <module>` history in PR/chat audit

### 8.6 Explicitly not required for beta (unless product overrides)

- [x] Python/Go/Rust SDKs
- [x] Full cron UX
- [x] Workflow engine writers
- [x] SSO/SCIM/HIPAA
- [x] Multi-region
- [x] Live Stripe charging (metering + entitlements **are** required; live charge may stay gated per P4)

---

## 9. Roles

| Role | Responsibility |
|------|----------------|
| Human Principal / EM | Speaks `Implement <module>`; accepts RFCs; beta go/no-go |
| Cursor agent | Executes one stage at a time per pack; cites docs; stops on gaps |
| Reviewer | Pack DoD + phase checklists; tenancy/security for sensitive packs |
| DX owner | SDK/CLI PC-01 feel; example freshness |

---

## 10. Paste-Ready Session Opener

```text
You are implementing Jobinn per Phase 12.

Gate: Implement strictly per the cited /docs paths in the active pack; if a gap exists, stop and open an RFC — do not invent.

I authorize: Implement <module>

Prepend and obey: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/<pack-file>.md

Start with Stage 1 — Architecture only. List every /docs path you will follow. Do not write application code until Architecture is accepted.
Preserve PC-01: await jobs.enqueue(...).
```

Replace `<module>` and `<pack-file>` from §4–§5.

---

## 11. Review Checklist (this runbook)

- [x] Global order matches `00-index` / P0-10
- [x] All auth phrases listed
- [x] Parallelism + hard do-not called out
- [x] Cursor session steps clear
- [x] RFC protocol present
- [x] Beta DoD uses `- [ ]` and preserves PC-01
- [x] States prompts approved ≠ auto-code
- [x] Docs-only (no app code)

---

## 12. Explicit Hold

This runbook itself does **not** authorize code.  
**Do not implement any module until a human says:** `Implement <module>` for that pack.

---


---

## 14. Failure Conditions (stop work)

Stop the implementation session and escalate when:
- a pack citation conflicts with another approved doc,
- a required route/field/event name is absent,
- the agent proposes changing PC-01 vocabulary,
- a prerequisite pack is missing,
- a reviewer request contradicts docs but no RFC exists.

In every case: pause, open RFC, link the pack and affected docs, resume only after approval.

---

## 15. Suggested PR Shape by Module

| Module size | PR strategy |
|-------------|-------------|
| Small scaffold (pack 02/14) | 1–2 PRs |
| Core backend service | 3–6 PRs: skeleton → interfaces/entities → adapters → controllers → tests/refactor |
| UI pack | design system first, then pages |
| SDK/CLI | contract tests before publish wiring |

Do not collapse a full module into one giant PR if it obscures pack-stage review.

---

## 16. Beta Readiness Review Inputs

Before declaring beta-ready, gather:
- pack DoD checklists for every shipped module
- coverage / contract / e2e reports
- open RFCs and whether any block beta
- accepted deferrals (cron UI, workflows, extra SDK languages, enterprise)
- one live demo of PC-01 enqueue → observe → replay

---

## 17. Common Human Commands

```text
Implement monorepo-scaffold
Implement db-migrations
Implement auth-organizations-api-keys
Implement storage-blobstore
Implement queue-service
Implement worker-runtime
Implement testing-harness
Implement scheduler
Implement billing-notifications-metrics
Implement design-system-ui
Implement dashboard-pages
Implement node-sdk
Implement cli
Implement devops-cicd-harness
```

If the human says anything else, the agent should ask for clarification rather than guess the module.

---


---

## 18. Frequently Used Decision Rules

| Situation | Rule |
|-----------|------|
| Two docs disagree | Stop, cite both, RFC |
| A pack exists but prereq pack is not done | Finish prerequisite first |
| A reviewer wants extra scope | Ask whether it belongs to beta; otherwise defer |
| Tests fail because feature docs unclear | Clarify docs before patching code guesses |
| UI polish competes with enqueue correctness | Queue/worker/SDK trust loop wins |

---

## 19. Suggested Human Review Cadence

- After Stage 1 Architecture: human approves the plan or requests RFC.
- After Stage 8 Tests: human verifies the intended evidence exists before final implementation claims.
- After Stage 10 Review: human signs off on must-fix list.
- After module merge: update the runbook checklist for beta readiness.

---

## 20. Common Mistakes To Avoid

- Treating prompt approval as implementation approval.
- Skipping universal rules because a module “seems obvious.”
- Starting dashboard polish before backend trust loop is real.
- Shipping cron UI when scheduler FF posture is still conservative.
- Launching extra SDK languages before Node reference quality is excellent.
- Using DevOps pack to improvise topology not present in Phase 9.


## 13. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B human runbook |
