# JobOrc

The easiest background job platform for developers.

```ts
await joborc.jobs.enqueue('email.send', { to: 'user@example.com' });
```

You enqueue. JobOrc schedules, retries, observes, and scales.

---

## Public documentation

**Start here:** [`user-docs/README.md`](./user-docs/README.md)

| Path | Contents |
|------|----------|
| [Quickstart](./user-docs/getting-started/quickstart.md) | First enqueue + worker in minutes |
| [Local setup](./user-docs/getting-started/local-setup.md) | Docker Compose / hybrid local stack |
| [Concepts](./user-docs/getting-started/concepts.md) | Jobs, queues, leases, DLQ |
| [Guides](./user-docs/README.md#guides) | Workers, webhooks, schedules, keys |
| [SDK](./user-docs/sdk/node-typescript.md) | `@joborc/sdk` |
| [CLI](./user-docs/cli/reference.md) | `jobs` / `joborc` |
| [REST API](./user-docs/api/overview.md) | `/v1` reference |
| [Self-hosting](./user-docs/self-hosting/docker-compose.md) | Compose, env vars, production checklist |

---

## Repository layout

pnpm + Turborepo monorepo:

| Path | Role |
|------|------|
| `apps/api` | REST control + data plane (`:8080`) |
| `apps/worker` | Platform loops (reclaim, schedules, metrics, outbox) |
| `apps/dashboard` | Next.js operator UI (`:3000`) |
| `apps/cli` | `jobs` / `joborc` CLI |
| `packages/sdk` | `@joborc/sdk` |
| `packages/db-migrations` | Single Postgres migration clock |
| `infra/compose` | Local / staging Docker Compose |
| `infra/k8s` | Kubernetes base + overlays |
| `user-docs/` | **Public** setup & integration docs |
| `docs/` | Internal engineering specifications |

---

## Quick local bring-up

```bash
cp .env.example .env
docker compose up -d --build
pnpm install
pnpm --filter @joborc/db-migrations migrate:up
curl -sf http://localhost:8080/healthz
```

Open the dashboard at http://localhost:3000, create a project + API key, then follow the [Quickstart](./user-docs/getting-started/quickstart.md).

---

## Sample application

Realistic e-commerce reference integration (*ShopFlow*):

👉 **[`joborc-sample-app`](../joborc-sample-app)** (sibling directory)

```bash
pnpm test:sample     # e2e against local API
pnpm test:webhook    # webhook signature tests
pnpm test:smoke      # north-star smoke in this repo
```

Demonstrates PC-01 enqueue, idempotency, delays, heartbeats, multi-queue workers, retries/DLQ, and cron.

---

## Package docs

| Package | README |
|---------|--------|
| `@joborc/sdk` | [`packages/sdk/README.md`](./packages/sdk/README.md) |
| `@joborc/db-migrations` | [`packages/db-migrations/README.md`](./packages/db-migrations/README.md) |

---

## Ops & commercialization (internal)

| Doc | Audience |
|-----|----------|
| [`docs/PRODUCTION_DEPLOYMENT_GUIDE.md`](./docs/PRODUCTION_DEPLOYMENT_GUIDE.md) | Platform shipping |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | System architecture |
| [`docs/PITCH_AND_COMMERCIALIZATION_GUIDE.md`](./docs/PITCH_AND_COMMERCIALIZATION_GUIDE.md) | GTM / investors |
| [`docs/README.md`](./docs/README.md) | Engineering doc index (phases 0–12) |

---

## License / status

Open development monorepo. Prefer `user-docs/` for integration; use `docs/` only when implementing or extending the platform itself.
