# Jobinn Git Standards

**Document ID:** `01-engineering/12-git-standards`  
**Phase:** 1 — Engineering Standards  
**Status:** Draft — pending dual sign-off  
**Owner:** Staff Engineer / Engineering Manager  
**Last updated:** 2026-09-09  
**Related:** [`11-testing-standards.md`](./11-testing-standards.md) · [`13-branch-strategy.md`](./13-branch-strategy.md) · [`14-commit-rules.md`](./14-commit-rules.md) · [`15-review-process.md`](./15-review-process.md) · [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md)

---

## 1. Purpose

This document defines **binding Git hygiene and repository integrity standards** for Jobinn.

Jobinn is a multi-tenant background jobs platform. A leaked API key in git history, an unsigned commit on `main`, or a 500 MB fixture accidentally committed is not a “oops” — it is an incident precursor. These standards make the repository a **safe, reviewable, automatable** source of truth for docs (now) and code (Phase 12+).

This standard covers:

1. `.gitignore` policy and banned artifacts  
2. Secrets scanning (gitleaks)  
3. Git hooks (format / lint / typecheck) — **lefthook selected**  
4. Signed commits policy  
5. Git LFS, submodule ban, large-file policy  
6. `CODEOWNERS` requirements  

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G12-1 | Prevent secrets from entering git history | gitleaks clean on every PR; pre-commit scan local |
| G12-2 | Keep `main` cryptographically attributable | Signed commits required on `main` |
| G12-3 | Fail fast on style/type errors before CI | Lefthook pre-commit runs format/lint/typecheck on staged scope |
| G12-4 | Keep repo clone size reasonable | No unexplained blobs > policy; LFS only if approved |
| G12-5 | Clear ownership for reviews | Root `CODEOWNERS` covers critical paths |
| G12-6 | One monorepo workflow without submodule hell | Submodules banned |

### 2.1 Non-goals

- Defining branch naming / PR lifecycle (see `13-branch-strategy.md`)
- Conventional commit message grammar (see `14-commit-rules.md`)
- Human review checklist (see `15-review-process.md`)
- Hosting provider specifics beyond GitHub-compatible assumptions

---

## 3. Scope

### 3.1 In scope

| Area | Applies to |
|------|------------|
| All Jobinn repositories | Docs monorepo now; application monorepo when created |
| Contributor machines | Engineers, contractors, bots with write access |
| CI | Must re-validate hooks that can be bypassed locally |
| Automation | Dependabot/Renovate, release bots — must use signed commits where required |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Deploy key rotation runbooks | Phase 9 DevOps |
| Corporate IdP / SSO for GitHub | Phase 11 Enterprise IT |
| Mirror / backup strategy | Phase 9 |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-G-01 | Root `.gitignore` maintained; package-level ignores only for package-specific artifacts | P0 |
| FR-G-02 | gitleaks runs in pre-commit and CI; findings block merge | P0 |
| FR-G-03 | Lefthook manages git hooks; husky is not the standard | P0 |
| FR-G-04 | Pre-commit runs format + lint + typecheck on affected packages | P0 |
| FR-G-05 | Commits to `main` must be signed (GPG or SSH signing) | P0 |
| FR-G-06 | Git submodules are forbidden | P0 |
| FR-G-07 | Files > 5 MB require explicit approval; > 50 MB forbidden without LFS RFC | P0 |
| FR-G-08 | `CODEOWNERS` file exists and covers security-sensitive paths | P0 |
| FR-G-09 | `.env`, credentials, private keys never committed | P0 |
| FR-G-10 | CI must not rely solely on local hooks (hooks are bypassable) | P0 |

---

## 5. Architecture

### 5.1 Decision: Lefthook over Husky

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| **Husky + lint-staged** | Familiar in JS ecosystem; npm lifecycle install | Node-centric; awkward if Go/Rust appear; historically more “npm install side effects”; slower monorepo orchestration | Reject as primary |
| **Lefthook** | Polyglot, fast, YAML config, parallel hooks, works before Node exists, good monorepo patterns | Another binary to install (or npm wrapper) | **Select** |
| **pre-commit (Python framework)** | Huge hook ecosystem | Python toolchain dependency for all engineers | Reject as primary |
| **CI-only (no local hooks)** | Simple | Slow feedback; more broken PRs; secrets may push then fail | Reject |

**Selected: Lefthook** as the standard hook runner for Jobinn.

**Install expectation:** Documented in contributor guide (Phase 9 / root README). `lefthook install` required after clone. CI still runs the same checks.

### 5.2 Decision: Signed commits required on `main`

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Optional signing | Easy onboarding | Weak audit trail; impersonation risk | Reject for `main` |
| **Required on `main` (selected)** | Attribution, compliance-ready, GitHub verified badge | Setup friction for new contributors | **Select** |
| Required on all branches | Max security | High friction for WIP; bots harder | Reject for MVP; reconsider Enterprise |

**Policy:**

- `main` branch protection: **Require signed commits** = ON  
- Feature branches: strongly recommended; not blocking until Enterprise hardening  
- Bot accounts: use machine users with signing keys stored in secret manager  

### 5.3 Decision: No submodules; vendoring via package manager

Submodules create nested clone pain, pinned SHA confusion, and CI auth complexity. Prefer:

- npm/pnpm workspace packages  
- Go modules / Cargo / etc. when languages expand  
- Published internal packages if polyrepo later  

**Git submodules: banned.** Exception requires Staff Eng RFC and time-boxed sunset plan.

### 5.4 Decision: Git LFS — default off

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| LFS for all binaries | Keeps git history lean | Operational complexity; hosting costs; clone auth issues | Reject default |
| **No LFS by default (selected)** | Simple | Must prevent large blobs via policy/CI | **Select** |
| LFS for design assets only | Helps frontend | Premature until Phase 5 needs proven | Defer |

If large binary assets become necessary (e.g., design reference videos), open an RFC to enable LFS for specific paths only.

### 5.5 Secrets scanning architecture

```text
Developer commit
  → lefthook pre-commit: gitleaks + format + lint + typecheck
  → push
  → CI: gitleaks full history / PR diff
  → CI: same lint/typecheck (source of truth)
  → merge queue
```

gitleaks ruleset: default + Jobinn custom allowlist only via reviewed config. Never disable globally.

---

## 6. Folder Structure

```text
/
├── .gitignore
├── .gitleaks.toml                 # rules + allowlist (reviewed)
├── lefthook.yml                   # hook definitions
├── CODEOWNERS                     # or .github/CODEOWNERS
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                 # lint, typecheck, test, gitleaks
│   │   └── ...
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── CODEOWNERS                 # preferred GitHub location
├── docs/
└── packages/                      # when code exists
```

**N/A:** Application package internals — owned by P1-03.

---

## 7. Component Hierarchy

**N/A** for UI. Hook “components”:

```text
Lefthook
├── pre-commit
│   ├── gitleaks (staged)
│   ├── formatter (prettier/biome — decide in P1-01)
│   ├── linter (eslint/biome)
│   └── typecheck (tsc project refs / affected)
├── commit-msg
│   └── conventional commit lint (see 14-commit-rules)
└── pre-push (optional)
    └── fast unit subset OR skip if CI-only for speed
```

**Decision:** `pre-push` full test suite is **optional**; prefer fast pre-commit + mandatory CI to avoid double pain. Critical: never skip gitleaks.

---

## 8. Data Flow

### 8.1 Secret detection flow

```text
Staged files → gitleaks →
  allow? → continue hooks
  deny? → abort commit + remediation message
Push → CI gitleaks on PR diff + (nightly) full clone scan →
  finding on main history → SEV incident process
```

### 8.2 Ignore decision flow

```text
Is it a secret or credential? → NEVER commit; use secret manager; gitignore .env*
Is it build output? → gitignore
Is it a dependency directory? → gitignore (node_modules, target, etc.)
Is it a generated OpenAPI client? → Prefer generate-in-CI; if committed, document + CODEOWNERS
Is it a binary > 5 MB? → Reject unless RFC
```

---

## 9. Mermaid

### 9.1 Hook and CI dual control

```mermaid
flowchart LR
  A[git commit] --> B[Lefthook pre-commit]
  B --> C{gitleaks}
  C -->|fail| X[Abort]
  C -->|pass| D[format / lint / typecheck]
  D -->|fail| X
  D -->|pass| E[commit object]
  E --> F[git push]
  F --> G[CI workflows]
  G --> H[gitleaks CI]
  G --> I[lint / typecheck / tests]
  H -->|fail| Y[Block merge]
  I -->|fail| Y
  H -->|pass| J[Merge queue]
  I -->|pass| J
```

### 9.2 CODEOWNERS review routing

```mermaid
flowchart TB
  PR[Pull Request] --> CO[CODEOWNERS matching]
  CO --> S[security / auth / tenancy owners]
  CO --> D[domain queue / worker owners]
  CO --> F[frontend owners]
  CO --> Doc[docs owners]
  S --> R[Required reviews]
  D --> R
  F --> R
  Doc --> R
  R --> M{Checks + approvals}
  M -->|yes| Merge[Squash merge to main]
  M -->|no| Wait[Request changes]
```

---

## 10. Database

**N/A** — no database schema in this document.

**Git-related data caution:** Database dumps must never be committed. Add patterns:

```text
*.dump
*.sql.gz
/backups/
```

---

## 11. Interfaces

### 11.1 Lefthook interface (normative behavior)

| Hook | Inputs | Must run | Failure mode |
|------|--------|----------|--------------|
| `pre-commit` | Staged paths | gitleaks, format, lint, typecheck (affected) | Non-zero exit aborts commit |
| `commit-msg` | Commit message file | Conventional commits parser | Abort commit |
| `pre-push` | Optional | Optional quick tests | Abort push |

### 11.2 gitleaks interface

| Setting | Value |
|---------|-------|
| Tool | gitleaks |
| Config | `.gitleaks.toml` in repo root |
| Local | Scan staged changes |
| CI | Scan PR commits; nightly full history |
| Allowlist | Only via reviewed PR with security CODEOWNER |

### 11.3 CODEOWNERS interface

GitHub parses `.github/CODEOWNERS`. Rules must cover at least:

| Path | Owners (roles) |
|------|----------------|
| `/docs/10-security/` | Security + Staff Eng |
| `/docs/01-engineering/` | Staff Eng |
| Auth / tenancy packages (when exist) | Security + backend owners |
| Billing packages | Backend + product eng |
| `.github/workflows/` | DevOps + Staff Eng |
| `lefthook.yml`, `.gitleaks.toml`, `.gitignore` | Staff Eng |
| `CODEOWNERS` itself | Staff Eng |

Exact GitHub handles are filled when the org exists; roles above are normative.

---

## 12. API Design

**N/A** for product API.

**GitHub branch protection API settings (normative):**

| Setting | Value |
|---------|-------|
| Require PRs | Yes |
| Require signed commits | Yes (`main`) |
| Require status checks | Yes (see `13-branch-strategy.md`) |
| Require CODEOWNERS review | Yes |
| Allow force pushes | No on `main` |
| Allow deletions | No on `main` |

---

## 13. Events

**N/A** for domain events.

**Operational events / alerts:**

| Event | Response |
|-------|----------|
| gitleaks finding on `main` | Rotate credentials; purge history via incident RFC; notify security |
| Hook bypass detected (`--no-verify` pattern in culture) | Coaching; CI remains source of truth; repeat offenders lose write access |
| Unexpected large blob push | Reject; ask author to rewrite branch |

---

## 14. Security

| Control | Detail |
|---------|--------|
| Secrets | Never commit; `.env*` gitignored; example files use placeholders |
| Scanning | gitleaks local + CI |
| History | If secret committed, treat as compromised — rotate first, rewrite second |
| Signing | Required on `main` |
| Tokens in Actions | OIDC preferred; short-lived; least privilege |
| Dependabot | Enabled; grouped updates; CODEOWNERS on workflow changes |
| `--no-verify` | Discouraged; not available as excuse when CI fails |
| Private keys | `*.pem`, `*.p12`, `id_rsa` patterns ignored and scanned |

### 14.1 `.gitignore` policy (mandatory categories)

Must ignore:

- Environment files: `.env`, `.env.*`, `!.env.example`
- Dependencies: `node_modules/`, language equivalents
- Build outputs: `dist/`, `build/`, `.next/`, `coverage/`, `*.tsbuildinfo`
- IDE junk: `.idea/` (optional team choice), `*.swp`
- OS junk: `.DS_Store`
- Secrets/material: `*.pem`, `credentials.json`, `service-account*.json`
- Local Docker volumes / data dirs if any
- Playwright/auth storage states with cookies

Must **not** ignore:

- Source, docs, lockfiles (`pnpm-lock.yaml` etc. — commit lockfiles)
- `.env.example` with non-secret placeholders
- CI configs

**Policy:** Changes to `.gitignore` that broaden ignores of security-sensitive patterns require Staff Eng review.

---

## 15. Performance

| Concern | Policy |
|---------|--------|
| Hook speed | Pre-commit should target < 30s P50 for typical PR; use affected-package typecheck |
| Parallelism | Lefthook parallel where safe (format + gitleaks) |
| Full monorepo typecheck | CI; local may use project references |
| Clone size | Monitor; alert if repo > agreed threshold (initial warn at 500 MB) |
| LFS | Avoid until necessary |

---

## 16. Testing

| What | How |
|------|-----|
| Lefthook config | CI job runs the same commands as hooks |
| gitleaks | Canary test: planted fake secret in CI fixture repo path must fail (in tool test), production paths clean |
| CODEOWNERS | `codeowners` validator in CI (syntax) |
| Ignore rules | PR checklist includes “no secrets / no build artifacts” |

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Enterprise | Signed commits on all protected branches; hardware keys encouraged |
| Phase 9 | Automated secret rotation runbooks linked from gitleaks alerts |
| Multi-repo | Same standards applied via org templates |
| SBOM | Hook or CI generation for releases |
| LFS | Only after RFC for specific asset classes |

---

## 18. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve this doc |
| 2 | Add root `.gitignore`, `.gitleaks.toml`, `lefthook.yml`, `.github/CODEOWNERS` stubs (docs era) |
| 3 | Enable GitHub branch protection: signed commits + CODEOWNERS |
| 4 | Wire CI gitleaks + lint/typecheck |
| 5 | Contributor setup docs (install lefthook, signing keys) |
| 6 | Re-evaluate LFS at Phase 5 if assets demand it |

---

## 19. Review Checklist

- [x] Lefthook selected over Husky; rationale accepted
- [x] Signed commits required on `main`
- [x] Submodules banned
- [x] LFS default off; large file thresholds clear (5 MB / 50 MB)
- [x] gitleaks local + CI mandatory
- [x] `.gitignore` categories complete
- [x] CODEOWNERS roles defined for critical paths
- [x] Hooks are not the only control — CI duplicates checks
- [x] Alternatives/tradeoffs documented
- [x] Cross-links to branch/commit/review standards

---

## 20. Decisions summary

| Decision | Choice |
|----------|--------|
| Hook runner | **Lefthook** (not Husky) |
| Signed commits | **Required on `main`** |
| Submodules | **Banned** |
| Git LFS | **Off by default** |
| Secrets | **gitleaks** pre-commit + CI |
| Ownership | **CODEOWNERS** required reviews |

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 1 draft |
