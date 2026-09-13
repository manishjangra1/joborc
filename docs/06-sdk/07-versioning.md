# P7-07 — SDK Versioning

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-07` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P1-09`](../01-engineering/09-api-standards.md), [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md) ADR-SDK-004, [`00-index.md`](./00-index.md) ADR-P7-PKG |
| **Blocks** | Publish pipeline; changelog policy; Phase 12 release prompts |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document freezes **semver** for JobOrc SDKs, **OpenAPI `/v1` compatibility** expectations, **breaking change policy**, and **User-Agent** conventions so clients and servers evolve without surprising PC-01 users.

Sticky API path `/v1` does **not** mean SDKs never major-bump: DX breaks (rename `enqueue`, change JobHandle shape) are SDK majors even when HTTP remains compatible.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| VER-G1 | Semver for all published packages | npm/PyPI/Go/Rust tags |
| VER-G2 | Clear additive vs breaking matrix | Tables |
| VER-G3 | User-Agent identifies lang + version | `joborc-sdk-node/x.y.z` |
| VER-G4 | minApiVersion / upgrade hints documented | Optional header/body codes |
| VER-G5 | Deprecation window humane | Align P1-09 Sunset spirit |
| VER-G6 | Cross-language version independence with parity notes | Matrix |

---

## 3. Scope

Semver rules, compatibility with OpenAPI, User-Agent, changelog expectations, support policy sketch.

Out of scope: registry credentials, CI release tooling details (Phase 8/9), marketing version names.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-VER-01 | Packages use semver `MAJOR.MINOR.PATCH` | P0 |
| FR-VER-02 | Breaking public DX → MAJOR | P0 |
| FR-VER-03 | Additive methods / options → MINOR | P0 |
| FR-VER-04 | Bugfixes / non-behavioral hardening → PATCH | P0 |
| FR-VER-05 | Every request sends User-Agent product token | P0 |
| FR-VER-06 | Document OpenAPI additive-first server policy citation | P0 |
| FR-VER-07 | Publish changelog per release | P0 |
| FR-VER-08 | Do not silently drop Idempotency-Key defaults in MINOR | P0 — that is MAJOR or explicit opt |

---

## 5. Architecture

```mermaid
flowchart TB
  OA[OpenAPI /v1 additive]
  SDK[SDK semver]
  UA[User-Agent]
  OA -->|compatible subset| SDK
  SDK --> UA
  UA --> API[API telemetry / support]
```

**Decision ADR-P7-VER-001 — Independent package versions per language**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Lockstep all languages same version | Simple story | Blocks Node velocity | Reject |
| B. **Independent semver; parity matrix tracks features** | Realistic | Harder “are we aligned?” | **Select** |
| C. Monorepo single version all packages | Easy release | Wrong for Go module tags etc. | Reject |

---

## 6. Folder Structure

```text
packages/sdk/package.json        # version
CHANGELOG.md
src/version.ts                   # exported SDK_VERSION for UA
```

Python: `__version__`. Go: ldflags or const. Rust: `CARGO_PKG_VERSION`.

---

## 7. Component Hierarchy

`headers.ts` reads `SDK_VERSION` + language token → User-Agent. Config may append app comment (`JobOrcConfig.userAgentSuffix`) carefully.

---

## 8. Data Flow

```text
build → stamp version
request → User-Agent: joborc-sdk-node/1.2.3
server may log UA for support
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant SDK
  participant API
  SDK->>API: request UA=joborc-sdk-node/1.4.0
  alt SDK too old for required feature
    API-->>SDK: Problem+JSON upgrade hint
    SDK-->>SDK: throw ApiError with code
  else OK
    API-->>SDK: 2xx
  end
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY
export const SDK_VERSION: string; // "1.2.3"
export const SDK_USER_AGENT: string; // "joborc-sdk-node/1.2.3"

interface VersionConfig {
  /** Appended after product token; no secrets */
  userAgentSuffix?: string;
  /** Optional declared minimum API — informational */
  minApiVersion?: string;
}
```

---

## 12. API Design — Policies

### 12.1 Semver definitions for SDK

| Change | Level | Examples |
|--------|-------|----------|
| Remove/rename public method | MAJOR | `enqueue` → `submit` |
| Change JobHandle required fields | MAJOR | remove `id` |
| Change default autoIdempotencyKey true→false | MAJOR | safety default |
| Throw types change category for same code | MAJOR | Validation→Api |
| Add `jobs.enqueueBatch` | MINOR | |
| Add optional EnqueueOptions field | MINOR | |
| Widen accepted Date input | MINOR | |
| Fix retry jitter bug | PATCH | |
| Redaction improvement | PATCH | |
| Dependency bump without API change | PATCH | |

### 12.2 OpenAPI `/v1` compatibility

Server policy (P1-09): additive preferred within `/v1`. Breaking HTTP → `/v2` or negotiated deprecation.

SDK policy:

| Server change | SDK response |
|---------------|--------------|
| New optional field in Job JSON | MINOR ignore-unknown; expose when useful |
| New endpoint | MINOR wrap when ready |
| Removed field | SDK MAJOR if depended; prefer tolerate missing |
| New required request field | SDK MINOR with default or MAJOR if cannot default |
| Status code meaning change | Coordinated MAJOR |

**Decision ADR-P7-VER-002 — Ignore-unknown JSON fields**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Strict parse reject unknown | Catches drift | Breaks additive server | Reject |
| B. **Ignore unknown fields** | Forward compatible | May hide misspellings in tests | **Select** — contract tests use fixtures |

### 12.3 Breaking change policy (human process)

1. RFC / ADR in docs for DX breaks.  
2. Deprecate in MINOR with docs + runtime warning once (not spam).  
3. Remove in next MAJOR.  
4. Minimum deprecation window: **90 days** or **2 minor releases**, whichever longer (align spirit of P1-09).  
5. Changelog “BREAKING” section mandatory on MAJOR.  

### 12.4 User-Agent

| Package | Token |
|---------|-------|
| `@joborc/sdk` | `joborc-sdk-node/{VERSION}` |
| `joborc` PyPI | `joborc-sdk-python/{VERSION}` |
| `joborc-go` | `joborc-sdk-go/{VERSION}` |
| `joborc` crate | `joborc-sdk-rust/{VERSION}` |

Format: `product/version` per RFC 9110 spirit. Optional suffix: `joborc-sdk-node/1.2.3 myapp/9.0`.

Do not put API keys in User-Agent.

### 12.5 Support / EOL sketch

| Line | Policy sketch |
|------|---------------|
| Latest MAJOR | Active |
| Previous MAJOR | Security/critical fixes for 6 months after next MAJOR |
| Node LTS | Support current and active LTS in CI |

Exact commercial support is Phase 11 — this is engineering baseline.

### 12.6 minApiVersion

SDK may send `X-JobOrc-Min-Api: 1.0` (illustrative) if OpenAPI adopts — optional MVP. If server rejects with upgrade code, map to ApiError with actionable detail.

---

## 13. Events

**N/A.** Version changes do not emit platform events from SDK.

---

## 14. Security

| Topic | Rule |
|-------|------|
| User-Agent | No secrets |
| Version disclosure | Acceptable |
| Supply chain | Signed publishes Phase 8/9 |
| Yanking | Yank compromised releases ASAP; document |

---

## 15. Performance

Version string constants — negligible. Do not fetch version from network.

---

## 16. Testing

| Test | Expect |
|------|--------|
| User-Agent matches package version | unit |
| Ignore-unknown fields parse | fixture with extra JSON keys |
| Changelog exists in release CI | pipeline |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Generated compatibility matrix badge | Docs site |
| API date versioning like Stripe | Rejected for MVP path versioning |
| Automatic upgrade CLI | Phase 8 |

---

## 18. Implementation Order

1. `SDK_VERSION` module  
2. User-Agent injection  
3. Ignore-unknown parsing  
4. Changelog template  
5. Release semver checklist in CI docs  

---

## 19. Review Checklist

- [x] Semver table clear  
- [x] OpenAPI compatibility / ignore-unknown  
- [x] Breaking change process + window  
- [x] User-Agent tokens per language  
- [x] Independent language versions decided  
- [x] Safety defaults cannot quietly flip in MINOR  
- [x] Decisions + alternatives  
- [x] Mermaid present  
- [x] Database N/A  
- [x] Documentation only  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-VER-001 | Independent per-language semver |
| ADR-P7-VER-002 | Ignore-unknown JSON |
| (cite) ADR-SDK-004 | Semver over sticky `/v1` |

---

## 21. Traceability

P1-09 versioning/deprecation · P2-10 ADR-SDK-004 · P7-00 package names · P7-03 public surface.

<!-- P7-EXP-07-versioning.md-1 -->

---

## 22. Failure modes & edge cases

| Scenario | Semver / policy response |
|----------|--------------------------|
| Rename `enqueue` → `submit` | MAJOR + deprecation path if alias |
| Add optional EnqueueOptions field | MINOR |
| Remove JobHandle.createdAt | MAJOR |
| Flip autoIdempotencyKey default false | MAJOR |
| Fix Retry-After parser | PATCH |
| OpenAPI adds optional Job field | SDK ignore-unknown; expose MINOR |
| OpenAPI removes field SDK used | Prefer tolerate; else MAJOR |
| Server moves to `/v2` | New SDK major line or dual support ADR |
| User-Agent wrong version after release | PATCH + release process fix |
| Yank compromised 1.2.3 | Publish 1.2.4; document |
| Language versions diverge features | Parity matrix updated; not forced lockstep |
| Changelog omitted on publish | CI fail |

---

## 23. Anti-patterns / reject list

1. Shipping breaking DX in MINOR “because HTTP still works.”  
2. Quietly changing safety defaults.  
3. Putting secrets in User-Agent.  
4. Lockstep version numbers across languages delaying Node.  
5. Strict JSON parsers that break additive OpenAPI.  
6. Marketing versions (`2026.09`) instead of semver for packages.  
7. Skipping deprecation windows for convenience.  
8. Documenting `/v1` sticky as “SDK never majors.”

---

## 24. Observability via User-Agent

Support and API telemetry use UA to spot ancient SDKs. Format must remain parseable: `joborc-sdk-{lang}/{semver}`.

```mermaid
flowchart LR
  Build[Release build] --> Ver[SDK_VERSION]
  Ver --> UA[User-Agent]
  UA --> API
  API --> Support[Support triage]
```

Optional `X-JobOrc-Min-Api` is informational Growth — do not require for MVP.

---

## 25. Mapping OpenAPI evolution → SDK

| OpenAPI change | SDK action | Semver |
|----------------|------------|--------|
| New endpoint | Wrapper when product ready | MINOR |
| New optional response field | Ignore then expose | MINOR when exposed |
| New required request field with default | Supply default in wrapper | MINOR |
| New required request field no default | Cannot call safely | MAJOR or wait for server default |
| Status code meaning change | Coordinated | MAJOR |
| Deprecate field | Warnings + docs | MINOR then remove MAJOR |

Cite [`JOBORC-P1-09`](../01-engineering/09-api-standards.md) additive-first `/v1`.

---

## 26. Worked scenarios

### 26.1 Deprecating a misspelled option

1. MINOR: accept `delaySecond` as alias of `delaySeconds` with one-time warning.  
2. Docs mark deprecated.  
3. MAJOR: remove alias after window.

### 26.2 Node 1.4 vs Python 0.9

Node has WorkerManager; Python enqueue-only. Versions independent; parity matrix shows W2 gap — not a bug.

### 26.3 Server additive `tags` on Job

Old SDK ignores `tags`. New SDK MINOR returns tags on `get()`. No major.

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| Does `/v1` mean SDK 1.x forever? | No — DX breaks are SDK majors. |
| Go module versions? | Follow Go semver modules (`/v2` path if Go major ≥2). |
| Rust yank? | crates.io yank policy. |
| npm dist-tags? | `latest`, maybe `next` for preleases. |
| Pre-1.0 Python? | Allowed for W2; still document breaks. |
| Can PATCH include new public method? | No — that is MINOR. |
| Changelog format? | Keep a Changelog spirit; BREAKING section on MAJOR. |

---

## 28. Cross-language version independence examples

| Package | Version | Notes |
|---------|---------|-------|
| `@joborc/sdk` | 1.5.0 | WorkerManager present |
| `joborc` PyPI | 0.3.1 | Enqueue parity |
| `joborc-go` | 0.1.0 | Early |
| `joborc` crate | 0.1.0 | Early |

User-Agents still report each accurately.

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-VER-01 | Semver used |
| V-VER-02 | UA token per language |
| V-VER-03 | Ignore-unknown JSON |
| V-VER-04 | Safety defaults protected |
| V-VER-05 | Deprecation window ≥ 90d or 2 minors |
| V-VER-06 | Changelog required |
| V-VER-07 | Independent language versions |

---

## 30. Additional ADRs

### ADR-P7-VER-003 — Pre-1.0 allowed for non-Node waves

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. All langs start at 1.0.0 together | Marketing | Blocks shipping | Reject |
| B. **Node 1.x; others may be 0.x until parity MVP** | Honest | Perceived immaturity | **Select** |

### ADR-P7-VER-004 — Runtime deprecation warnings once per process

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Warn every call | Visible | Log spam | Reject |
| B. **Warn once per process/option** | Humane | Might miss | **Select** |
| C. Docs only no runtime warn | Quiet | Easy miss | Reject sole |

### ADR-P7-VER-005 — userAgentSuffix sanitization

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Append raw | Flexible | Header injection | Reject |
| B. **Strip CR/LF and control chars; max length** | Safe | Slight limits | **Select** |

---

## 31. Breaking change RFC template (sketch)

```text
Title: SDK break — <summary>
Motivation:
Affected packages/languages:
Migration:
Deprecation start:
Removal major:
Alternatives considered:
```

---

## 32. Compatibility matrix sketch (docs site)

| SDK feature | Min OpenAPI | Min server |
|-------------|-------------|------------|
| enqueue | /v1 jobs | queue-service GA |
| worker claim | /v1 worker | worker-runtime GA |
| schedules | /v1 schedules | FF on |

---

## 33. Security

Signed publishes (Phase 8/9). Compromise → yank + patch. Version disclosure in UA is acceptable.

---

## 34. Testing

| Test | Expect |
|------|--------|
| UA matches package version | unit |
| Suffix sanitization | unit |
| Extra JSON fields ignored | fixture |
| Default safety flags unchanged across MINOR fixtures | policy test optional |

---

## 35. Sequence — deprecation lifecycle

```mermaid
sequenceDiagram
  participant Docs
  participant SDK
  participant User
  Docs->>SDK: MINOR deprecate alias
  SDK->>User: once warning
  Note over User: migration window
  Docs->>SDK: MAJOR remove alias
```

---

## 36. Review additives

- [x] ADR-P7-VER-003..005 accepted  
- [x] RFC template present  
- [x] Compatibility sketch present  
- [x] Safety default MAJOR rule explicit

<!-- P7-EXP-07-versioning.md-2 -->

---

## EXP.A Failure encyclopedia (versioning)

| ID | Failure | Mitigation |
|----|---------|------------|
| V1 | Breaking change in MINOR | CI checklist + review |
| V2 | UA version skew | Generate from package metadata |
| V3 | Strict JSON breaks additive API | Ignore-unknown |
| V4 | Lockstep langs slow Node | Independent semver |
| V5 | Missed changelog | Release CI gate |
| V6 | Unsafe default flip | MAJOR policy |
| V7 | Deprecation spam | Once-per-process warnings |
| V8 | Suffix header injection | Sanitize |

---

## EXP.B Edge cases

| Edge | Policy |
|------|--------|
| 0.x Python breaking weekly | Allowed but document; still changelog |
| Go v2 module path | Follow Go rules when Go major ≥2 |
| Dual support `/v1`+`/v2` | Separate ADR; not MVP |
| Prerelease `1.0.0-rc.1` | Allowed; UA includes prerelease label |
| Build metadata `+build` | Optional; UA may omit build |

---

## EXP.C Anti-patterns

Calendar versions for npm; silent MAJOR behavior in PATCH; documenting sticky `/v1` as forever-stable DX; putting api keys in UA; skipping 90-day deprecation for “internal only” public methods.

---

## EXP.D Observability

UA parsed by support tools with regex `joborc-sdk-(\\w+)/([0-9A-Za-z.+-]+)`. Keep stable. Metrics may bucket major.minor.

```mermaid
flowchart TB
  Rel[Release] --> Tag[git tag / npm version]
  Tag --> Const[SDK_VERSION const]
  Const --> UA
  UA --> Edge[API gateway logs]
```

---

## EXP.E Mapping tables expanded

| DX change example | Level | Notes |
|-------------------|-------|-------|
| Add `jobs.enqueueBatch` | MINOR | |
| Make payload generic default stricter | MINOR if additive types |
| Change JobStatus enum string | MAJOR if renames |
| New error subclass for old code | MAJOR if catch breaks |
| Dependency bump undici | PATCH if no API change |
| Node engine bump to next LTS drop | MAJOR if drops supported runtime |

OpenAPI:

| Server additive | Client |
|-----------------|--------|
| New optional enqueue field | Ignore until wrapped |
| New error code | ApiError with code until subclassed MINOR |

---

## EXP.F Worked scenarios

### Coordinated break across languages

Node majors first with deprecation. Python/Go/Rust follow when they implement the old surface. Parity matrix tracks removal.

### Accidental default change PR

Reviewer checklist catches `autoIdempotencyKey: false` default → reject or require MAJOR + migration notes.

### Support sees ancient UA

`joborc-sdk-node/0.1.0` → recommend upgrade; check EOL table.

---

## EXP.G FAQ

| Q | A |
|---|---|
| Sync changelog with GitHub releases? | Yes recommended |
| Monorepo version for contracts vs SDK? | Independent; pin contracts |
| Can PATCH fix security by removing method? | Prefer deprecate; security emergency may MAJOR yank |
| Docs site versioning? | Separate from package semver |

---

## EXP.H Cross-language

| Registry | Version source |
|----------|----------------|
| npm | package.json |
| PyPI | setup/pyproject |
| Go | git tags |
| crates.io | Cargo.toml |

UA product tokens remain as ADR-P7-PKG / §12.4.

---

## EXP.I Validation

V-VER-10 Release CI checks UA. V-VER-11 Changelog file present. V-VER-12 Ignore-unknown tests. V-VER-13 Deprecation window documented.

---

## EXP.J ADRs

### ADR-P7-VER-006 — Prerelease versions allowed on npm/PyPI

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only stable | Simple | Hard to dogfood | Reject |
| B. **Allow -rc / -beta** | Dogfood | Extra support | **Select** |

### ADR-P7-VER-007 — Engine/runtime drops are MAJOR

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Drop Node 18 in MINOR | Faster | Breaks installs | Reject |
| B. **MAJOR when dropping supported runtime** | Honest | More majors | **Select** |

---

## EXP.K Mermaid — release flow

```mermaid
sequenceDiagram
  participant Dev
  participant CI
  participant Registry
  Dev->>CI: tag v1.2.0
  CI->>CI: tests + changelog check
  CI->>Registry: publish
  Note over Registry: UA becomes .../1.2.0
```

---

## EXP.L Support EOL narrative

Previous MAJOR receives security fixes for six months. Customers on ancient 0.x Node previews should upgrade to 1.x. Commercial SLAs deferred to Phase 11.

---

## EXP.M Review additives

- [x] Prerelease ADR  
- [x] Runtime drop MAJOR ADR  
- [x] UA regex stability  
- [x] Coordinated multi-lang removal process noted

<!-- P7-EXP-07-versioning.md-3 -->

---

## EXP.N Semver decision tree

```mermaid
flowchart TD
  C[Proposed change] --> B{Removes/renames public DX or flips safety default?}
  B -->|yes| MAJ[MAJOR]
  B -->|no| A{Adds method/option/error subclass?}
  A -->|yes| MIN[MINOR]
  A -->|no| P{Bugfix/security hardening/deps without DX change?}
  P -->|yes| PAT[PATCH]
  P -->|no| R[RFC — clarify]
```

Apply tree before merging release PRs. When unsure between MINOR and MAJOR, choose MAJOR for safety-default and catch-behavior changes.

---

## EXP.O Changelog template

```markdown
# Changelog

## [1.2.0] - 2026-10-01
### Added
- `jobs.list` filter by jobType

### Changed
- Improved Retry-After parsing

### Fixed
- User-Agent mismatch on published build

## [2.0.0] - 2026-12-01
### BREAKING
- Removed deprecated `delaySecond` alias
```

---

## EXP.P Package User-Agent conformance tests

Each language CI must assert:

1. UA starts with expected product token.  
2. Version substring equals package version.  
3. No `Authorization` or key-like tokens appear in UA.  
4. Suffix sanitization strips CR/LF.

---

## EXP.Q Interaction with P7 public API catalog

Adding a method requires MINOR and catalog update. Removing requires MAJOR and deprecation. Catalog [`03-public-api.md`](./03-public-api.md) is the DX SoT for what “public” means.

---

## EXP.R FAQ extras

| Q | A |
|---|---|
| Can we republish same version? | No — bump PATCH |
| Hotfix without changelog? | Still require changelog entry |
| Docs-only fix in this repo? | Not a package version bump |

---

## EXP.S Review gate

- [x] Decision tree used on last hypothetical breaks  
- [x] Changelog template adopted  
- [x] UA conformance tests listed

<!-- P7-EXP-07-versioning.md-4 -->

---

## EXP.T Compatibility promises (customer-facing wording)

JobOrc SDKs follow semantic versioning. Within a MAJOR, additive changes may appear in MINOR releases; bug fixes in PATCH. Sticky HTTP `/v1` means the server prefers additive evolution, but SDK MAJOR versions may still occur when developer experience breaks — for example renamed methods or changed safety defaults such as automatic Idempotency-Key generation. Always read the changelog BREAKING section before upgrading majors. Cross-language packages version independently; consult the parity matrix for feature availability rather than assuming identical version numbers imply identical features.

---

## EXP.U Implementer release checklist

- [x] Semver level chosen via decision tree  
- [x] Changelog updated  
- [x] SDK_VERSION / UA verified  
- [x] Ignore-unknown still tested  
- [x] Safety defaults unchanged unless MAJOR  
- [x] Parity matrix updated if feature added  
- [x] Public API catalog updated if method added  
- [x] Examples updated if DX changes

<!-- P7-EXP-07-versioning.md-5 -->

---

## EXP.V Margin note

This document intentionally sits at enterprise depth so Phase 12 release engineering does not invent semver exceptions. When in doubt, protect safety defaults and PC-01 naming with MAJOR bumps rather than surprising MINOR breaks.
