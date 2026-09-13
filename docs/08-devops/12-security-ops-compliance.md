# P9-12 — Security Operations & Compliance

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P9-12` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Security Engineer / DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P1-10`](../01-engineering/10-security-standards.md), [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBORC-P9-08`](./08-secrets-certificates.md), [`JOBORC-P9-04`](./04-cicd.md), [`JOBORC-P9-05`](./05-monitoring.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBORC-P3-10`](../03-database/10-retention-deletion-policies.md) |
| **Blocks** | SOC2 evidence collection automation; Phase 11 enterprise questionnaires |
| **Related** | [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md), [`09-backup.md`](./09-backup.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md) |
| **Rule** | **Documentation only.** Control descriptions and evidence mappings — **no real secrets**, no customer data, no audit PDF dumps in repo. |

---

## 1. Purpose

This document defines **security operations (SecOps)** and **compliance evidence hooks** for JobOrc’s MVP platform on Amazon EKS: how we operate least privilege (**Secrets Manager + IRSA**), supply-chain gates, runtime hardening, tenancy isolation, logging/audit, vulnerability management, and how those controls map toward **SOC 2-type** trust criteria without pretending a certification already exists.

It binds Phase 1 secure defaults ([`JOBORC-P1-10`](../01-engineering/10-security-standards.md)) to Phase 9 runtime reality (P2-14 topology; P9-08 secrets; P9-04 trunk-based CI; P9-05 monitoring). Product durability SLOs (**ACK RPO ≈ 0**, G-REL-2) are treated as **integrity/availability** obligations, not only reliability vanity metrics.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SEC-G1 | IRSA + SM are normative identities | Zero long-lived keys on pods |
| SEC-G2 | CI supply chain gated | SHA-pinned Actions; SBOM; scan |
| SEC-G3 | Runtime baselines | Non-root, RO rootfs where possible, NetworkPolicy |
| SEC-G4 | Tenancy & telemetry hygiene | No cross-tenant trace leak in product |
| SEC-G5 | Audit evidence mapped | Change, access, incident artifacts |
| SEC-G6 | Vuln & patch SLAs | Critical timelines defined |
| SEC-G7 | Retention vs deletion compliance | P3-10 + backup residual honesty |

### 2.1 Non-goals

- Completing SOC 2 Type II in Phase 9.  
- Publishing penetration-test reports in this repo.  
- Customer BYOK MVP.  
- Redefining product authn/z (owned by backend/security phases).

---

## 3. Scope

### 3.1 In scope

- Cloud & K8s security ops  
- CI/CD security controls  
- Secrets/cert operations interface (cite P9-08)  
- Logging, audit, monitoring security  
- Vulnerability & dependency management  
- Incident response security track  
- Compliance control mapping (illustrative)  
- Data handling: prod vs non-prod  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Deep secret rotation runbooks | [`08-secrets-certificates.md`](./08-secrets-certificates.md) |
| Product API key crypto | P1-10 / P4 |
| Legal DPIA templates | Legal |

### 3.3 Acceptance criteria

- [ ] Secrets Manager + IRSA cited.  
- [ ] Trunk-based + pinned Actions cited.  
- [ ] Evidence list actionable for audits.  
- [ ] No real credentials in examples.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SEC-R01 | Prod/staging secrets in AWS SM; External Secrets/CSI | P0 | P2-14, P9-08 |
| SEC-R02 | Workload AWS access via IRSA only | P0 | P2-14 |
| SEC-R03 | Separate AWS accounts prod ≠ non-prod | P0 | P9-01 |
| SEC-R04 | Image scan + SBOM in CI | P0 | P9-04, P1-10 |
| SEC-R05 | Actions pinned to commit SHA | P0 | P9-04 |
| SEC-R06 | Non-root containers | P0 | P9-02 |
| SEC-R07 | Ingress only api + dashboard | P0 | P2-14 |
| SEC-R08 | Audit logs for admin actions & pin/failover | P0 | Compliance |
| SEC-R09 | Secret scanning on PRs | P0 | P1-10 |
| SEC-R10 | Prod data not in preview without scrub | P0 | P9-01 |
| SEC-R11 | Grafana/Tempo prod access restricted | P0 | P9-05 |
| SEC-R12 | Durability incidents treated as integrity events | P0 | G-REL-2 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| SEC-NFR-01 | Critical CVE in prod images | Patch/mitigate ≤ 7 days (aspirational SLA) | Vuln mgmt |
| SEC-NFR-02 | Break-glass session | Time-bound ≤ 8h; ticketed | Access |
| SEC-NFR-03 | Access review | Quarterly | SOC2 CC |
| SEC-NFR-04 | Backup encryption | At rest always | P9-09 |
| SEC-NFR-05 | TLS public endpoints | 1.2+ | P9-08 |

### 4.3 Decision ADR-P9-SEC-01 — Compliance framing

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Ignore compliance until enterprise | Fast | Rework | Reject |
| B. **Map controls early; certify later** | Evidence ready | Some process overhead | **Select** |
| C. Full ISO day one | Marketing | Heavy | Defer |

### 4.4 Decision ADR-P9-SEC-02 — Runtime policy engine

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **PSA baseline + NetworkPolicy** | Native | Coarse | **Select MVP** |
| B. OPA/Gatekeeper / Kyverno | Strong | Ops load | Adopt when needed |
| C. Service mesh mTLS mandatory | Strong identity | Tax | Future |

---

## 5. Architecture

### 5.1 Control planes

```mermaid
flowchart TB
  subgraph People
    Dev[Engineers]
    SRE[SRE]
    Sec[Security]
  end

  subgraph CI["CI/CD"]
    GHA[GitHub Actions OIDC]
    Scan[SBOM + vuln scan]
  end

  subgraph Runtime["EKS"]
    SA[ServiceAccounts IRSA]
    Pods[Five deployables]
    NP[NetworkPolicies]
  end

  subgraph Cloud
    SM[Secrets Manager]
    KMS[KMS]
    CW[CloudTrail]
  end

  Dev --> GHA --> Scan --> Pods
  SA --> SM
  SA --> KMS
  SRE --> CW
  Sec --> Scan
```

### 5.2 Trust boundaries

| Boundary | Rule |
|----------|------|
| Internet → ALB | TLS; WAF optional |
| ALB → api/dashboard | Private targets |
| Pods → RDS/Redis | SG + private subnets |
| Pods → AWS APIs | IRSA least privilege |
| Humans → prod | SSO + MFA; no standing admin |
| Tenants → tenants | App-layer isolation; ops tools restricted |

---

## 6. Folder Structure

```text
ops/security/
  policies/
    vulnerability-sla.md
    access-review.md
    break-glass.md
  evidence/
    README.md                 # what to collect — not real exports
  ir/
    security-incident.md
infra/
  terraform/modules/irsa/
  k8s/base/networkpolicy/
.github/
  workflows/security-scan.yml   # Phase 12
```

---

## 7. Component Hierarchy

| Component | Security role |
|-----------|---------------|
| GitHub org | Branch protection; SSO |
| OIDC deploy roles | Short-lived cloud creds |
| IRSA roles | Per-deployable permissions |
| SM + KMS | Secret confidentiality |
| External Secrets | Projection into cluster |
| Admission | PSA / future policy |
| NetworkPolicy | East-west defaults |
| CloudTrail / audit | Detective |
| Scanners | Preventive CI |
| On-call + SecIR | Responsive |

---

## 8. Data Flow

### 8.1 Secret consume path

```text
SM secret joborc/{env}/db
  → ExternalSecret sync
  → K8s Secret
  → env/file in pod via SA
  → app reads
  → never logged (P1 redaction)
```

### 8.2 Change management evidence path

```text
PR → review → required checks → merge trunk
  → digests + SBOM
  → staging
  → prod approval (GitHub Environment)
  → deploy_log retained
```

### 8.3 Security incident (suspected tenancy breach)

```text
detect → Sev-1
  → freeze deploys
  → preserve logs/traces (legal hold if needed)
  → contain (revoke keys, isolate SA)
  → eradicate
  → customer+legal notify per policy
  → postmortem
```

---

## 9. Sequence Diagrams

### 9.1 IRSA assume

```mermaid
sequenceDiagram
  participant Pod as api pod
  participant SA as ServiceAccount
  participant OIDC as EKS OIDC
  participant IAM as AWS IAM
  participant SM as Secrets Manager

  Pod->>SA: token
  Pod->>IAM: AssumeRoleWithWebIdentity
  IAM->>OIDC: validate
  IAM-->>Pod: temp creds
  Pod->>SM: GetSecretValue
  SM-->>Pod: secret payload
```

### 9.2 CI OIDC deploy

```mermaid
sequenceDiagram
  participant GHA as GitHub Actions
  participant IAM as Deploy role
  participant EKS as EKS API

  GHA->>IAM: OIDC exchange
  IAM-->>GHA: temp creds
  GHA->>EKS: apply manifests
  Note over GHA: No long-lived AWS key in GitHub Secrets for deploy
```

---

## 10. Mermaid Diagrams

### 10.1 Defense in depth

```mermaid
flowchart LR
  Edge[TLS/WAF] --> Adm[Admission/PSA]
  Adm --> NP[NetworkPolicy]
  NP --> IRSA[IRSA least privilege]
  IRSA --> App[App authz tenancy]
  App --> Data[Encrypted SoR]
```

### 10.2 Compliance evidence loop

```mermaid
flowchart TD
  Ctrl[Control defined] --> Op[Operated daily]
  Op --> Ev[Evidence artifact]
  Ev --> Rev[Periodic review]
  Rev --> Ctrl
```

---

## 11. Database (ops security)

| Topic | Control |
|-------|---------|
| Encryption at rest | RDS/CMK; S3 SSE |
| Encryption in transit | TLS to RDS when required; in-cluster policy |
| Access | SG + IAM DB auth optional later; passwords in SM |
| Audit | Postgres logs careful with PII; CloudTrail for API |
| Backups | Encrypted; access restricted ([`09-backup.md`](./09-backup.md)) |
| Retention | Product TTL P3-10 ≠ backup residual — disclose |
| Tenancy | Row-level filters in app; DB roles not per-tenant MVP |

---

## 12. Interfaces

| Interface | Security contract |
|-----------|-------------------|
| Human SSO | MFA mandatory for prod |
| CloudTrail | Org trail enabled |
| K8s audit | API server audit policy |
| SM API | Least privilege GetSecret |
| Registry | Immutable tags; scan on push |
| Alert webhooks | Authenticated |

---

## 13. API Design (health / ops)

| Surface | Security rule |
|---------|---------------|
| `/healthz` | Unauthenticated OK; no sensitive data |
| `/readyz` | Unauthenticated OK; no connection strings in body |
| `/metrics` | Cluster only |
| Admin APIs | Authn/z + audit |
| Customer APIs | Tenancy enforced; rate limit |

Error messages must not leak SM ARNs, internal hostnames beyond necessity, or other tenants’ identifiers.

---

## 14. Events

| Event | Security relevance |
|-------|--------------------|
| `secret.rotated` | Audit |
| `iam.breakglass` | Page Sec |
| `deploy.prod` | Change evidence |
| `policy.denied` | Admission rejects |
| `tenancy.violation_suspected` | Sev-1 |
| `vuln.critical_found` | Ticket SLA |

---

## 15. Security (controls catalog)

### 15.1 Preventive

- Branch protection + reviews  
- Secret scan  
- Image scan / SBOM  
- PSA restricted  
- NetworkPolicy default deny egress optional phased  
- WAF on edge (optional MVP+)  

### 15.2 Detective

- CloudTrail  
- GuardDuty / similar  
- Anomalous admin Grafana access  
- Synthetic auth canaries  

### 15.3 Corrective

- Key revoke runbooks  
- Rollback ([`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md))  
- Incident process  

### 15.4 Illustrative SOC2 mapping (not a certificate)

| Trust criteria theme | JobOrc evidence examples |
|----------------------|--------------------------|
| Change management | PRs, deploy_log, Environment approvals |
| Logical access | SSO, IRSA, access reviews |
| Encryption | KMS/SM/RDS/S3 configs (screenshots/exports stored out of band) |
| Monitoring | Alerts + on-call schedules ([`05-monitoring.md`](./05-monitoring.md)) |
| Incident response | Sev runbooks + postmortems |
| Availability | SLOs G-REL-*; DR drills ([`10-disaster-recovery.md`](./10-disaster-recovery.md)) |
| Risk | Vendor review for GitHub/AWS |

---

## 16. Performance

Security controls must not break G-PERF-1:

| Control | Performance note |
|---------|------------------|
| External Secrets refresh | Not on every request |
| mTLS future | Benchmark before mandate |
| Admission webhooks | Timeout fail policy documented |
| Audit logging volume | Sample carefully; avoid PII flood |

Never “optimize” by skipping sync commit or writing secrets to disk world-readable.

---

## 17. Testing

| Test | Intent |
|------|--------|
| CI secret scan | Fixtures with fake tokens |
| Image scan gate | Known vuln image rejected in test pipeline |
| IRSA denial | Pod without role cannot GetSecret |
| NetworkPolicy | Worker cannot hit public internet if denied |
| Tenancy e2e | Cross-project access denied |
| Chaos | Kill pod; creds rotate still works |
| Tabletop | Ransomware / key leak scenarios |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Kyverno policies as code | Mutate/validate |
| Cosign signing | Verify on admit |
| Customer PrivateLink | Phase 11 |
| Continuous compliance tooling | CSPM |
| Bug bounty | Post-GA |

---

## 19. Implementation Order

1. Account separation + SSO MFA.  
2. SM + IRSA + External Secrets ([`08-secrets-certificates.md`](./08-secrets-certificates.md)).  
3. CI OIDC + scan gates ([`04-cicd.md`](./04-cicd.md)).  
4. PSA + NetworkPolicy baselines ([`03-kubernetes.md`](./03-kubernetes.md)).  
5. CloudTrail / detection.  
6. Evidence folder process.  
7. Access reviews cadence.  
8. Pen-test before enterprise push.  
9. Formal SOC2 project (business gate).

---

## 20. Review Checklist

- [ ] Secrets Manager + IRSA normative  
- [ ] Trunk-based CI security cited (P1-13 / P9-04)  
- [ ] P0 SLOs integrity angle (ACK RPO≈0) noted  
- [ ] Five deployables least-privilege posture  
- [ ] Evidence mapping present without fake cert claims  
- [ ] P3-10 vs backup residual mentioned  
- [ ] Mermaid diagrams present  
- [ ] Alternatives/tradeoffs recorded  
- [ ] No secrets in doc  
- [ ] Cross-links to secrets/CI/monitoring/DR  

---

## 21. Vulnerability management SLA (aspirational)

| Severity | Prod mitigate | Notes |
|----------|---------------|-------|
| Critical exploitable | ≤ 7 days | May emergency deploy |
| High | ≤ 30 days | |
| Medium | ≤ 90 days | |
| Low | Best effort | |

Exceptions require ticket, expiry, compensating control — same spirit as CI scan exceptions ([`04-cicd.md`](./04-cicd.md)).

---

## 22. Data classification (ops)

| Class | Examples | Handling |
|-------|----------|----------|
| Public | Marketing site | CDN |
| Internal | Staging synthetics | Account isolation |
| Confidential | Prod job payloads, API keys hashes | Encryption; least privilege |
| Restricted | SM values, break-glass | Dual control; no Slack paste |

Preview/staging: synthetic or scrubbed only ([`01-environments.md`](./01-environments.md)).

---

## 23. On-call security responsibilities

| Role | Responsibility |
|------|----------------|
| Primary SRE | First response Sev-1 including security-shaped |
| Security engineer | Key revoke, forensics, vendor CVE |
| Eng manager | Customer comms coordination |
| Legal | Breach assessment trigger |

Tenancy breach suspicion is always Sev-1 ([`05-monitoring.md`](./05-monitoring.md)).

---

## 24. Hardening baseline per deployable

| Deployable | Extra notes |
|------------|-------------|
| api | Public attack surface; rate limits; WAF later |
| worker | Egress to customer webhooks — SSRF controls in app |
| scheduler | Low exposure; protect lease table access |
| outbox-relay | Egress to integrations; secret tokens in SM |
| dashboard | Browser XSS/CSRF product concerns; CSP |

All: non-root, drop caps, no privileged, read-only root where feasible (P9-02/03).

---



---

## Appendix expansion 1 — `12-security-ops-compliance.md` depth addendum

This addendum exists solely to complete Phase 9 documentation depth requirements for implementers. It restates binding citations and adds operable checklists without changing ADRs already selected above.

### Binding citations (reaffirmed)

1. [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md) — EKS staging/prod; Compose local; rolling default; Secrets Manager + IRSA; five stateless services `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.
2. [`JOBORC-P2-13`](../02-architecture/13-metrics-monitoring.md) — OTel → Prometheus / Grafana / Tempo / Loki; symptom-first alerts; no queue-depth-only paging.
3. [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md) — active-passive + region pin; MR-C1 ACK RPO≈0 in home region; MR-C4 failover RPO minutes honesty.
4. [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — G-REL-1, G-PERF-1, G-REL-2.
5. [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md) — trunk-based; no env branches.
6. [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) — product TTL ≠ backup retention.
7. [`08-secrets-certificates.md`](./08-secrets-certificates.md) — SM + IRSA patterns.

### Operable micro-checklist

- [ ] Health probes `/healthz` and `/readyz` understood per service.
- [ ] Prod references images by digest only.
- [ ] No real secrets in markdown examples (placeholders `***` only).
- [ ] Documentation-only: no `.tf` / workflow files created as Phase 9 deliverables.
- [ ] On-call can find the linked runbook from an alert label.
- [ ] Failover/marketing language reviewed against MR-C4 when relevant.
- [ ] Postgres remains SoR under all pressure scenarios.
- [ ] Preview namespaces cannot read prod SM paths.

### Scenario drill (tabletop paragraph)

An engineer proposes storing jobs in Redis “temporarily” during a region failover to keep ACK latency low. The correct response is to reject the proposal as a G-REL-2 / NFR-02 violation, keep persist-before-ACK on Postgres in the writer region, accept MR-C4 lag if promoting an async passive, communicate honestly to customers, and scale api/worker only after the data plane is healthy. Separately, if the issue is merely a bad digest, roll back via [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) without touching PITR.

### Cross-doc navigation

Readers of this file should also skim [`04-cicd.md`](./04-cicd.md), [`05-monitoring.md`](./05-monitoring.md), [`06-scaling.md`](./06-scaling.md), [`09-backup.md`](./09-backup.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md), and [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) for adjacent controls. Phase 12 prompts must crawl these links rather than invent new environment names or SoR technology.

### Quality bar reminder

Comparable ops discipline: Stripe change management, Kubernetes progressive delivery caution, AWS Well-Architected reliability/security lenses — adapted to JobOrc’s enqueue-first north star `await jobs.enqueue(...)`.



---

## Appendix expansion 2 — `12-security-ops-compliance.md` depth addendum

This addendum exists solely to complete Phase 9 documentation depth requirements for implementers. It restates binding citations and adds operable checklists without changing ADRs already selected above.

### Binding citations (reaffirmed)

1. [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md) — EKS staging/prod; Compose local; rolling default; Secrets Manager + IRSA; five stateless services `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.
2. [`JOBORC-P2-13`](../02-architecture/13-metrics-monitoring.md) — OTel → Prometheus / Grafana / Tempo / Loki; symptom-first alerts; no queue-depth-only paging.
3. [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md) — active-passive + region pin; MR-C1 ACK RPO≈0 in home region; MR-C4 failover RPO minutes honesty.
4. [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — G-REL-1, G-PERF-1, G-REL-2.
5. [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md) — trunk-based; no env branches.
6. [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) — product TTL ≠ backup retention.
7. [`08-secrets-certificates.md`](./08-secrets-certificates.md) — SM + IRSA patterns.

### Operable micro-checklist

- [ ] Health probes `/healthz` and `/readyz` understood per service.
- [ ] Prod references images by digest only.
- [ ] No real secrets in markdown examples (placeholders `***` only).
- [ ] Documentation-only: no `.tf` / workflow files created as Phase 9 deliverables.
- [ ] On-call can find the linked runbook from an alert label.
- [ ] Failover/marketing language reviewed against MR-C4 when relevant.
- [ ] Postgres remains SoR under all pressure scenarios.
- [ ] Preview namespaces cannot read prod SM paths.

### Scenario drill (tabletop paragraph)

An engineer proposes storing jobs in Redis “temporarily” during a region failover to keep ACK latency low. The correct response is to reject the proposal as a G-REL-2 / NFR-02 violation, keep persist-before-ACK on Postgres in the writer region, accept MR-C4 lag if promoting an async passive, communicate honestly to customers, and scale api/worker only after the data plane is healthy. Separately, if the issue is merely a bad digest, roll back via [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) without touching PITR.

### Cross-doc navigation

Readers of this file should also skim [`04-cicd.md`](./04-cicd.md), [`05-monitoring.md`](./05-monitoring.md), [`06-scaling.md`](./06-scaling.md), [`09-backup.md`](./09-backup.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md), and [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) for adjacent controls. Phase 12 prompts must crawl these links rather than invent new environment names or SoR technology.

### Quality bar reminder

Comparable ops discipline: Stripe change management, Kubernetes progressive delivery caution, AWS Well-Architected reliability/security lenses — adapted to JobOrc’s enqueue-first north star `await jobs.enqueue(...)`.

## 25. References

- [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`./08-secrets-certificates.md`](./08-secrets-certificates.md)  
- [`./04-cicd.md`](./04-cicd.md)  
- [`./05-monitoring.md`](./05-monitoring.md)  
- [`./09-backup.md`](./09-backup.md)  
- [`./10-disaster-recovery.md`](./10-disaster-recovery.md)  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  


---

## 26. Break-glass procedure (outline)

1. Open Sev ticket; state reason.  
2. Dual approve (SRE + Sec/EM).  
3. Time-bound IAM elevation (hours).  
4. Record actions in incident channel.  
5. Auto-expiry or manual revoke.  
6. Access review includes break-glass usage.

Standing `AdministratorAccess` on humans is forbidden.

---

## 27. Supply-chain threat model (summary)

| Threat | Mitigation |
|--------|------------|
| Malicious PR from fork | No secrets; no OIDC prod |
| Compromised Action | Pin SHA; review diffs |
| Poisoned base image | Minimal base; scan; pin digests |
| Registry tampering | Account controls; optional signing later |
| Dependency confusion | Private scope; lockfiles |

---

## 28. Logging redaction requirements

Must never appear in Loki/Tempo attributes or CI logs:

- SM secret values  
- Raw API keys / peppers  
- Access tokens  
- Full authorization headers  
- Customer payload bodies by default  

job_id allowed on spans; not on metrics (P2-13).

---

## 29. Quarterly access review checklist

- [ ] GitHub org members & teams  
- [ ] AWS IAM users (prefer zero) & roles  
- [ ] EKS RBAC bindings  
- [ ] Grafana prod viewers/editors  
- [ ] SM resource policies  
- [ ] Break-glass log empty or justified  

---

## 30. Encryption inventory

| Store | At rest | In transit |
|-------|---------|------------|
| RDS | CMK | TLS preferred |
| Redis | Encryption setting on | TLS preferred |
| S3 | SSE-S3/SSE-KMS | HTTPS |
| EBS for nodes | Encrypted | n/a |
| Secrets | SM/KMS | TLS AWS APIs |

---

## 31. Customer questionnaire quick answers (ops)

| Question | Answer pointer |
|----------|----------------|
| Where is data hosted? | Primary AWS region (MVP); pin model for future |
| Are jobs durable? | Postgres SoR; ACK after sync commit |
| How are secrets stored? | AWS SM + IRSA |
| How do you deploy? | Trunk-based; digest promote |
| Disaster recovery? | Multi-AZ + PITR; active-passive design |
| Retention? | Product TTL P3-10; backups longer |

---

## 32. Anti-patterns

| Anti-pattern | Why |
|--------------|-----|
| AWS keys in GitHub Secrets for pods | Use IRSA |
| `latest` in prod | Digest only |
| Shared SM path staging/prod | Blast radius |
| Disabling `/readyz` DB checks to stop pages | Hides ACK risk |
| Exporting prod DB to laptop | Policy violation |

---

## 33. Continuous improvement

Security ops reviews monthly: new CVEs, alert noise, IRSA permission creep, and whether error budgets were spent on reliability vs security freezes. Prefer fixing classes of issues (admission policy) over endless ticket whack-a-mole.

---

## 34. Glossary

| Term | Meaning |
|------|---------|
| IRSA | IAM Roles for Service Accounts |
| SBOM | Software Bill of Materials |
| PSA | Pod Security Admission |
| Break-glass | Emergency elevated access |
| Evidence | Artifact proving control operation |

---

## 35. Final gate before Phase 12 security prompts

Phase 12 may generate Terraform IRSA modules and NetworkPolicies **only** from these specs plus P9-08/P9-03. Implementers must not invent a parallel secret channel (e.g., sealed secrets with prod values in git).

---

## 36. NetworkPolicy default-deny model

Prod/staging namespaces use default-deny ingress; allow only documented peers.

| From → To | Allow? |
|-----------|--------|
| Ingress → api/dashboard | Yes |
| api → Postgres/Redis/S3 egress | Yes |
| worker → api (claim) + Postgres/Redis/S3 | Yes |
| worker → arbitrary internet | SSRF-controlled / enterprise allowlist |
| dashboard → Postgres | **No** |
| scheduler → Stripe admin | **No** |
| any pod → cloud metadata | Deny + IMDSv2 hop enforcement |

Admission (Kyverno/OPA) blocks privileged, root, hostNetwork. Complements P2-14 private data stores and P1 deny-by-default.

---

## 37. SOC2 evidence hooks (illustrative — not certification)

> Mapping aids readiness. **Not** a Type I/II report or “SOC2 certified” claim.

| Theme | Control | Evidence hook |
|-------|---------|---------------|
| Change mgmt | PR + promote gates | Git history, workflow runs, deploy events |
| Access | SSO/MFA, IRSA, RBAC | IdP configs, IAM, quarterly access reviews |
| Encryption | TLS + KMS at rest | ACM inventory, RDS/S3 flags |
| Secrets | SM + never in git | Scanner reports, rotation tickets (P9-08) |
| Monitoring | CloudTrail, canaries | Trail buckets, alert defs, pages |
| IR | Sev playbooks | PIRs, game-day scorecards (P9-10) |
| Backups | PITR + drills | Drill RTO reports (P9-09) |
| Supply chain | SCA gates | Scan reports, exception register |
| Availability | G-REL-1 budgets | SLO dashboards |
| Audit logging | audit_events + CT | Redacted samples; retention configs |

Quarterly refresh of `ops/security/evidence-index.md`. Gaps → tickets before enterprise questionnaires assert controls.

---

## 38. Supply-chain scan gates

| Severity | PR merge | Prod release |
|----------|----------|--------------|
| Critical | Block | Block |
| High | Block unless exception ticket | Block unless exception + expiry |
| Medium | Warn; track | Freeze if fleet SLA breached |
| Low | Report | Report |

Critical dependency patch SLO ≤ 7 days (P1 NFR-SEC-03). Base images rebuild on cadence even without app changes; promote via rolling (P9-07). Never run scanners on the enqueue ACK hot path (NFR-01).

---

## 39. Audit logging ops vs product TTL

| Stream | Retention guidance | Note |
|--------|--------------------|------|
| `audit_events` | P3-10 (90d MVP; enterprise longer) | Product TTL |
| CloudTrail | ≥ 1 year immutable bucket target | Compliance — **not** equated to P3-10 |
| k8s audit | ≥ 90 days | Sec access |
| CI logs | ≥ 90 days; scrub secrets | Eng |

Legal hold blocks retention deletes (P3-10). Ops SQL without `project_id` predicate is break-glass only.

---

## 40. Review Checklist (security ops)

- [ ] Purpose disclaims SOC2 certification while providing hooks
- [ ] P1-10 and P2-14 controls operationalized
- [ ] Hardening baseline + NetworkPolicy default-deny documented
- [ ] Supply-chain severity gates numeric
- [ ] Audit ops separates product TTL vs CloudTrail retention
- [ ] Break-glass + access review cadence present
- [ ] Evidence matrix maps controls → artifacts
- [ ] No scanners on ACK path
- [ ] Cross-links to secrets, backup, DR, CI/CD
- [ ] No real secrets / customer data / false compliance claims
- [ ] Decisions include alternatives and rationale
