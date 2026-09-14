# API authentication

## Credential types

| Type | Prefix / form | Use |
|------|---------------|-----|
| API key | `jk_…` (project), sometimes `jw_…` (worker) | Machines, SDK, CLI |
| Session | `jsess_…` or cookie `joborc_session` | Dashboard / human flows |
| Operator | `JOBORC_OPERATOR_TOKEN` | `/v1/internal/storage/*` only |

Send as:

```http
Authorization: Bearer jk_...
```

## Auth routes (control plane)

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/v1/auth/signup` | Create account |
| `POST` | `/v1/auth/login` | Password login |
| `POST` | `/v1/auth/verify-email` | Email verification |
| `POST` | `/v1/auth/magic-link` | Request magic link |
| `POST` | `/v1/auth/magic-link/redeem` | Redeem magic link |
| `POST` | `/v1/auth/password/forgot` | Start reset |
| `POST` | `/v1/auth/password/reset` | Finish reset |
| `POST` | `/v1/auth/password/change` | Authenticated change |
| `POST` | `/v1/auth/totp/enroll` | 2FA enroll |
| `POST` | `/v1/auth/totp/confirm` | Confirm TOTP |
| `POST` | `/v1/auth/totp/disable` | Disable TOTP |
| `POST` | `/v1/auth/totp/verify-login` | Complete 2FA login |
| `GET` | `/v1/auth/me` | Current actor |
| `GET` | `/v1/auth/sessions` | List sessions |
| `POST` | `/v1/auth/sessions/revoke-all` | Revoke sessions |
| `POST` | `/v1/auth/oauth/session` | Establish OAuth session |
| `*` | `/v1/auth/oauth/...` | Provider redirects (GitHub/Google/Microsoft) |

OAuth apps need `GITHUB_*`, `GOOGLE_*`, `MICROSOFT_*` env vars on the API.

## Organizations & projects

| Method | Path |
|--------|------|
| `POST` / `GET` | `/v1/organizations` |
| `*` | `/v1/organizations/{orgId}` and nested members/invitations/projects |
| `POST` | `/v1/invitations/accept` |
| `*` | `/v1/organizations/{orgId}/projects/{projectId}/api-keys` |
| `*` | `/v1/projects/{projectId}/api-keys` (+ `x-organization-id`) |

## Billing webhooks (inbound to JobOrc)

Paddle (and Stripe-aliased paths for compatibility) hit:

- `/v1/webhooks/paddle`
- `/v1/internal/billing/paddle/webhooks`
- (aliases) `/v1/webhooks/stripe`, `/v1/internal/billing/stripe/webhooks`

These authenticate with Paddle/Stripe webhook secrets — not your project API key.

## Operator token

Internal storage maintenance:

```http
GET /v1/internal/storage/orphans
x-joborc-operator-token: <JOBORC_OPERATOR_TOKEN>
```

Required in production (≥16 characters). Not for application integrations.

## Security notes

- Rotate compromised keys immediately.
- Use HTTPS in production (`COOKIE_SECURE=true` behind TLS).
- Prefer short-lived sessions for humans; long-lived keys only in secret stores.
