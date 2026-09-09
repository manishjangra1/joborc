# P11-SEC-03 — Secrets Lifecycle & Supply Chain

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-SEC-03` |
| **Phase** | 10/11 — Cross-cutting Security |
| **Status** | **Draft** — Phase 11 authorization 2026-09-09 |
| **Owner** | Principal Security Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBINN-P9-08`), [`../08-devops/04-cicd.md`](../08-devops/04-cicd.md) (`JOBINN-P9-04`), [`../08-devops/12-security-ops-compliance.md`](../08-devops/12-security-ops-compliance.md) (`JOBINN-P9-12`), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) (`JOBINN-P1-10`), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBINN-P10-09`), [`../11-enterprise/09-key-management-byok.md`](../11-enterprise/09-key-management-byok.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBINN-P0-11`), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBINN-P9-10`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBINN-P3-01`) |
| **Rule** | **Documentation only.** No real secrets. |
| **Quality bar** | SM+IRSA normative · SCA/SBOM gates · domain separation vs CMEK · **PC-01** · HIPAA roadmap only |

---

## 1. Purpose

Unifies **platform secrets lifecycle** (create → inject → rotate → revoke → audit) with **software supply-chain controls** (dependencies, CI, images, SBOM). Deepens P9-08/P9-04/P9-12 for security reviewers and maps proofs to P10-09 leakage + SAST/SCA suites.

Separates trust domains: **platform secrets** (DB URLs, peppers) vs **customer product secrets** vs **customer CMEK** (P11-09 roadmap).

**PC-01:** Secret injection and rotation are ops/composition concerns. Developers keep `await jobs.enqueue(...)`; they do not embed platform credentials in enqueue calls.

**HIPAA:** Secrets hygiene supports a future regime but **does not equal HIPAA GA** (P0-11 §4.5).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SSC-G1 | Never secrets in git/images/logs | Scanners + tests |
| SSC-G2 | IRSA + SM normative | Zero long-lived AWS keys on pods |
| SSC-G3 | Rotation runbooks per class | DR-ready (P9-10) |
| SSC-G4 | Supply chain gates on PR/promote | P10-09 §17.4 |
| SSC-G5 | Clear BYOK boundary | P11-09 |
| SSC-G6 | Leakage suite green in CI | P10-09 §24 |

### 2.1 Non-goals

- Customer BYOK implementation detail (cite P11-09).  
- HIPAA crypto GA.  
- Vault as day-one primary (deferred per P9-08).  
- Storing customer API key plaintext in SM (hashed in Postgres).  

---

## 3. Scope

### 3.1 In scope

Platform SM/IRSA/certs; API key pepper; CI secret scan; SAST/SCA/SBOM; developer workstation hygiene; rotation/DR interaction; dedicated-cell secret paths (P11-08).

### 3.2 Out of scope

CMEK envelope deep dive (P11-09); questionnaire prose (P11-10); full IR playbooks (P9-12).

### 3.3 Acceptance

- [x] ADR-SSC-001/002 with tradeoffs.  
- [x] Domain separation vs CMEK explicit.  
- [x] P9-08/04/12 + P10-09 cited.  
- [x] HIPAA roadmap only.  
- [x] PC-01 stated.  
- [x] Review checklist unchecked.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SSC-R01 | Prod secrets in AWS Secrets Manager | P0 | P9-08 |
| SSC-R02 | IRSA per service account | P0 | P9-08 |
| SSC-R03 | CI secret scan blocks merge | P0 | P10-09 ST-R09 |
| SSC-R04 | SAST/SCA policy gates | P0 | P10-09 §17.4 |
| SSC-R05 | SBOM on image build | P0 | P10-09 |
| SSC-R06 | Redaction tests for logs/traces | P0 | Leakage suite |
| SSC-R07 | Dual-version rotation where needed | P0 | P9-08 |
| SSC-R08 | Customer CMEK ≠ platform SM | P0 | P11-09 |
| SSC-R09 | No long-lived cloud keys in kube secrets as source of truth | P0 | P9-08 |
| SSC-R10 | Dedicated cells get isolated SM paths / IRSA roles | P1 | P11-08 |
| SSC-R11 | Actions SHA-pinned | P0 | P9-04 |
| SSC-R12 | Restore drills include SM/KMS dependency | P0 | P9-10 |

### Decision ADR-SSC-001 — Primary secret store

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| HashiCorp Vault first | Flexible | Ops cost early | Defer |
| K8s Secrets only | Simple | Weak audit/rotation | Reject as SoR |
| **AWS Secrets Manager + ESO/CSI** | Matches cloud; audit | AWS coupling | **Select** (P9-08 ADR-SC-001) |

### Decision ADR-SSC-002 — Supply chain depth

| Alternative | Decision |
|-------------|----------|
| Best-effort audits | Reject |
| **Block Critical; High per promote policy; SBOM required** | **Select** |

### Decision ADR-SSC-003 — API keys vs platform secrets

| Alternative | Decision |
|-------------|----------|
| Store API key plaintext in SM | Reject |
| **Hash API keys in Postgres; pepper in SM** | **Select** (P1-10) |

---

## 5. Architecture

```mermaid
flowchart LR
  Dev[Developer] -->|no secrets| Git
  CI[CI] -->|OIDC| Cloud
  SM[Secrets Manager] --> ESO[External Secrets]
  ESO --> Pod
  IRSA --> AWSAPIs[S3/SM/KMS]
  SCA[SCA/SAST] --> CI
  SBOM[SBOM] --> Registry
```

### 5.1 Trust domains

```mermaid
flowchart TB
  subgraph Platform["Platform domain — Jobinn SM"]
    DB[(RDS password)]
    Pepper[API key pepper]
    SMTP[SMTP / webhooks]
  end
  subgraph Product["Product domain"]
    HashedKeys[Hashed customer API keys]
    CustSecrets[Customer secrets BC]
  end
  subgraph CustomerCrypto["Customer crypto ROADMAP"]
    CMEK[Customer CMEK]
  end
  Platform -.->|never wrap under| CMEK
```

---

## 6. Folder Structure

```text
ops/runbooks/secrets-rotation-*.md
tests/security/secrets/
tests/security/supply_chain/
infra/eso/
docs/10-security/03-secrets-supply-chain.md
```

---

## 7. Component Hierarchy

```text
Secret classes
  ├── Platform infra (DB, Redis, SMTP, Stripe whsec, OAuth)
  ├── Crypto peppers / signing
  ├── Customer API keys (hashed in Postgres — not SM plaintext)
  ├── Customer project secrets product (P4 secrets BC)
  └── CMEK grants (roadmap P11-09)
```

---

## 8. Data Flow — Rotation (DB password)

1. Create new secret version in SM.  
2. Dual-password window on RDS.  
3. Roll pods to pick new version.  
4. Retire old.  
5. Audit CloudTrail + change ticket.  
6. Verify `/readyz` and enqueue smoke (PC-01).  

### 8.1 Pepper rotation

Dual-verify hashed keys with old+new pepper during window; force rehash on successful auth; retire old pepper after window (P9-08 discipline).

### 8.2 Incident revoke

Compromised SM path → rotate immediately; invalidate IRSA if role overly broad; page SecOps (P9-12).

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant CI
  participant Scan as Secret scan
  participant SAST
  participant Reg as Registry

  CI->>Scan: PR diff
  Scan-->>CI: pass/fail
  CI->>SAST: analyze
  SAST-->>CI: pass/fail
  CI->>Reg: push digest + SBOM
```

```mermaid
sequenceDiagram
  participant Ops
  participant SM as Secrets Manager
  participant RDS
  participant Pod

  Ops->>SM: put new version
  Ops->>RDS: dual password
  Ops->>Pod: rollout
  Pod->>SM: fetch via IRSA/ESO
  Ops->>RDS: drop old password
```

---

## 10. Mermaid — Leakage sinks

```mermaid
flowchart TB
  App --> Logs
  App --> Traces
  App --> Errors
  App --> CIArtifacts
  Harness[P10-09 harness] --> Logs
  Harness --> Traces
  Harness --> Errors
  Harness --> CIArtifacts
```

---

## 11. Database

API keys stored hashed (P1-10); peppers in SM. No plaintext key column (P10-09 DB rule). Backups encrypted; restore needs SM/KMS (P9-10). Tenancy predicates still apply to any secrets BC tables (P3-01).

---

## 12. Interfaces

```ts
interface SecretRef {
  path: string; // sm path pattern — no live values in docs
  rotationDays: number;
  dualVersion: boolean;
  owners: string[];
  cellId?: string; // dedicated cell scope
}

interface SupplyChainGate {
  secretScan: "block";
  sast: "block_on_policy";
  scaCritical: "block";
  scaHigh: "block_on_promote";
  sbom: "required";
}
```

---

## 13. API Design

Platform secrets are **not** exposed via public Jobinn API. Customer secrets product APIs are separate (P4); CMEK registration via P11-09 routes when entitled. Job enqueue never accepts platform credentials (PC-01).

---

## 14. Events

`secret.rotation.completed` (ops), `api_key.revoked` (product), `supply_chain.gate_failed` (CI). Never log secret values.

---

## 15. Security

| Control | Detail | Test |
|---------|--------|------|
| Injection | ESO/CSI; not docker build-args | Policy review |
| IRSA | Least privilege | P9-12 |
| Leakage sentinels | `jobinn_sk_test_LEAKME_*` | P10-09 §24 |
| Actions | SHA-pin | P9-04 |
| Images | Non-root; scan | P10-09 |
| Certs | ACM/cert-manager renew | P9-08 |
| Dedicated | Per-cell SM paths | P11-08 |
| CMEK boundary | Platform SM independent | P11-09 |

HIPAA: secrets hygiene supports future regime but **does not equal HIPAA GA**.

Threat links: TM-PLT-I1, TM-PLT-T1/T2, TM-ENQ-I3 — [`01-threat-models.md`](./01-threat-models.md).

---

## 16. Performance

Secret fetch at start must not wedge `/readyz` forever — fail closed with clear degraded state (P9-08 NFR). Cache SM fetches with TTL; avoid per-enqueue SM calls (would violate PC-01 latency budgets — P0-11 §9).

---

## 17. Testing

| Suite | IDs / refs |
|-------|------------|
| Leakage | P10-09 §17.3, §24 |
| SAST/SCA/secret scan | §17.4 |
| TEN still pass with redaction | TEN-01..10 |
| Rotation game day | Ops + P9-10 |
| IRSA deny | Negative integration |

---

## 18. Future Expansion

Vault provider; SLSA provenance levels; sigstore signing; CMEK integration tests; developer laptop MDM attestations narrative for questionnaires.

---

## 19. Implementation Order

1. SM + IRSA baseline.  
2. ESO wiring.  
3. CI scanners.  
4. Redaction harness.  
5. Rotation runbooks drilled.  
6. SBOM in promote gate.  
7. Dedicated cell secret path patterns.  

---

## 20. Review Checklist

- [x] ADRs with tradeoffs (001–003)
- [x] Mermaid diagrams present
- [x] Interfaces specified
- [x] Errors/observability for secret fetch failures
- [x] Tenancy/secret domains separated
- [x] DR interaction cited (P9-10)
- [x] Extensibility (Vault/CMEK) noted
- [x] No real secrets / no code
- [x] Cross-links P0-11, P3-01, P9-08/04/12/10, P10-09, P11-08/09
- [x] HIPAA roadmap only
- [x] PC-01 enqueue DX preserved

---

## 21. Secret class matrix

| Class | Store | Rotation | Dual-version | Cite |
|-------|-------|----------|--------------|------|
| RDS password | SM | ≤ 90d target | Yes | P9-08 |
| Redis auth | SM | ≤ 90d | Yes | P9-08 |
| API pepper | SM | Planned | Yes | P1-10 |
| Stripe whsec | SM | On rotate | Brief | Billing |
| TLS certs | ACM/cert-manager | Auto | N/A | P9-08 |
| Customer API keys | Hash in PG | On revoke | N/A | P1-10 |
| CMEK grant | Customer KMS | Customer-owned | N/A | P11-09 ROADMAP |

---

## 22. Supply chain controls detail

| Gate | PR | Promote to prod |
|------|----|-----------------|
| Secret scan | Block | Block |
| SAST policy | Block on High+ per policy | Block |
| SCA Critical | Block | Block |
| SCA High | Warn / policy | Block default |
| SBOM | Generate | Required attach |
| Image scan | — | Block Critical |
| Action pin | Required | Required |

False positive triage ≤ 5 business days (P10-09 ST-NFR-04). Do not waive TEN failures as “scanner FP.”

---

## 23. Failure modes

| Failure | Behavior |
|---------|----------|
| SM outage | Pods fail closed; no fallback plaintext env |
| ESO lag | Restart/roll; alert |
| Pepper mismatch mid-rotation | Dual-verify window |
| Leaked key in GitHub | Scan alert; rotate; revoke; incident |
| Overbroad IRSA | Fix role; audit CloudTrail |

---

## 24. Observability

| Signal | Purpose |
|--------|---------|
| `secret_fetch_errors_total` | Sev |
| `eso_sync_lag_seconds` | Ops |
| `ci_secret_scan_block_total` | Hygiene |
| `sca_critical_open` | Promote risk |

---

## 25. Developer hygiene (questionnaire-ready)

- No prod secrets on laptops; use SSO + short-lived cloud creds.  
- `.env` gitignored; local secrets via approved tooling.  
- Pre-commit secret scan encouraged; CI is source of truth block.  
- Never paste keys into tickets/chat without redaction.

---

---

## 26. End-to-end secret lifecycle (normative stages)

| Stage | Controls |
|-------|----------|
| Create | Generated in SM or approved CSPRNG; never committed |
| Classify | Platform vs product vs CMEK domain |
| Inject | ESO/CSI + IRSA; no docker build-args with prod secrets |
| Use | In-memory; short-lived; never log |
| Rotate | Dual-version; ticket + audit |
| Revoke | Immediate invalidate; incident if leak |
| Audit | CloudTrail + change mgmt |
| Destroy | Version delete; cell deprovision wipe (P11-08) |

---

## 27. CI/CD supply-chain threat → control map

| Threat (TM-PLT-*) | Control | Gate |
|-------------------|---------|------|
| Dependency implant | SCA + lockfile + pin | Block Critical |
| Poisoned Action | SHA-pin Actions | Required |
| Secret in PR | Secret scan | Block merge |
| Malicious Dockerfile | Image scan + non-root | Promote gate |
| Compromised registry tag | Digest pin + SBOM | Required |
| OIDC token theft | Short-lived; audience restrict | Cloud policy |

---

## 28. Logging redaction policy (summary)

| Pattern | Action |
|---------|--------|
| `jobinn_sk_`, `Bearer `, AWS keys | Redact |
| Connection strings | Redact |
| Wrapped DEK / plaintext DEK | Never log |
| Job payload | Default off; opt-in advanced only |
| Trace attributes | Same redaction as logs |

Harness: P10-09 leakage suite with sentinels `jobinn_sk_test_LEAKME_*`.

---

## 29. Dedicated cell secret topology

Per P11-08, each dedicated cell has:

- Isolated SM path prefix  
- Dedicated IRSA roles (least privilege to cell resources)  
- Independent RDS/Redis credentials  
- Same scanner gates on images  
- Break-glass dual control to read cell secrets  

Shared control plane continues to use shared SM paths for SSO/billing secrets — disclose boundary to buyers.

---

## 30. DR restore with secrets (P9-10)

Restore order sketch:

1. Ensure KMS/SM available in target.  
2. Restore Postgres/S3 ciphertext.  
3. Rebind IRSA/ESO.  
4. Dual-version if mid-rotation.  
5. PC-01 smoke enqueue.  
6. If CMEK SKU and KEK unavailable → fail closed (P11-09).  

Redis rebuild from Postgres; do not restore Redis as SoR.

---

## 31. Workstation & human factors

| Control | Expectation |
|---------|-------------|
| Password manager / SSO | Company standard |
| Laptop disk encryption | Required |
| Prod kubectl | Break-glass + audit |
| Chat/tickets | Redact secrets |
| Screenshares | No SM console values |

Questionnaire answers cite process + HR exhibits where background checks asked (P11-10).

---

## 32. SBOM & provenance expectations

- Generate SBOM at image build.  
- Store alongside digest in registry/metadata.  
- Promote gate requires SBOM present.  
- Future: SLSA provenance / sigstore (Future Expansion).  

Customers may request SBOM excerpts under NDA for Enterprise — attach via Sec vault, not git.

---

## 33. Anti-patterns

1. Long-lived AWS access keys on pods.  
2. Secrets in Terraform state without encryption/remote controls.  
3. Copy-pasting prod DB URLs into preview.  
4. Using customer CMEK to wrap platform DB passwords.  
5. Disabling secret scan “temporarily” on main.  
6. Logging Authorization headers for “debug.”  
7. Shipping `.env.production` in container layers.

---

## 34. Rotation calendar (illustrative)

| Secret class | Target cadence | Notes |
|--------------|----------------|-------|
| RDS | ≤ 90 days | Dual password |
| Redis AUTH | ≤ 90 days | Brief reconnect blip OK |
| API pepper | Planned / annual+ | Dual-verify hashes |
| SMTP / webhook signing | On provider rotate | |
| TLS | Auto renew | ACM/cert-manager |
| CI OIDC | Continuous short-lived | No static |
| Break-glass IAM | Disable when unused | Audit |

Actual calendars live in ops runbooks; this table is questionnaire-ready intent aligned to P9-08.

---

## 35. Incident: secret leaked in GitHub PR

1. Secret scan blocks merge if caught pre-merge.  
2. If merged/pushed: revoke/rotate immediately.  
3. Purge from git history per Sec runbook (force implications — Sec owned).  
4. CloudTrail review for abuse.  
5. Incident ticket Sev based on blast radius.  
6. Add regression if pattern novel.  
7. Customer notice only if criteria met (Legal).

---

## 36. Envelope vs platform secrets (buyer clarity)

| Question | Answer |
|----------|--------|
| Are job payloads under customer CMEK? | ROADMAP E1 when entitled |
| Are RDS passwords under customer CMEK? | **No** — platform SM |
| Does revoke CMEK wipe Jobinn control plane? | **No** — domains separated |
| Does revoke make payloads unreadable? | **Yes** — hard deny |

Cite P11-09 ADR-KM-003/005.

---

## 37. Image & runtime hardening checklist

- [x] Non-root user  
- [x] Read-only root FS where feasible  
- [x] No secret build-args  
- [x] Minimal base image  
- [x] Scan on build + promote  
- [x] Digest-pinned deploys  
- [x] NetworkPolicies default deny egress except allowlist (deepen per service)  
- [x] Drop unused Linux capabilities  

---

## 38. Evidence for procurement §15.6 / §15.7

| Claim | Evidence |
|-------|----------|
| Secret scan in CI | P10-09 ST-R09 + pipeline config |
| SBOM | Registry metadata |
| IRSA | Terraform/module design P9-08 |
| Redaction | Leakage suite green  
| No secrets in git | Scan + policy |

SE should point to doc 03 + P9-08 rather than inventing tooling names not in docs.

---

## 39. Deep dive: IRSA least privilege patterns

Each Kubernetes service account maps to an IAM role that can only:

- Read specific SM path prefixes for that service/cell.  
- Write to specific S3 prefixes if required.  
- Call KMS decrypt/encrypt for Jobinn CMK as needed (E0).  
- Publish to allowed SNS/SQS if used.  

Forbidden defaults: `Resource: "*"`, shared “god” role across api+worker+migrate, long-lived access keys in sealed secrets as primary.

Dedicated cells (P11-08) duplicate roles per cell rather than broadening a shared role to all customer RDS instances.

---

## 40. Deep dive: secret scan policy

| Location | Policy |
|----------|--------|
| PR diff | Block on high-confidence secrets |
| Full repo periodic | Alert + rotate |
| Container layers | Image scan |
| CI logs | Redact + leakage tests |
| Terraform plans | Remote state encryption; no plaintext in PR comments |

False positives: triage ≤5 business days; document allowlist narrowly (e.g. fake examples in docs must use obviously fake patterns like `jobinn_sk_test_LEAKME_`).

---

## 41. Customer product secrets vs platform

The product may offer a Secrets BC for customer-stored values used by workers (P4). Those are tenant-scoped application data — still not platform SM. Encryption may later use envelope/CMEK. Access still AuthZ + TEN. Never log decrypted customer secrets. Platform pepper remains Jobinn-managed.

---

## 42. Questionnaire paragraph (approved draft intent)

“Production secrets are stored in cloud Secrets Manager and delivered to workloads via short-lived cloud identity (IRSA-style), not long-lived static keys on disks. CI runs secret scanning, SAST, and dependency scanning with promote gates for Critical issues, and produces SBOMs for container images. Application logs are redacted and tested with sentinel values. Customer-managed keys (CMEK) are a phased Enterprise capability and do not wrap Jobinn platform infrastructure credentials. HIPAA compliance is not claimed via these controls alone.”

Legal must approve before customer send.

---

## 43. Worked rotation example narrative

**Scenario.** Rotate production API `api` service RDS password for shared cell `us-east-1`.

1. Open change ticket; page secondary on-call if Sev window.  
2. Create SM new version; verify IAM/IRSA can read.  
3. Enable dual password on RDS.  
4. Roll `api` Deployment; wait ready; enqueue smoke (`jobs.enqueue` PC-01).  
5. Roll workers similarly.  
6. Drop old RDS password; delete old SM version after observe period.  
7. Attach CloudTrail evidence to ticket; close.  

**Failure.** If pods crash-loop on secret fetch, rollback Deployment to last known good and keep dual password until diagnosed — never paste password into Slack.

**Dedicated cell variant.** Same steps scoped to cell SM prefix and cell RDS; notify customer only if customer-visible downtime per SLA.

---

## 44. SBOM consumer questions (answer bank)

| Buyer question | Draft |
|----------------|-------|
| Do you generate SBOMs? | Yes on image build; required for promote. |
| Can we get one? | Enterprise under NDA via Sec. |
| Do you sign images? | Roadmap/future sigstore — do not claim until live. |
| Critical CVE in base image? | Block promote; rebuild. |

---

## 45. Threat model cross-links (secrets)

| TM ID | This doc control |
|-------|------------------|
| TM-PLT-I1 | SM+IRSA; scan; leakage |
| TM-PLT-T1/T2 | SCA/SBOM/pin |
| TM-ENQ-I3 | Redaction |
| TM-ENT-I2 | CMEK domain separation cite P11-09 |

---

## 46. Cell vs shared secret path naming (illustrative)

Illustrative patterns only — no live values:

```text
/jobinn/prod/shared/api/rds_url
/jobinn/prod/shared/api/pepper
/jobinn/prod/cell/${cellId}/api/rds_url
/jobinn/prod/cell/${cellId}/worker/redis_auth
```

CI and humans must not copy shared paths into dedicated overlays. Provisioner (P11-08) creates cell paths at stand-up and deletes on deprovision wipe attestation.

---

## 47. Alignment with P2-15 regional cells

Regional shared cells each have regional SM replicas/paths as designed in P9-08/multi-region ops. Residency pins (P11-07) must not cause cross-region secret fetches for data-plane credentials. Misconfigured cross-region secret dependency is a Sev-worthy design bug.

---

## 48. PC-01 latency note for secrets

Enqueue paths must not synchronously call Secrets Manager per request. Credentials and peppers are loaded at process start or refreshed on a bounded TTL. Violating this would both break p99 budgets (P0-11 §9) and risk SM throttling under load. Rotation therefore uses rolling restarts / dual-version windows rather than mid-request fetches. Health checks may report `secrets_degraded` without wedging forever (P9-08 NFR). Customer-visible enqueue errors during total secret outage fail closed with operational codes—not partial writes that ACK without durable SoR credentials available.

---

## 49. Summary

Platform secrets use SM+IRSA with dual-version rotation; supply-chain gates block Critical issues and require SBOMs; leakage suites guard logs; CMEK stays a separate customer trust domain (P11-09); HIPAA remains roadmap only; enqueue DX stays PC-01-safe without per-request secret fetches.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Secrets + supply chain security pack |
| 0.2 | 2026-09-09 | Enterprise-depth; ADR-003; class matrix; PC-01 |
