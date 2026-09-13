# P9-02 — Docker & OCI Image Contracts

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P9-02` |
| **Phase** | 9 — DevOps |
| **Status** | **Complete / Authorized** — 2026-09-09 |
| **Owner** | Platform Engineer / AppSec |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P9-00`](./00-index.md), [`JOBORC-P9-01`](./01-environments.md), [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBORC-P1-10`](../01-engineering/10-security-standards.md), [`JOBORC-P2-12`](../02-architecture/12-storage-architecture.md) |
| **Blocks** | [`03-kubernetes.md`](./03-kubernetes.md) imagePullPolicy/digests; [`04-cicd.md`](./04-cicd.md) build/scan jobs; Phase 12 Dockerfiles |
| **Rule** | **Documentation only.** Dockerfile snippets are **NORMATIVE SPEC** — do not commit real Dockerfiles as Phase 9 deliverables. **No secrets in layers or docs.** |

---

## 1. Purpose

This document defines JobOrc’s **OCI image contracts**: multi-stage builds, non-root runtime, SBOM generation, vulnerability scanning gates, layer hygiene (no secrets), and tagging/promotion rules for the five stateless deployables — `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.

Images are the atomic promote unit between staging and prod ([`01-environments.md`](./01-environments.md) digest promotion). [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md) requires secrets never in images/git and prefers separate entrypoint targets from the monorepo. [`JOBORC-P1-10`](../01-engineering/10-security-standards.md) requires supply-chain hygiene (lockfiles, scanning, pinned Actions).

Without this contract, Phase 12 ships root containers with `.env` baked in, mutable `:latest` in prod, or diverging rebuilds that void staging soak evidence.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| IMG-G1 | Multi-stage builds; minimal runtime attack surface | Distroless/chainguard-style or slim runtime stages |
| IMG-G2 | Non-root UID; read-only root FS compatible | K8s securityContext aligns |
| IMG-G3 | SBOM attached to every release image | Provenance artifact in registry/CI |
| IMG-G4 | Zero secrets in layers | Scan + review checklist catch violations |
| IMG-G5 | Immutable tagging by git SHA + digest promote | Prod never tracks `:latest` |
| IMG-G6 | One image per deployable (or justified shared base) | Clear `service.name` in OTel |

### 2.1 Non-goals

- Choosing final base image vendor SKU forever (must remain swappable).  
- Windows containers.  
- Customer-buildable “bring your own worker image” product (Growth — extension point only).  
- Implementing Dockerfiles in-repo now.

---

## 3. Scope

### 3.1 In scope

- Multi-stage Dockerfile patterns per deployable  
- User/permissions, filesystem, ports  
- Build args vs runtime config  
- SBOM + signing posture  
- Tagging taxonomy and promotion  
- Cache strategy (CI)  
- Dashboard static asset considerations  
- Local Compose image usage  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| K8s securityContext field list | [`03-kubernetes.md`](./03-kubernetes.md) |
| Registry IAM / IRSA pull | 03 / terraform later |
| Runtime secret injection | 01 / 03 External Secrets |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| IMG-R01 | Multi-stage: deps → build → runtime | P0 | P2-14 / P1-10 |
| IMG-R02 | Runtime user non-root (UID ≥ 10000 recommended) | P0 | P1-10 |
| IMG-R03 | No secret files, `.env`, private keys, or `DATABASE_URL` values in any layer | P0 | P1-10, P2-14 DT-R04 |
| IMG-R04 | SBOM (SPDX or CycloneDX) produced for each image | P0 | P1-10 supply chain |
| IMG-R05 | CI fails on critical CVEs beyond exception policy | P0 | P1-10 |
| IMG-R06 | Tags include `gitsha` and immutable digest | P0 | ENV promote |
| IMG-R07 | Separate images (or entrypoints) for five services | P0 | P2-14 |
| IMG-R08 | `HEALTHCHECK` optional in image; K8s probes are SoT | P1 | P2-14 health |
| IMG-R09 | Labels: `org.opencontainers.image.revision`, source, title | P0 | Traceability |
| IMG-R10 | Build uses lockfiles; no floating `latest` base without digest pin | P0 | P1-10 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| IMG-NFR-01 | Runtime image size | Prefer < 250MB compressed app services where feasible |
| IMG-NFR-02 | Cold pull on new node | Compatible with HPA surge (06) |
| IMG-NFR-03 | Reproducible builds | Same commit → same digest within hermetic limits |
| IMG-NFR-04 | Build time CI | Parallel matrix; cache mounts |

### 4.3 Decision ADR-P9-IMG-01 — One image per deployable vs uber-image

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Single uber-image, different CMD | One build | Fat attack surface; wrong binary risk | Reject |
| B. **Five images from shared base stage** | Clear blast radius; OTel `service.name` | More registry storage | **Select** |
| C. Shared runtime image + volume-mounted binaries | DRY | Unusual ops; K8s complexity | Reject |

### 4.4 Decision ADR-P9-IMG-02 — Base image family

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Full `node:XX` / distro fat | Familiar | CVE noise; size | Reject runtime |
| B. **Debian/Alpine slim build + distroless/static runtime** | Small; fewer shells | Debug harder | **Select** |
| C. Chainguard / Alpine only everywhere | Secure defaults | Vendor/process lock | Allowed equivalent |
| D. Nix hermetic | Reproducible | Team ramp | Defer |

**Tradeoff:** Debugging uses ephemeral debug containers / `kubectl debug`, not shells in prod images.

### 4.5 Decision ADR-P9-IMG-03 — Signing

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. No signing MVP | Fast | Supply-chain weak | Reject for prod |
| B. **Cosign keyless (OIDC) or KMS-backed signatures** | Verifiable; Admission optional | Admission setup cost | **Select intent for prod** |
| C. Notary v1 only | Legacy | Ecosystem | Reject |

MVP staging may land before admission webhook; **signing still produced** in CI so prod can enforce later.

---

## 5. Architecture

```mermaid
flowchart LR
  subgraph Build["CI build"]
    SRC[Monorepo src]
    ST1[stage: deps]
    ST2[stage: build]
    ST3[stage: runtime non-root]
    SBOM[SBOM + cosign]
    SRC --> ST1 --> ST2 --> ST3 --> SBOM
  end

  subgraph Registry["OCI registry"]
    TAG[tags: sha / branch / semver]
    DIG[immutable digest]
  end

  subgraph Run["EKS"]
    POD[Pod securityContext]
  end

  ST3 --> TAG
  SBOM --> TAG
  TAG --> DIG
  DIG --> POD
```

### 5.1 Deployable matrix

| Image | Entrypoint role | Listens | Needs |
|-------|-----------------|---------|-------|
| `joborc/api` | HTTP API | 8080 | PG, Redis, S3 |
| `joborc/worker` | Claim/execute loop | metrics/health only | PG, Redis, S3 |
| `joborc/scheduler` | Schedule ticks + leader | health | PG |
| `joborc/outbox-relay` | Outbox drain | health | PG (+ bus) |
| `joborc/dashboard` | UI / BFF | 3000 | api URL |

All **stateless**; no job SoR in container FS ([`JOBORC-P2-12`](../02-architecture/12-storage-architecture.md)).

### 5.2 Config injection rule

| Data | Build-time? | Runtime? |
|------|-------------|----------|
| App compiled code | Yes | — |
| Dependency versions | Yes (lockfile) | — |
| Feature flag defaults | Maybe compile-time defaults | Override via env |
| `DATABASE_URL`, API keys, webhook secrets | **Never** | Secrets Manager / env from External Secrets |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Never required in image | ConfigMap |
| Public `NEXT_PUBLIC_*` non-secret | Build-time OK if non-sensitive | Prefer runtime where possible |

---

## 6. Folder Structure

```text
apps/
  api/Dockerfile              # Phase 12
  worker/Dockerfile
  scheduler/Dockerfile
  outbox-relay/Dockerfile
  dashboard/Dockerfile
packages/                     # built as deps in stages
infra/docker/
  Dockerfile.base             # optional shared build tooling
docs/08-devops/02-docker.md   # this contract
```

`.dockerignore` (normative intent): exclude `.git`, `**/.env*`, `**/secrets/**`, `**/*.pem`, local Compose volumes, `node_modules` (reinstall in stage), docs-only trees if not needed for build.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Base[Base toolchain stage]
  Deps[Dependency fetch stage]
  Build[Compile / bundle stage]
  Runtime[Minimal runtime stage]
  Base --> Deps --> Build --> Runtime
  Runtime --> User[USER nonroot]
  Runtime --> Labels[OCI labels]
  Runtime --> Entry[ENTRYPOINT service]
```

| Component | Responsibility |
|-----------|----------------|
| deps stage | Install from lockfile only |
| build stage | Compile TypeScript/Go/etc.; run tests optionally in CI not necessarily in image |
| runtime stage | Copy artifacts + CA certs; no compilers |
| labels | revision, source URL, created date |
| sbom attach | `cosign attach sbom` or registry referrers API |

---

## 8. Data Flow

```text
git commit SHA
  → docker buildx bake / matrix
  → tag registry/joborc-api:sha-<SHA>
  → generate SBOM + sign
  → trivy/grype scan (fail policy)
  → push
  → staging pull by digest
  → soak
  → prod pull same digest
```

No rebuild between staging and prod.

---

## 9. Sequence Diagrams

### 9.1 Multi-stage build

```mermaid
sequenceDiagram
  participant CI as GitHub Actions
  participant BX as buildx
  participant Reg as Registry
  participant Scan as Scanner

  CI->>BX: build --target runtime
  BX->>BX: deps + build + copy to runtime
  BX->>Reg: push sha tag
  CI->>CI: syft/trivy sbom
  CI->>Scan: vuln scan
  Scan-->>CI: pass/fail
  CI->>Reg: attach sbom + signature
```

### 9.2 Forbidden secret bake detection

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant CI as CI
  participant Policy as Layer policy

  Dev->>CI: PR with Dockerfile COPY .env
  CI->>Policy: scan history + secret regex
  Policy-->>CI: fail
  CI-->>Dev: block merge
```

---

## 10. Mermaid — tagging model

```mermaid
flowchart TB
  SHA[":sha-abc1234"]
  BR[":pr-42"]
  STG[":staging"] 
  DIG["@sha256:…"]
  SHA --> DIG
  BR --> SHA
  STG -.->|mutable pointer optional non-prod| SHA
  PROD["prod deploy"] --> DIG
```

**Rules:**

| Tag | Mutable? | Use |
|-----|----------|-----|
| `sha-<full\|short>` | No (content-addressed intent) | Primary |
| `pr-<n>` | Yes (moves with PR builds) | Preview only |
| `staging` | Yes optional | Human convenience — **not** prod SoT |
| `vX.Y.Z` | No after release | When product versions cut |
| `latest` | Yes | **Forbidden in staging/prod manifests** |

---

## 11. Database (ops aspects)

Images do **not** embed schema. Migrations ship as:

| Pattern | Decision |
|---------|----------|
| A. migrate binary in `api` image | Convenient; wider image | Allowed |
| B. **dedicated `joborc/migrate` image or Job using api image with migrate entrypoint** | Clear Job | **Select** either dedicated or `api` image `command: ["migrate"]` |
| C. schema in Redis | Violates SoR | Reject |

Migration container still non-root; still no secrets in layers; DB URL at runtime only.

Retention GC (P3-10) is an app/worker concern — not a special image with prod dumps baked in.

---

## 12. Interfaces

### 12.1 Required OCI labels

```text
org.opencontainers.image.title=joborc-api
org.opencontainers.image.source=https://github.com/<org>/joborc
org.opencontainers.image.revision=<gitsha>
org.opencontainers.image.version=<semver or sha>
joborc.service=api
joborc.environment.build=ci
```

### 12.2 Ports

| Service | Container port |
|---------|----------------|
| api | 8080 |
| dashboard | 3000 |
| worker / scheduler / outbox-relay | 8080 health-only (or 9090) |

### 12.3 Runtime env interface (names only)

Document names, never values: `DATABASE_URL`, `REDIS_URL`, `S3_BUCKET`, `OTEL_EXPORTER_OTLP_ENDPOINT`, `JOBORC_SERVICE_NAME`.

---

## 13. API Design (ops / health inside image)

Images expose the same health contracts as P2-14:

| Endpoint | Purpose |
|----------|---------|
| `GET /healthz` | Liveness |
| `GET /readyz` | Readiness |

Dockerfile may include:

```dockerfile
# NORMATIVE SPEC (illustrative)
# HEALTHCHECK is optional; Kubernetes probes are authoritative
HEALTHCHECK CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
```

Prefer **no** `wget` in distroless — then omit Dockerfile HEALTHCHECK; rely on K8s httpGet probes.

---

## 14. Events

| Event | When |
|-------|------|
| `image.built` | CI success |
| `image.scan.failed` | Gate fail → block deploy |
| `image.signed` | Cosign complete |
| `image.promoted` | Digest used in prod apply |

---

## 15. Security

| Control | Practice | Cite |
|---------|----------|------|
| Non-root | `USER 65532` or `10001` | P1-10 |
| No secret layers | CI secret scan + `.dockerignore` | P1-10 |
| SBOM | CycloneDX/SPDX per image | P1-10 |
| Vuln gate | Critical/High policy with time-boxed exceptions | P1-10 |
| Signing | Cosign | This ADR |
| Base digests | Pin `FROM …@sha256:` | P1-10 |
| Supply chain | Hermetic npm/pnpm; verify checksums | P1-10 |
| Dashboard | No customer secrets in `NEXT_PUBLIC_*` | P1-10 |

**NORMATIVE SPEC — multi-stage sketch (api):**

```dockerfile
# documentation only — Phase 12 implements
FROM node:22-bookworm@sha256:REPLACE AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm fetch

FROM deps AS build
COPY . .
RUN pnpm install --offline --frozen-lockfile && pnpm --filter @joborc/api build

FROM gcr.io/distroless/nodejs22-debian12:nonroot@sha256:REPLACE AS runtime
WORKDIR /app
COPY --from=build --chown=nonroot:nonroot /app/apps/api/dist ./dist
COPY --from=build --chown=nonroot:nonroot /app/node_modules ./node_modules
ENV NODE_ENV=production
USER nonroot
EXPOSE 8080
CMD ["dist/main.js"]
```

Never: `COPY .env .`, `ENV DATABASE_PASSWORD=…`, `ARG AWS_SECRET_ACCESS_KEY`.

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| Layer caching | Copy lockfile before full source |
| Buildx cache | GitHub Actions cache / registry cache |
| Parallelism | Matrix five images |
| Dashboard | Standalone output / CDN-friendly assets |
| Worker | Same base as api for shared libs when language matches — still separate image tags |

Image pull latency affects HPA scale-up ([`06-scaling.md`](./06-scaling.md)): prefer small runtimes + node local cache / Soci index optional later.

---

## 17. Testing

| Test | Intent |
|------|--------|
| Build PR | Dockerfile builds |
| Smoke container | `docker run` + `/healthz` without secrets fails readyz appropriately |
| Secret scan | gitleaks on context; trufflehog optional |
| CIS/lint | hadolint on Dockerfiles |
| SBOM presence | CI asserts artifact uploaded |
| Non-root | `docker run` whoami ≠ root |
| K8s integration | staging pull digest |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Admission controller verify cosign | Prod enforce |
| Reproducible build attestation (SLSA L3) | Post-MVP |
| Customer worker images | Signed allowlist |
| GPU images | Out of MVP scope |
| Multi-arch `amd64/arm64` | Preview Apple Silicon + EKS Graviton |

---

## 19. Implementation Order

1. Shared `.dockerignore` + hadolint rules.  
2. `api` multi-stage Dockerfile + non-root.  
3. Mirror pattern to worker/scheduler/outbox-relay.  
4. Dashboard image (possibly different base).  
5. CI matrix build + push sha tags.  
6. SBOM + scan gates.  
7. Cosign signing.  
8. Wire digest promotion to staging/prod.  
9. Optional migrate entrypoint documentation.

---

## 20. Review Checklist

- [x] Multi-stage required; fat single-stage rejected for prod  
- [x] Non-root + no secrets in layers explicit  
- [x] SBOM + vuln scan + signing decisions recorded with alternatives  
- [x] Tagging: sha/digest; `:latest` forbidden in prod  
- [x] Five deployables covered; stateless confirmed  
- [x] Health endpoints contract cited (P2-14)  
- [x] P1-10 supply chain cited  
- [x] Storage SoR not in image FS (P2-12)  
- [x] Normative Dockerfile is SPEC only  
- [x] Promote-by-digest compatible with 01-environments  
- [x] Mermaid diagrams present  
- [x] Review checklist incomplete items tracked  

---

## 21. References

- [`00-index.md`](./00-index.md) · [`01-environments.md`](./01-environments.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)  
- [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md)  
