# P8-11 — `jobs orgs` and `jobs keys` Commands

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P8-11` |
| **Phase** | 8 — CLI |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Binary** | `jobs` (alias `joborc`) |
| **Depends on** | [organizations/api.md](../04-backend/organizations/api.md), [api-keys/api.md](../04-backend/api-keys/api.md), [P7-06 auth](../06-sdk/06-authentication.md), [P2-11](../02-architecture/11-cli-boundary.md), [03-auth-commands.md](./03-auth-commands.md), [02-exit-codes.md](./02-exit-codes.md) |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

Specify **`jobs orgs`** (organizations/projects context) and **`jobs keys`** (API key lifecycle) so developers can bootstrap tenancy and credentials without only using the dashboard. Org mutations are typically **session-auth** (after `jobs login`); API key create returns plaintext **once** — CLI must treat display as a show-once secret event (Stripe-like), never re-fetchable.

These commands complete CI onboarding: login or inject `JOBORC_API_KEY`, select org/project context, create narrowly scoped keys for automation.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| OK-G1 | List/switch org & project context | config write documented |
| OK-G2 | Keys create show-once UX | plaintext only on create/rotate |
| OK-G3 | Revoke/rotate safe | `--yes`; no key in list JSON |
| OK-G4 | CI recipes without storing key in git | env + `--json` parse once |
| OK-G5 | Cite P4 paths exactly | orgs + api-keys APIs |

---

## 3. Scope

### In

- `jobs orgs list|get|use` (use writes local config project/org)  
- `jobs orgs projects list` (optional nested)  
- `jobs keys list|create|get|revoke|rotate`  
- Show-once secret printing rules  
- Scope allowlist passthrough  

### Out

- Full member/invitation admin (dashboard primary; CLI may add Growth)  
- Billing  
- Embedding keys in `.joborc/config.json` committed files  

---

## 4. Requirements

| ID | Req | Pri | Cite |
|----|-----|-----|------|
| OK-R01 | Orgs list `GET /v1/organizations` | P0 | P4-ORGS |
| OK-R02 | Projects via org nested + `GET /v1/projects/{id}` | P0 | P4-ORGS |
| OK-R03 | Keys under `/v1/projects/{project_id}/api-keys` | P0 | P4-KEYS |
| OK-R04 | Create returns `key` once; list never includes `key` | P0 | P4-KEYS |
| OK-R05 | Revoke idempotent 204 → exit 0 | P0 | P4-KEYS |
| OK-R06 | Rotate returns new plaintext | P0 | P4-KEYS |
| OK-R07 | `--json`/`--yes`/`NO_COLOR` | P0 | CI |
| OK-R08 | Prefer session for org admin; API key for keys* if scoped `keys:manage` | P0 | P4 |
| OK-R09 | Never write plaintext key to config files by default | P0 | P2-11 |

---

## 5. Architecture

```mermaid
flowchart LR
  subgraph AuthN
    Login[jobs login session]
    Env[JOBORC_API_KEY]
  end
  Orgs[jobs orgs] --> Login
  Keys[jobs keys] --> Login
  Keys --> Env
  Orgs --> ORGAPI["/v1/organizations"]
  Keys --> KEYAPI["/v1/projects/P/api-keys"]
  Orgs --> Cfg[.joborc config org/project ids]
```

**Decision ADR-P8-OK-001 — `jobs keys` vs `jobs api-keys`**

| Alt | Decision |
|-----|----------|
| `api-keys` | Matches path |
| **`keys`** | Matches Phase 8 README surface | **Select**; hidden alias `api-keys` |

**Decision ADR-P8-OK-002 — Show-once printing**

| Alt | Pros | Cons | Decision |
|-----|------|------|----------|
| A. Always print key | Simple | Accidental scrollback leak | Reject sole |
| B. **Print once + `--json` field `key` + warn stderr** | Scriptable | Still sensitive stdout | **Select** |
| C. Write to file only | Safer | Friction | Optional `--out` |

**Decision ADR-P8-OK-003 — `orgs use` writes config, not secrets**

`jobs orgs use --org --project` updates config ids only; credentials remain keychain/env.

---

## 6. Folder Structure

```text
apps/cli/src/commands/orgs/{list,get,use,projects.ts}
apps/cli/src/commands/keys/{list,create,get,revoke,rotate.ts}
```

---

## 7. Component Hierarchy

OrgsRouter / KeysRouter → Auth session or API key client → Printer (redacting).

---

## 8. Data Flow

### Create key

```text
flags → POST api-keys → response.key → print show-once → exit 0
```

### Use org

```text
orgId + projectId → validate get → write config → print active context
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant U
  participant CLI as jobs keys create
  participant API
  U->>CLI: --name CI --scopes jobs:enqueue,jobs:read --yes
  CLI->>API: POST api-keys
  API-->>CLI: 201 {key, key_prefix, ...}
  CLI-->>U: show-once warning + key
```

```mermaid
sequenceDiagram
  participant U
  participant CLI as jobs orgs use
  participant Cfg
  U->>CLI: --org o --project p
  CLI->>Cfg: write ids
  CLI-->>U: Now using org/project
```

---

## 10. Mermaid — Bootstrap path

```mermaid
flowchart TD
  A[jobs login] --> B[jobs orgs list]
  B --> C[jobs orgs use]
  C --> D[jobs keys create]
  D --> E[Export JOBORC_API_KEY in CI secret store]
  E --> F[jobs jobs enqueue smoke]
```

---

## 11. Database

**N/A.** Server: identity orgs/projects/api_keys (P3-03).

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
type KeysCreateFlags = {
  name: string;
  scopes: string[]; // CSV
  expiresAt?: string | null;
  env?: "live" | "test";
  out?: string; // optional file path mode 0600
  json?: boolean;
  yes?: boolean;
};
```

---

## 13. API Design — `jobs orgs`

### Global flags

| Flag | Env | Purpose |
|------|-----|---------|
| `--json` | — | JSON |
| `--yes` | — | Confirm |
| `--no-color` | `NO_COLOR` | Plain |
| `--profile` | `JOBORC_PROFILE` | Creds |

---

### 13.1 `jobs orgs list`

**HTTP:** `GET /v1/organizations`  
Session preferred.

#### Syntax

```bash
jobs orgs list [--json]
```

#### Examples

```bash
jobs orgs list
jobs orgs list --json | jq '.data[] | {id,slug,name}'
```

#### Errors / Exit

Auth 3; network 7; empty 0.

#### UX

Mark current org from config with `*`.

---

### 13.2 `jobs orgs get`

```bash
jobs orgs get <orgId> [--json]
```

**HTTP:** `GET /v1/organizations/{org_id}`  
404 → 4.

---

### 13.3 `jobs orgs use`

#### Syntax

```bash
jobs orgs use --org <orgId> --project <projectId> [--json]
```

Writes to resolved config path (project `.joborc/config.json` if present else user config) **ids only**.

#### Examples

```bash
jobs orgs use --org 018f… --project 018f…
jobs whoami  # should reflect context
```

#### Errors

Missing flags → 2; get validation 404 → 4; auth → 3.

#### UX / Security / Testing

Print absolute config path updated. Never puts API keys in that file. Unit test config merge.

---

### 13.4 `jobs orgs projects list`

```bash
jobs orgs projects list --org <orgId> [--json]
```

**HTTP:** `GET /v1/organizations/{org_id}/projects`

---

## 14. API Design — `jobs keys`

### 14.1 `jobs keys list`

**HTTP:** `GET /v1/projects/{project_id}/api-keys`  
**SDK:** if present; else OpenAPI client.

#### Syntax

```bash
jobs keys list [--json]
```

#### Examples

```bash
jobs keys list --json | jq '.data[] | {id,name,key_prefix,scopes,last_used_at}'
```

#### UX

Columns: `ID`, `NAME`, `PREFIX`, `SCOPES`, `LAST_USED`, `CREATED`. **No secret column.**

#### Errors / Exit

Auth/forbidden 3; empty 0.

---

### 14.2 `jobs keys create`

**HTTP:** `POST .../api-keys` + optional Idempotency-Key  
Body per P4: `name`, `scopes`, `expires_at`, `env`.

#### Syntax

```bash
jobs keys create --name <n> --scopes <csv> [--env live|test] [--expires-at rfc3339] [--out file] [--idempotency-key k] --yes [--json]
```

#### Flags

| Flag | Notes |
|------|-------|
| `--name` | required |
| `--scopes` | CSV allowlist; invalid → server 422 → exit 2 |
| `--env` | `live`/`test` |
| `--expires-at` | optional |
| `--out` | write key to file mode `0600`; still print prefix |
| `--yes` | required non-TTY |

#### Examples

```bash
# Human show-once
jobs keys create --name "Laptop" --scopes jobs:enqueue,jobs:read --yes
# stderr: WARNING: secret shown once
# stdout: jk_live_…

# CI capture
jobs keys create --name "GHA" --scopes jobs:enqueue,jobs:read,queues:read \
  --idempotency-key "gha-key-$GITHUB_SHA" --yes --json > /tmp/key.json
# Store jq -r .key into secrets manager immediately; shred /tmp/key.json
```

#### Errors / Exit

| Condition | Exit |
|-----------|------|
| Missing name/scopes/yes | 2 |
| Invalid scope | 2 |
| Auth | 3 |
| Conflict idempotency | 5 |

#### UX notes

Human mode prints boxed warning. `--json` includes `key` field. `--quiet` prints only plaintext key line for scripting (still dangerous — document).

#### Security

- Never echo key in debug logs.  
- Prefer `--out` with 0600 over shell history.  
- Warn if `--api-key` flag used for parent auth.  
- Clipboard copy optional Growth with clear timeout.

#### Testing

Assert list JSON schema forbids `key` property; create includes `key`; file mode 0600 on POSIX.

---

### 14.3 `jobs keys get`

```bash
jobs keys get <id> [--json]
```

Metadata only — **never** plaintext.

---

### 14.4 `jobs keys revoke`

**HTTP:** `DELETE .../api-keys/{id}` idempotent 204

```bash
jobs keys revoke <id> --yes [--json]
```

Exit 0 even if already revoked (P4 select).

---

### 14.5 `jobs keys rotate`

**HTTP:** `POST .../api-keys/{id}/rotate`  
Body `{ revoke_existing?: true }`

```bash
jobs keys rotate <id> [--revoke-existing] --yes [--json] [--out file]
```

Show-once new key like create. Default `revoke_existing=true` for safety — **Decision ADR-P8-OK-004**.

---

## 15. Events

**N/A** CLI. Server emits key created/revoked.

---

## 16. Security (summary)

| Topic | Control |
|-------|---------|
| Plaintext key | Show-once; optional 0600 file |
| Config | ids only |
| CI | Secrets manager; not git |
| Scopes | Least privilege |
| List/get | Redact |

---

## 17. Performance

Key ops rare; list pagination cursor required.

---

## 18. Testing

| Layer | Cases |
|-------|-------|
| Unit | redaction printer; file perms |
| Integration | create/list/revoke/rotate mocks |
| UX | warning text snapshot |
| Security | ensure get/list fixtures lack `key` |

---

## 19. Future Expansion

- Invitations CLI  
- Bulk revoke  
- OIDC machine users  

---

## 20. Implementation Order

1. orgs list/use  
2. keys list/create  
3. revoke/rotate/get  
4. projects list  

---

## 21. Exit codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 2 | Usage |
| 3 | Auth |
| 4 | Not found |
| 5 | Conflict |
| 6 | Rate/quota |
| 7 | Network |
| 8 | Server |

---

## 22. CI recipes

### Bootstrap key into GitHub Actions secret (operator laptop)

```bash
NO_COLOR=1 jobs keys create --name gha-prod --scopes jobs:enqueue,jobs:read --yes --json > /tmp/k.json
gh secret set JOBORC_API_KEY --body "$(jq -r .key /tmp/k.json)"
shred -u /tmp/k.json 2>/dev/null || rm -P /tmp/k.json
```

### Non-interactive org context in container

```bash
export JOBORC_ORG_ID=…
export JOBORC_PROJECT_ID=…
# or
jobs orgs use --org "$JOBORC_ORG_ID" --project "$JOBORC_PROJECT_ID" --yes
```

---

## 23. Scope catalog hint

CLI does not invent scopes; pass through strings validated by API (`JOBORC-KEYS-INVALID-SCOPE`). Common MVP sets:

- `jobs:enqueue`, `jobs:read`, `jobs:write`  
- `queues:read`, `queues:write`  
- `keys:manage` (careful)  
- `worker:claim` (workers — usually not on CI enqueue keys)  

Cite api-keys service for authoritative enums.

---

## 24. JSON schemas

### Create response

```json
{
  "id": "…",
  "name": "CI",
  "key_prefix": "jk_live_ab12cd",
  "key": "jk_live_ab12cd…FULL…",
  "scopes": ["jobs:enqueue", "jobs:read"],
  "expires_at": null,
  "created_at": "…",
  "revoked_at": null,
  "requestId": "…"
}
```

### List item

Same without `key`.

---

## 25. Failure modes

| Scenario | Behavior |
|----------|----------|
| Create with keys:manage on overly broad key | Allowed if API allows — warn in help |
| Rotate with revoke_existing false | Old key remains until expiry — print both prefixes |
| Org use without membership | 404/403 → 4/3 |

---

## 26. Observability

Request ids; never include key material in tracing attributes.

---

## 27. Human warnings (normative)

```text
WARNING: The API key secret is shown ONLY now. Store it in a secret manager.
JobOrc cannot display this secret again. Prefix: jk_live_ab12cd
```

---

## 28. Relationship to `jobs login --api-key`

Login may store key in keychain for interactive use. `jobs keys create` mints **new** project keys. Do not confuse profile storage with project key inventory.

---

## 29. Review Checklist

- [x] Orgs/projects paths cite P4-ORGS
- [x] Keys paths cite P4-KEYS
- [x] Show-once + list redaction specified
- [x] Revoke idempotent exit 0
- [x] Rotate default revoke_existing true
- [x] `orgs use` writes ids only
- [x] `--json`/`--yes`/`NO_COLOR`/0600 `--out`
- [x] CI recipes + shred guidance
- [x] Mermaid + sequences
- [x] Exit codes table
- [x] Testing includes redaction
- [x] Documentation only

---

## 30. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P8-OK-001 | `jobs keys` noun |
| ADR-P8-OK-002 | Show-once + JSON key field |
| ADR-P8-OK-003 | orgs use config ids only |
| ADR-P8-OK-004 | rotate defaults revoke_existing true |

**End of JOBORC-P8-11**


---

## 31. Worked example — new teammate laptop

```bash
jobs login
jobs orgs list
jobs orgs use --org "$ORG" --project "$PROJECT"
jobs keys list
# Prefer existing key from 1Password; else:
jobs keys create --name "Alex laptop" --scopes jobs:enqueue,jobs:read,queues:read --yes
# paste into keychain via jobs login --api-key  (or export for session)
jobs whoami
jobs jobs list --limit 1
```

---

## 32. Negative tests

- [x] keys list JSON has no `key` property  
- [x] keys get JSON has no `key`  
- [x] create without --yes in CI → 2  
- [x] revoke twice → 0,0  
- [x] orgs use missing project → 2  
- [x] `--out` file mode 0600  

---

## 33. Member admin deferred note

Invitations, role patch, ownership transfer remain dashboard-first in MVP CLI to reduce authz footguns. Document commands as Growth; do not stub fake success.

---

## 34. Printer redaction algorithm

1. If path is keys list/get: strip `key`, `secret`, `plaintext` fields if server misbehaves.  
2. If create/rotate: allow `key` once through allowlist.  
3. Debug logger always redacts `/jk_(live|test)_[A-Za-z0-9]+/`.  

---

## 35. Sign-off

Security review must approve show-once copy and CI shred recipe before Phase 12 implementation prompts.

---

## Appendix A — Glossary for this command group

| Term | Meaning |
|------|---------|
| Thin client | CLI calls `/v1` / SDK only; no Postgres/Redis |
| PC-01 | North-star `await jobs.enqueue(...)` |
| Problem+JSON | Error body with `JOBORC-*` code |
| Idempotency-Key | Deduplicate mutating creates |
| Non-interactive | non-TTY, `CI=true`, or `--yes` |
| NO_COLOR | Disables ANSI per community convention |
| Cursor | Opaque pagination token |
| Show-once | Secret displayed only on create/rotate |

---

## Appendix B — Cross-links checklist for implementers

- [`../02-architecture/11-cli-boundary.md`](../02-architecture/11-cli-boundary.md)
- [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md)
- [`../01-engineering/06-error-handling-standards.md`](../01-engineering/06-error-handling-standards.md)
- [`./01-cli-architecture.md`](./01-cli-architecture.md)
- [`./02-exit-codes.md`](./02-exit-codes.md)
- [`./12-ux-ci-testing.md`](./12-ux-ci-testing.md)
- [`./13-command-reference.md`](./13-command-reference.md)

---

## Appendix C — Acceptance vignette

A Staff engineer should be able to implement the command modules from this document alone, wiring SDK methods and exit mapping, without inventing new HTTP routes. If a gap appears, file an RFC against Phase 4/7 — do not silently extend `/v1` from the CLI layer.

---

## Appendix D — Non-goals reminder

Do not add: interactive TUIs that break scripting, hidden DB tunnels, custom retry engines that diverge from SDK transport policy, or alternate verbs that compete with `enqueue`.

---

## Appendix E — Secret handling matrix

| Action | stdout | stderr | file `--out` | config.json |
|--------|--------|--------|--------------|-------------|
| keys create human | key | warning | optional | never |
| keys create `--json` | full JSON incl key | warning | optional | never |
| keys list | metadata | — | — | never |
| keys revoke | status | — | — | never |
| orgs use | ids | path updated | — | ids only |

---

## Appendix F — RBAC quick map

| CLI | Typical role |
|-----|--------------|
| orgs list | member |
| orgs use | member |
| keys list | admin / keys:manage read |
| keys create/rotate/revoke | keys:manage |

Exact permission names live in P4 organizations/authz — CLI must not soft-check roles beyond API errors.


---

## Extended operator FAQ

### Why does the CLI wrap the SDK?

Duplicating HTTP, idempotency, and error mapping would drift from [`JOBORC-P7-03`](../06-sdk/03-public-api.md). The CLI is a presentation and argv layer over the same client libraries applications use. Transport retries follow SDK policy; job retries remain server-side.

### What if OpenAPI adds a field?

CLI may expose new flags only after Phase 4/7 docs update. Do not reverse-engineer undocumented fields from staging responses into stable CLI flags.

### How should docs examples be tested?

Phase 12 prompts should generate golden tests from fenced bash blocks marked with `<!-- CLI-GOLDEN -->` where present. Until then, treat examples as normative UX.

### Windows notes

Primary MVP targets macOS/Linux per P2-11. Windows keychain and path separators are Growth; examples use POSIX. `joborc.exe` alias should behave identically for argv parsing when added.

### Rate limits

On exit 6, print `Retry-After` if present. CI should fail or backoff — CLI does not auto-sleep on rate limits in MVP (avoid hidden long jobs in scripts).

### Proxy / TLS

Respect `HTTPS_PROXY` via underlying fetch stack. Custom CA bundles via Node `NODE_EXTRA_CA_CERTS` documented for enterprise. No CLI-specific MITM flags in MVP.

### Offline

`--offline` / mock mode owned by architecture + `jobs dev`; resource commands fail with exit 7 or dedicated mock read paths as specified in P2-11 — do not silently invent local durable state.

### Localization

English MVP. Error `detail` from API may be passed through unmodified.

### Semantic versioning of CLI

CLI major bumps when exit taxonomy or JSON schemas break. Adding flags is minor; removing flags is major. Align with [`07-versioning.md`](../06-sdk/07-versioning.md) spirit.

### Support bundles

`jobs support bundle` is Growth. Until then, operators paste `requestId` from errors.

---

## Extended validation narrative

Client-side validation exists only to fail fast and teach. The server remains SoT for authorization, plan limits, feature flags, and state machines. When client and server disagree, trust the server Problem+JSON and improve the client validator in a follow-up — never retry with mutated meaning.

Sparse patches must omit undefined fields rather than sending nulls unless the user explicitly clears a value (`--rate-limit none` pattern). This prevents accidental wiping of description or concurrency.

---

## Extended security narrative

Tokens in process memory should not be logged. Crash reporters (if any) must scrub `JOBORC_API_KEY` and `Authorization`. Core dumps are out of scope but document that developers should not run CLI under elevated strace logging in shared demos when using live keys.

Multi-tenant safety is enforced by API path binding (PC-07). The CLI passes project ids but must not allow `--project` from an untrusted PR build without acknowledging that secrets grant access — CI OIDC/secret cloud policies are customer responsibility.

---

## Extended testing narrative

Flaky tests often come from real clocks in follow mode and from unordered JSON keys. Mandate deterministic serializers and fake timers. Prefer contract fixtures checked into `packages/contracts-*-openapi` examples. When SDK golden fixtures exist, import them rather than forking response shapes.

Boundary tests are release-blocking: a single `pg` import fails the CLI package CI job even if unit tests pass. This protects the thin-client invariant harder than code review alone.

Smoke tests against staging must use dedicated projects and idempotency keys namespaced by CI run id to avoid collisions across concurrent pipelines.


---

## Extended operator FAQ

### Why does the CLI wrap the SDK?

Duplicating HTTP, idempotency, and error mapping would drift from [`JOBORC-P7-03`](../06-sdk/03-public-api.md). The CLI is a presentation and argv layer over the same client libraries applications use. Transport retries follow SDK policy; job retries remain server-side.

### What if OpenAPI adds a field?

CLI may expose new flags only after Phase 4/7 docs update. Do not reverse-engineer undocumented fields from staging responses into stable CLI flags.

### How should docs examples be tested?

Phase 12 prompts should generate golden tests from fenced bash blocks marked with `<!-- CLI-GOLDEN -->` where present. Until then, treat examples as normative UX.

### Windows notes

Primary MVP targets macOS/Linux per P2-11. Windows keychain and path separators are Growth; examples use POSIX. `joborc.exe` alias should behave identically for argv parsing when added.

### Rate limits

On exit 6, print `Retry-After` if present. CI should fail or backoff — CLI does not auto-sleep on rate limits in MVP (avoid hidden long jobs in scripts).

### Proxy / TLS

Respect `HTTPS_PROXY` via underlying fetch stack. Custom CA bundles via Node `NODE_EXTRA_CA_CERTS` documented for enterprise. No CLI-specific MITM flags in MVP.

### Offline

`--offline` / mock mode owned by architecture + `jobs dev`; resource commands fail with exit 7 or dedicated mock read paths as specified in P2-11 — do not silently invent local durable state.

### Localization

English MVP. Error `detail` from API may be passed through unmodified.

### Semantic versioning of CLI

CLI major bumps when exit taxonomy or JSON schemas break. Adding flags is minor; removing flags is major. Align with [`07-versioning.md`](../06-sdk/07-versioning.md) spirit.

### Support bundles

`jobs support bundle` is Growth. Until then, operators paste `requestId` from errors.

---

## Extended validation narrative

Client-side validation exists only to fail fast and teach. The server remains SoT for authorization, plan limits, feature flags, and state machines. When client and server disagree, trust the server Problem+JSON and improve the client validator in a follow-up — never retry with mutated meaning.

Sparse patches must omit undefined fields rather than sending nulls unless the user explicitly clears a value (`--rate-limit none` pattern). This prevents accidental wiping of description or concurrency.

---

## Extended security narrative

Tokens in process memory should not be logged. Crash reporters (if any) must scrub `JOBORC_API_KEY` and `Authorization`. Core dumps are out of scope but document that developers should not run CLI under elevated strace logging in shared demos when using live keys.

Multi-tenant safety is enforced by API path binding (PC-07). The CLI passes project ids but must not allow `--project` from an untrusted PR build without acknowledging that secrets grant access — CI OIDC/secret cloud policies are customer responsibility.

---

## Extended testing narrative

Flaky tests often come from real clocks in follow mode and from unordered JSON keys. Mandate deterministic serializers and fake timers. Prefer contract fixtures checked into `packages/contracts-*-openapi` examples. When SDK golden fixtures exist, import them rather than forking response shapes.

Boundary tests are release-blocking: a single `pg` import fails the CLI package CI job even if unit tests pass. This protects the thin-client invariant harder than code review alone.

Smoke tests against staging must use dedicated projects and idempotency keys namespaced by CI run id to avoid collisions across concurrent pipelines.
