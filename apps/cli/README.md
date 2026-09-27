# @joborc/cli

Official command-line client for [JobOrc](https://joborc.eanvi.com).

Binaries: `jobs` and `joborc`.

## Install

```bash
npm install -g @joborc/cli
# or
pnpm add -g @joborc/cli
```

Requires **Node.js 20+**.

## Quick start (API key only)

1. Create an API key in the JobOrc dashboard (Project → Settings → API keys).
2. Authenticate:

```bash
export JOBORC_API_KEY='jk_live_...'
# or save it:
jobs login --api-key 'jk_live_...'
```

3. Enqueue and inspect jobs — **no project id or base URL required** on hosted JobOrc:

```bash
jobs whoami

jobs jobs enqueue email.send --payload '{"to":"you@example.com"}' --queue default
jobs jobs list --status queued
jobs jobs get <jobId>

jobs queues list
jobs workers list
```

Local / self-host only:

```bash
export JOBORC_BASE_URL=http://localhost:8080
```

## Common commands

| Command | Purpose |
|---------|---------|
| `jobs login --api-key …` | Save credentials to your profile |
| `jobs whoami` | Show active identity / project from the key |
| `jobs jobs enqueue …` | Enqueue a job (PC-01) |
| `jobs jobs list \| get \| cancel \| replay` | Inspect / control jobs |
| `jobs queues …` | Manage queues |
| `jobs logs <jobId>` | Fetch job logs |
| `jobs schedule …` | Cron schedules (if enabled) |
| `jobs init` | Scaffold local `.joborc` config from your API key |
| `jobs --help` | Full help |

## Configuration

| Variable / flag | Required? | Purpose |
|-----------------|-----------|---------|
| `JOBORC_API_KEY` / `--api-key` | **Yes** | Project API key |
| `JOBORC_BASE_URL` / `--base-url` | No | Defaults to hosted API |
| `JOBORC_PROJECT_ID` / `--project` | No | Optional override |

## Security

- Prefer env vars over argv for secrets (argv is visible in process lists).
- Never commit live keys.
- Keys are show-once at creation — store in a vault.

## Related

- SDK: [`@joborc/sdk`](https://www.npmjs.com/package/@joborc/sdk)
- Docs: quickstart in the JobOrc dashboard
