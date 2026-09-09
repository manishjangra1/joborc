# Phase 4 — Backend Services

| Field | Value |
|-------|-------|
| **Status** | **Not started** — gated on Phase 3 |
| **Depends on** | [`../03-database/`](../03-database/), [`../02-architecture/`](../02-architecture/) |
| **Blocks** | Phases 5–8 meaningfully; Phase 12 prompts |

## Purpose

One complete engineering specification per service. Each service folder must document responsibilities, APIs, commands, events, repositories, workers, retry, metrics, logs, and tests — detailed enough to implement without architectural invention.

## Service Folders

| Folder | Service |
|--------|---------|
| [`queue-service/`](./queue-service/) | Enqueue, dequeue, priority, visibility, DLQ |
| [`scheduler/`](./scheduler/) | Cron, one-shot, calendars, catch-up |
| [`worker-runtime/`](./worker-runtime/) | Execution sandbox, concurrency, heartbeats |
| [`workflow-engine/`](./workflow-engine/) | Durable steps, fan-out/in, compensation |
| [`auth/`](./auth/) | AuthN, sessions, tokens |
| [`organizations/`](./organizations/) | Orgs, members, invitations |
| [`api-keys/`](./api-keys/) | Key lifecycle, scopes, rotation |
| [`secrets/`](./secrets/) | Secret storage & injection |
| [`billing/`](./billing/) | Plans, metering, invoices |
| [`notifications/`](./notifications/) | Alerts, webhooks, email |
| [`metrics/`](./metrics/) | Aggregation, export |
| [`search/`](./search/) | Job/log search |
| [`storage/`](./storage/) | Payloads, artifacts, retention |

Each folder should eventually contain `README.md` plus focused specs (`responsibilities.md`, `api.md`, `events.md`, `repositories.md`, `tests.md`, etc.).

## Per-Service Required Sections

Responsibilities · APIs · Commands · Events · Repositories · Workers · Retry · Metrics · Logs · Tests · Security · Performance · Future Expansion · Implementation Order · Review Checklist

## Exit Criteria

- [ ] Every MVP service has a complete folder
- [ ] Cross-service event contracts consistent
- [ ] No controller business logic implied — domain services own it
