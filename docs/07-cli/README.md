# Phase 8 — CLI

| Field | Value |
|-------|-------|
| **Status** | **Not started** |
| **Depends on** | Phase 7 auth patterns, Phase 4 APIs |
| **Binary (proposed)** | `jobs` / `jobinn` (finalize in ADR) |

## Purpose

Document every CLI command with syntax, flags, examples, errors, exit codes, and UX.

## Planned Command Surface

```text
jobs login
jobs logout
jobs whoami
jobs init
jobs deploy
jobs dev
jobs logs
jobs replay
jobs workers
jobs schedule
jobs queues
jobs jobs
jobs dashboard
jobs orgs
jobs keys
jobs config
```

## Per-Command Required Sections

Syntax · Flags · Examples · Errors · Exit codes · UX notes · Security (token storage) · Testing

## Exit Criteria

- [ ] Exit code taxonomy frozen
- [ ] `jobs dev` local loop fully specified
- [ ] CI-friendly non-interactive modes documented
