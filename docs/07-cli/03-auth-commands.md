# P8-03 — Auth Commands (`login` / `logout` / `whoami`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P8-03` |
| **Phase** | 8 — CLI |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-cli-architecture.md`](./01-cli-architecture.md), [`02-exit-codes.md`](./02-exit-codes.md), [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md), [`JOBINN-P7-06`](../06-sdk/06-authentication.md), [`../04-backend/auth/api.md`](../04-backend/auth/api.md), [`../04-backend/api-keys/api.md`](../04-backend/api-keys/api.md), [`JOBINN-P1-10`](../01-engineering/10-security-standards.md) |
| **Blocks** | Config commands that assume stored credentials; `jobs dev` cloud mode |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document specifies the **authentication command group** for the Jobinn CLI:

```text
jobs login
jobs logout
jobs whoami
```

These commands establish, clear, and inspect credentials for subsequent thin-client calls over `/v1` via `@jobinn/sdk`. They implement P2-11 CLI-FR-01 and align with P7-06 secret handling (never log tokens; prefer env in CI; keychain for interactive).

Device-code / browser login is a **CLI-first Auth API consumer**. Where Phase 4 Auth API today centers on cookie sessions for the dashboard, this doc freezes the **additional `/v1/auth/device/*` (or equivalent) contract** the CLI requires so Phase 12 does not invent a side channel.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| AUTH-G1 | Interactive login via device code + browser | `jobs login` |
| AUTH-G2 | Non-interactive API key path for CI | `jobs login --api-key` / env-only |
| AUTH-G3 | Logout deletes keychain/profile secrets | `jobs logout` |
| AUTH-G4 | Whoami shows principal + project context without leaking secrets | `jobs whoami` |
| AUTH-G5 | Profile-scoped credential slots | `--profile` |
| AUTH-G6 | Teaching: after login, point to enqueue DX | Post-login tip |

---

## 3. Scope

### 3.1 In scope

`login`, `logout`, `whoami` syntax/flags/examples/errors/exits/UX/security/testing; device flow sequence; API key store-or-not; whoami HTTP binding.

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Creating API keys in dashboard | Phase 6 API Keys page; `jobs keys` later doc |
| Password login prompts in CLI | Rejected for MVP (phishing + no TTY secrets UX) |
| OAuth IdP enterprise SAML | Enterprise phase |
| SDK-embedded device OAuth | P7 explicitly out of SDK MVP — **CLI owns device UX** |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-AUTH-01 | `jobs login` starts device authorization flow by default | P0 |
| FR-AUTH-02 | Poll token endpoint until approved, denied, or timeout | P0 |
| FR-AUTH-03 | Store tokens in CredentialsStore for active profile | P0 |
| FR-AUTH-04 | `jobs login --api-key` accepts key via flag or prompt-from-TTY (never echo) | P0 |
| FR-AUTH-05 | CI: document env-only auth **without** requiring `login` | P0 |
| FR-AUTH-06 | `jobs logout` removes stored creds for profile; idempotent | P0 |
| FR-AUTH-07 | `jobs whoami` calls identity endpoint; prints user/org/project | P0 |
| FR-AUTH-08 | Never print full API key or refresh token | P0 |
| FR-AUTH-09 | `--json` shapes stable for scripting | P0 |
| FR-AUTH-10 | Open browser when possible; print URL + user code always | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  Login[jobs login]
  Login -->|device| Device[Device auth /v1]
  Login -->|api-key| KeyPath[Validate key via /v1/me or lightweight ping]
  Device --> Store[CredentialsStore]
  KeyPath --> Store
  Whoami[jobs whoami] --> SDK[JobinnClient]
  SDK --> Me["GET /v1/me or /v1/auth/session"]
  Logout[jobs logout] --> Store
```

**Decision ADR-P8-LOGIN — Device code as default interactive login**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Email/password in CLI | Familiar | Secret on argv; phishing; conflicts with dashboard cookie model | Reject |
| B. **Device code + browser** | Safe; matches GitHub/Vercel CLIs | Needs Auth API device routes | **Select** |
| C. Copy paste session cookie | Hacky | Fragile; HttpOnly | Reject |
| D. API key only | Simple | Poor human onboarding | Accept as **secondary** path |

**Decision ADR-P8-CIAUTH — CI does not need `jobs login`**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Require `login --api-key --store` in CI | Uniform | Persists secrets on runners | Reject default |
| B. **`JOBINN_API_KEY` env sufficient; skip store** | 12-factor | Two mental paths | **Select** |
| C. OIDC federation | Best enterprise | Not MVP | Growth |

**CLI-required Auth API surface (documentation contract):**

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/v1/auth/device/code` | Start device flow; returns `device_code`, `user_code`, `verification_uri`, `interval`, `expires_in` |
| `POST` | `/v1/auth/device/token` | Poll with `device_code`; returns tokens or `authorization_pending` / `slow_down` / `denied` |
| `POST` | `/v1/auth/logout` | Revoke refresh (best-effort) when session login used |
| `GET` | `/v1/me` **or** `GET /v1/auth/session` | Principal for whoami (Phase 4 must expose one canonical “current user”; CLI prefers `/v1/me` if present, else session) |

If device routes are not yet in P4 Auth API markdown, **this Phase 8 doc is the demand signal** — implement in Auth service before CLI login ships. Do not use undocumented vendor OAuth directly from CLI without these Jobinn-shaped endpoints.

---

## 6. Folder Structure

```text
apps/cli/src/commands/
  login.ts
  logout.ts
  whoami.ts
apps/cli/src/auth/
  device-flow.ts
  api-key-login.ts
  open-browser.ts
```

---

## 7. Component Hierarchy

`login` → `DeviceFlow` | `ApiKeyLogin` → `CredentialsStore.set` → optional `whoami` preview.  
`logout` → optional revoke HTTP → `CredentialsStore.delete`.  
`whoami` → `ConfigResolver` → `createJobinn` → GET me → `Printer`.

---

## 8. Data Flow

### 8.1 Device login

```text
POST /v1/auth/device/code
  → print verification_uri + user_code
  → open browser (best effort)
  → loop: POST /v1/auth/device/token every interval
  → on success: store access+refresh in keychain under profile
  → print whoami summary
```

### 8.2 API key login

```text
resolve key from --api-key | prompt | refuse if missing
  → createJobinn({ apiKey, baseUrl, projectId? })
  → GET /v1/me (or list projects) to validate
  → if --store: CredentialsStore.set({ apiKey, tokenType: api_key })
  → else: print “validated; not stored; export JOBINN_API_KEY for this shell”
```

### 8.3 Whoami

```text
resolve credentials
  → GET principal
  → print { user, email, org?, projectId, authMethod: api_key|session, baseUrl }
  → redact key to jk_*** / session ***
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant U as User
  participant CLI as jobs login
  participant API as /v1/auth/device
  participant Br as Browser
  participant KC as Keychain
  U->>CLI: jobs login
  CLI->>API: POST /device/code
  API-->>CLI: user_code + verification_uri
  CLI->>Br: open URI
  CLI-->>U: Enter code ABC-DEF
  loop poll
    CLI->>API: POST /device/token
    API-->>CLI: pending | tokens
  end
  CLI->>KC: store tokens
  CLI-->>U: Logged in as …
```

```mermaid
sequenceDiagram
  participant CI
  participant CLI
  participant API
  CI->>CLI: JOBINN_API_KEY=jk_… jobs whoami --json
  Note over CLI: no keychain read required if env set
  CLI->>API: GET /v1/me
  API-->>CLI: 200
  CLI-->>CI: JSON + exit 0
```

---

## 10. Mermaid — Credential sources

```mermaid
flowchart TB
  Flag["--api-key flag"] --> Resolve
  Env[JOBINN_API_KEY] --> Resolve
  KC[Keychain session/api key] --> Resolve
  Resolve --> Client[SDK Authorization Bearer]
```

Precedence remains [`01-cli-architecture.md`](./01-cli-architecture.md): flag > env > store.

---

## 11. Database

**N/A.** Server sessions/keys live in identity schema (P3/P4). CLI stores only local secrets.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY

interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete?: string;
  interval: number;      // seconds
  expires_in: number;
}

interface DeviceTokenSuccess {
  access_token: string;
  refresh_token?: string;
  token_type: "Bearer";
  expires_in: number;
}

interface WhoamiView {
  userId: string;
  email: string;
  name?: string;
  orgId?: string;
  orgName?: string;
  projectId?: string | null;
  authMethod: "api_key" | "session";
  apiKeyHint?: string; // e.g. jk_***abcd
  baseUrl: string;
  profile: string;
}
```

---

## 13. API Design — Commands

### 13.1 `jobs login`

#### Syntax

```text
jobs login [options]
```

#### Flags

| Flag | Default | Description |
|------|---------|-------------|
| `--api-key [key]` | off | Use API key path; if key omitted and TTY, prompt hidden |
| `--store` | `true` for device; `false` for `--api-key` unless set | Persist to CredentialsStore |
| `--no-store` | | Never persist |
| `--browser` / `--no-browser` | auto | Force open or skip browser |
| `--timeout <sec>` | device `expires_in` | Abort device poll |
| Global | | `--profile`, `--base-url`, `--json`, … |

#### Examples

```bash
# Interactive device login
jobs login

# Profile-scoped
jobs login --profile staging

# CI-style validate without storing (prefer env alone for CI)
jobs login --api-key "$JOBINN_API_KEY" --no-store --json

# Store API key in keychain for a laptop profile (discouraged vs device login)
jobs login --api-key --store
```

#### Errors

| Condition | Message intent | Exit |
|-----------|----------------|------|
| Device denied | Authorization denied | 3 |
| Device expired | Login timed out; retry | 3 |
| Network during poll | Transport message | 7 |
| Invalid API key | Unauthenticated | 3 |
| `--api-key` without TTY and no value | Usage | 2 |
| `--json` + device flow | Allowed; progress on stderr, result JSON stdout | 0/3 |

#### Exit codes

| Result | Exit |
|--------|------|
| Success | 0 |
| Bad flags | 2 |
| Denied / invalid credentials | 3 |
| Network | 7 |
| Auth service 5xx | 8 |

#### UX notes

- Always print user code in monospace-friendly plain text.  
- After success, tip: `Next: jobs init` or `jobs whoami` and SDK `await jobs.enqueue(...)`.  
- Spinners on stderr only.  
- If browser open fails, continue with printed URL (exit still 0 on eventual success).  

#### Security (token)

- Device tokens → keychain preferred (P2-11 ADR-CLI-003).  
- `--api-key` on argv: warn about process list visibility.  
- Do not write tokens into `./.jobinn/config.json`.  
- Refresh tokens never printed; access token never printed.  

#### Testing

- Mock device pending → success.  
- Mock denied → exit 3.  
- API key login validates with 401 → 3.  
- `--no-store` leaves keychain unchanged (spy).  
- Redaction: verbose logs hide secrets.  

---

### 13.2 `jobs logout`

#### Syntax

```text
jobs logout [options]
```

#### Flags

| Flag | Description |
|------|-------------|
| `--all-profiles` | Delete credentials for every profile in store |
| `--revoke` | Best-effort `POST /v1/auth/logout` when session tokens exist |
| `--yes` | Skip confirm for `--all-profiles` |
| Global | `--profile`, `--json`, … |

#### Examples

```bash
jobs logout
jobs logout --profile staging
jobs logout --all-profiles --yes
jobs logout --revoke
```

#### Errors

| Condition | Exit |
|-----------|------|
| Revoke network fail after local delete | warn stderr; still **0** (local logout succeeded) — ADR below |
| Unknown profile with `--profile` | 10 |

**Decision ADR-P8-LOGOUT — Local delete wins**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fail if revoke fails | Strict | Leaves laptop logged in | Reject |
| B. **Always delete local; revoke best-effort** | Matches user intent | Server session may linger until TTL | **Select**; document |

#### Exit codes

| Result | Exit |
|--------|------|
| Success (including already logged out) | 0 |
| Usage | 2 |
| Config/profile | 10 |

#### UX notes

Idempotent: second logout prints “Already logged out” at info level, exit 0.

#### Security (token)

Delete keychain item; overwrite file fallback before unlink when used.

#### Testing

- Double logout → 0.  
- `--all-profiles` removes N entries.  
- Revoke 500 → local cleared, exit 0, stderr warn.  

---

### 13.3 `jobs whoami`

#### Syntax

```text
jobs whoami [options]
```

#### Flags

| Flag | Description |
|------|-------------|
| `--json` / `--quiet` | Output modes; quiet prints `email` or `userId` only |
| Global | `--profile`, `--project`, `--api-key`, `--base-url` |

#### Examples

```bash
jobs whoami
jobs whoami --json
JOBINN_API_KEY=jk_… jobs whoami --json
jobs whoami --profile staging
```

#### Errors

| Condition | Exit |
|-----------|------|
| No credentials | 3 (+ hint `jobs login`) |
| 401/403 | 3 |
| Network | 7 |
| 5xx | 8 |

#### Exit codes

Per table above; success 0.

#### UX notes

Table mode columns: Profile, User, Email, Project, Auth, API Host.  
JSON matches `WhoamiView`.  
Quiet: single line email.

#### Security (token)

Show `apiKeyHint` only (`jk_***` + last 4). Never full key.

#### Testing

- Env key without store works.  
- Snapshot JSON schema.  
- Missing creds → exit 3, empty stdout.  

---

## 14. Events

**N/A.**

---

## 15. Security

| Control | Detail |
|---------|--------|
| Storage | Keychain / `0600` file |
| CI | Env-only; no persistence |
| Browser | Open `verification_uri` HTTPS only |
| Phishing | Print Jobinn host from resolved `baseUrl`; warn if host ≠ configured |
| Scopes | Device tokens scoped like dashboard session; API keys retain server scopes (`jk_` vs `jw_`) |

---

## 16. Performance

- Device poll respects `interval` and `slow_down`.  
- Whoami single GET; timeout from global config.  

---

## 17. Testing

See per-command subsections. Shared: boundary no DB; golden JSON whoami; keychain mock interface.

---

## 18. Future Expansion

- Enterprise SSO device flavor  
- `jobs login --web` magic-link only  
- Automatic refresh in long `jobs dev` sessions  
- Biometric unlock for keychain on macOS  

---

## 19. Implementation Order

1. CredentialsStore  
2. `whoami` (env key)  
3. `login --api-key`  
4. Device flow + browser open  
5. `logout` + revoke  
6. Profile matrix tests  

---

## 20. Review Checklist

- [x] Decisions include alternatives and explicit selection rationale  
- [x] Mermaid diagrams present for architecture / flows  
- [x] Interfaces and validation rules specified  
- [x] Error handling and observability covered  
- [x] Security and multi-tenancy considered  
- [x] Scalability and failure modes documented  
- [x] Extensibility / replaceability called out  
- [x] No implementation code unless Phase 12 explicitly requested  
- [x] Cross-links to dependent docs are valid  
- [x] Device API demand signal documented  
- [x] Per-command Syntax/Flags/Examples/Errors/Exits/UX/Security/Testing present  
- [x] CI env-only path documented  

---

## 21. Device flow protocol details

### 21.1 Polling state machine

```mermaid
stateDiagram-v2
  [*] --> Started: POST /device/code
  Started --> Pending: show user_code
  Pending --> Pending: authorization_pending
  Pending --> SlowDown: slow_down
  SlowDown --> Pending: increased interval
  Pending --> Approved: tokens
  Pending --> Denied: access_denied
  Pending --> Expired: expired_token
  Approved --> [*]
  Denied --> [*]
  Expired --> [*]
```

| Token response | CLI action |
|----------------|------------|
| `authorization_pending` | Sleep `interval`; continue |
| `slow_down` | Increase interval by ≥5s; continue |
| `access_denied` | Exit 3 |
| `expired_token` | Exit 3; tip retry login |
| success | Store; exit 0 |
| unknown error | Map via exit taxonomy |

### 21.2 Whoami JSON schema (normative fields)

```json
{
  "userId": "usr_…",
  "email": "dev@example.com",
  "name": "Dev",
  "orgId": "org_…",
  "orgName": "Acme",
  "projectId": "proj_…",
  "authMethod": "api_key",
  "apiKeyHint": "jk_***ab12",
  "baseUrl": "https://api.jobinn.dev",
  "profile": "default"
}
```

Missing optional fields are omitted or `null` consistently in `--json` (pick omit for undefined; document in OpenAPI-aligned fixture).

### 21.3 Relationship to P7-06

| Concern | SDK (P7-06) | CLI (this doc) |
|---------|-------------|----------------|
| Primary cred | `JOBINN_API_KEY` / config | Device session **or** API key |
| Device OAuth | Out of SDK MVP | **In CLI MVP** |
| Browser keys | Unsupported | N/A |
| Redaction | Required | Required |

CLI after device login may mint or retrieve an API key for project use via dashboard/`jobs keys` (later doc); MVP whoami works with session bearer if Auth API accepts it on `/v1/me`.

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| P2-11 CLI-FR-01 / ADR-CLI-003 | Login/logout; keychain |
| P7-06 | Env key; redaction |
| P4 auth/api | Session + extension device routes |
| P4 api-keys | Key kinds `jk_` / `jw_` |
| P8-02 | Exits 3/7/8 |
| Product matrix | Device flow Must |

---

## 23. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P8-LOGIN | Device code default; API key secondary |
| ADR-P8-CIAUTH | Env key sufficient; no mandatory login in CI |
| ADR-P8-LOGOUT | Local delete always; revoke best-effort |

**End of JOBINN-P8-03**
