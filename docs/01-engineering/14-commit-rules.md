# JobOrc Commit Rules

**Document ID:** `01-engineering/14-commit-rules`  
**Phase:** 1 — Engineering Standards  
**Status:** Draft — pending dual sign-off  
**Owner:** Staff Engineer / Engineering Manager  
**Last updated:** 2026-09-09  
**Related:** [`11-testing-standards.md`](./11-testing-standards.md) · [`12-git-standards.md`](./12-git-standards.md) · [`13-branch-strategy.md`](./13-branch-strategy.md) · [`15-review-process.md`](./15-review-process.md) · [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md)

---

## 1. Purpose

This document makes **Conventional Commits mandatory** for JobOrc and defines scopes, breaking-change rules, atomicity, secret hygiene, and co-author attribution.

JobOrc’s changelog, SDK semver, and release automation will be derived from commit history. Ambiguous messages like `fix stuff` destroy release notes and hide risky changes to the enqueue→execute→observe path. Commits are an engineering **product artifact**, not personal scratch notes.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G14-1 | Every commit on `main` is machine-parseable | commitlint fails non-conforming messages |
| G14-2 | Scopes map to JobOrc packages / domains | Reviewers can filter history by `queue`, `worker`, `sdk`, etc. |
| G14-3 | Breaking changes are explicit | `BREAKING CHANGE:` footer or `!` present whenever needed |
| G14-4 | Commits are atomic and reviewable | Squash PR still yields one coherent conventional subject |
| G14-5 | No secrets in history | Combined with gitleaks; commit rules reinforce |
| G14-6 | Pairing credit is accurate | `Co-authored-by` used correctly |

### 2.1 Non-goals

- Branch naming (see `13-branch-strategy.md`)
- PR review checklist (see `15-review-process.md`)
- Exact release tooling choice (Phase 9) — only commit contract it consumes

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| Commit message grammar | Conventional Commits 1.0.0 |
| Allowed types | Defined below |
| Scopes | JobOrc package/domain scopes |
| Footers | Breaking changes, issues, co-authors |
| Atomicity | One logical change per commit (pre-squash) |
| Forbidden content | Secrets, credentials, huge dumps |
| Examples | Good / bad |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Squash vs merge commit mechanics | `15-review-process.md` (squash selected) |
| Signed commit crypto | `12-git-standards.md` |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-C-01 | Conventional Commits mandatory for all commits intended for `main` | P0 |
| FR-C-02 | `commit-msg` hook + CI commitlint validate messages | P0 |
| FR-C-03 | Scope required when change is package-local; optional for pure repo-wide chores | P1 |
| FR-C-04 | Breaking changes must use `!` and/or `BREAKING CHANGE:` footer | P0 |
| FR-C-05 | Subject ≤ 72 chars; body wraps at 72–100; imperative mood | P0 |
| FR-C-06 | No secrets, tokens, private keys, or customer payloads in commits | P0 |
| FR-C-07 | Do not commit generated secrets or `.env` files | P0 |
| FR-C-08 | `Co-authored-by` only for humans who materially authored; correct email | P0 |
| FR-C-09 | Atomic commits preferred on feature branches; squash subject must still be conventional | P0 |
| FR-C-10 | Docs behavior changes use `docs` type or include docs in same commit/PR as code | P0 |

---

## 5. Architecture

### 5.1 Decision: Conventional Commits mandatory

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Free-form messages | Fast locally | Unusable changelog; inconsistent history | Reject |
| **Conventional Commits (selected)** | Tooling, semver hints, readable | Learning curve | **Select** |
| Jira-key-only subjects | Tracker link | Not descriptive; bad for open source later | Reject |

### 5.2 Message structure

```text
<type>(<scope>)!: <description>

[optional body]

[optional footers]
```

- `!` after type/scope indicates breaking change (still add footer for detail).
- Description: imperative, lowercase start preferred for consistency (`add`, `fix`, `reject`), no trailing period.
- Body: explain **why**, not restate diff.
- Footers: `BREAKING CHANGE:`, `Fixes #123`, `Co-authored-by:`, `Refs:` 

### 5.3 Allowed types

| Type | Use for | Examples |
|------|---------|----------|
| `feat` | New user-facing or API capability | Idempotency keys, dashboard filter |
| `fix` | Bug fix | Lease expiry race, wrong retry count |
| `docs` | Documentation only | Phase 1 standards, README |
| `refactor` | Internal change, no behavior change | Extract retry policy module |
| `perf` | Performance improvement | Batch claim query |
| `test` | Tests only | Add tenancy isolation tests |
| `build` | Build system / bundler | tsup config |
| `ci` | CI workflows | gitleaks job |
| `chore` | Maintenance | deps bump without behavior |
| `style` | Formatting only (prefer auto-format; rare) | |
| `revert` | Revert prior commit | |

**Avoid** overusing `chore` for real fixes — use `fix` / `feat`.

### 5.4 JobOrc scopes (normative list)

Scopes mirror logical packages (names stabilize in P1-03):

| Scope | Meaning |
|-------|---------|
| `queue` | Job queue domain / enqueue persistence |
| `worker` | Worker runtime, claim, heartbeat |
| `retry` | Retry / backoff / dead-letter |
| `api` | HTTP API / control plane handlers |
| `dashboard` | Web dashboard UI |
| `sdk` | Client SDKs (or `sdk-node`, `sdk-python` when split) |
| `cli` | CLI |
| `auth` | Authentication / API keys |
| `tenancy` | Org / project isolation |
| `billing` | Metering / plans (when present) |
| `events` | Event bus / outbox / AsyncAPI |
| `obs` | Logging, metrics, tracing |
| `db` | Migrations / schema adapters |
| `docs` | `/docs` content |
| `repo` | Root tooling, hooks, CODEOWNERS |
| `security` | Security controls / threat model docs |
| `deps` | Dependency bumps (optional; else `chore(deps)`) |

Multiple packages in one commit: prefer split commits; if inseparable, use broader scope (`api`) or omit scope with explanation in body (rare).

### 5.5 Breaking changes

Trigger **breaking** when:

- Public API / SDK / CLI contract removes or renames without versioning path  
- Job state machine semantics change incompatibly  
- Event schemas remove fields without compatibility window  
- Auth requirements change for existing clients  

Footer format:

```text
BREAKING CHANGE: enqueue response no longer returns legacy `job_uuid`; use `id` only.
```

Or:

```text
feat(api)!: rename job_uuid to id
```

**Tradeoff:** Requiring explicit breaking markers may feel noisy; unmarked breaks are worse for SDK consumers.

### 5.6 Atomic commits

| Rule | Detail |
|------|--------|
| One intent | Fix lease race **or** add docs — not both unless tightly coupled |
| Compilable | Prefer each commit builds (best effort on branches) |
| Squash | Final squash message must summarize the PR’s primary intent |
| WIP | `chore: wip` banned on `main`; amend/fixup before merge |

### 5.7 Alternatives for co-authorship

| Approach | Verdict |
|----------|---------|
| **Co-authored-by trailers (selected)** | GitHub pairs UI; standard |
| Dual commit without trailer | Loses attribution |
| Fake author email | Forbidden |

---

## 6. Folder Structure

**N/A** for app structure.

Tooling files:

```text
/
├── commitlint.config.*     # extends @commitlint/config-conventional + scopes
├── lefthook.yml            # commit-msg → commitlint
└── .github/
    └── workflows/ci.yml    # lint commits in PR range
```

---

## 7. Component Hierarchy

**N/A** for UI.

**Validation hierarchy:**

```text
commit-msg hook (local)
  → commitlint
CI commitlint (PR)
  → blocks merge if history invalid
Release notes generator
  → consumes types/scopes
Semver advisor
  → feat=minor, fix=patch, BREAKING=major (per package policy)
```

---

## 8. Data Flow

```text
Engineer writes change
  → stages related files only
  → crafts conventional message
  → hook validates
  → optional Co-authored-by
  → push
  → CI validates all PR commits OR squash preview
  → squash merge writes single conventional commit on main
  → release tooling reads main history
```

**Note:** With squash merges, intermediate branch commits may be looser **only if** team agrees; recommended still conventional on branches to keep bisect readable. **Selected policy:** commitlint on all commits in PR (strict).

---

## 9. Mermaid

### 9.1 Commit message lifecycle

```mermaid
flowchart LR
  A[Working tree] --> B[Atomic stage]
  B --> C[Conventional message]
  C --> D{commitlint}
  D -->|fail| C
  D -->|pass| E[Signed commit optional on branch]
  E --> F[PR]
  F --> G[CI commitlint]
  G --> H[Squash merge to main]
  H --> I[Signed + conventional on main]
  I --> J[Changelog / release]
```

### 9.2 Type to semver hint

```mermaid
flowchart TB
  feat[feat] --> minor[MINOR]
  fix[fix] --> patch[PATCH]
  perf[perf] --> patch
  breaking[BREAKING CHANGE] --> major[MAJOR]
  docs[docs] --> none[No release / docs only]
  test[test] --> none
  chore[chore] --> none
```

---

## 10. Database

**N/A.**

Commits touching migrations:

```text
feat(db): add jobs idempotency_key unique index
```

Body must mention expand/contract safety if relevant.

---

## 11. Interfaces

### 11.1 commitlint configuration interface

| Rule | Value |
|------|-------|
| `type-enum` | Types in §5.3 |
| `scope-enum` | Scopes in §5.4 (allow empty scope) |
| `subject-case` | lowercase / sentence-case as configured — **prefer lower-case** |
| `header-max-length` | 72 |
| `body-max-line-length` | 100 |

### 11.2 Co-authored-by interface

```text
Co-authored-by: Name <email@domain>
```

| Rule | Detail |
|------|--------|
| Email | Must be GitHub-recognizable for pairing UI when possible |
| AI tools | Do not add fictional co-authors; follow org policy for AI attribution if any |
| Rubber-stamp reviewers | Not co-authors |
| Pair programming | Yes — both humans |

---

## 12. API Design

**N/A** for HTTP API.

Commit-driven public contract communication:

| Change | Commit expectation |
|--------|------------------|
| Additive API field | `feat(api): ...` |
| Remove field | `feat(api)!: ...` + BREAKING CHANGE + migration guide link |
| Bug in error mapping | `fix(api): ...` |

---

## 13. Events

**N/A** for domain event catalog.

If commit changes event payloads:

```text
feat(events)!: remove legacy job.queued.v1 payload field foo

BREAKING CHANGE: consumers must use job.queued.v2.
```

---

## 14. Security

| Rule | Detail |
|------|--------|
| No secrets in subject/body/diff | Enforced by gitleaks + human review |
| No customer job payloads in fixtures commits | Use synthetic factories |
| No `Fixes` of security issues that disclose exploit details in public repos | Use private advisory process |
| Credential rotation commits | `fix(security): rotate compromised X` without pasting secret |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Message lint | Milliseconds — always on |
| Avoid huge binary commits | See git standards large file policy |
| History readability | Atomic commits speed bisect |

---

## 16. Testing

| What | How |
|------|-----|
| commitlint rules | Unit tests for custom scope enum if custom plugin |
| CI | Validate all commits `base...HEAD` |
| Examples below | Used in onboarding |

### 16.1 Good examples

```text
feat(queue): accept idempotency key on enqueue

Replay with the same key returns the original job id without
creating a duplicate durable record.

Fixes #842
```

```text
fix(worker): renew lease before heartbeat timeout

Workers under GC pause lost leases and double-ran handlers.
Advance renewal to 30% of lease TTL.

Co-authored-by: Ada Lovelace <ada@joborc.dev>
```

```text
docs(docs): add Phase 1 testing standards

Define domain coverage 90% and critical-path e2e requirements.
```

```text
feat(sdk)!: require project id in client constructor

BREAKING CHANGE: `new JobOrc({ apiKey })` now also requires
`projectId`. See docs/06-sdk migration notes.
```

```text
test(tenancy): assert cross-org job read returns 404
```

```text
ci(repo): add gitleaks to pull request workflow
```

### 16.2 Bad examples

```text
fix stuff
```

```text
WIP
```

```text
Updated files.
```

```text
feat: everything for the new queue system and also dashboard and billing
```

```text
Fixed bug.
```

```text
feat(api): add key sk_live_51HxxxxDEADBEEF
```

```text
chore: temp commit with .env
```

```text
ASDFASDF
```

Why bad: non-conventional, non-atomic, secrets, useless subject, or kitchen-sink scope.

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Monorepo releases | Per-package scopes drive independent semver |
| Changesets | May complement conventional commits — RFC |
| Automated release PRs | Consume these rules |
| I18n commit subjects | English only for commits forever |

---

## 18. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve this doc |
| 2 | Add commitlint + lefthook commit-msg |
| 3 | CI validate PR commit range |
| 4 | PR template with message tips |
| 5 | Wire changelog generator in Phase 9 |

---

## 19. Review Checklist

- [x] Conventional Commits mandatory accepted
- [x] Type list sufficient for JobOrc
- [x] Scope list covers queue/worker/api/dashboard/sdk/cli/docs/…
- [x] Breaking change footer rules clear
- [x] Good/bad examples reviewed
- [x] Atomic commit + squash policy consistent with review process
- [x] Co-authored-by rules clear
- [x] Secret prohibition explicit
- [x] Alternatives documented

---

## 20. Decisions summary

| Decision | Choice |
|----------|--------|
| Format | **Conventional Commits mandatory** |
| Scopes | **JobOrc package/domain enum** |
| Breaking | **`!` and/or `BREAKING CHANGE:`** |
| Strictness on PR commits | **Lint all commits in range** |
| Co-authors | **Trailer for human pairs only** |

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 1 draft |
