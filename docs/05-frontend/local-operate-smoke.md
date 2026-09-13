# Local operate smoke — empty lists vs unbuilt UI

| Field | Value |
|-------|-------|
| **Last updated** | 2026-09-10 |
| **Audience** | Dashboard operators / local developers |

## Clarification

Empty **Jobs / Queues / Workers / Dead letter** screens are usually **no tenant data**, not missing pages. Those list UIs call live `/v1` APIs. Create/enqueue flows in the dashboard (or SDK/CLI) populate them.

| Page | Wired today | Why empty |
|------|-------------|-----------|
| `/app/jobs` | List, status filters, detail cancel/replay | No jobs enqueued |
| `/app/queues` | List, pause/resume, create | No queues registered |
| `/app/workers` | Presence list | No worker process connected |
| `/app/dead-letter` | List | No exhausted jobs |
| `/app/schedules` | List, create, edit, pause/resume, runs | No schedules created |

## Minimal path (dashboard-only)

1. Sign in → select org + project.
2. **Settings → API keys** (optional for SDK) or skip if using UI only.
3. **Queues → Create queue** (e.g. `default`).
4. **Jobs → Enqueue job** (queue, job type, JSON payload).
5. Confirm the job appears under **Jobs**; queue card stays visible under **Queues**.

Optional: **Scheduler → Create schedule**, then open the schedule panel and confirm runs after the next fire (or pause/resume).

## Seed via API key (script)

Requires API listening (default `http://localhost:8080`), a project-scoped API key with job enqueue scope, and org/project IDs.

```bash
export JOBORC_API_URL=http://localhost:8080
export JOBORC_API_KEY=jk_...          # from Settings → API keys
export JOBORC_ORG_ID=org_...
export JOBORC_PROJECT_ID=proj_...
export JOBORC_QUEUE=default           # optional
export SEED_COUNT=5                   # optional

./infra/scripts/dev-seed-enqueue.sh
```

Then refresh **Jobs** (and **Queues** if the queue was created by the first enqueue or via UI).

## Standalone sample Next.js (`../joborc-sample-next`)

Consumer app lives **outside** this monorepo for independent testing:

```bash
cd ../joborc-sample-next
cp .env.example .env.local   # JOBORC_API_KEY + JOBORC_PROJECT_ID
pnpm install && pnpm dev     # http://localhost:3010
pnpm worker                  # second terminal
```

See that repo’s `README.md`. Requires `@joborc/sdk` built in this monorepo (`pnpm --filter @joborc/sdk build`).

## Worker presence (optional)

Workers do not appear until a process claims/heartbeats. From the Node SDK (see `docs/06-sdk/08-examples.md`):

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({ apiKey: process.env.JOBORC_API_KEY! });
const worker = joborc.worker({
  handlers: {
    'demo.ping': async () => ({ ok: true }),
  },
  concurrency: 1,
});
await worker.start();
```

Env: `JOBORC_API_KEY`, and project context as required by your SDK config. Refresh **Workers** after heartbeats start.

## Smoke checklist

- [ ] Create queue from dashboard → appears on `/app/queues`
- [ ] Enqueue job from dashboard → appears on `/app/jobs` (detail opens)
- [ ] Pause / resume queue
- [ ] Create + edit schedule; pause/resume; runs panel loads
- [ ] Workers empty state explains how to run a worker (no fake rows)
- [ ] Dead-letter empty until a job exhausts retries; when present, Open / Replay / Cancel work
- [ ] Invitation accept (`/invitations/accept?token=…`), org edit, webhook edit, metrics export status refresh
