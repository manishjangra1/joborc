# Secrets & Certificates — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-08` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | DevOps Architect / Security Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md) (`JOBINN-P2-14` — AWS Secrets Manager, IRSA, External Secrets), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) (`JOBINN-P1-10`), [`../04-backend/secrets/README.md`](../04-backend/secrets/README.md), [`../04-backend/api-keys/README.md`](../04-backend/api-keys/README.md), [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md) |
| **Blocks** | Prod cluster secret wiring; Phase 12 infra prompts |
| **Related** | [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md), [`12-security-ops-compliance.md`](./12-security-ops-compliance.md), [`09-backup.md`](./09-backup.md) |
| **Quality bar** | Stripe secret hygiene · AWS IRSA least privilege · cert-manager/TLS discipline · never in git/images |

---

## 1. Purpose

This document specifies **how Jobinn stores, injects, rotates, and audits platform secrets and TLS certificates** in the MVP topology (local Compose, preview namespaces, staging/prod EKS).

It operationalizes P2-14 requirements:

- **DT-R04 / DT-G5:** Secrets from cloud secret manager / External Secrets — **not** env files in git.
- Prefer **IRSA** (IAM Roles for Service Accounts) over static AWS access keys on pods.
- Edge TLS + in-cluster policy toward data stores.

It also aligns with P1-10: secrets never in code/logs; API key pepper in Secrets Manager/KMS; break-glass audited.

**Documentation only** — patterns, naming, rotation cadences, Mermaid. **No real secrets, ARNs with account IDs, private keys, or Terraform state dumps.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SC-G1 | Single source of truth for platform secrets | AWS Secrets Manager (prod/staging); local vault file gitignored |
| SC-G2 | Workloads assume IAM via IRSA | Zero long-lived AWS keys in pods for S3/SM |
| SC-G3 | Certificates automated | cert-manager or ACM at edge; renew before expiry |
| SC-G4 | Rotation without downtime | Dual-version secrets where needed |
| SC-G5 | Never in git or images | CI secret scan blocks; image layers scrubbed |
| SC-G6 | Customer secrets ≠ platform secrets | Clear trust boundary (P4 secrets service) |

### 2.1 Non-goals

- Implementing customer BYOK in MVP (Enterprise — P2-15 / Phase 11).
- Committing ExternalSecrets YAML with live remote refs that embed prod identifiers.
- Making Redis/AOF a secret store.
- Equating product API keys (hashed in Postgres) with platform `DATABASE_URL`.

---

## 3. Scope

### 3.1 In scope

| Domain | Coverage |
|--------|----------|
| Platform secrets | DB, Redis, OAuth, Stripe webhook, peppers, SMTP, signing keys |
| Injection | External Secrets Operator / CSI → env or tmpfs file |
| Identity to AWS | IRSA per deployable SA |
| TLS | Edge (ACM/Cloudflare), optional in-cluster cert-manager |
| Rotation | Cadence, dual-read, rollback |
| Local/preview | Dev substitutes without prod coupling |
| Anti-patterns | Git, Docker build args, README examples with real values |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Customer job payload “secrets” education | SDK/docs; P1 warnings |
| API key hashing algorithm detail | P1-10 / P4 api-keys |
| Backup encryption keys escrow legal | [`09-backup.md`](./09-backup.md) + legal |

### 3.3 Acceptance criteria

- [ ] Secrets Manager + IRSA cited as normative for staging/prod.
- [ ] Certificate issuance/renewal ownership clear.
- [ ] Rotation runbook for DB password and pepper.
- [ ] Explicit ban: secrets in git, images, CI logs, OTel attributes.
- [ ] Review checklist unchecked items for phase gate.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SC-R01 | Prod/staging platform secrets live in AWS Secrets Manager | P0 | P2-14 |
| SC-R02 | Pods gain AWS API access via IRSA, not static keys | P0 | P2-14 §11.2 |
| SC-R03 | K8s Secrets materialize via External Secrets or Secrets Store CSI | P0 | P2-14 §14 |
| SC-R04 | TLS for public `api` + `dashboard` endpoints | P0 | P1-10 deny cleartext |
| SC-R05 | Certificate renewal ≥ 14 days before expiry with alert at 21 days | P0 | Ops |
| SC-R06 | Secret rotation procedure documented per class | P0 | P1-10 rotation |
| SC-R07 | CI secret scanning on PRs | P0 | P1-10 supply chain |
| SC-R08 | Separate SM paths/accounts for staging vs prod | P0 | P2-14 blast radius |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| SC-NFR-01 | Secret fetch at pod start | Must not break `/readyz` forever; fail closed | P2-14 probes |
| SC-NFR-02 | Rotation of DB creds | ≤ 15 min dual-password window | Continuity |
| SC-NFR-03 | Pepper rotation | Multi-version verify window | P4 api-keys |
| SC-NFR-04 | Audit of SM access | CloudTrail enabled | SOC2 hooks — doc 12 |

### 4.3 Decision — Secret store (ADR-SC-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Sealed Secrets in git | GitOps friendly | Ciphertext still in repo; key mgmt | **Reject as primary** |
| B. **AWS Secrets Manager + ESO/CSI** | Matches P2-14; rotation API; IAM | AWS coupling | **Select staging/prod** |
| C. HashiCorp Vault primary | Rich policies | Extra ops plane MVP | **Defer**; keep portability via ESO providers |
| D. K8s Secrets created manually | Fast | Drift; no rotation; copy/paste | **Reject** for prod |

### 4.4 Decision — AWS auth to data plane (ADR-SC-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Static `AWS_ACCESS_KEY_ID` in SM injected to all pods | Simple | Key sprawl; rotation pain | **Reject** |
| B. **IRSA per ServiceAccount** | Short-lived STS; least privilege | EKS OIDC setup | **Select** |
| C. Node instance role broad | Easy | Lateral movement | **Reject** for app S3/SM |

S3 and Secrets Manager access: IRSA. RDS auth: prefer IAM DB auth **or** SM-rotated password — document choice in implement prompts; MVP may use SM password with IRSA only for AWS APIs.

### 4.5 Decision — Edge certificates (ADR-SC-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **ACM on ALB/NLB** + DNS validate | Managed renew | AWS-only edge | **Select default prod** |
| B. cert-manager + Let’s Encrypt on Ingress | Portable | Rate limits; DNS challenge ops | **Select** for non-ACM paths / in-cluster mTLS later |
| C. Manual cert upload | Control | Expiry incidents | **Reject** except break-glass |

---

## 5. Architecture

### 5.1 Secret flow (prod)

```mermaid
flowchart LR
  SM[AWS Secrets Manager]
  ESO[External Secrets Operator]
  KS[K8s Secret]
  Pod[Deployable pod]
  IRSA[IRSA STS creds]
  S3[S3 API]
  SM --> ESO --> KS --> Pod
  Pod --> IRSA --> S3
  Pod -.->|optional GetSecretValue| SM
```

Prefer **sync to K8s Secret** for `DATABASE_URL` / `REDIS_URL` (env consumption). Prefer **IRSA direct** for S3 object IO without embedding long-lived cloud keys.

### 5.2 Trust boundaries

```text
Developers / CI
  → cannot read prod SM (except break-glass role)
External Secrets SA
  → IRSA: secretsmanager:GetSecretValue on allowlisted ARNs only
App SA (api)
  → IRSA: s3:GetObject/PutObject on payload bucket prefix
  → env: DB/Redis from mounted secret
App SA (worker)
  → same pattern; no Stripe webhook secret unless needed
Dashboard SA
  → no DB admin; session/JWT secrets only as required
```

### 5.3 Certificate topology

```mermaid
flowchart TB
  Client[Clients / SDK / Browser]
  Edge[ALB + ACM cert]
  Ing[Ingress]
  API[api pods]
  DASH[dashboard pods]
  PG[(RDS TLS)]
  RD[(Redis TLS)]

  Client -->|HTTPS| Edge --> Ing --> API & DASH
  API -->|TLS verify| PG
  API -->|TLS| RD
```

In-cluster service-to-service mTLS is **optional post-MVP** (mesh). MVP: private network + TLS to managed stores.

---

## 6. Folder Structure

```text
infra/
  terraform/                 # patterns only in docs — implement Phase 12
    modules/irsa/
    modules/secrets/
  k8s/
    base/
      external-secrets/      # ClusterSecretStore refs by name, not raw ARNs in git if possible
      certificates/          # Certificate CR templates
    overlays/
      staging/
      prod/
  docs-runbooks/
    rotate-db-password.md
    rotate-pepper.md
    rotate-stripe-webhook.md
apps/*/
  # NO .env with secrets committed
.env.example                 # placeholders only: DATABASE_URL=postgres://user:REDACTED@host/db
```

**Never commit:** `.env`, `*.pem`, `credentials.json`, `kubeconfig` with client keys, SM JSON exports.

---

## 7. Component Hierarchy

| Component | Responsibility |
|-----------|----------------|
| **Secrets Manager** | Authoritative secret versions |
| **KMS** | Encrypt SM; pepper wrapping |
| **External Secrets Operator / CSI** | Sync into namespace |
| **ServiceAccount + IRSA** | Cloud API identity |
| **cert-manager / ACM** | Issue & renew TLS |
| **Ingress / ALB** | Present edge cert |
| **App composition root** | Read env/files; never hardcode |
| **Break-glass role** | Audited human access |
| **CI secret scan** | Block accidental commits |

---

## 8. Data Flow

### 8.1 Pod start

```text
Pod schedule
  → projected SA token
  → AWS STS AssumeRoleWithWebIdentity (IRSA)
  → K8s Secret already synced by ESO (watch)
  → entrypoint reads DATABASE_URL from env
  → connect Postgres with TLS
  → /readyz passes when deps up
```

### 8.2 Rotation (password dual-version)

```text
Create new SM version (AWSPENDING)
  → attach new DB user/password or modify dual-auth
  → ESO refresh / pod rollout rolling
  → verify /readyz + synthetic
  → promote AWSCURRENT
  → retire old version after soak
```

---

## 9. Sequence Diagrams

### 9.1 IRSA S3 put (large payload)

```mermaid
sequenceDiagram
  participant API as api pod
  participant STS as AWS STS
  participant S3 as S3
  participant PG as Postgres

  API->>STS: AssumeRoleWithWebIdentity
  STS-->>API: temporary creds
  API->>S3: PutObject (payload)
  S3-->>API: OK
  API->>PG: commit job + payload_ref
  Note over API,PG: ACK only after durable commit (NFR-02)
```

### 9.2 External secret sync

```mermaid
sequenceDiagram
  participant ESO as External Secrets
  participant SM as Secrets Manager
  participant KS as K8s Secret
  participant Pod as api pod

  ESO->>SM: GetSecretValue (IRSA)
  SM-->>ESO: plaintext JSON
  ESO->>KS: upsert keys
  Pod->>KS: mount/env
  Note over Pod: plaintext never logged
```

### 9.3 Certificate renew

```mermaid
sequenceDiagram
  participant CM as ACM or cert-manager
  participant DNS as DNS challenge
  participant LB as Load balancer

  CM->>DNS: validate domain
  DNS-->>CM: OK
  CM->>LB: attach/replace cert
  Note over LB: overlap old+new during swap
```

---

## 10. Mermaid Diagrams

### 10.1 Secret classes

```mermaid
flowchart TB
  subgraph Platform["Platform secrets — SM"]
    DB[DATABASE_URL]
    Redis[REDIS_URL]
    Pepper[API_KEY_PEPPER]
    Stripe[STRIPE_WEBHOOK_SECRET]
    OAuth[OAUTH_CLIENT_SECRET]
  end

  subgraph Cloud["Cloud identity — IRSA"]
    S3r[s3 payload bucket]
    SMr[optional SM read]
  end

  subgraph Customer["Customer credentials"]
    APIk[API keys hashed in PG]
    WhSec[Customer webhook secrets — P4]
  end

  Platform --> Pods[Deployables]
  Cloud --> Pods
  Customer --> Product[Product data plane]
```

### 10.2 Expiry alert state

```mermaid
stateDiagram-v2
  [*] --> Valid
  Valid --> Warn21: days_to_expiry <= 21
  Warn21 --> Critical14: days_to_expiry <= 14
  Critical14 --> Expired: days_to_expiry < 0
  Warn21 --> Valid: renewed
  Critical14 --> Valid: renewed
  Expired --> Incident: page Sev-1
```

---

## 11. Database

| Concern | Secret posture |
|---------|----------------|
| `DATABASE_URL` | SM; never in app ConfigMap plaintext committed |
| RDS CA bundle | Public CA; ship in image or trust store — not a “secret” but pin policy |
| Logical replication slots user | Separate SM secret if used for DR |
| Pepper for API keys | SM + KMS; rotation multi-version (P4) |
| Backup credentials | Restricted IRSA for backup tooling — see backup doc |

PITR recovers data; it does **not** replace secret rotation after suspected leak.

---

## 12. Interfaces

### 12.1 Naming convention (patterns — examples are fake)

```text
jobinn/{env}/platform/database
jobinn/{env}/platform/redis
jobinn/{env}/platform/api-key-pepper
jobinn/{env}/platform/stripe-webhook
jobinn/{env}/platform/otel-basic-auth   # if any
```

`{env}` ∈ `staging` | `prod`. Preview may use ephemeral SM suffix or sealed preview vault **not** prod.

### 12.2 Expected JSON shape (illustrative)

```json
{
  "username": "jobinn_app",
  "password": "<rotated>",
  "host": "jobinn-staging.example.rds.amazonaws.com",
  "port": "5432",
  "dbname": "jobinn",
  "sslmode": "require"
}
```

Apps compose DSN in code/config loader — avoid stringly secrets in multiple formats.

### 12.3 IRSA policy sketch (permissions, not account IDs)

| SA | Allow |
|----|-------|
| `api` | `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject` on `payload-bucket/org/*`; optional `secretsmanager:GetSecretValue` if not using ESO-only |
| `worker` | Same S3 prefix as needed for payload fetch |
| `scheduler` | No S3 write unless required |
| `outbox-relay` | Minimal; no broad S3 |
| `dashboard` | No payload bucket |
| `external-secrets` | `GetSecretValue` + `DescribeSecret` on `jobinn/{env}/platform/*` |

Deny `*` on IAM Keys creation from app roles.

---

## 13. API Design

No customer API for platform secrets. Internal:

| Interface | Rule |
|-----------|------|
| Break-glass CLI | MFA; ticket ID required; CloudTrail |
| Preview secret bootstrap | Ephemeral; destroyed with namespace |
| Health | `/readyz` must not echo secret material on failure |

---

## 14. Events

| Event | Purpose |
|-------|---------|
| `secret.rotated` | Audit + ops |
| `secret.access_denied` | Detect misconfig / attack |
| `certificate.renewed` | Ops confidence |
| `certificate.expiring` | Alert 21d/14d |
| `irsa.assume_failed` | Pod start incidents |

Align security audit minimums with P1-10 / P3-08 (key revoke already product-side).

---

## 15. Security

| Control | Normative |
|---------|-----------|
| Never in git | Pre-commit + CI scanners (gitleaks/trufflehog class) |
| Never in images | Multi-stage builds; no `COPY .env`; no build-arg secrets |
| Never in logs | P1 logging redaction; OTel attribute allowlist |
| Never in job payloads by platform | P1-10 / P4 |
| Least privilege IRSA | Per-SA policies |
| Encryption | SM with KMS CMK per env |
| Prod/staging isolation | Separate AWS accounts preferred (P2-14) |
| Human access | Break-glass only; time-bound |

**Decision — Sync plaintext into K8s etcd? (ADR-SC-004)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. ESO sync to K8s Secret | App-simple env | etcd holds secret | **Select MVP** with encryption at rest for K8s |
| B. CSI mount tmpfs only | Less etcd persistence | More app complexity | **Prefer later** for highest-value secrets (pepper) |
| C. App fetch SM every request | No K8s Secret | Latency/availability coupling | **Reject** on enqueue path |

Pepper: prefer file mount + tight RBAC on Secret object.

---

## 16. Performance

| Path | Guidance |
|------|----------|
| Enqueue | Secrets resolved at process start — **not** per-request SM calls |
| IRSA refresh | SDK default chain; watch pod clock skew |
| ESO reconcile | Interval minutes; forced refresh on rotation |
| TLS handshake | Session resume; do not disable verify to “fix p99” |

NFR-01 latency budget must not be spent on secret round-trips per ACK.

---

## 17. Testing

| Test | Intent |
|------|--------|
| Staging rotation drill | Quarterly DB password rotate |
| IRSA denial test | Remove S3 permission → put fails closed (no ACK without blob when required) |
| CI scanner | Commit fake AWS key pattern → pipeline fails |
| Cert expiry synthetic | Alert pipeline dry-run |
| Image scan | Fail if private key file found in layer |

Local: `.env.example` only; developers use Compose secrets file gitignored.

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Customer BYOK / CMK per tenant | Enterprise |
| Vault / dual-cloud SM | ESO provider swap |
| mTLS mesh | cert-manager identity certs |
| Automated pepper rotation | With dual HMAC verify |
| SPIFFE | Post-MVP identity |

---

## 19. Implementation Order

1. AWS accounts + KMS CMKs per env.
2. Secrets Manager paths + placeholder values (not in git).
3. EKS OIDC + IRSA roles for each SA.
4. ESO ClusterSecretStore + ExternalSecret templates.
5. ACM DNS validation for api/dashboard hosts.
6. RDS/Redis TLS enforce.
7. CI secret scan + image scan gates.
8. Rotation runbooks rehearsed in staging.
9. Break-glass procedure + CloudTrail dashboards (doc 12).

---

## 20. Review Checklist

- [ ] P2-14 Secrets Manager + IRSA cited and selected
- [ ] P1-10 never-in-git/logs requirements mapped to controls
- [ ] Edge TLS decision (ACM default) recorded with tradeoffs
- [ ] cert-manager role explained for portable/in-cluster cases
- [ ] Rotation dual-version flow documented
- [ ] IRSA permission matrix per deployable
- [ ] Explicit bans: git, images, build-args, OTel leakage
- [ ] Customer vs platform secret boundary clear
- [ ] Mermaid secret + cert topologies present
- [ ] No real secrets, account IDs, or private keys in doc
- [ ] Testing includes rotation drill + CI scanner
- [ ] Cross-links to backup/DR for key escrow
- [ ] Implementation order does not dump IaC repo
- [ ] Decisions include alternatives and rationale

---

## 21. Rotation runbooks (summary)

### 21.1 Database password

1. Open incident-lite ticket; notify on-call.
2. Create new SM version; create/alter DB role password.
3. Refresh ESO; rolling restart api → workers → scheduler → outbox (order: writers that must stay consistent).
4. Synthetic enqueue; check connection error metrics.
5. Mark new version current; retire old after 24h.
6. Audit log `secret.rotated`.

### 21.2 API key pepper

1. Generate pepper v2 in SM.
2. Deploy code that verifies v1 **or** v2 (already dual-capable per P4 design).
3. Rehash-on-login optional — API keys: verify old pepper until all keys rotated/reissued policy.
4. After grace, disable v1.
5. Treat as security-sensitive change window.

### 21.3 Stripe webhook secret

1. Create new endpoint secret in Stripe dashboard (human).
2. Put new value in SM as pending; app accepts both signatures briefly.
3. Switch Stripe to new secret; remove old after soak.

### 21.4 Compromised secret

1. Rotate **immediately**; do not wait for cadence.
2. Invalidate sessions/keys as product requires.
3. Review CloudTrail / audit for exfil.
4. Consider cert reissue if TLS key material involved.

---

## 22. Environment-specific secret posture

### 22.1 local

| Rule | Detail |
|------|--------|
| Source | gitignored `.env` / Compose `secrets` file from `.env.example` |
| AWS | Optional LocalStack/MinIO; static keys **only** for local fake cloud |
| TLS | Optional mkcert; never copy prod certs |
| Pepper | Distinct from staging/prod; documented as insecure-ok for laptop |

Developers must not point local apps at prod SM. CI should fail if `jobinn/prod/` paths appear in Compose overrides committed to git.

### 22.2 preview

| Rule | Detail |
|------|--------|
| Source | Ephemeral SM suffix or sealed preview vault destroyed with namespace |
| Isolation | No prod IRSA trust |
| Data | Synthetic / scrubbed only (P2-14) |
| Certs | preview.`*.` wildcard via cert-manager DNS-01 or shared preview cert |

Preview namespaces are high-churn: prefer short-lived credentials and automatic cleanup hooks on PR close.

### 22.3 staging

| Rule | Detail |
|------|--------|
| Source | `jobinn/staging/platform/*` in staging AWS account |
| IRSA | Full pattern rehearsal for prod |
| Rotation drills | **Execute here first** |
| Stripe | Test-mode webhook secrets only |

### 22.4 prod

| Rule | Detail |
|------|--------|
| Source | `jobinn/prod/platform/*` separate account |
| Human read | Break-glass only |
| Certs | ACM preferred on ALB |
| Dual-control | Optional: second approver for pepper/Stripe rotates |

---

## 23. Certificate inventory & ownership

| Certificate | Issuer | Owner | Renew | Alert |
|-------------|--------|-------|-------|-------|
| api public | ACM or cert-manager | Platform | Auto | 21d/14d |
| dashboard public | ACM or cert-manager | Platform | Auto | 21d/14d |
| preview wildcard | cert-manager | Platform | Auto | 21d |
| RDS client trust | AWS RDS CA | Platform | Follow AWS CA rotation bulletins | Subscribe |
| Redis TLS | Amazon CA / in-transit | Platform | Managed | — |
| Internal mTLS (future) | cert-manager | Platform | Auto | 21d |

**Decision — Wildcard vs name-constrained (ADR-SC-005)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Per-host certificates | Least privilege | More objects | Select for prod api/dashboard |
| B. Wildcard `*.env.jobinn` | Convenient | Broader blast | Allow preview only |
| C. Customer custom domains MVP | Enterprise appeal | Ops + TLS complexity | Defer Enterprise |

---

## 24. External Secrets vs CSI — operational detail

### 24.1 External Secrets Operator (selected default)

- `ClusterSecretStore` references SM via ESO’s IRSA.
- `ExternalSecret` maps JSON keys → K8s Secret keys.
- Refresh interval: e.g. 5–15 minutes; force on rotation ticket.
- Failure mode: last-known Secret retained; alert `eso_sync_errors`; do not crash-loop all pods on transient SM blip unless secret missing entirely.

### 24.2 CSI Secrets Store (optional for pepper)

- Mount pepper file to tmpfs; not always env-visible to child dumps.
- Useful when reducing etcd secret sprawl for highest-value material.
- Apps must support file-based load in composition root (config-driven).

### 24.3 Anti-patterns

- Committing `ExternalSecret` with inline plaintext.
- Using the same K8s Secret across staging and prod namespaces via copy.
- Logging SM GetSecretValue responses in ESO debug for long periods.

---

## 25. IRSA operational runbook

1. Create OIDC provider for EKS cluster (once per cluster).
2. Create IAM role trust policy on `system:serviceaccount:ns:sa`.
3. Attach least-privilege policies (doc §12.3).
4. Annotate ServiceAccount with role ARN **pattern** (implementations use TF vars — not hardcoded accounts in docs).
5. Verify pod identity: `aws sts get-caller-identity` from debug ephemeral **only in staging**.
6. On failure: check clock skew, audience, SA token projection, trust condition typos.

**Rotation of IRSA roles:** roles are identities, not secrets; prefer policy versioning. If role compromised, revoke trust and roll SA annotation.

---

## 26. Secret scanning & developer UX

| Control | Where |
|---------|-------|
| gitleaks/trufflehog class | Pre-commit + CI |
| GitHub secret scanning | Enabled on repo |
| PR template checkbox | “No secrets / no prod ARNs” |
| `.env.example` | Placeholders `REDACTED` only |
| Docs | Fake hostnames `example.rds.amazonaws.com` |

If a secret is committed: treat as **compromised** — rotate, purge history per git standards (P1), incident lite.

---

## 27. Relationship to product secrets service

P4 `secrets` service / customer webhook secrets are **not** stored by copying into platform SM randomly:

| Class | Store |
|-------|-------|
| Platform DB/Redis/pepper/Stripe | AWS SM |
| Customer API keys | Hashed in Postgres |
| Customer webhook signing secrets | Per P4 secrets design (encrypted) |
| Job payloads | Customer-controlled; warn against secrets (P1) |

Platform IRSA must not grant engineers ad-hoc read of customer encrypted secrets without break-glass + audit.

---

## 28. References

- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md) — DT-R04, IRSA, SM  
- [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) — secrets handling  
- [`../04-backend/secrets/README.md`](../04-backend/secrets/README.md) — platform vs product secrets  
- [`../04-backend/api-keys/README.md`](../04-backend/api-keys/README.md) — pepper  
- [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) — SOC2 evidence hooks  
