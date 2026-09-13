# Phase 1 — Engineering Standards

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — all checklists green (2026-09-09) |
| **Authorized** | 2026-09-09 (Phase 0 gate cleared) |
| **Signed off** | 2026-09-09 — Product + Staff Eng (checklist approval) |
| **Volume** | ~55k words (~110 pages @ 500 wpp) |
| **Depends on** | [`../00-product/`](../00-product/) |
| **Blocks** | Phase 2 Architecture — **unblocked pending “Authorize Phase 2”** |
| **Authority** | [`00-index.md`](./00-index.md) |

## Purpose

Binding engineering law for JobOrc so every service, SDK, CLI, and frontend module shares one quality bar. **Documentation only** — no application code until Phase 12.

## Document Catalog

| ID | Document | Status |
|----|----------|--------|
| P1-00 | [Index](./00-index.md) | **Approved** |
| P1-01 | [Coding Standards](./01-coding-standards.md) | **Approved** |
| P1-02 | [Naming Conventions](./02-naming-conventions.md) | **Approved** |
| P1-03 | [Folder Structures](./03-folder-structures.md) | **Approved** |
| P1-04 | [Architecture Rules](./04-architecture-rules.md) | **Approved** |
| P1-05 | [Dependency Rules](./05-dependency-rules.md) | **Approved** |
| P1-06 | [Error Handling](./06-error-handling-standards.md) | **Approved** |
| P1-07 | [Logging](./07-logging-standards.md) | **Approved** |
| P1-08 | [Validation](./08-validation-standards.md) | **Approved** |
| P1-09 | [API Standards](./09-api-standards.md) | **Approved** |
| P1-10 | [Security](./10-security-standards.md) | **Approved** |
| P1-11 | [Testing](./11-testing-standards.md) | **Approved** |
| P1-12 | [Git](./12-git-standards.md) | **Approved** |
| P1-13 | [Branch Strategy](./13-branch-strategy.md) | **Approved** |
| P1-14 | [Commit Rules](./14-commit-rules.md) | **Approved** |
| P1-15 | [Review Process](./15-review-process.md) | **Approved** |

## Key Decisions Locked (approved 2026-09-09)

| Area | Decision |
|------|----------|
| Style | Prettier + ESLint (flat config) |
| Repo | pnpm + Turborepo monorepo |
| Architecture | Clean Architecture + DDD; selective CQRS; transactional outbox |
| Dependencies | Inward-only; ESLint boundaries + dependency-cruiser |
| Errors | Domain / Application / Infrastructure; `JOBORC-*` + Problem+JSON |
| Validation | Fail-closed; Zod (TS) + OpenAPI as source of truth |
| API | `/v1` REST; cursor pagination; `Idempotency-Key` |
| Testing | Domain ≥90% / overall ≥80% / adapters ≥70% |
| Git | Lefthook; signed commits on `main`; gitleaks |
| Branching | Trunk-based; short PRs; squash merge |
| Commits | Conventional Commits + JobOrc scopes |
| Review | Docs-first; RFC→ADR; no impl until Phase 12 prompts |

## Exit Criteria (Phase 2 gate)

- [x] All P1 documents drafted with alternatives + selected decisions
- [x] Dependency rule diagram (Mermaid) approved in review
- [x] Error/logging/API taxonomies frozen for Phase 2–4
- [x] Product + Staff Eng dual sign-off recorded 2026-09-09

**Phase 1 is Complete / Approved.** Say **Authorize Phase 2** to start High-Level Architecture.

## Reading order

Start at [`00-index.md`](./00-index.md), then `01` → `15` in order.
