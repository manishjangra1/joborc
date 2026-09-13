# Phase 7 — SDK

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — checklists green (2026-09-09) |
| **Authorized** | 2026-09-09 |
| **Canonical DX** | `await jobs.enqueue(...)` (PC-01) |
| **Volume** | 16 docs · ~60k words (~120 pages) |
| **Depends on** | P0 DX, P2-10 SDK boundary, P4 Queue/Worker APIs, P1 errors/API |
| **Blocks** | Phase 8 CLI (may consume SDK); Phase 12 SDK impl prompts |

## Purpose

Multi-language SDKs with identical spirit across runtimes: thin clients over OpenAPI `/v1`. No DB, no domain imports, no job-retry engine in the SDK (HTTP transport retries only).

## Document Catalog

| Doc | Topic | Status |
|-----|-------|--------|
| [`00-index.md`](./00-index.md) | Index, package ADR, exit criteria | **Approved** |
| [`01-sdk-architecture.md`](./01-sdk-architecture.md) | Layers, codegen ADR | **Approved** |
| [`02-interfaces.md`](./02-interfaces.md) | Language-agnostic ports | **Approved** |
| [`03-public-api.md`](./03-public-api.md) | Method catalog | **Approved** |
| [`04-error-handling.md`](./04-error-handling.md) | Problem+JSON → typed errors | **Approved** |
| [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) | Transport retry ≠ job retry | **Approved** |
| [`06-authentication.md`](./06-authentication.md) | API keys, env, redaction | **Approved** |
| [`07-versioning.md`](./07-versioning.md) | Semver + breaking policy | **Approved** |
| [`08-examples.md`](./08-examples.md) | Canonical examples | **Approved** |
| [`09-testing.md`](./09-testing.md) | Contract / MSW / WireMock | **Approved** |
| [`10-node-typescript.md`](./10-node-typescript.md) | `@joborc/sdk` (ship first) | **Approved** |
| [`11-python.md`](./11-python.md) | `joborc` (PyPI) | **Approved** |
| [`12-go.md`](./12-go.md) | `github.com/joborc/joborc-go` | **Approved** |
| [`13-rust.md`](./13-rust.md) | `joborc` crate | **Approved** |
| [`14-parity-matrix.md`](./14-parity-matrix.md) | Cross-language parity | **Approved** |

## Packages (locked)

| Language | Package |
|----------|---------|
| Node / TypeScript | `@joborc/sdk` |
| Python | `joborc` |
| Go | `github.com/joborc/joborc-go` |
| Rust | `joborc` |

## Non-Negotiables (satisfied in docs)

- Idempotency keys at enqueue (auto or user)
- Typed payloads / versioning strategy
- Client concerns only — no server business logic
- Errors map to `JOBORC-*` / Problem+JSON
- Offline/dev mode documented in architecture/examples
- Node ships first; other languages follow parity matrix

## Exit Criteria

- [x] Cross-language API parity matrix complete
- [x] Breaking change policy published
- [x] Examples cover enqueue, schedule (as phased), worker, cancel/replay
- [x] All review checklists green

**Phase 7 Complete / Approved.** Say **Authorize Phase 8** for CLI documentation.
