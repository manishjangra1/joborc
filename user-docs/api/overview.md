# REST API overview

JobOrc’s public HTTP API lives under **`/v1`**. The Node SDK is a thin client over these routes.

## Base URL

| Environment | Example |
|-------------|---------|
| Local Compose | `http://localhost:8080` |
| Hosted | `https://api.joborc.dev` |

Health (no auth): `GET /healthz`  
Public catalog: `GET /v1/pricing/catalog`

## Conventions

| Topic | Rule |
|-------|------|
| Auth | `Authorization: Bearer <token>` |
| Errors | `application/problem+json` with `JOBORC-*` codes |
| Idempotency | `Idempotency-Key` on create/enqueue |
| Pagination | Cursor + `limit` on list endpoints |
| Content type | `application/json` |

Project-scoped resources accept either:

- `/v1/projects/{projectId}/...`
- `/v1/organizations/{orgId}/projects/{projectId}/...`

Some project routes require `x-organization-id` when not using the org-prefixed path (notably API keys).

## Resource map

| Area | Doc |
|------|-----|
| Auth & sessions | [Authentication](./authentication.md) |
| Jobs | [Jobs](./jobs.md) |
| Queues & DLQ | [Queues](./queues.md) |
| Worker protocol | [Workers](./workers.md) |
| Schedules | [Schedules](./schedules.md) |
| Webhooks / notifications | Org webhook endpoints under notifications APIs — see [Webhooks guide](../guides/webhooks.md) |

## Typical integration flow

```text
1. Sign up → session token
2. Create org + project
3. Create API key (jk_...)
4. POST jobs with API key
5. Worker claim/heartbeat/complete with API key
6. Optional: register webhook endpoints
```

## Versioning

The path prefix `/v1` is the compatibility boundary. Additive fields may appear without a bump; breaking changes require `/v2` or negotiated versioning.
