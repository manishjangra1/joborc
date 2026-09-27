# CLI reference (`jobs` / `joborc`)

Operator CLI for auth, jobs, queues, keys, schedules, and local DX.

## Install / run

From the monorepo:

```bash
pnpm --filter @joborc/cli build
# then run via package bin, e.g.
jobs --help
joborc --help   # alias
```

When published, install globally or as a dev dependency from npm as `@joborc/cli` (binary name `jobs`).

## Global flags & env

| Flag / env | Purpose |
|------------|---------|
| `--json` | Machine-readable stdout |
| `--quiet` / `-q` | Minimal output |
| `--yes` / `-y` | Skip confirmation |
| `--project` / `JOBORC_PROJECT_ID` | Optional project override (API key binds project by default) |
| `--org` / `JOBORC_ORG_ID` | Organization context |
| `--profile` / `JOBORC_PROFILE` | Named credentials profile |
| `--api-key` / `JOBORC_API_KEY` | API key (prefer env in CI) |
| `--base-url` / `JOBORC_BASE_URL` | API host |
| `--no-color` / `NO_COLOR` | Disable ANSI |
| `--cursor` / `--limit` | Pagination |
| `CI=true` | Non-interactive defaults |

**Config precedence:** flags → env → `.joborc/config.json` → `~/.config/joborc/` → defaults.

## Exit codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | Generic / internal |
| 2 | Usage / validation |
| 3 | Auth |
| 4 | Not found |
| 5 | Conflict |
| 6 | Rate limit |
| 7 | Network |
| 8 | Server 5xx |
| 9 | Canceled (SIGINT) |
| 10 | Config |
| 11 | Missing dependency |
| 12 | Timeout |
| 15 | Feature deferred / unavailable |

## Commands

### Auth

```bash
jobs login --api-key "$JOBORC_API_KEY"
jobs logout
jobs whoami
```

### Config

```bash
jobs config get project
jobs config set project <projectId>
jobs config list
```

### Init / DX

```bash
jobs init
jobs dev                 # local worker loop
jobs dashboard           # open dashboard URL
jobs deploy              # MVP deferred → exit 15
```

### Jobs (PC-01)

```bash
jobs jobs enqueue email.send --payload '{"to":"a@b.com"}' --queue emails \
  --idempotency-key welcome:1

jobs jobs list --status queued --json
jobs jobs get <jobId>
jobs jobs cancel <jobId> --yes
jobs jobs replay <jobId> --yes
```

### Queues

```bash
jobs queues list
jobs queues create emails
jobs queues get emails
jobs queues update emails --paused
```

### Workers / logs

```bash
jobs workers list
jobs logs <jobId>        # when available in your build
```

### Orgs & keys

```bash
jobs orgs list
jobs keys list
jobs keys create --name ci-producer
```

### Schedules (feature-flagged)

```bash
jobs schedules list
jobs schedules create ...
jobs schedule ...        # singular alias may exist depending on build
```

If schedules are disabled on the server, expect exit **15** or an API error.

## CI example

```bash
export JOBORC_API_KEY=jk_...
# Optional for local/self-host:
# export JOBORC_BASE_URL=https://api.joborc.dev
export CI=true

jobs jobs enqueue smoke.ping --payload '{}' --json
```

## Security

- Prefer env vars over argv for secrets (argv is visible in process lists).
- Never commit `.joborc` profiles with live keys.
- Keys are show-once at creation — store in a vault.
