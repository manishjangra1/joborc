# Jobinn Branch Strategy

**Document ID:** `01-engineering/13-branch-strategy`  
**Phase:** 1 — Engineering Standards  
**Status:** Draft — pending dual sign-off  
**Owner:** Staff Engineer / Engineering Manager  
**Last updated:** 2026-09-09  
**Related:** [`11-testing-standards.md`](./11-testing-standards.md) · [`12-git-standards.md`](./12-git-standards.md) · [`14-commit-rules.md`](./14-commit-rules.md) · [`15-review-process.md`](./15-review-process.md) · [`../00-product/12-product-roadmap.md`](../00-product/12-product-roadmap.md) · [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md)

---

## 1. Purpose

This document locks Jobinn’s **branching, protection, release, and hotfix** model.

Jobinn ships a continuous control plane and data plane for background jobs. Long-lived release branches and complex GitFlow rituals slow the enqueue→execute→observe feedback loop and encourage merge debt. We select **trunk-based development** with **short-lived pull requests**, **protected `main`**, **feature flags over long branches**, and **annotated release tags**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G13-1 | Keep integration continuous on a single trunk | ≥ 95% of PRs merge within 3 calendar days of open |
| G13-2 | Protect production-grade `main` | Branch protection + required checks always green before merge |
| G13-3 | Prefer flags to branches for incomplete features | No feature branch > 7 days without Staff Eng exception |
| G13-4 | Make releases reproducible | Annotated semver tags from `main` |
| G13-5 | Hotfix without GitFlow ceremony | Hotfix from `main` (or tag) → PR → tag → deploy |
| G13-6 | Clear environment promotion story | Deploy from trunk + config; no long-lived `env` branches |

### 2.1 Non-goals

- Commit message format (see `14-commit-rules.md`)
- Hook tooling (see `12-git-standards.md`)
- Full CD pipeline YAML (Phase 9)
- Feature flag product design (Phase 2/4 — this doc only requires flags as a branching substitute)

---

## 3. Scope

### 3.1 In scope

| Topic | Detail |
|-------|--------|
| Branch model | Trunk-based |
| PR lifetime and naming | Short-lived |
| `main` protection | Required checks, reviews, signed commits |
| Environment strategy | No long-lived env branches |
| Tags & releases | Semver tags |
| Hotfix | Process |
| Comparison | GitFlow / GitHub Flow tradeoffs |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Cluster deploy mechanics | Phase 9 |
| Flag service vendor choice | Phase 2/4 |
| Mobile release trains | N/A |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-B-01 | `main` is the only long-lived branch | P0 |
| FR-B-02 | All changes to `main` via PR (no direct push) | P0 |
| FR-B-03 | PRs target ≤ 3 days open; soft warn at 48h; hard escalate at 7 days | P1 |
| FR-B-04 | Required status checks must pass before merge | P0 |
| FR-B-05 | Incomplete features ship behind flags or as dark code with tests | P0 |
| FR-B-06 | Releases are annotated git tags on commits from `main` | P0 |
| FR-B-07 | Hotfixes follow the same PR rules; may use expedited review | P0 |
| FR-B-08 | Environment-specific long-lived branches (`develop`, `staging`, `prod`) are forbidden | P0 |
| FR-B-09 | Force-push to `main` forbidden | P0 |
| FR-B-10 | Docs-only and code PRs both follow this model | P0 |

---

## 5. Architecture

### 5.1 Decision: Trunk-based development (selected)

**Model:**

- Single trunk: `main`  
- Short-lived branches: `feat/*`, `fix/*`, `chore/*`, `docs/*`, `hotfix/*`  
- Merge via PR (squash — see `15-review-process.md`)  
- Deploy continuously or on tag from `main`  
- Incomplete work: feature flags / config gates  

### 5.2 Alternatives compared

| Model | How it works | Pros | Cons | Verdict |
|-------|--------------|------|------|---------|
| **GitFlow** | `develop` + `release/*` + `hotfix/*` + `main` | Clear release isolation | Merge overhead; diverging branches; slow for SaaS; env drift | **Reject** |
| **GitHub Flow** | Branch → PR → `main` → deploy | Simple | Weak on release versioning discipline unless tags added; no explicit flag guidance | Acceptable baseline; incomplete alone |
| **Trunk-based + short PRs + flags + tags (selected)** | Integrate daily; flag incomplete features; tag releases | Fast feedback; matches Jobinn SaaS; CI-friendly | Requires flag discipline and solid tests | **Select** |
| **Environment branches** (`staging`, `prod`) | Promote by merging between env branches | Familiar to some orgs | Config-as-branch anti-pattern; hotfix nightmares | **Reject** |

**Tradeoff accepted:** Engineers must learn feature flags and keep PRs small. In exchange, Jobinn avoids multi-week merge hell and “works on staging branch” lies.

### 5.3 Environment strategy (no env branches)

| Environment | Source of truth | Promotion |
|-------------|-----------------|-----------|
| Local | Feature branch / `main` | Dev machines |
| Preview / PR | PR head commit | Ephemeral (Phase 9) |
| Staging | `main` (or tagged RC) | Auto-deploy from trunk |
| Production | Annotated tag on `main` commit **or** promoted `main` with change freeze window | Controlled deploy |

Configuration differs by **environment config / secrets**, not by git branch.

### 5.4 Release tags

| Rule | Detail |
|------|--------|
| Scheme | SemVer: `vMAJOR.MINOR.PATCH` |
| Annotated tags | Required (`git tag -a`) |
| Tag target | Commit already on `main` |
| Changelog | Generated from Conventional Commits (`14-commit-rules.md`) |
| Pre-releases | `vX.Y.Z-beta.N`, `vX.Y.Z-rc.N` allowed |
| SDK vs platform | May use separate tag namespaces later (`sdk-node@x.y.z`) — RFC when monorepo releases need independence |

### 5.5 Hotfix process

```text
1. Identify broken production commit / tag
2. Branch hotfix/* from main (or from release tag commit if needed — still merge back to main first)
3. Minimal fix + tests + docs if behavior changes
4. Expedited CODEOWNERS review (still required)
5. Squash merge to main
6. Tag patch release vX.Y.Z+1
7. Deploy tag
8. Postmortem if customer impact
```

Do **not** maintain a parallel hotfix-only line that never returns to `main`.

### 5.6 Feature flags over long branches

| Situation | Do this | Not this |
|-----------|---------|----------|
| Multi-week worker protocol change | Flag + incremental PRs | 3-week `feat/huge` branch |
| Dashboard redesign | Flag routes / components | Long UI branch |
| Risky migration | Expand/contract + flag reads | Branch per environment |

Flag removal PRs are first-class work; abandoned flags are tech debt.

---

## 6. Folder Structure

**N/A** for application folders.

**Branch name structure (normative):**

```text
feat/<ticket-or-slug>
fix/<ticket-or-slug>
chore/<slug>
docs/<slug>
hotfix/<slug>
refactor/<slug>
test/<slug>
```

Examples:

- `feat/idempotency-keys`
- `fix/lease-heartbeat-timeout`
- `docs/p1-testing-standards`
- `hotfix/enqueue-500`

---

## 7. Component Hierarchy

**N/A** for UI.

**Branch hierarchy:**

```text
main (trunk, protected)
 └── feat|fix|chore|docs|hotfix/* (short-lived)
       └── PR → squash merge → main
             └── tag vX.Y.Z (release)
```

No `develop`. No long-lived `release/*` unless an RFC temporarily introduces a release train for a breaking platform migration (time-boxed).

---

## 8. Data Flow

### 8.1 Happy path change flow

```text
Create branch from latest main
  → commits (conventional)
  → push + open PR
  → CI required checks
  → CODEOWNERS review
  → squash merge
  → auto deploy staging
  → tag when releasing to production
```

### 8.2 Docs-era flow (current)

Same model applies while the repo is documentation-only: short PRs, protected `main`, required doc lint/link checks when available.

---

## 9. Mermaid

### 9.1 Trunk-based lifecycle

```mermaid
gitGraph
  commit id: "main"
  branch feat_enqueue_idempotency
  checkout feat_enqueue_idempotency
  commit id: "feat: add idempotency"
  commit id: "test: cover replay"
  checkout main
  merge feat_enqueue_idempotency id: "squash PR#128"
  commit id: "tag v0.3.0" tag: "v0.3.0"
  branch hotfix_claim_race
  checkout hotfix_claim_race
  commit id: "fix: claim race"
  checkout main
  merge hotfix_claim_race id: "squash PR#129"
  commit id: "tag v0.3.1" tag: "v0.3.1"
```

### 9.2 Decision comparison

```mermaid
flowchart TB
  subgraph Reject["Rejected"]
    GF[GitFlow: develop + release branches]
    EB[Long-lived staging/prod branches]
  end
  subgraph Select["Selected"]
    TBD[Trunk-based main]
    SP[Short-lived PRs]
    FF[Feature flags]
    TG[Semver tags]
  end
  TBD --> SP
  SP --> FF
  TBD --> TG
```

### 9.3 Protection and checks

```mermaid
sequenceDiagram
  participant Dev as Engineer
  participant GH as GitHub
  participant CI as CI Checks
  participant Own as CODEOWNERS
  participant Main as main

  Dev->>GH: Open PR to main
  GH->>CI: Trigger required checks
  CI-->>GH: pass/fail
  Own->>GH: Approve / request changes
  alt all green + approved
    GH->>Main: Squash merge
    Main->>CI: Deploy staging
  else failed
    GH-->>Dev: Block merge
  end
```

---

## 10. Database

**N/A.**

**Migration note:** Schema migrations always land on `main` via PR with expand/contract discipline (Phase 3). Never maintain a `db-staging` branch.

---

## 11. Interfaces

### 11.1 Branch protection interface (`main`)

| Setting | Required value |
|---------|----------------|
| Restrict pushes | Everyone must use PR |
| Required approvals | ≥ 1 (stricter for sensitive paths via CODEOWNERS) |
| Dismiss stale reviews | **Yes** on push that changes code (see review process for force-push) |
| Require CODEOWNERS | Yes |
| Require signed commits | Yes |
| Require linear history | Yes (compatible with squash) |
| Required status checks | See §11.2 |
| Include administrators | Yes (admins not exempt) |
| Force push | Denied |
| Delete branch | Denied for `main` |

### 11.2 Required status checks (MVP set)

Exact job names evolve in Phase 9; **categories** are normative:

| Check | Required |
|-------|----------|
| Lint / format | Yes |
| Typecheck | Yes |
| Unit + domain tests | Yes |
| Integration (when code exists) | Yes for non-docs PRs |
| Contract tests (API/event/SDK when present) | Yes if those paths change; eventually always |
| E2E critical path | Yes for runtime changes; path-filter docs-only |
| gitleaks / secrets scan | Yes |
| Coverage gates | Yes when code exists |
| Docs link check | Yes for `docs/**` |

### 11.3 PR metadata interface

| Field | Requirement |
|-------|-------------|
| Title | Conventional commit style summary |
| Description | Why, risk, test plan, flag name if any |
| Labels | `feat` / `fix` / `docs` / `hotfix` / `security` |
| Linked issue | Required when tracker exists |

---

## 12. API Design

**N/A** for product API.

Release API (conceptual):

| Operation | Interface |
|-----------|-----------|
| Cut release | Tag `vX.Y.Z` on `main` |
| Rollback | Redeploy previous tag (DB expand/contract must allow) |
| Hotfix | Patch tag after merge |

---

## 13. Events

**N/A** for domain events.

**Engineering events:**

| Event | Action |
|-------|--------|
| PR open > 7 days | Bot nags; escalate to EM; consider closing or splitting |
| Failed required check on `main` merge queue | Block; no bypass |
| Production incident | Hotfix path; optional temporary merge queue pause |

---

## 14. Security

| Control | Detail |
|---------|--------|
| Protected `main` | No direct push, no force push |
| Signed commits | Required on `main` |
| CODEOWNERS | Path-based mandatory review |
| Secrets in branches | Same gitleaks rules; deleted branches do not excuse leaked secrets |
| Fork PRs | Run in restricted CI; no secrets to forks |
| Emergency break-glass | Documented Staff Eng + dual control; post-hoc PR audit |

---

## 15. Performance

| Metric | Target |
|--------|--------|
| PR cycle time | P50 < 24h, P90 < 3 days |
| CI on PR | < 15 min P50 (`11-testing-standards`) |
| Branch count | Stale branch cleanup weekly (> 14 days merged/closed) |
| Merge queue | Use when CI contention rises |

---

## 16. Testing

| Requirement | Detail |
|-------------|--------|
| Every runtime PR | Required checks include tests |
| Hotfix | Must include regression test unless pure config typo with EM waiver |
| Flagged code | Tests cover both flag on and off for critical paths |
| Release tags | CI release workflow runs smoke on tag |

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Scale | Merge queue, parallel CI shards |
| Enterprise | More required reviewers on `main` |
| Multi-service | Still one trunk; avoid per-service long branches |
| Mobile clients | If ever: separate release train RFC |
| Temporary release branch | Only for coordinated breaking protocol migrations with sunset date |

---

## 18. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve trunk-based decision |
| 2 | Configure GitHub branch protection on `main` |
| 3 | Add PR template + stale bot |
| 4 | Define flag convention in architecture docs |
| 5 | Wire required checks as packages appear |
| 6 | Document release tagging in Phase 9 |

---

## 19. Review Checklist

- [x] Trunk-based selected; GitFlow and env branches rejected with rationale
- [x] Short-lived PR policy clear (3-day target, 7-day escalate)
- [x] Feature flags preferred over long branches
- [x] Semver tags from `main`
- [x] Hotfix returns to `main`
- [x] Required checks categories listed
- [x] No long-lived environment branches
- [x] Mermaid diagrams present
- [x] Security protections listed
- [x] Cross-links to git/commit/review standards

---

## 20. Decisions summary

| Decision | Choice |
|----------|--------|
| Branch model | **Trunk-based development** |
| Long-lived branches | **`main` only** |
| Env branches | **Banned** |
| Incomplete features | **Feature flags** |
| Releases | **Annotated semver tags** |
| Hotfix | **PR to `main` + patch tag** |

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 1 draft |
