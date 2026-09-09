# P11-10 — Procurement & Security Questionnaire Packet

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-10` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Enterprise Architect + Solutions Engineering |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBINN-P0-11`), [`07-data-residency.md`](./07-data-residency.md), [`08-private-cloud-dedicated-clusters.md`](./08-private-cloud-dedicated-clusters.md), [`09-key-management-byok.md`](./09-key-management-byok.md), [`../10-security/`](../10-security/), [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBINN-P9-08`), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBINN-P9-10`), [`../08-devops/12-security-ops-compliance.md`](../08-devops/12-security-ops-compliance.md) (`JOBINN-P9-12`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBINN-P3-01`), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) (`JOBINN-P2-15`), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBINN-P10-09`) |
| **Blocks** | First enterprise pilot security review without custom essays |
| **Rule** | **Documentation only.** Draft answers derived from engineering docs — Legal must approve customer-facing language. |
| **Quality bar** | ≥80% SIG Lite / CAIQ coverage intent (P0-11 §4.10) · **PC-01** DX honest · HIPAA roadmap only |

---

## 1. Purpose

Provides **standardized draft answers** for common enterprise security / procurement questionnaire sections, sourced from Jobinn engineering documentation. Sales and Solutions Engineering use this packet with the deeper binders in [`../10-security/05-enterprise-security-review-packet.md`](../10-security/05-enterprise-security-review-packet.md).

**Messaging rules (binding):**

1. Do not claim SOC 2 Type II until report is in hand (P0-11).  
2. Do **not** claim HIPAA compliant / BAA available until roadmap execution completes — **roadmap only**.  
3. Do not claim multi-region RPO≈0 across failover (P2-15 / P9-10).  
4. Cite automated isolation tests TEN-01..10 (P10-09).  
5. Preserve PC-01 narrative: customers use `await jobs.enqueue(...)`; enterprise controls do not invent a second enqueue API.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| PROC-G1 | Answer common questionnaire themes from docs | <20% custom essays |
| PROC-G2 | Single narrative across Sales / Sec / Eng | No contradictions |
| PROC-G3 | Clear “available now vs roadmap” labels | Buyers not misled |
| PROC-G4 | Point to evidence artifacts | Packet checklist |
| PROC-G5 | Expand SIG/CAIQ-style Q coverage | §15 depth |

### 2.1 Non-goals

- Binding legal representations (MSA/DPA owned by Legal).  
- Publishing raw pentest reports in-repo.  
- Promising FedRAMP.  
- Claiming HIPAA GA or BAA readiness prematurely.  

---

## 3. Scope

### 3.1 In scope

Draft Q&A for: company/product overview, architecture, encryption, AuthN/Z, tenancy, SDLC, vuln management, IR, BCP/DR, subprocessors, privacy, residency, isolation SKUs, logging/audit, physical/cloud, employee access, change management, secure development, third parties, AI/training data (as applicable).

### 3.2 Out of scope

Pricing, custom legal redlines policy detail, customer-specific exceptions, live vulnerability details.

### 3.3 Acceptance

- [x] Each section cites source docs.  
- [x] Now vs Roadmap labeled.  
- [x] HIPAA roadmap-only language present.  
- [x] TEN-01..10 cited for isolation.  
- [x] PC-01 enqueue DX stated.  
- [x] Review checklist unchecked.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| PROC-R01 | Answers must map to P0-11 packet contents list §4.10 | P0 |
| PROC-R02 | Isolation answers cite P3-01 + P10-09 TEN IDs | P0 |
| PROC-R03 | Secrets answers cite P9-08 | P0 |
| PROC-R04 | DR answers separate ACK RPO≈0 vs failover minutes | P0 |
| PROC-R05 | Residency/dedicated/BYOK cite P11-07/08/09 with phase labels | P0 |
| PROC-R06 | Legal approval gate before external send | P0 |
| PROC-R07 | PC-01 stated in product overview answers | P0 |

### 4.1 Decision ADR-PROC-001 — Answer voice

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Marketing absolutist | Wins deals fast | Legal/Sec risk | Reject |
| B. **Engineering-accurate with Now/Roadmap** | Trust; scalable | Slightly longer | **Select** |

### 4.2 Decision ADR-PROC-002 — Packet pairing

| Alternative | Decision |
|-------------|----------|
| Questionnaire-only | Insufficient for deep reviews |
| Binder-only | Slow for SIG Lite |
| **P11-10 Q&A + P11-SEC-05 binder** | **Select** (matches P0-11 §4.10) |

---

## 5. Architecture (trust narrative)

Jobinn is a **background job platform**: customers call `await jobs.enqueue(...)`; Jobinn persists, schedules, retries, and observes work. System of record for acknowledged jobs is **Postgres** in the serving region cell; Redis is non-durable helper; large payloads use object storage (Phase 2 storage law).

Trust boundaries: customer apps/workers → TLS API → AuthN (API keys; SSO for humans on Enterprise) → AuthZ + tenant scope → regional data plane. See P0-11 §5 and [`../10-security/01-threat-models.md`](../10-security/01-threat-models.md).

**PC-01:** Enterprise features (SSO, residency, dedicated, CMEK) configure identity, placement, and crypto — they do not replace or complicate the enqueue API.

```mermaid
flowchart LR
  Cust[Customer apps] -->|TLS + API key| API[Jobinn API]
  Human[Humans] -->|SSO Enterprise| Dash[Dashboard]
  API --> AuthZ
  AuthZ --> Cell[Regional cell Postgres/Redis/S3]
```

---

## 6. Folder Structure

```text
docs/11-enterprise/10-procurement-security-packet.md  # this file
docs/10-security/05-enterprise-security-review-packet.md
# Customer-facing PDF export is Legal/GTM-owned outside repo
```

---

## 7. Component Hierarchy

N/A (questionnaire packet). Logical hierarchy: **Packet → Section answers → Source docs → Evidence IDs**.

---

## 8. Data Flow (how answers are maintained)

1. Engineering updates phase docs.  
2. Sec reviews delta vs this packet quarterly.  
3. Legal approves external wording.  
4. Solutions attaches PDF + SOC report when available.  
5. Gaps from real RFPs feed §18 backlog.

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant Buyer
  participant SE as Solutions Eng
  participant Packet as This packet
  participant Legal

  Buyer->>SE: SIG / CAIQ / custom sheet
  SE->>Packet: Map sections
  SE->>Legal: Escalations / Net-new claims
  SE-->>Buyer: Filled questionnaire + evidence index
```

---

## 10. Mermaid — Now vs Roadmap

```mermaid
flowchart TB
  subgraph Now["Documented baseline / MVP→GA path"]
    T[TLS + encryption at rest E0]
    I[Row-level tenancy + TEN tests]
    S[SM + IRSA secrets]
    D[Single-region Multi-AZ + PITR]
  end
  subgraph Roadmap["Enterprise program — phased"]
    SSO[SSO/SCIM]
    SOC[SOC 2]
    RES[Residency pins]
    DED[Dedicated cells]
    CMEK[CMEK/BYOK]
    HIP[HIPAA track]
  end
```

---

## 11. Database

Questionnaire stance: production job metadata and payloads live in **tenant-scoped Postgres rows** (`organization_id`, `project_id`) per P3-01. Default physical model is **shared database, logical isolation**; dedicated database/cluster available as Enterprise Plus roadmap SKU (P11-08). Redis is not system of record.

---

## 12. Interfaces

Evidence index fields (for SE tooling):

```ts
interface EvidenceRef {
  questionId: string;
  answerStatus: "now" | "roadmap" | "not_applicable";
  sourceDocs: string[]; // repo paths
  testIds?: string[];   // e.g. TEN-01
  owner: "security" | "engineering" | "legal" | "devops";
}
```

---

## 13. API Design

N/A. Admin APIs for audit export / residency / isolation / CMEK are described in enterprise feature docs when GA. Customer job APIs remain stable (PC-01).

---

## 14. Events

N/A for packet. Product audit events summarized in §15.7. Process events: packet revision, Legal approval, SE dry-run completion.

---

## 15. Questionnaire draft answers

> **Legend:** **NOW** = architecture/process as designed for product baseline or already specified for near-term ops. **ROADMAP** = Enterprise phased delivery per P0-11. **N/A** = not applicable to Jobinn’s processing.  
> **Legal gate:** Customer-facing use requires Legal approval.

### 15.1 Company & product overview

| # | Question (typical) | Draft answer | Status | Source |
|---|-------------------|--------------|--------|--------|
| Q1 | What is the product? | Jobinn is a managed background jobs platform. Developers enqueue work with `await jobs.enqueue(...)`, and Jobinn provides durable persistence, retries, scheduling, workers coordination, and observability. | NOW | Phase 0 vision; **PC-01** |
| Q2 | What customer data do you process? | Job metadata, customer-supplied payloads, account identity, billing metadata, and operational logs/metrics. Customers control payload contents and must not place regulated data (e.g. PHI) expecting HIPAA coverage until that program completes. | NOW | P0-11, P3 |
| Q3 | Where is the service hosted? | Cloud-hosted (AWS-oriented topology in Phase 2/9 docs); multi-AZ within a region. Multi-region pins are Enterprise roadmap. | NOW / ROADMAP | P2-14, P9, P11-07 |
| Q4 | Do you offer on-premises software? | No. On-prem / air-gapped appliance is out of scope. Dedicated data plane and private connectivity are cloud-hosted isolation options. | N/A / ROADMAP | P0-11 OUT, P11-08 |
| Q5 | Subprocessors? | Maintain a published subprocessors list (cloud provider, email, payments, error tracking as used). Legal owns the customer-facing list URL. | NOW | P0-11 packet; Legal |
| Q6 | Is the enqueue API different for Enterprise? | No. Enterprise adds identity, audit, residency, isolation, and crypto controls without changing the core enqueue DX (**PC-01**). | NOW | P0-11, Phase 11 README |

### 15.2 Architecture & data flow

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q7 | What is the system of record? | Postgres is the system of record for acknowledged jobs. Redis is a non-durable helper (leases/ready). Object storage holds large payloads. | NOW | P2-12, P3-01 |
| Q8 | Durability of enqueue ACK? | Acknowledged enqueue requires durable commit in the serving region cell (**RPO≈0 in region**). Cross-region failover is not sold as RPO≈0. | NOW | NFR-02, P2-15 MR-C1, P9-10 |
| Q9 | Trust boundaries? | Customer → TLS → AuthN (API key or human session/SSO) → AuthZ + tenant scope → regional data plane. See threat models. | NOW | P0-11 §5, P11-SEC-01 |
| Q10 | Environment separation? | Separated preview/staging/prod; production secrets isolated via Secrets Manager + IRSA. | NOW | P9-01, P9-08 |
| Q11 | Diagrams available? | Yes — architecture and data-flow diagrams in Phase 2, residency, dedicated, and security review packet. | NOW | P11-SEC-05 |

### 15.3 Encryption

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q12 | Encryption in transit? | TLS for public API and dashboard; cleartext denied. | NOW | P1-10, P9-08 |
| Q13 | Encryption at rest? | Cloud provider encryption / KMS-backed keys (E0). | NOW | P0-11 E0, P11-09 |
| Q14 | Customer-managed keys / BYOK? | CMEK (customer CMK with Jobinn grant) is Enterprise roadmap (E1). External BYOK patterns E2 where cloud allows. | ROADMAP | P0-11 E1–E2, P11-09 |
| Q15 | What happens if customer revokes CMEK? | Jobinn fails closed; resident ciphertext becomes unreadable, including backups that depend on that KEK. No silent escrow. Customers should rekey before revoke. | ROADMAP | P11-09 ADR-KM-003 |
| Q16 | Key rotation? | Platform secret rotation runbooks exist (P9-08). CMEK rotation when SKU ships. | NOW / ROADMAP | P9-08, P11-09 |
| Q17 | Are platform secrets under customer CMEK? | No. Platform secrets (DB credentials, peppers) stay in Jobinn Secrets Manager — separate trust domain. | NOW / ROADMAP | P9-08, P11-09 |
| Q18 | Does encryption change the enqueue API? | No (**PC-01**). | NOW | P11-09 |

### 15.4 Authentication & authorization

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q19 | Machine authentication? | Project API keys; hashed at rest; scoped permissions; revocable. | NOW | P1-10, P4 |
| Q20 | Human authentication (MVP)? | Email/session; HttpOnly cookies on dashboard. | NOW | P2-09 |
| Q21 | SSO (SAML/OIDC)? | Enterprise SKU; JIT provisioning patterns documented. | ROADMAP | P0-11 §4.1, P11-01 |
| Q22 | SCIM? | Phased after SSO. | ROADMAP | P0-11 §4.2, P11-02 |
| Q23 | RBAC model? | Deny-by-default. MVP: Owner / Member / Viewer. Enterprise expands roles (Org Admin, Auditor, etc.) without rewriting the permission engine. | NOW / ROADMAP | P1-10, P0-11, P11-SEC-02 |
| Q24 | MFA? | Via customer IdP when SSO enforced. | ROADMAP | P0-11 |
| Q25 | Cross-tenant access response? | Cross-tenant resource access returns **404** (not an existence oracle). | NOW | P10-09 ADR-ST-002 |
| Q26 | UI-only authorization? | No — server-side `authorize(permission, resource)` required. | NOW | P1-10, P11-SEC-02 |

### 15.5 Multi-tenancy & isolation

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q27 | Tenancy model? | Shared DB + row-level `organization_id` / `project_id`; repository-enforced (P3-01 ADR-TA-001). | NOW | P3-01 |
| Q28 | How do you prove isolation? | Automated suites **TEN-01..TEN-10** cover get/list/cancel/claim/complete/stats/UI/CLI/metrics isolation. | NOW | P10-09 §17.1 |
| Q29 | Dedicated infrastructure? | Dedicated data plane SKU before full private cloud OS. Shared control plane disclosed. | ROADMAP | P0-11, P11-08 |
| Q30 | Private networking? | IP allowlist interim; PrivateLink / PSC / Private Link-class phased. | ROADMAP | P11-08 |
| Q31 | On-prem private cloud? | Not offered. | N/A | P0-11 OUT |
| Q32 | Are tenancy predicates dropped on dedicated DBs? | No — retained for defense in depth and unified TEN suites. | ROADMAP | P11-08 ADR-PCD-004 |
| Q33 | Noisy neighbor? | Quotas on shared; dedicated data plane eliminates cross-org IO contention for that cell. | NOW / ROADMAP | P3-01, P11-08 |

### 15.6 Secure SDLC & supply chain

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q34 | Code review? | PR process; security checklist for sensitive changes. | NOW | P1-10 |
| Q35 | CI security scanners? | Secret scan, SAST, dependency/SCA, SBOM on images. | NOW | P10-09 §17.4, P9-04 |
| Q36 | Dependency policy? | Critical/High gate promote per policy. | NOW | P9-04, P10-09 ST-R10 |
| Q37 | Secrets in CI? | No production secrets in PR workflows; OIDC/IRSA patterns. | NOW | P9-08 |
| Q38 | GitHub Actions pinning? | SHA-pin Actions (supply-chain control). | NOW | P9-04 |
| Q39 | Container hardening? | Non-root images; scanned; SBOM attached. | NOW | P10-09 |

### 15.7 Logging, monitoring, audit

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q40 | Application logs? | Structured logs with secret redaction; leakage suite validates sentinels. | NOW | P1-07, P10-09 |
| Q41 | Customer audit export? | Enterprise audit UI/export (immutable audit roadmap). | ROADMAP | P0-11 §4.4, P11-04 |
| Q42 | Security monitoring? | SecOps/compliance hooks per P9-12. | NOW | P9-12 |
| Q43 | Are job payloads logged by default? | No. Payload logging is not default; advanced opt-in only. | NOW | P0-11 OUT |
| Q44 | SIEM integration? | Webhook/export patterns on Enterprise audit roadmap. | ROADMAP | P11-04 |

### 15.8 Vulnerability management & pentest

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q45 | Vulnerability intake? | Scanner + researcher + customer reports triaged with severity SLAs. | NOW | P9-12, P11-SEC-04 |
| Q46 | Critical fix SLA? | Target ≤ 7 days for Critical (illustrative; align P9-12). Critical blocks promote. | NOW | P0-11, P11-SEC-04 |
| Q47 | Penetration testing? | Annual minimum for Enterprise GA target; staging with synthetic tenants. | ROADMAP / program | P0-11 §8 |
| Q48 | Regression of findings? | Automatable findings → P10-09 test IDs within policy window (e.g. 14 days). | NOW (process) | P10-09 §30 |
| Q49 | Can TEN isolation failures be waived casually? | No — Staff Sec + Eng director required (ADR-ST-004). | NOW | P10-09 |

### 15.9 Incident response

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q50 | IR process? | Severity taxonomy, paging, customer communication templates. | NOW | P9-05, P9-10, P9-12 |
| Q51 | Sev-1 update cadence? | Target ≤ 15 min communications cadence (ops). | NOW | P9-10 |
| Q52 | Breach notification? | Contractual via DPA/MSA — Legal-owned timelines. | Legal | P0-11 |
| Q53 | Customer responsibilities? | Protect API keys; configure IdP; classify payloads appropriately. | NOW | Trust shared responsibility |

### 15.10 Business continuity & DR

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q54 | In-region HA? | Multi-AZ patterns for EKS/RDS-class components. | NOW | P2-14, P9-10 |
| Q55 | RPO for acknowledged jobs? | **RPO≈0 within home region** for ACK’d enqueues. | NOW | P9-10, P2-15 |
| Q56 | Backups / PITR? | Documented; catastrophic restore RTO placeholder ≤ 4h (in-region). | NOW | P9-09, MR-C6 |
| Q57 | Cross-region failover RPO? | Active-passive design; **RPO minutes** unless sync SKU sold. Never marketed as RPO≈0. | ROADMAP | P2-15, P9-10 |
| Q58 | Redis failure? | Rebuild from Postgres; Redis is not SoR. | NOW | P3-01, P9-10 |
| Q59 | DR game days? | Periodic restore drills; dedicated cells included once GA. | NOW / ROADMAP | P9-10, P11-08 |

### 15.11 Data residency & privacy

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q60 | MVP region? | Single region service initially. | NOW | MVP scope |
| Q61 | Customer region pin? | Project `home_region` selection under residency entitlement. | ROADMAP | P11-07, P2-15 |
| Q62 | Does all data stay in-region? | Job SoR/payloads yes for pin; Wave 1 may keep global identity/billing with **disclosure**. We do not claim “no data leaves region” while global control exists. | ROADMAP | P11-07 ADR |
| Q63 | GDPR? | DPA, subprocessors, DSAR process; EU pin roadmap. | NOW / ROADMAP | P0-11 §4.5 |
| Q64 | HIPAA? | **Roadmap only** until BAA + controls + architecture review complete. Do not place PHI expecting HIPAA coverage today. Jobinn does **not** claim HIPAA compliant in this packet. | ROADMAP | P0-11 §4.5 |
| Q65 | PCI? | Jobinn does not store card PAN; payments via Stripe-class provider. | N/A / NOW | P0-11 |
| Q66 | Cross-region replication? | Only with explicit org admin consent + audit. | ROADMAP | P0-11 §4.6, P11-07 |

### 15.12 Employee access & HR security

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q67 | Production access? | Least privilege; IRSA; break-glass audited. | NOW | P9-08, P9-12 |
| Q68 | Support access to customer data? | Time-bounded; audited; region/cell-aware when residency/dedicated ship. Dual control on dedicated break-glass. | NOW / ROADMAP | P11-07, P11-08 |
| Q69 | Background checks? | Per company HR policy (attach HR exhibit). | Process | GTM/HR |
| Q70 | Security training? | Per company policy; SecOps onboarding includes this packet + threat models. | Process | Sec |

### 15.13 Physical & environmental

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q71 | Data centers? | Inherited from cloud provider compliance reports (shared responsibility). | NOW | Cloud provider |
| Q72 | Media destruction? | Provider controls + Jobinn logical wipe / crypto-shred on deprovision. | NOW / ROADMAP | P11-08 |
| Q73 | Physical penetration of Jobinn offices? | Not a substitute for cloud controls; office security per company policy. | Process | GTM |

### 15.14 Dedicated / private cloud / BYOK (sales-assisted)

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q74 | Dedicated data plane? | Enterprise Plus phased SKU; isolates PG/Redis/S3 for an org; shared control disclosed. | ROADMAP | P11-08 |
| Q75 | Full private stack? | Strategic only (high COGS). | ROADMAP | P11-08 |
| Q76 | PrivateLink? | Phased GA; IP allowlist interim. | ROADMAP | P11-08 |
| Q77 | Lead time for dedicated cell? | Target ≤ 10 business days standard; rush contractual — not same-day. | ROADMAP | P11-08 NFR |
| Q78 | BYOK/CMEK? | Phased E1+. Revoke = unreadable. | ROADMAP | P11-09 |
| Q79 | Does dedicated imply HIPAA? | **No.** HIPAA is a separate gated program. | ROADMAP | P0-11 |

### 15.15 Change management & capacity

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q80 | How are production changes deployed? | CI/CD with promote gates; canary patterns per DevOps docs. | NOW | P9-04 |
| Q81 | Customer notification of maintenance? | Per SLA/MSA; Enterprise support tiers define channels. | NOW / ROADMAP | P0-11 §4.8–4.9 |
| Q82 | Capacity / rate limits? | Quotas and rate limits protect multi-tenant fairness; dedicated cells sized by contract. | NOW / ROADMAP | P3, P11-08 |

### 15.16 AI / model training (if asked)

| # | Question | Draft answer | Status | Source |
|---|----------|--------------|--------|--------|
| Q83 | Do you train foundation models on customer job payloads? | Default stance: **no** training on customer payloads for third-party foundation models. Any future AI features require explicit product docs and opt-in — escalate to Legal/Product. | NOW (policy intent) | Product / Legal |
| Q84 | Do support engineers use customer payloads in AI tools? | Forbidden without approved tooling and redaction policy — escalate. | Process | Sec |

### 15.17 Evidence quick map (P0-11 §4.10)

| Packet item | Where in answers / docs |
|-------------|-------------------------|
| Architecture overview | §15.1–15.2; Phase 2 |
| Data flow diagrams | §5; P11-07; threat models |
| Encryption | §15.3; P11-09 |
| AuthN/Z | §15.4; P11-SEC-02 |
| Multi-tenancy | §15.5; P3-01; TEN-01..10 |
| SDLC / vuln | §15.6–15.8; P11-SEC-03/04 |
| IR | §15.9 |
| BCP/RPO-RTO | §15.10 |
| Subprocessors | Legal list |
| Pentest exec summary | When available — Sec |
| SOC report | When available — Compliance |
| DPA/MSA policy | Legal |

---

## 16. Performance

Packet maintenance: quarterly review ≤ 2 eng-days. Questionnaire turnaround target ≤ 5 business days for standard SIG Lite using this packet. Deep CAIQ may take longer with Legal.

---

## 17. Testing

Validate packet accuracy by sampling ≥ 20 questions against source docs each quarter. Isolation claims must still match TEN-01..10. Do not cite HIPAA as tested/GA. SE dry-run: fill SIG Lite using only this packet + P11-SEC-05 without inventing claims.

---

## 18. Future Expansion

- CAIQ full spreadsheet export.  
- Trust center website.  
- Continuous control monitoring excerpts.  
- SOC 2 report attachment workflow.  
- HIPAA questionnaire addendum **only after** program gate.  
- Automated evidence linker from `EvidenceRef`.  

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Legal review of §15 language |
| 2 | Subprocessors list URL |
| 3 | Evidence binder ([`../10-security/05-...`](../10-security/05-enterprise-security-review-packet.md)) |
| 4 | SE training on Now/Roadmap + PC-01 |
| 5 | First pilot questionnaire dry-run |
| 6 | Iterate from real RFPs |

---

## 20. Review Checklist

- [x] Decisions/tradeoffs recorded (ADR-PROC-001/002)
- [x] Mermaid diagrams present
- [x] Interfaces (EvidenceRef) specified
- [x] Error handling N/A noted; observability of packet process covered
- [x] Security and multi-tenancy answers cite P3-01 + TEN-01..10
- [x] DR honesty (RPO≈0 vs minutes) covered
- [x] Extensibility / trust center future noted
- [x] No implementation code
- [x] Cross-links valid to P0-11, P2-15, P3, P9-08/10/12, P10-09, P11-07/08/09
- [x] HIPAA roadmap only — no GA promise
- [x] SOC 2 not overclaimed
- [x] Legal approval pending flagged for customer-facing use
- [x] PC-01 enqueue DX preserved in answers
- [x] Questionnaire sections expanded (≥ SIG Lite coverage intent)

---

## 21. SE playbook (short)

1. Map buyer sheet sections → §15 tables.  
2. Label every answer NOW / ROADMAP / N/A.  
3. Attach TEN-01..10 for isolation questions.  
4. For DR: say in-region RPO≈0; cross-region minutes.  
5. For HIPAA: roadmap only — offer compliance roadmap doc, not BAA.  
6. Escalate net-new claims to Legal + Sec before sending.  
7. Version the filled sheet; store under NDA workspace (not eng git).

---

## 22. Forbidden phrases (unless Legal unlocks)

- “HIPAA compliant” / “BAA available” (until program complete)  
- “SOC 2 Type II certified” (until report in hand)  
- “RPO zero across regions” / “instant global failover”  
- “Air-gapped private cloud appliance”  
- “Data never leaves your region” (while global control plane holds identity/billing)  
- “Pentest proves HIPAA”  

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial procurement questionnaire draft from docs |
| 0.2 | 2026-09-09 | Expanded Q&A (§15.1–15.17); PC-01; forbidden phrases; SE playbook |
