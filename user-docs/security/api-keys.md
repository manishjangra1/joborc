# API keys

API keys are the primary machine credential for JobOrc.

## Formats

| Prefix | Typical role |
|--------|----------------|
| `jk_…` | Project key for enqueue / control operations |
| `jw_…` | Worker-oriented key when issued separately |

Always send as `Authorization: Bearer <key>`.

## Creating keys

1. Dashboard → project → **Settings → API keys** → Create.
2. Copy the secret **once**.
3. Store in a secret manager (`JOBORC_API_KEY`).

REST: create under `/v1/organizations/{orgId}/projects/{projectId}/api-keys` (session auth).

## Least privilege practices

1. **One key per environment** (`dev`, `staging`, `prod`).
2. **Separate producer and worker keys** when possible.
3. **Rotate** on staff changes or suspected leak.
4. **Never** put keys in:
   - Frontend bundles
   - Mobile apps
   - Public git repos
   - CI logs (mask secrets)
5. Prefer env / vault injection over CLI argv.

## Revocation

Revoke immediately from the dashboard or keys API if exposed. Update all workers and producers, then verify enqueue/claim still work.

## Pepper

Server-side hashing uses `API_KEY_PEPPER` / `JOBORC_PEPPER_SECRET`. Changing the pepper invalidates existing hashes — treat as a coordinated rotation event, not a casual tweak.

Related: [Organizations, projects & API keys](../guides/organizations-projects-api-keys.md) · [API authentication](../api/authentication.md).
