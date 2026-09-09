# Phase 4 — Backend Services

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — all checklists green (2026-09-09) |
| **Authorized** | 2026-09-09 |
| **Signed off** | 2026-09-09 — checklists approved with phase authorization |
| **Volume** | ~55 docs · ~100k+ words (~200 pages @ 500 wpp) |
| **Depends on** | [`../03-database/`](../03-database/), [`../02-architecture/`](../02-architecture/), [`../01-engineering/`](../01-engineering/) |
| **Blocks** | Phases 5–8 / 12 — **ready when you Authorize Phase 5** |
| **Authority** | [`00-index.md`](./00-index.md) |

## Purpose

One complete engineering specification per backend service: responsibilities, APIs, commands, events, repositories, workers, retry, metrics, logs, and tests — detailed enough to implement without inventing architecture.

**Documentation only.** No application code until Phase 12.

## Service Catalog

| Folder | Service | MVP posture | Status |
|--------|---------|-------------|--------|
| [`queue-service/`](./queue-service/) | Enqueue, lease, ack/nack, priority, DLQ | **MUST** | **Approved** |
| [`scheduler/`](./scheduler/) | Delayed + cron/one-shot | Delayed MUST; cron Next | **Approved** |
| [`worker-runtime/`](./worker-runtime/) | Pull workers, heartbeats, HTTP delivery | **MUST** | **Approved** |
| [`workflow-engine/`](./workflow-engine/) | Durable steps, fan-out, compensation | **POST-MVP** (stub/no writers) | **Approved** |
| [`auth/`](./auth/) | AuthN, sessions, tokens | **MUST** | **Approved** |
| [`organizations/`](./organizations/) | Orgs, members, invitations, projects | **MUST** | **Approved** |
| [`api-keys/`](./api-keys/) | Key lifecycle, scopes, rotation | **MUST** | **Approved** |
| [`secrets/`](./secrets/) | Secret resolve / vault | Platform KMS MVP; vault later | **Approved** |
| [`billing/`](./billing/) | Plans, metering, entitlements | **MUST** (Stripe charge beta-gated) | **Approved** |
| [`notifications/`](./notifications/) | Webhooks, email alerts | **MUST** (webhooks) | **Approved** |
| [`metrics/`](./metrics/) | Product metrics aggregation | **MUST** | **Approved** |
| [`search/`](./search/) | Job search | Postgres ILIKE MVP | **Approved** |
| [`storage/`](./storage/) | BlobStore payloads + GC | **MUST** | **Approved** |

### Per-service companion pattern

```text
<service>/
├── README.md          # Full service architecture & law
├── api.md             # HTTP / port contracts
├── events.md          # Domain + integration events
├── repositories.md    # Ports ↔ Phase 3 tables (where needed)
└── tests.md           # Test matrix
```

## Key Decisions Locked

| Area | Decision |
|------|----------|
| Enqueue path | Queue service owns PC-01; Postgres SoR + Redis lease projection + outbox |
| Workers | Customer pull + optional HTTP delivery; claim/heartbeat/complete APIs |
| Workflows | Designed; **no MVP writers** |
| Auth | Sessions hashed; password + magic link; OAuth stubs |
| API keys | Show-once; HMAC+pepper; scoped; rotate/revoke |
| Billing | Attempt metering; Free hard-cap; Pro overage; Stripe charge beta-gated |
| Notifications | Outbox consumer; **HMAC-SHA256** webhook signatures |
| Metrics | Product facts in Postgres ≠ ops OTel stack (P2-13) |
| Search | **Postgres ILIKE** MVP; OpenSearch via `SearchIndex` later |
| Storage | Inline ≤32 KiB; max 256 KiB; put-then-PG; 24h orphan GC |

## Exit Criteria

- [x] Every service folder has a complete README (+ companions)
- [x] Cross-service event contracts documented in index + per-service events
- [x] Zero business logic in controllers — domain/application owns it
- [x] All review checklists green (1000+ items)

**Phase 4 is Complete / Approved.** Say **Authorize Phase 5** for the Frontend Design System.

## Reading order

1. [`00-index.md`](./00-index.md)  
2. `queue-service` → `worker-runtime` → `scheduler`  
3. `auth` → `organizations` → `api-keys`  
4. `storage` → `billing` → `notifications` → `metrics` → `search`  
5. `secrets` → `workflow-engine` (deferred writers)
