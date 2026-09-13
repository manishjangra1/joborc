# JobOrc Review Process

**Document ID:** `01-engineering/15-review-process`  
**Phase:** 1 — Engineering Standards  
**Status:** Draft — pending dual sign-off  
**Owner:** Staff Engineer / Engineering Manager  
**Last updated:** 2026-09-09  
**Related:** [`11-testing-standards.md`](./11-testing-standards.md) · [`12-git-standards.md`](./12-git-standards.md) · [`13-branch-strategy.md`](./13-branch-strategy.md) · [`14-commit-rules.md`](./14-commit-rules.md) · [`../00-product/`](../00-product/) · [`../12-prompts/`](../12-prompts/) · [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md)

---

## 1. Purpose

This document defines how JobOrc **reviews, approves, and merges** change — including PR size limits, CODEOWNERS, security/tenancy/observability checklists, RFCs for architecture changes, ADR requirements, merge strategy, force-push re-review, **docs-first enforcement**, and the **Phase 12 implementation gate**.

JobOrc’s reliability promise (durable enqueue, correct retries, tenant isolation, observable jobs) is enforced as much in review culture as in tests. A green CI with a rubber-stamp approval is insufficient for tenancy or auth diffs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G15-1 | Keep PRs reviewable | P90 PR diff ≤ size limits; large PRs split or RFC’d |
| G15-2 | Route reviews to owners | CODEOWNERS required; sensitive paths get qualified eyes |
| G15-3 | Catch cross-cutting risks | Checklist covers security, tenancy, tests, observability, compat |
| G15-4 | Architecture changes are deliberate | RFC + ADR for qualifying changes |
| G15-5 | History on `main` is clean | Squash merge standard |
| G15-6 | Docs and behavior stay coupled | Docs-first rule: reject behavior change without docs update when docs exist |
| G15-7 | No premature implementation | No implementation PRs until Phase 12 prompts cite approved docs |

### 2.1 Non-goals

- Line-by-line coding style (P1-01)
- Branch topology (P1-13)
- Commit grammar (P1-14)
- Full security audit methodology (Phase 10/11)

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| PR size & structure | Limits, splitting guidance |
| Reviewers | CODEOWNERS + additional rules |
| Review checklist | Mandatory dimensions |
| RFC process | When + template outline |
| ADRs | When required |
| Merge rules | Squash selected |
| Force-push | Re-review policy |
| Docs-first | Rejection rule |
| Phase gate | Phase 12 |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| On-call incident review | Phase 9 / ops |
| Performance champion review boards | Later EM process |
| Legal review of ToS | Business |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-R-01 | PRs exceeding size limits require EM/Staff waiver or split | P0 |
| FR-R-02 | CODEOWNERS approvals required for matching paths | P0 |
| FR-R-03 | Reviewers complete checklist dimensions relevant to the diff | P0 |
| FR-R-04 | Qualifying architecture changes require RFC before large implementation | P0 |
| FR-R-05 | Accepted architectural decisions recorded as ADRs | P0 |
| FR-R-06 | Default merge method is **squash** | P0 |
| FR-R-07 | Force-push that changes commits after approval dismisses approvals / requires re-review | P0 |
| FR-R-08 | Behavior change without updating existing docs in the same PR → **reject** | P0 |
| FR-R-09 | Implementation / app-code PRs forbidden until Phase 12 prompts cite approved phase docs | P0 |
| FR-R-10 | Security and tenancy diffs require security-capable reviewer | P0 |

---

## 5. Architecture

### 5.1 Decision: Squash merge (selected)

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Merge commits | Preserves full branch history | Noisy `main`; broken WIP commits land | Reject default |
| Rebase merge | Linear | Easy to get wrong; force-push culture | Reject default |
| **Squash (selected)** | Clean `main`, one conventional subject per PR, matches trunk-based | Loses fine-grained branch commits on `main` | **Select** |

Authors should still use atomic conventional commits on branches for review clarity; squash message becomes the permanent `main` artifact.

### 5.2 Decision: Docs-first coupling

If documentation **already exists** for a behavior (product, engineering, API, SDK, etc.) and a PR changes that behavior without updating those docs in the **same PR**, reviewers **must request changes** (treat as reject until fixed).

| Exception | Allowed only if |
|-----------|-----------------|
| Pure typo/internal rename with zero user/developer-visible behavior | Docs truly unaffected |
| Doc update follows in stacked PR | Linked and merged **before** release tag; EM approval |
| Emergency hotfix | Docs issue filed within 24h; patch docs PR same day |

### 5.3 Decision: Phase 12 implementation gate

```text
Phase 0–11 docs approved for the relevant slice
  → Phase 12 prompts written citing those docs
  → Implementation PRs allowed for that slice only
```

**Until then:** documentation PRs only (and repo tooling needed for docs quality: lint links, hooks config). No application feature code.

### 5.4 RFC vs ADR vs PR

| Artifact | When | Output |
|----------|------|--------|
| **RFC** | Cross-cutting design, multiple options, large cost | Discussion doc; decision recorded |
| **ADR** | Decision is accepted and binding | Short immutable record in `docs/adr/` (path TBD Phase 2) |
| **PR** | Implements an already-decided change | Code/docs diff |

Do not hide architecture decisions only in Slack.

### 5.5 PR size limits (decision)

| Metric | Soft limit | Hard limit |
|--------|------------|------------|
| Diff lines (excl. generated lockfiles/goldens) | **400** | **800** |
| Files touched (excl. generated) | **20** | **40** |
| Commits on branch (pre-squash) | Guidance ≤ 15 meaningful | — |

| Exceed soft | Action |
|-------------|--------|
| Soft | Reviewer may ask to split; author justifies cohesion |
| Hard | Split required **or** Staff Eng waiver citing RFC |

**Generated noise:** Prefer regenerating in CI; if committed, mark files and exclude from size count with reviewer judgment.

**Tradeoff:** Strict limits slow “big bang” refactors — that is intentional; refactors ship incremental.

### 5.6 Alternatives for review depth

| Model | Verdict |
|-------|---------|
| Anyone can approve anything | Reject — unsafe for tenancy |
| **CODEOWNERS + checklist (selected)** | Balanced |
| Two mandatory reviewers always | Optional later for Enterprise; not MVP default except security paths |

---

## 6. Folder Structure

```text
docs/
  01-engineering/
    15-review-process.md          # this file
  adr/                            # future: ADR-NNNN-title.md
  rfc/
    YYYYMMDD-title.md             # RFCs
.github/
  PULL_REQUEST_TEMPLATE.md
  CODEOWNERS
  PULL_REQUEST_TEMPLATE.md        # includes checklist
```

**N/A** for application component trees.

---

## 7. Component Hierarchy

**N/A** for UI.

**Review roles hierarchy:**

```text
Author
  → Automated checks (CI)
  → Peer reviewer (correctness)
  → CODEOWNER (path authority)
  → Security reviewer (if auth/tenancy/secrets)
  → Staff Eng / EM (waivers, RFCs, phase gates)
```

---

## 8. Data Flow

### 8.1 PR lifecycle

```text
Draft PR (optional)
  → Ready for review
  → CI required checks
  → CODEOWNERS requested
  → Review iterations
  → Approvals
  → Squash merge to main
  → Delete branch
```

### 8.2 RFC lifecycle

```text
Problem statement
  → RFC draft in docs/rfc/
  → Comment period (≥ 2 business days for non-urgent)
  → Decision meeting / async consensus
  → ADR written
  → Implementation PRs reference ADR
```

### 8.3 Docs-first enforcement flow

```text
Behavior diff detected
  → Search related docs paths
  → Docs updated in same PR? 
       yes → continue
       no  → Request changes (reject)
```

---

## 9. Mermaid

### 9.1 Review and merge flow

```mermaid
flowchart TB
  A[Open PR] --> B{Size within limits?}
  B -->|no| S[Split or Staff waiver]
  S --> A
  B -->|yes| C{Phase gate OK?}
  C -->|impl before Phase 12 prompts| R[Reject]
  C -->|ok| D[CI checks]
  D -->|fail| A
  D -->|pass| E[CODEOWNERS + checklist]
  E -->|docs missing for behavior change| R2[Request changes]
  E -->|approve| F[Squash merge]
  F --> G[main]
```

### 9.2 RFC to ADR to PR

```mermaid
sequenceDiagram
  participant Eng as Engineer
  participant RFC as RFC Doc
  participant Team as Staff/Peers
  participant ADR as ADR
  participant PR as Implementation PR

  Eng->>RFC: Propose options + tradeoffs
  Team->>RFC: Comment / decide
  Eng->>ADR: Record accepted decision
  Eng->>PR: Implement citing ADR + docs
  Team->>PR: Review checklist
  PR->>PR: Squash merge
```

### 9.3 Force-push re-review

```mermaid
stateDiagram-v2
  [*] --> Open
  Open --> Approved: reviews + CI green
  Approved --> Open: force-push changes commits
  note right of Open: Approvals dismissed / re-review required
  Approved --> Merged: squash merge
  Merged --> [*]
```

---

## 10. Database

**N/A** for schema design.

**Review obligations when migrations appear (Phase 3+):**

| Check | Required |
|-------|----------|
| Expand/contract safe? | Yes |
| Lock risk / long migration? | Called out |
| Tenant columns present? | Yes |
| Rollback / forward fix story? | Yes |
| Docs updated? | Yes |

---

## 11. Interfaces

### 11.1 PR template interface (normative sections)

```text
## Summary
## Motivation / context
## Behavior changes
## Docs updated (links)
## Feature flag (name / default)
## Test plan
## Security / tenancy notes
## Observability notes
## Compatibility / breaking changes
## Checklist (see §11.2)
## RFC/ADR links
```

### 11.2 Review checklist (mandatory dimensions)

Reviewers confirm applicable items:

#### Correctness & product

- [x] Matches approved docs / ADR / RFC  
- [x] MVP scope not silently expanded (`00-product/10-mvp-scope.md`)  
- [x] Edge cases for job lifecycle considered  

#### Security

- [x] AuthN/Z correct; least privilege  
- [x] Secrets not logged or committed  
- [x] Input validation at boundaries  
- [x] Threat notes for new attack surface  

#### Tenancy

- [x] Every query/command scoped to org/project  
- [x] Cross-tenant tests added/updated  
- [x] Error responses do not leak existence across tenants when required  

#### Tests (`11-testing-standards.md`)

- [x] Tests at correct pyramid layer  
- [x] Deterministic time/RNG if domain touched  
- [x] Coverage gates still meaningful  
- [x] No new flake patterns (sleeps, order dependence)  

#### Observability

- [x] Structured logs with correlation/job IDs where relevant  
- [x] Metrics/traces considered; no high-cardinality labels abuse  
- [x] Failure modes visible in dashboard/API  

#### Backwards compatibility

- [x] API/SDK/CLI/event compatibility assessed  
- [x] Breaking changes marked and migrated  
- [x] Feature flag default safe  

#### Docs-first

- [x] Existing docs updated in this PR if behavior changed  
- [x] New public surface has docs stubs  

#### Git hygiene

- [x] No secrets; conventional squash message ready  
- [x] Size limits respected  

### 11.3 RFC template outline

```text
# RFC: <title>
- Status: Proposed | Accepted | Rejected | Superseded
- Authors / date
- Problem
- Goals / non-goals
- Background (links to product + engineering docs)
- Proposal
- Alternatives considered (table: option / pros / cons)
- Tradeoffs
- Impact: security, tenancy, performance, DX, ops
- Migration / rollout / flags
- Open questions
- Decision
```

### 11.4 ADR template outline

```text
# ADR-NNNN: <title>
- Status: Accepted
- Date
- Context
- Decision
- Alternatives
- Consequences (positive / negative)
- References (RFC, docs paths)
```

---

## 12. API Design

**N/A** for product API schemas.

**Review API (process):**

| Gate | Interface |
|------|-----------|
| Approve | GitHub APPROVE from CODEOWNER |
| Request changes | Blocks merge |
| Waiver | Staff Eng comment `WAIVER: size` / `WAIVER: docs-followup` with issue link |

---

## 13. Events

**N/A** for domain events.

**Process events:**

| Event | Handling |
|-------|----------|
| Approval dismissed on push | Author must re-request review |
| Phase gate violation | Close PR or convert to docs |
| RFC stale > 30 days | Nudge or reject |

---

## 14. Security

| Rule | Detail |
|------|--------|
| Auth/tenancy/security path CODEOWNERS | Mandatory specialized review |
| Dependency PRs | Still review licenses + unexpected scripts |
| Emergency merge | Dual control + post-review within 24h |
| External contributors | Extra scrutiny; no secrets in CI for forks |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Review SLA | First response P50 < 1 business day |
| Large PR cost | Split preferred over marathon reviews |
| CI cost | Don’t approve with failing flaky ignores |

---

## 16. Testing

| Rule | Detail |
|------|--------|
| No merge without required tests green | Absolute |
| Hotfix | Regression test required unless EM waiver |
| Reviewers may demand more tests | Especially tenancy/retry |

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Enterprise | Dual approval on `main` |
| Automation | Bot comments when docs paths missing for changed symbols |
| Reviewer rotation | Load-balance CODEOWNERS |
| Formal CAB | Only if regulated customers demand |

---

## 18. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve this doc |
| 2 | PR template + CODEOWNERS |
| 3 | Enable squash-only + dismiss stale reviews |
| 4 | Create `docs/rfc/` and `docs/adr/` conventions in Phase 2 kickoff |
| 5 | Enforce Phase 12 gate in EM review practice |
| 6 | Optional bot for docs-path hints |

---

## 19. Review Checklist

*(Meta — for approving this standard itself.)*

- [x] PR size soft/hard limits accepted (400 / 800)  
- [x] Squash merge selected with rationale  
- [x] CODEOWNERS + security/tenancy review rules clear  
- [x] Checklist covers security, tenancy, tests, observability, compat  
- [x] RFC + ADR outlines sufficient  
- [x] Force-push re-review policy clear  
- [x] Docs-first reject rule clear  
- [x] Phase 12 implementation gate explicit  
- [x] Alternatives/tradeoffs documented  
- [x] Mermaid diagrams present  

---

## 20. Decisions summary

| Decision | Choice |
|----------|--------|
| Merge method | **Squash only** (default) |
| PR size | Soft **400** / hard **800** lines |
| Architecture changes | **RFC then ADR** |
| Docs | **Same-PR update or reject** |
| Implementation timing | **After Phase 12 prompts cite approved docs** |
| Force-push after approve | **Re-review required** |

---

## Phase gate (binding)

> **No application implementation PRs** until Phase 12 prompts explicitly cite the approved documentation for the slice being built. Documentation and engineering-standards PRs are the only mergeable work before that gate (plus minimal repo tooling supporting docs/CI hygiene).

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 1 draft |
