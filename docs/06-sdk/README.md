# Phase 7 — SDK

| Field | Value |
|-------|-------|
| **Status** | **Not started** |
| **Depends on** | Phase 0 DX vision, Phase 2 SDK boundary, Phase 4 Queue/Auth APIs |
| **Canonical DX** | `await jobs.enqueue(...)` |

## Purpose

Specify multi-language SDKs so public API surface is identical in spirit across runtimes.

## Languages (planned)

| Language | Package (proposed naming — finalize in ADR) |
|----------|-----------------------------------------------|
| Node / TypeScript | `@jobinn/sdk` |
| Python | `jobinn` |
| Go | `github.com/jobinn/jobinn-go` |
| Rust | `jobinn` crate |

## Planned Documents

SDK Architecture · Interfaces · Public API · Error Handling · Retry · Authentication · Versioning · Examples · Testing · Per-language idioms

## Non-Negotiables

- Idempotency keys supported at enqueue
- Typed payloads with versioning strategy
- No business logic in SDK beyond client concerns
- Errors map to Phase 1 error taxonomy
- Offline/dev mode behavior documented

## Exit Criteria

- [ ] Cross-language API parity matrix complete
- [ ] Breaking change policy published
- [ ] Examples cover enqueue, schedule, workflow (as phased)
