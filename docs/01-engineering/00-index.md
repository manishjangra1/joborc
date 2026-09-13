# Phase 1 — Engineering Standards (Index)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P1-00` |
| **Phase** | 1 — Engineering Standards |
| **Status** | **Complete / Approved** — checklists green; dual sign-off recorded 2026-09-09 |
| **Owner** | Principal Software Architect / Staff Engineer |
| **Last updated** | 2026-09-09 |
| **Quality bar** | Stripe / Vercel / Supabase / GitHub engineering rigor |
| **Depends on** | Phase 0 Product Vision & Foundation (`../00-product/`) — **Ready for Phase 1** |
| **Blocks** | Phase 2 System Architecture (`../02-architecture/`) and all implementation phases |

---

## 1. Purpose

Phase 1 defines the **binding engineering law** for JobOrc before any system topology, schema, service, SDK, or application code is authored.

This phase answers:

1. **How** every engineer writes, names, and organizes code so PC-01 (`await jobs.enqueue(...)`) remains coherent across languages and surfaces  
2. **Where** code lives (monorepo layout, Clean Architecture layers, replaceability points)  
3. **What** architectural and dependency rules are non-negotiable (DDD, SOLID, DI, no hardcoding)  
4. **When** Phase 2 may start (exit criteria) and what later Phase 1 docs still owe  

Without Phase 1, Phase 2 architects invent folder trees; Phase 4 services invent naming; Phase 7 SDKs invent verbs that drift from PC-01. Phase 1 is the anti-fragmentation layer for engineering culture.

**Documentation-only constraint:** Phase 1 produces standards documentation only. Pseudocode interfaces and type sketches are contracts, not implementations. No application code, no package stubs, no CI YAML as “source of truth” until later phases cite these docs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G1-1 | Freeze coding, naming, and structure standards that any senior engineer can apply without reinterpretation | PRs cite `JOBORC-P1-*` IDs in review |
| G1-2 | Encode Clean Architecture + DDD + SOLID + DI as enforceable rules, not aspirational slogans | Dependency graphs and ban lists exist and are machine-checkable later |
| G1-3 | Decide monorepo tooling and package topology once | Phase 2/3/4 docs inherit one tree |
| G1-4 | Keep standards polyglot-ready while TypeScript/Node is the primary beachhead | Naming and layer rules map cleanly to Go/Python/Rust SDKs |
| G1-5 | Preserve product contracts PC-01…PC-07 without inventing alternate DX metaphors | Every standard doc cites Phase 0 contracts where relevant |
| G1-6 | Produce partial-phase exit criteria so Wave A (docs 00–05) can unblock architecture thinking while Wave B (06–15) completes | Clear “blocks Phase 2” vs “blocks Phase 4/7” split |

---

## 3. Scope

### 3.1 In scope (Phase 1)

| Area | Deliverable | Path | Wave |
|------|-------------|------|------|
| Phase index & sequencing | This document | `01-engineering/00-index.md` | A |
| Coding standards | Languages, style, complexity, DI, forbidden patterns | `01-coding-standards.md` | A |
| Naming conventions | Domains → metrics → UI consistency tables | `02-naming-conventions.md` | A |
| Folder structures | Monorepo decision + full trees | `03-folder-structures.md` | A |
| Architecture rules | CA layers, bounded contexts, CQRS/EDA/Outbox | `04-architecture-rules.md` | A |
| Dependency rules | Directions, ban lists, enforcement | `05-dependency-rules.md` | A |
| Error handling | Taxonomy, retryability, mapping | `06-error-handling.md` | B |
| Logging | Structured logs, correlation, redaction | `07-logging-standards.md` | B |
| Validation | Boundary schemas, fail-closed | `08-validation-standards.md` | B |
| API standards | Versioning, pagination, idempotency | `09-api-standards.md` | B |
| Security standards | AuthN/Z, secrets, threat cadence | `10-security-standards.md` | B |
| Testing standards | Pyramid, gates, contracts | `11-testing-standards.md` | B |
| Git standards | Hooks, ignore, signing policy | `12-git-standards.md` | B |
| Branch strategy | Trunk vs alternatives + PR rules | `13-branch-strategy.md` | B |
| Commit rules | Conventional commits, scopes | `14-commit-rules.md` | B |
| Review process | Reviewers, checklists, RFC | `15-review-process.md` | B |

### 3.2 Explicitly out of scope (later phases)

| Topic | Owning phase | Why deferred |
|-------|--------------|--------------|
| Service topology, deployment units | Phase 2 | Needs standards vocabulary first |
| Physical schemas, tenancy tables | Phase 3 | Needs architecture decisions |
| Concrete OpenAPI / worker runtime | Phase 4 | Needs DB + architecture |
| Design tokens / dashboard IA | Phases 5–6 | Needs personas + naming |
| Public SDK surface freeze | Phase 7 | Needs API + naming + architecture |
| Implementation code | Phase 12+ | Forbidden until docs authorize |

### 3.3 Relationship to `README.md` placeholder

[`README.md`](./README.md) remains a short gate summary. **This index (`00-index.md`) is authoritative** for reading order, catalog status, exit criteria, and product-contract citations. Update both when status changes; prefer linking here rather than duplicating full tables.

---

## 4. Requirements

### 4.1 Functional requirements (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P1-01 | Every Phase 1 doc includes Purpose, Goals, Scope, Requirements, Architecture (standards architecture), Folder Structure (where relevant), Component Hierarchy (where relevant), Data Flow, Sequence and/or Mermaid diagrams, Database (or N/A), Interfaces, API Design (or N/A), Events (or N/A), Security, Performance, Testing, Future Expansion, Implementation Order, Review Checklist | P0 |
| FR-P1-02 | Every major decision includes alternatives, tradeoffs, and selected rationale | P0 |
| FR-P1-03 | Standards cite Phase 0 product contracts (at minimum PC-01) where DX or capability language appears | P0 |
| FR-P1-04 | TypeScript/Node examples are primary; rules state polyglot mapping notes | P0 |
| FR-P1-05 | No hardcoding of secrets, URLs, limits, feature flags, or tenant IDs — configuration + DI mandatory | P0 |
| FR-P1-06 | Controllers/adapters contain zero business logic | P0 |
| FR-P1-07 | Wave A docs (00–05) must be complete before Phase 2 starts | P0 |
| FR-P1-08 | Wave B docs (06–15) must be complete before Phase 4 API freeze and Phase 7 SDK freeze | P0 |

### 4.2 Non-functional requirements (documentation quality)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P1-01 | Depth | Staff engineer / Principal Architect; implementable without inventing standards |
| NFR-P1-02 | Length / density | ~3,500–7,000 words or equivalent tables/diagrams per major doc |
| NFR-P1-03 | Comparables | Explicit quality bar: Stripe, Vercel, Supabase, GitHub |
| NFR-P1-04 | Consistency | Product name **JobOrc**; north-star DX always `await jobs.enqueue(...)` (PC-01) |
| NFR-P1-05 | Traceability | Document IDs `JOBORC-P1-*`; decisions tagged for RFC |
| NFR-P1-06 | Enforceability | Prefer rules that can later become linters / CI gates |

---

## 5. Architecture (Standards Documentation Architecture)

Phase 1 is a layered **engineering constitution**:

```mermaid
flowchart TB
  subgraph Phase0["Phase 0 — Product Truth"]
    PC["PC-01…PC-07"]
  end

  subgraph WaveA["Phase 1 Wave A — Structural Law"]
    IDX["00-index"]
    COD["01-coding"]
    NAM["02-naming"]
    FLD["03-folders"]
    ARC["04-architecture"]
    DEP["05-dependencies"]
  end

  subgraph WaveB["Phase 1 Wave B — Operational Law"]
    ERR["06-errors"]
    LOG["07-logging"]
    VAL["08-validation"]
    API["09-api"]
    SEC["10-security"]
    TST["11-testing"]
    GIT["12-git"]
    BRN["13-branch"]
    CMT["14-commits"]
    REV["15-review"]
  end

  subgraph Later["Later phases"]
    P2["Phase 2 Architecture"]
    P4["Phase 4 Backend"]
    P7["Phase 7 SDK"]
  end

  PC --> IDX
  IDX --> COD --> NAM --> FLD
  FLD --> ARC --> DEP
  DEP --> P2
  COD --> ERR --> LOG --> VAL --> API
  DEP --> SEC
  COD --> TST
  NAM --> GIT --> BRN --> CMT --> REV
  API --> P4
  API --> P7
  NAM --> P7
```

### 5.1 Decision: Wave A gates Phase 2; Wave B deepens before API/SDK freeze

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. All 16 docs before any Phase 2 | Maximum consistency | Blocks architecture thinking too long | Reject |
| B. Start Phase 2 after coding standards only | Fast | Folders/deps invent themselves | Reject |
| C. Wave A (00–05) unlocks Phase 2; Wave B required before Phase 4/7 freeze | Parallelizes safely | Two exit gates to track | **Select** |

**Rationale:** Stripe-grade platforms freeze *structure and dependency law* before service maps, but can refine error/logging/API taxonomies while architecture drafts iterate—as long as API and SDK cannot freeze without Wave B.

### 5.2 Decision: documentation-first engineering constitution

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Code + lint configs first, docs later | Fast feedback | Tribal knowledge; drift | Reject |
| B. Thin “style guide” one-pager | Fast alignment theater | Insufficient for multi-service + SDK | Reject |
| C. Full Phase 1 pack with decisions + enforcement plan | Upfront cost | Durable; CI-ready | **Select** |

---

## 6. Folder Structure (Phase 1 docs)

```text
docs/01-engineering/
  README.md                 # Short gate summary (points here)
  00-index.md               # This file — authority
  01-coding-standards.md
  02-naming-conventions.md
  03-folder-structures.md
  04-architecture-rules.md
  05-dependency-rules.md
  06-error-handling.md      # Wave B — planned
  07-logging-standards.md   # Wave B — planned
  08-validation-standards.md
  09-api-standards.md
  10-security-standards.md
  11-testing-standards.md
  12-git-standards.md
  13-branch-strategy.md
  14-commit-rules.md
  15-review-process.md
```

**Component hierarchy (standards consumers):**

```mermaid
flowchart LR
  P1[Phase 1 Standards]
  P1 --> BE[Backend services]
  P1 --> WK[Workers]
  P1 --> SDK[SDKs TS/Go/Python/Rust]
  P1 --> CLI[CLI]
  P1 --> FE[Dashboard React]
  P1 --> OPS[DevOps / CI]
```

---

## 7. Data Flow (How Standards Propagate)

```mermaid
sequenceDiagram
  participant P0 as Phase 0 Product
  participant P1 as Phase 1 Standards
  participant P2 as Phase 2 Architecture
  participant Impl as Phase 12+ Implementers
  participant CI as Future CI Gates

  P0->>P1: Export PC-01…PC-07
  P1->>P1: Wave A structural law
  P1->>P2: Folders, contexts, dependency directions
  P1->>P1: Wave B operational law
  P2->>Impl: Cite JOBORC-P1-* + JOBORC-P0-*
  Impl->>CI: Linters encode Wave A/B rules
  CI-->>P1: Drift reports trigger RFC
```

**Invariant:** No Phase 2+ document may redefine “Clean Architecture layer meaning,” “bounded context names,” or “package dependency direction” without an RFC that updates Phase 1 first.

---

## 8. Reading Order

Read Wave A strictly in order for first-pass onboarding:

| Step | Document | Why this position | Est. read |
|------|----------|-------------------|-----------|
| 0 | [`../00-product/00-index.md`](../00-product/00-index.md) | Product contracts before engineering law | 20 min |
| 1 | [`../00-product/01-product-vision.md`](../00-product/01-product-vision.md) | PC-01 north-star DX | 45 min |
| 2 | [`00-index.md`](./00-index.md) *(this file)* | Map + exit criteria | 25 min |
| 3 | [`01-coding-standards.md`](./01-coding-standards.md) | How code is written | 50–70 min |
| 4 | [`02-naming-conventions.md`](./02-naming-conventions.md) | How things are named | 50–70 min |
| 5 | [`03-folder-structures.md`](./03-folder-structures.md) | Where things live | 50–70 min |
| 6 | [`04-architecture-rules.md`](./04-architecture-rules.md) | Domain & layer rules | 60–80 min |
| 7 | [`05-dependency-rules.md`](./05-dependency-rules.md) | What may import what | 50–70 min |

Wave B reading order (after or overlapping Phase 2 drafts): 06 → 07 → 08 → 09 → 10 → 11 → 12 → 13 → 14 → 15.

### 8.1 Role-based shortcuts

| Role | Minimum Wave A set |
|------|---------------------|
| Backend architect (Phase 2) | Index + Folders + Architecture + Dependencies |
| Backend implementer | Coding + Naming + Dependencies |
| SDK author | Naming + Coding + Architecture (context map) |
| Frontend engineer | Naming (UI) + Folders (apps/dashboard, packages/ui) + Coding |
| Security | Dependencies (ban lists) + Index (Wave B security doc later) |
| Staff eng reviewing PRs | All Wave A; cite Review Checklist sections |

---

## 9. Document Catalog & Status

| # | Document | Status | Primary question answered |
|---|----------|--------|---------------------------|
| 00 | [Index](./00-index.md) | **Approved** | How do we navigate and exit Phase 1? |
| 01 | [Coding Standards](./01-coding-standards.md) | **Approved** | How do we write code? |
| 02 | [Naming Conventions](./02-naming-conventions.md) | **Approved** | How do we name everything? |
| 03 | [Folder Structures](./03-folder-structures.md) | **Approved** | Monorepo vs polyrepo; where does code live? |
| 04 | [Architecture Rules](./04-architecture-rules.md) | **Approved** | Clean Architecture + DDD + EDA for JobOrc? |
| 05 | [Dependency Rules](./05-dependency-rules.md) | **Approved** | What may depend on what? |
| 06 | [Error Handling](./06-error-handling-standards.md) | **Approved** | How do errors classify and map? |
| 07 | [Logging Standards](./07-logging-standards.md) | **Approved** | How do we log and correlate? |
| 08 | [Validation Standards](./08-validation-standards.md) | **Approved** | Where and how do we validate? |
| 09 | [API Standards](./09-api-standards.md) | **Approved** | How do HTTP/RPC APIs behave? |
| 10 | [Security Standards](./10-security-standards.md) | **Approved** | AuthN/Z and secure defaults? |
| 11 | [Testing Standards](./11-testing-standards.md) | **Approved** | Pyramid and gates? |
| 12 | [Git Standards](./12-git-standards.md) | **Approved** | Hooks and ignore policy? |
| 13 | [Branch Strategy](./13-branch-strategy.md) | **Approved** | Trunk vs alternatives? |
| 14 | [Commit Rules](./14-commit-rules.md) | **Approved** | Conventional commits? |
| 15 | [Review Process](./15-review-process.md) | **Approved** | Who reviews; RFC? |

---

## 10. Product Contract Citations (Phase 0 → Phase 1)

Phase 1 **consumes** and must not contradict:

| Contract ID | Name | Phase 1 implication |
|-------------|------|---------------------|
| **PC-01** | North-star DX `await jobs.enqueue(...)` | Naming, SDK packages, job type IDs, metrics verbs, and examples must preserve this metaphor; no competing primary verbs |
| **PC-02** | Capability pillars | Bounded contexts and package names map to queues, workers, schedules, retries, workflows, observability, auth, billing, enterprise |
| **PC-03** | Persona set | Standards do not invent alternate “primary user”; docs examples may reference personas |
| **PC-04** | Category name | Engineering docs say “background job platform” with durable execution as depth |
| **PC-05** | Non-goals v1 | Folder/architecture rules must not smuggle out-of-scope products |
| **PC-06** | Value proof matrix | Testing standards (Wave B) will map claims → evidence |
| **PC-07** | Security product posture | Dependency ban lists and security standards treat tenant isolation as P0 |

Additional Phase 0 citations commonly required: `JOBORC-P0-01` (Vision), `JOBORC-P0-10` (MVP), `JOBORC-P0-14` (Metrics), [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) global rules (Clean Architecture, DDD, SOLID, DI, configurable, no hardcoding).

---

## 11. Database

**N/A for this index.** Phase 1 does not define schemas. Naming conventions for tables/columns are specified in `02-naming-conventions.md`; physical models belong to Phase 3.

---

## 12. Interfaces

| Interface | Producer | Consumer | Contract |
|-----------|----------|----------|----------|
| Product contracts PC-01…PC-07 | Phase 0 | Phase 1 authors | Immutable until RFC |
| Engineering standards `JOBORC-P1-*` | Phase 1 | Phase 2–12 | Binding until RFC |
| Wave A exit certificate | Principal Architect + Staff Eng | Phase 2 kickoff | Checklist green |
| Wave B exit certificate | Principal Architect + Staff Eng | Phase 4/7 freeze | Checklist green |

---

## 13. API Design

**N/A for this index.** HTTP/RPC API standards live in Wave B `09-api-standards.md`. Naming of paths/headers is previewed in `02-naming-conventions.md`.

---

## 14. Events

**N/A for this index.** Domain vs integration event rules live in `04-architecture-rules.md`; event naming in `02-naming-conventions.md`.

---

## 15. Security

| Principle | Phase 1 implication |
|-----------|---------------------|
| Tenant isolation (PC-07) | Dependency and coding rules forbid cross-tenant shortcuts |
| No secrets in code | Coding standards + future git hooks; configuration only |
| Least privilege | Package boundaries limit blast radius |
| Auditability | Logging/security Wave B; architecture requires outbox for critical facts |
| Supply chain | Dependency rules constrain framework leakage and unapproved packages |

---

## 16. Performance

Phase 1 locks **performance as an engineering attribute**, not numeric SLOs:

| Claim class | Allowed now | Forbidden until Phase 2+ |
|-------------|-------------|--------------------------|
| Hot-path purity | Domain/application stay free of I/O frameworks | Specific p99 budgets |
| Async discipline | Explicit async rules in coding standards | Exact concurrency numbers |
| Observability cost | Structured logging standards (Wave B) | Log volume SLOs |
| Bundle/DX | SDK packages stay thin; no accidental heavy deps | Public SDK size budgets |

---

## 17. Testing (How We Validate Phase 1 Itself)

| Validation method | What it proves | Cadence |
|-------------------|----------------|---------|
| Cross-doc consistency | Same monorepo decision, same context names, same DX verb | Every Phase 1 edit |
| Decision table audit | Every DEC has alternatives + selected | Before Wave A exit |
| Phase 0 citation audit | PC-01…PC-07 referenced where applicable | Wave A exit |
| Peer review (Staff Eng) | Enforceability and clarity | Gate review |
| Future CI dry-run notes | Each rule maps to a future lint/test | Per doc Implementation Order |

---

## 18. Future Expansion

| Expansion | Trigger | Action |
|-----------|---------|--------|
| Language packs (Go/Python/Rust) | SDK multi-language kickoff | Add language-specific annexes under coding/naming; keep shared law |
| Mobile / edge runtimes | Product adds edge workers | Extend folder + dependency rules |
| New bounded context | Phase 0 feature matrix unlock | Architecture rules RFC + naming registry |
| Biome-only or Nx migration | Tooling pain metrics | Folder structures ADR update |
| Wave C (platform eng playbooks) | Post–Phase 11 | Optional; not blocking |

---

## 19. Implementation Order

1. Authorize Phase 1 (done: 2026-09-09; Phase 0 Ready for Phase 1).  
2. Draft Wave A docs 01→05 with decisions + diagrams.  
3. Dual sign-off Wave A (Product liaison for PC citations + Staff Eng).  
4. Unlock Phase 2 architecture drafting.  
5. Draft Wave B 06→15 in parallel with Phase 2.  
6. Dual sign-off Wave B before Phase 4 API freeze / Phase 7 SDK freeze.  
7. Encode Wave A/B into CI (Phase 8/9 DevOps & Testing docs).  
8. RFC process owns all subsequent changes.

---

## 20. Exit Criteria

### 20.1 Wave A exit (blocks Phase 2)

- [x] Docs 00–05 drafted with required sections and decision tables  
- [x] Monorepo decision frozen (`03-folder-structures.md`) — **pnpm + Turborepo**  
- [x] Bounded context map frozen (`04-architecture-rules.md`)  
- [x] Dependency direction Mermaid present (`05-dependency-rules.md`)  
- [x] PC-01 and MASTER_PROMPT principles cited consistently  
- [x] Product + Staff Eng dual sign-off recorded  

### 20.2 Wave B exit (blocks Phase 4 API freeze & Phase 7 SDK freeze)

- [x] Docs 06–15 drafted with taxonomies  
- [x] Error/logging/API/security/testing standards dual-signed  
- [x] Git/branch/commit/review process dual-signed  
- [x] Traceability matrix Phase 0 ↔ Phase 1 updated  

### 20.3 Full Phase 1 exit

- [x] Wave A + Wave B dual sign-off green  
- [x] `README.md` status updated to Complete  
- [x] Phase 2+ authors acknowledge reading Wave A  

**Authorization note:** Per user instruction 2026-09-09, saying **Authorize Phase 2** after review constitutes Wave A dual sign-off for the Phase 2 gate (Wave B still required before API/SDK freeze).

---

## 21. Review Checklist

- [x] Purpose ties Phase 1 to PC-01 and Phase 0 gate  
- [x] Goals and dual-wave exit criteria explicit  
- [x] Scope lists all planned docs and out-of-scope phases  
- [x] Requirements include FR/NFR and documentation-only constraint  
- [x] Architecture (standards) Mermaid present  
- [x] Folder structure for docs listed  
- [x] Component hierarchy of consumers present  
- [x] Data flow / sequence diagram present  
- [x] Database N/A noted  
- [x] Interfaces / API N/A / Events N/A noted appropriately  
- [x] Security, Performance, Testing, Future Expansion, Implementation Order present  
- [x] Product contracts PC-01…PC-07 cited  
- [x] Status **Draft complete**, authorized **2026-09-09**  
- [x] Blocks Phase 2 clearly stated  
- [x] Wave A dual sign-off (say **Authorize Phase 2** after review)  

---

## 22. Change Control

| Change type | Process |
|-------------|---------|
| Typo / clarification | PR; Staff Eng review |
| New rule or decision reversal | RFC citing alternatives; Principal Architect approve |
| Conflict with Phase 0 | Update Phase 0 first (or joint RFC); Phase 1 follows |
| Conflict with Phase 2 draft | Phase 1 wins until RFC; Phase 2 must adapt |

**Document owner:** Principal Software Architect.  
**Approvers for exit:** Principal Architect + Staff Engineer (+ Product for PC citation integrity).


---

## 23. Traceability Matrix (Phase 0 → Wave A)

| Phase 0 source | Wave A consumer | What must not drift |
|----------------|-----------------|---------------------|
| PC-01 | Coding, Naming, Folders (sdk), Architecture | `enqueue` verb |
| PC-02 | Architecture contexts, Naming glossary | Pillar vocabulary |
| PC-05 | Folders MVP set, Architecture non-goals | No smuggled products |
| PC-07 | Dependencies ban lists, Architecture tenancy | Isolation |
| MASTER_PROMPT | All Wave A | CA/DDD/SOLID/DI/config |
| JOBORC-P0-10 MVP | Folders MVP packages | Scaffold order |
| JOBORC-P0-14 Metrics | Naming metrics section | North-star alignment |

---

## 24. Wave A Deliverable Definition of Done (per doc)

| Criterion | Applies |
|-----------|---------|
| Required section headings present | All |
| ≥1 decision table with alternatives | All |
| ≥1 Mermaid diagram | All |
| PC-01 cited | All |
| Review checklist included | All |
| No application code | All |

---

## 25. Communication Plan

| Audience | Artifact |
|----------|----------|
| Phase 2 authors | Wave A exit email + link to `00-index` |
| All eng | Pin glossary from `02` |
| External advisors | Optional excerpt of architecture context map |

---

## 26. Risk Register (Phase 1 documentation)

| Risk | Mitigation |
|------|------------|
| Wave B delayed → API invents errors | Phase 2 may draft but not freeze without Wave B |
| Monorepo decision revisited late | High bar RFC in `03` |
| Tooling bikeshed (Biome vs ESLint) | Locked in `01`/`05` with revisit criteria |
| Context map fights Phase 0 features | Product joint RFC |

---

## 27. Authorization Record

| Date | Action | Authority |
|------|--------|-----------|
| 2026-09-09 | Phase 0 marked Ready for Phase 1 | Product + Architect |
| 2026-09-09 | Phase 1 status → In Progress; Wave A drafting authorized | Principal Architect |
