# Phase 8 — CLI

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — checklists green (2026-09-09) |
| **Authorized** | 2026-09-09 |
| **Binary** | `jobs` (primary) · `joborc` (alias) · package `@joborc/cli` |
| **Volume** | 15 docs · ~45k words (~90 pages) |
| **Depends on** | P2-11 CLI boundary, P7 SDK, P4 APIs |
| **Blocks** | Phase 12 CLI implementation prompts |

## Purpose

Every CLI command documented with syntax, flags, examples, errors, exit codes, and UX. Thin client over `/v1` + `@joborc/sdk` — never opens Postgres/Redis.

## Document Catalog

| Doc | Topic | Status |
|-----|-------|--------|
| [`00-index.md`](./00-index.md) | Index + binary ADR | **Approved** |
| [`01-cli-architecture.md`](./01-cli-architecture.md) | Config, profiles, global flags | **Approved** |
| [`02-exit-codes.md`](./02-exit-codes.md) | Exit taxonomy 0–15 | **Approved** |
| [`03-auth-commands.md`](./03-auth-commands.md) | login / logout / whoami | **Approved** |
| [`04-config-commands.md`](./04-config-commands.md) | config get/set/list | **Approved** |
| [`05-init-and-dev.md`](./05-init-and-dev.md) | init + dev (cloud/mock) | **Approved** |
| [`06-deploy-dashboard.md`](./06-deploy-dashboard.md) | dashboard; deploy deferred | **Approved** |
| [`07-jobs-commands.md`](./07-jobs-commands.md) | jobs enqueue/list/get/cancel/replay | **Approved** |
| [`08-queues-commands.md`](./08-queues-commands.md) | queues CRUD | **Approved** |
| [`09-logs-replay-workers.md`](./09-logs-replay-workers.md) | logs, replay, workers | **Approved** |
| [`10-schedule-commands.md`](./10-schedule-commands.md) | schedule (FF → exit 15) | **Approved** |
| [`11-orgs-keys-commands.md`](./11-orgs-keys-commands.md) | orgs, keys | **Approved** |
| [`12-ux-ci-testing.md`](./12-ux-ci-testing.md) | UX, CI, tests | **Approved** |
| [`13-command-reference.md`](./13-command-reference.md) | Cheat sheet | **Approved** |

## Command surface

```text
jobs login | logout | whoami
jobs init | dev | dashboard
jobs config …
jobs jobs … | queues … | logs | replay | workers
jobs schedule …   # feature-flagged
jobs orgs … | keys …
jobs deploy        # MVP-deferred (exit 15)
```

## Exit Criteria

- [x] Exit code taxonomy frozen (0–15 ↔ `JOBORC-*`)
- [x] `jobs dev` local loop fully specified (cloud + mock)
- [x] CI-friendly non-interactive modes documented (`--json`, `--yes`, `NO_COLOR`)
- [x] All review checklists green

**Phase 8 Complete / Approved.** Say **Authorize Phase 9** for DevOps documentation.
