# P8-06 — Deploy & Dashboard (`jobs deploy` / `jobs dashboard`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P8-06` |
| **Phase** | 8 — CLI |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-cli-architecture.md`](./01-cli-architecture.md), [`02-exit-codes.md`](./02-exit-codes.md), [`04-config-commands.md`](./04-config-commands.md), [`05-init-and-dev.md`](./05-init-and-dev.md), [`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../05-frontend/pages/01-dashboard.md`](../05-frontend/pages/01-dashboard.md), [`JOBORC-P1-09`](../01-engineering/09-api-standards.md) |
| **Blocks** | Growth deploy implementation; CLI meta UX |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document specifies two **meta** CLI commands:

```text
jobs dashboard
jobs deploy
```

`jobs dashboard` opens the correct JobOrc web UI URL for the active profile/project — a small but high-frequency DX win.

`jobs deploy` is the **declarative sync** surface envisioned in P2-11 (schedules/handlers metadata). For **MVP**, deploy is **explicitly deferred** (ADR-P8-DEPLOY) with a stable CLI stub behavior so scripts and docs do not pretend the feature ships. Growth defines the real sync protocol against `/v1`.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| META-G1 | One command to open dashboard | `jobs dashboard` |
| META-G2 | URL resolution from config + project | Correct deep link |
| META-G3 | Freeze MVP deferral of deploy with tradeoffs | ADR-P8-DEPLOY |
| META-G4 | Stub `jobs deploy` returns exit **15** with guidance | Stable for CI |
| META-G5 | Growth sketch sufficient to avoid dead-end API design | §5.2 / Future |
| META-G6 | No DB; browser open OS-mediated only | Thin client |

---

## 3. Scope

### 3.1 In scope

Full `jobs dashboard` command spec; `jobs deploy` MVP stub + Growth architecture sketch; ADR; security; testing.

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Implementing schedule-as-code sync in MVP | Deferred |
| Hosting CDN for dashboard | Phase 9 |
| Embedding Electron dashboard | Rejected |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-META-01 | `jobs dashboard` resolves URL and opens OS browser | P0 |
| FR-META-02 | Support `--print` to only print URL (CI/SSH) | P0 |
| FR-META-03 | Deep-link optional paths (`/jobs`, `/queues`, …) | P1 |
| FR-META-04 | `jobs deploy` MVP: print deferral message; exit **15** | P0 |
| FR-META-05 | Growth deploy must remain thin HTTP client | P0 (when built) |
| FR-META-06 | Never upload source bundles that include secrets | Growth P0 |
| FR-META-07 | `--json` shapes for both commands | P0 |

---

## 5. Architecture

### 5.1 Dashboard open

```mermaid
flowchart LR
  Cmd[jobs dashboard]
  Cmd --> Resolve[Resolve dashboardUrl + project path]
  Resolve --> Print[optional --print]
  Resolve --> Open[OS open HTTPS URL]
```

**Decision ADR-P8-DASH — Open URL vs embed server**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. CLI embeds local dashboard server | Offline | Huge scope; duplicates Phase 6 | Reject |
| B. **Open hosted dashboard URL** | Matches P2-11; thin | Needs browser/network | **Select** |
| C. Print URL only always | SSH friendly | Extra friction locally | Reject sole; offer `--print` |

URL construction:

```text
dashboardUrl = flag --url
  ?? env JOBORC_DASHBOARD_URL
  ?? config dashboardUrl
  ?? default https://dashboard.joborc.dev

path = flag --path ?? "/"
query = projectId ? ?project=projectId : ""

final = dashboardUrl.stripTrailingSlash + path + query
```

Deep links should match Phase 6 routes where possible (e.g. `/jobs`, `/queues`) — cite pages index; CLI must not invent conflicting paths.

### 5.2 Deploy — MVP deferral ADR

**Decision ADR-P8-DEPLOY — Defer `jobs deploy` to Growth**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Ship MVP deploy syncing handlers to cloud | Marketing “deploy” | Unclear artifact model; overlaps `jobs dev`; schedules may be out of MVP | Reject for MVP |
| B. **Defer; stub exit 15** | Honest scope; stable scripting | Users typing `deploy` get soft failure | **Select** |
| C. Alias `deploy` → `dev` | Clever | Lies; breaks mental model | Reject |
| D. Deploy only static OpenAPI docs | Odd | Not user need | Reject |

**Rationale:** P0 MVP prioritizes enqueue + worker + dashboard visibility (product MVP). P2-11 lists `deploy` under Growth (“declarative sync”). Schedules themselves are often Next/Growth in product matrix. Shipping a half-deploy teaches wrong durability/ownership (CLI must not upload arbitrary Node trees as “workers” without a hardened runtime contract).

**Tradeoffs accepted:** Competitors may have `trigger deploy`-style verbs earlier; JobOrc counters with superior `jobs dev` cloud loop and PC-01 SDK. Docs/quickstarts must not lead with `jobs deploy`.

### 5.3 Growth deploy sketch (non-MVP)

When built, deploy remains a **thin client**:

```mermaid
sequenceDiagram
  participant U
  participant CLI as jobs deploy
  participant API as /v1
  U->>CLI: jobs deploy
  CLI->>CLI: read joborc.config + schedules declaration
  CLI->>API: PUT /v1/projects/{id}/declarations (illustrative)
  API-->>CLI: diff summary
  CLI-->>U: table of created/updated/deleted
```

**Growth responsibilities:**

- Sync **metadata** (schedule crontab, handler names, queue routing) — not arbitrary business code hosting unless a future “JobOrc Managed Workers” product exists.  
- Diff dry-run `--dry-run`.  
- Idempotent PUT with If-Match / version.  
- Refuse `.env` upload.  

Illustrative API is **not** normative until a Phase 4 Growth RFC; CLI must not invent the path in MVP code beyond stub messaging that cites this ADR.

---

## 6. Folder Structure

```text
apps/cli/src/commands/
  dashboard.ts
  deploy.ts          # MVP stub → DeferredFeatureError
apps/cli/src/meta/
  resolve-dashboard-url.ts
  open-browser.ts    # shared with login
```

---

## 7. Component Hierarchy

`dashboard` → `resolveDashboardUrl` → `Printer` + `openBrowser`.  
`deploy` → `DeferredFeatureError` → exit 15 (Growth: `DeployPlanner` → SDK HTTP).

---

## 8. Data Flow

### 8.1 Dashboard

```text
resolve URL → if --print: stdout URL → exit 0
            → else open browser → print “Opened …” → exit 0
            → if open fails: print URL + exit 0 with warn (ADR-P8-OPENFAIL)
```

**Decision ADR-P8-OPENFAIL — Browser open failure is non-fatal**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Exit 1/11 | Strict | SSH sessions always fail | Reject |
| B. **Warn + print URL; exit 0** | Usable everywhere | Masks real bugs | **Select**; `--strict` → 11 if open fails |

### 8.2 Deploy MVP

```text
parse argv → print Growth deferral + link to docs → exit 15
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant U
  participant CLI as jobs dashboard
  participant OS as Browser
  U->>CLI: jobs dashboard --path /jobs
  CLI->>CLI: resolve URL + project query
  CLI->>OS: open https://dashboard…/jobs?project=…
  CLI-->>U: Opened …
```

```mermaid
sequenceDiagram
  participant U
  participant CLI as jobs deploy
  U->>CLI: jobs deploy
  CLI-->>U: stderr JSON/text deferred
  Note over CLI: exit 15
```

---

## 10. Mermaid — MVP vs Growth command surface

```mermaid
flowchart TB
  subgraph MVP
    D1[dashboard open URL]
    D2[deploy stub exit 15]
  end
  subgraph Growth
    G1[deploy dry-run diff]
    G2[deploy apply metadata]
  end
  MVP --> Growth
```

---

## 11. Database

**N/A.**

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY

interface DashboardOptions {
  path: string;          // must start with /
  printOnly: boolean;
  strict: boolean;
  urlOverride?: string;
}

interface DeployStubResult {
  ok: false;
  deferred: true;
  feature: "deploy";
  exitCode: 15;
  message: string;
  docsPath: "docs/07-cli/06-deploy-dashboard.md";
}

// Growth (future)
interface DeployPlan {
  creates: string[];
  updates: string[];
  deletes: string[];
}
```

---

## 13. API Design — Commands

### 13.1 `jobs dashboard`

#### Syntax

```text
jobs dashboard [options]
```

#### Flags

| Flag | Default | Description |
|------|---------|-------------|
| `--path <path>` | `/` | Dashboard route path |
| `--print` | false | Print URL only; do not open |
| `--url <url>` | resolved | Override dashboard origin |
| `--strict` | false | Non-zero if browser open fails |
| Global | | `--project`, `--json`, `--profile`, … |

#### Examples

```bash
jobs dashboard
jobs dashboard --path /jobs
jobs dashboard --path /queues --project proj_01ABC
jobs dashboard --print
jobs dashboard --print --json
# SSH / CI
jobs dashboard --print | pbcopy
```

#### Errors

| Condition | Exit |
|-----------|------|
| Invalid `--path` (not starting with `/`) | 2 |
| Invalid override URL | 2 |
| Browser open fail without `--strict` | 0 + warn |
| Browser open fail with `--strict` | 11 |

#### Exit codes

Primarily **0**; usage **2**; strict open fail **11**.

#### UX notes

- Prefer opening `verification`-quality HTTPS URLs only.  
- Table mode: single line `Opened <url>`.  
- JSON: `{ "ok": true, "url": "...", "opened": true|false }`.  
- If projectId missing, open org home without query (warn).  

#### Security (token)

- Do not append API keys to query strings.  
- Dashboard auth is browser session / cookies — CLI does not inject Bearer into browser.  
- Warn if `dashboardUrl` host is http non-localhost.  

#### Testing

- URL join unit tests (slashes).  
- `--print` does not call open.  
- `--strict` mock open failure → 11.  
- JSON schema snapshot.  

---

### 13.2 `jobs deploy` (MVP stub)

#### Syntax

```text
jobs deploy [options]
```

#### Flags (MVP)

| Flag | Description |
|------|-------------|
| `--help` | Explain deferral + Growth intent |
| Any other flag | Still exit 15 after message (except `--help` → 0) |
| `--json` | Structured `DeployStubResult` on stderr |

#### Examples

```bash
jobs deploy
jobs deploy --json
jobs deploy --help
```

#### Errors / message (normative intent)

```text
jobs deploy is not available in MVP (ADR-P8-DEPLOY).
Use `jobs dev` for the local worker loop and the dashboard for ops.
See docs/07-cli/06-deploy-dashboard.md
```

#### Exit codes

| Result | Exit |
|--------|------|
| Help | 0 |
| Invoked deploy | **15** deferred |

#### UX notes

Do not partially sync. Do not silently no-op with exit 0 (that would break detection). Exit **15** is intentional.

#### Security (token)

Stub performs no network I/O.

#### Testing

- `jobs deploy` → 15.  
- `--json` stderr includes `"exitCode":15`.  
- `--help` → 0.  

#### Growth flags (preview only — not MVP)

| Flag | Intent |
|------|--------|
| `--dry-run` | Show plan |
| `--apply` | Apply plan (default when not dry-run) |
| `--config` | Declaration file |
| `--yes` | Skip confirm |

---

## 14. Events

**N/A.**

---

## 15. Security

| Topic | Control |
|-------|---------|
| Dashboard | No secrets in URLs |
| Deploy Growth | Deny uploading `.env`, `credentials`, private keys; size limits; authz project admin |
| Phishing | Print resolved host before open |

---

## 16. Performance

Dashboard: no API required for MVP open (optional future version check). Deploy stub: instantaneous.

---

## 17. Testing

See per-command sections. Cross-test: `mapExitCode(DeferredFeatureError) === 15`.

---

## 18. Future Expansion

- Normative Growth deploy API RFC in Phase 4  
- `jobs deploy` for schedules-as-code  
- Managed worker image deploy (enterprise product — separate ADR)  
- `jobs dashboard --path` completion from OpenAPI/page registry  

---

## 19. Implementation Order

1. `resolveDashboardUrl` + `dashboard` command  
2. `deploy` stub + help text  
3. (Growth) DeployPlanner + dry-run  
4. (Growth) Apply + diff table  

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
- [x] ADR-P8-DEPLOY accepted: MVP stub exit 15  
- [x] Dashboard opens URL without embedding secrets  
- [x] Per-command required sections present  

---

## 21. Dashboard deep links (Phase 6 alignment)

CLI `--path` values should match shipped dashboard routes. Recommended MVP allowlist (warn on unknown; still open):

| `--path` | Screen intent | Phase 6 doc |
|----------|---------------|-------------|
| `/` | Home dashboard | `01-dashboard.md` |
| `/jobs` | Jobs list | `03-jobs.md` |
| `/queues` | Queues | `02-queues.md` |
| `/workers` | Workers | `05-workers.md` |
| `/logs` | Logs | `07-logs.md` |
| `/settings` | Settings | `13-settings.md` |
| `/api-keys` | API keys | `15-api-keys.md` |

**Decision ADR-P8-PATHSTRICT — Unknown paths warn, do not hard-fail**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Hard allowlist exit 2 | Prevents typos | Breaks when dashboard adds routes before CLI update | Reject MVP |
| B. **Warn + open** | Forward compatible | Typo opens 404 page | **Select** |
| C. Call versioned route manifest API | Perfect | Extra network; Growth | Growth |

Query string: always `project=<projectId>` when known. Do not add `org=` unless product URL scheme requires it (document if Phase 6 adds org switcher query).

### 21.1 SSH and headless environments

On servers without a browser, operators should use:

```bash
jobs dashboard --print
# or
jobs dashboard --print --json | jq -r .url
```

Document in help that `--print` is the supported path for remote pair-debugging. Guacamole / Codespaces “Simple Browser” can paste the printed URL.

### 21.2 Localization

MVP CLI messages are English-only. Dashboard UI localization does not require CLI string packs. Deep-link paths remain English route segments.

---

## 22. Why deploy waits (product narrative)

JobOrc’s north star is `await jobs.enqueue(...)`, not “upload my repo.” Local execution authenticity comes from **`jobs dev` claiming cloud jobs** (or mock for tutorials). Declarative deploy becomes valuable when:

1. Schedules-as-code need environment promotion, and/or  
2. Managed workers run customer images in JobOrc’s data plane.

Until those product surfaces exist with OpenAPI contracts, a CLI `deploy` verb would either (a) upload opaque code with unclear trust boundaries, or (b) no-op while claiming success. Exit **15** is the honest third option.

**Competitor comparison (informational, not requirements):**

| Competitor pattern | JobOrc MVP answer |
|--------------------|-------------------|
| `trigger deploy` / similar | `jobs dev` + dashboard |
| Infra-as-code worker fleets | Phase 9/11 later |
| Git push webhooks | Growth RFC |

---

## 23. Growth deploy acceptance criteria (preview)

When ADR-P8-DEPLOY is amended to “ship Growth deploy,” exit 15 stub is removed and the following must be true:

- [x] Phase 4 normative declaration API merged  
- [x] Dry-run diff without mutation  
- [x] Apply is idempotent  
- [x] Secrets scanners block `.env` / key material  
- [x] RBAC: project admin required  
- [x] Exit codes reuse taxonomy (conflict 5, auth 3, …)  
- [x] Docs updated; semver minor for `@joborc/cli`  

---

## 24. Traceability

| Source | Citation |
|--------|----------|
| P2-11 | `dashboard` open URL; `deploy` Growth |
| P0 MVP | Deploy not trust-critical for beta TTFV |
| Phase 6 pages | Path alignment |
| P8-02 | Exit 15 |
| P8-05 | `dev` as deploy substitute for local loop |

---

## 25. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P8-DEPLOY | MVP defers deploy; stub exit 15 |
| ADR-P8-DASH | Open hosted dashboard URL |
| ADR-P8-OPENFAIL | Open failure warns; exit 0 unless `--strict` |
| ADR-P8-PATHSTRICT | Unknown dashboard paths warn; still open |

**End of JOBORC-P8-06**
