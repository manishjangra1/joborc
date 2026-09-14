# Organizations, projects & API keys

How identity and credentials work when integrating JobOrc.

## Hierarchy

```text
User account
  └── Organization (billing, members, invitations)
        └── Project (jobs, queues, workers, schedules, keys, metrics)
              └── API keys
```

All job/queue/worker/schedule API calls are **project-scoped**. The SDK always requires `projectId`.

## Create org and project

### Dashboard (recommended)

1. Sign up / log in at the dashboard.
2. Create an organization.
3. Create a project inside the org.
4. Open **Settings → API keys** → create a key.
5. Copy the secret once (`jk_…`). Store it in your secret manager.

### REST (session auth)

```http
POST /v1/organizations
Authorization: Bearer jsess_...
Content-Type: application/json

{ "name": "Acme Inc" }
```

```http
POST /v1/organizations/{orgId}/projects
Authorization: Bearer jsess_...
Content-Type: application/json

{ "name": "production" }
```

API keys can be created under:

- `/v1/organizations/{orgId}/projects/{projectId}/api-keys`
- `/v1/projects/{projectId}/api-keys` (requires `x-organization-id` header)

## Authentication modes

| Mode | Credential | Typical use |
|------|------------|-------------|
| **API key** | `Authorization: Bearer jk_…` | SDK, CLI, workers, automation |
| **Session** | `Bearer jsess_…` or cookie `joborc_session` | Dashboard / human login |
| **Operator** | `JOBORC_OPERATOR_TOKEN` / `x-joborc-operator-token` | Internal storage ops only |

See [API authentication](../api/authentication.md).

## Using keys with the SDK

```ts
const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL,
});
```

Env fallbacks:

| Variable | Purpose |
|----------|---------|
| `JOBORC_API_KEY` | API key |
| `JOBORC_PROJECT_ID` | Project UUID |
| `JOBORC_BASE_URL` | API origin (default `https://api.joborc.dev`) |
| `JOBORC_ORG_ID` | Optional; CLI context |

Worker processes may use a dedicated worker key (`jw_…` when issued) via `joborc.worker({ apiKey: '...' })`.

## CLI login

```bash
jobs login --api-key "$JOBORC_API_KEY"
jobs whoami
jobs config set project <projectId>
```

Or set env vars and skip interactive login for CI.

## Members & invitations

Organizations support members and email invitations (dashboard + `/v1/...` invitation routes). Accept invites via `POST /v1/invitations/accept`.

## Least privilege

1. Separate keys per environment (`dev`, `staging`, `prod`).
2. Separate keys for **enqueue producers** vs **workers** when possible.
3. Rotate keys on staff offboarding or leak suspicion.
4. Never embed keys in mobile/web clients.
5. Prefer dashboard session for humans; machines use API keys.

More: [API keys security](../security/api-keys.md).

Next: [Observability](./observability.md).
