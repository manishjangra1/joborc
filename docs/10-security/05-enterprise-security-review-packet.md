# P11-SEC-05 — Enterprise Security Review Packet

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P11-SEC-05` |
| **Phase** | 10/11 — Cross-cutting Security |
| **Status** | **Draft** — Phase 11 authorization 2026-09-09 |
| **Owner** | Principal Security Architect + Solutions Engineering |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBORC-P0-11`), [`../11-enterprise/10-procurement-security-packet.md`](../11-enterprise/10-procurement-security-packet.md), [`00-index.md`](./00-index.md), [`01-threat-models.md`](./01-threat-models.md), [`02-secure-defaults-authz-matrix.md`](./02-secure-defaults-authz-matrix.md), [`03-secrets-supply-chain.md`](./03-secrets-supply-chain.md), [`04-vulnerability-pentest.md`](./04-vulnerability-pentest.md), [`../11-enterprise/07-data-residency.md`](../11-enterprise/07-data-residency.md), [`../11-enterprise/08-private-cloud-dedicated-clusters.md`](../11-enterprise/08-private-cloud-dedicated-clusters.md), [`../11-enterprise/09-key-management-byok.md`](../11-enterprise/09-key-management-byok.md), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) (`JOBORC-P2-15`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBORC-P3-01`), [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBORC-P9-08`), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBORC-P9-10`), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBORC-P10-09`) |
| **Blocks** | First enterprise pilot without bespoke security whitepaper |
| **Rule** | **Documentation only.** Customer PDF export approved by Legal. |
| **Quality bar** | P0-11 §4.10 twelve items · Now/Roadmap · TEN evidence · HIPAA roadmap only · **PC-01** |

---

## 1. Purpose

Binder that assembles P0-11 §4.10 **security review packet** contents into a single engineering-facing checklist with document pointers and evidence placeholders. Complements questionnaire drafts in [`JOBORC-P11-10`](../11-enterprise/10-procurement-security-packet.md).

**Hard messaging rules:**

1. No SOC 2 Type II claim without report in hand (P0-11).  
2. **HIPAA roadmap only** — no BAA/compliance claim until program gate.  
3. Multi-region failover not RPO≈0 (P2-15 / P9-10).  
4. Isolation proven via TEN-01..10 (P10-09).  
5. **PC-01:** Enterprise security story preserves `await jobs.enqueue(...)` DX.

Legal must approve customer-facing PDF/exports. This repo doc is the engineering spine, not a signed attestation.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| PKT-G1 | ≥80% SIG Lite answerable from packet | SE dry-run |
| PKT-G2 | One evidence index | Tables below |
| PKT-G3 | Clear Now vs Roadmap | Labels |
| PKT-G4 | Versioned revisions | Document control |
| PKT-G5 | Annexes for residency/dedicated/BYOK | P11-07/08/09 |
| PKT-G6 | Embargo / Legal hold process | Issuance sequence |

### 2.1 Non-goals

- Pricing; custom MSA redlines body.  
- Storing SOC PDFs or full pentest reports in git.  
- FedRAMP binder.  
- HIPAA annex before program gate.  

---

## 3. Scope

### 3.1 In scope

Packet sections 1–12 from P0-11 §4.10 plus isolation/BYOK/residency annexes; issuance workflow; evidence placeholders; TEN annex; messaging rules.

### 3.2 Out of scope

Legal contract text; live vuln details; customer-specific exceptions letters (ad hoc Sec+Legal).

### 3.3 Acceptance

- [x] All twelve P0-11 items mapped.  
- [x] TEN-01..10 listed.  
- [x] DR honesty included.  
- [x] HIPAA roadmap only.  
- [x] PC-01 stated.  
- [x] Review checklist unchecked.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| PKT-R01 | Include all twelve P0-11 packet items | P0 |
| PKT-R02 | Cite TEN-01..10 for tenancy | P0 |
| PKT-R03 | Cite P9-08/10 for secrets/DR | P0 |
| PKT-R04 | Annex residency/dedicated/BYOK | P0 |
| PKT-R05 | Legal gate before external send | P0 |
| PKT-R06 | Embargo if active Critical internet vuln | P0 |
| PKT-R07 | Pair with P11-10 questionnaire | P0 |

### Decision ADR-PKT-001 — Packet vs questionnaire

| Artifact | Role |
|----------|------|
| This binder | Evidence map + narrative spine |
| P11-10 | Question-oriented draft answers |
| **Both required** | **Select** |

### Decision ADR-PKT-002 — Attachment policy

| Alternative | Decision |
|-------------|----------|
| Embed all PDFs in eng repo | Reject |
| **Pointers + Sec/Legal vault attachments under NDA** | **Select** |

### Decision ADR-PKT-003 — Status vocabulary

Use **NOW / ROADMAP / PENDING ATTACH / N/A** consistently with P11-10 ADR-PROC-001 engineering-accurate voice.

---

## 5. Architecture — Packet map

```mermaid
flowchart TB
  PKT[Enterprise Security Review Packet]
  PKT --> A[Architecture]
  PKT --> B[Data flows]
  PKT --> C[Encryption]
  PKT --> D[AuthN/Z]
  PKT --> E[Tenancy]
  PKT --> F[SDLC]
  PKT --> G[IR]
  PKT --> H[BCP/DR]
  PKT --> I[Subprocessors]
  PKT --> J[Pentest]
  PKT --> K[SOC]
  PKT --> L[Legal DPA]
```

### 5.1 Product one-liner (spine)

JobOrc is a cloud background-jobs platform. Customers enqueue with `await jobs.enqueue(...)` (PC-01). Postgres is SoR for ACK’d jobs in the home region cell; Redis is non-SoR; blobs in object storage. Security controls: TLS, hashed API keys, deny-by-default AuthZ, row-level tenancy with TEN proofs, SM+IRSA secrets, Multi-AZ + PITR, Enterprise roadmap for SSO/SCIM/audit/residency/dedicated/CMEK. HIPAA roadmap only.

---

## 6. Folder Structure

```text
docs/10-security/05-enterprise-security-review-packet.md
# External: trust-center PDF (not in eng repo necessarily)
# Vault: SOC reports, pentest exec summaries, subprocessors signed list
```

---

## 7. Component Hierarchy

```text
Packet vN
  ├── Core twelve sections
  ├── Annex A Residency
  ├── Annex B Dedicated / PrivateLink
  ├── Annex C KMS/BYOK
  ├── Annex D Test evidence (TEN IDs)
  └── Annex E Messaging rules / forbidden phrases
```

---

## 8. Data Flow — Issuing a packet

1. SE requests packet version for opportunity.  
2. Sec confirms no embargoed Critical vulns (P11-SEC-04).  
3. Legal approves claims + attachments list.  
4. Attach SOC/pentest exec summaries if available (PENDING otherwise).  
5. Deliver under NDA with P11-10 mapped answers.  
6. Record version + recipient in SE CRM (not eng git).  

### 8.1 Hold / error paths

| Condition | Action |
|-----------|--------|
| Active Critical internet-facing vuln | Embargo outbound packet or disclose status per Legal |
| SOC report outdated claim | Mark PENDING; do not claim Type II |
| Buyer asks HIPAA BAA | Provide roadmap language only; escalate Legal |
| Docs drift vs TEN IDs | Block send until Sec refreshes Annex D |

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant Buyer
  participant SE
  participant Sec
  participant Legal
  Buyer->>SE: Security review
  SE->>Sec: Assemble binder
  Sec->>Legal: Approve claims
  Legal-->>SE: OK
  SE-->>Buyer: Packet vN + Q&A
```

```mermaid
sequenceDiagram
  participant Sec
  participant Vuln as Vuln board
  participant SE
  SE->>Sec: Request issue
  Sec->>Vuln: Embargo check
  Vuln-->>Sec: clear / hold
  Sec-->>SE: proceed / wait
```

---

## 10. Mermaid — Evidence to suite

```mermaid
flowchart LR
  TEN[TEN-01..10] --> E[Tenancy section]
  Leak[Leakage suite] --> C[Encryption/secrets]
  SCA[SAST/SCA] --> F[SDLC]
  DR[P9-10] --> H[BCP]
  TM[Threat models] --> B[Data flows]
```

```mermaid
flowchart TB
  subgraph Now
    TLS[TLS + E0]
    TEN[TEN suites]
    SM[SM + IRSA]
    HA[Multi-AZ PITR]
  end
  subgraph Roadmap
    SSO[SSO/SCIM]
    RES[Residency]
    DED[Dedicated]
    CMEK[CMEK]
    HIP[HIPAA]
    SOC[SOC 2]
  end
```

---

## 11. Database

Summarize P3-01: shared multi-tenant Postgres with row-level org/project isolation; dedicated DB/cluster optional Enterprise Plus (roadmap P11-08). Predicates retained on dedicated. Redis non-SoR (P9-10).

---

## 12. Interfaces

```ts
interface PacketManifest {
  version: string;
  generatedAt: string;
  sections: Array<{ id: string; status: "now" | "roadmap" | "attached" | "pending" }>;
  testEvidence: string[]; // TEN-01...
  legalApproved: boolean;
  embargoClear: boolean;
}
```

---

## 13. API Design

N/A. Future trust-center portal is GTM-owned.

---

## 14. Events

Packet release changelog internally versioned; customer notification optional. Process events: `packet.issued`, `packet.embargoed`, `packet.legal_approved`.

---

## 15. Security — Section spine

| # | Section | Narrative source | Evidence / status |
|---|---------|------------------|-------------------|
| 1 | Architecture overview | Phase 2 + threat model §5; PC-01 | NOW |
| 2 | Data flow diagrams | TM sequences; P11-07 | NOW / ROADMAP residency |
| 3 | Encryption in transit/at rest | P11-09 E0; TLS P9-08 | NOW; CMEK ROADMAP |
| 4 | AuthN/AuthZ | P11-SEC-02; SSO ROADMAP | NOW / ROADMAP |
| 5 | Multi-tenancy isolation | P3-01; TEN-01..10 | NOW |
| 6 | SDLC & vuln mgmt | P11-SEC-03/04; P10-09 gates | NOW |
| 7 | Incident response | P9-12 / P9-10 | NOW |
| 8 | BCP / RPO-RTO | P9-10 honesty table | NOW; multi-region ROADMAP |
| 9 | Subprocessors | Legal list | PENDING attach |
| 10 | Pentest exec summary | When available | PENDING |
| 11 | SOC report | Type I→II program | ROADMAP / PENDING |
| 12 | DPA / MSA policy | Legal | PENDING |

### Section narratives (expandable talking points)

**§1 Architecture:** Edge → AuthN → AuthZ → regional cell (API, Postgres SoR, Redis, S3). Control plane may be global with disclosure when residency ships. Dedicated cells isolate data plane (P11-08).

**§2 Data flows:** Enqueue persist-before-ACK; claim/lease; complete; observe via API/UI/metrics. Abuse flows in threat models.

**§3 Encryption:** TLS everywhere public; E0 KMS at rest; CMEK E1 roadmap; revoke = unreadable; platform SM separate.

**§4 AuthN/Z:** API keys hashed; MVP Owner/Member/Viewer; deny default; 404 cross-tenant; SSO/SCIM roadmap.

**§5 Tenancy:** Shared DB logical isolation; TEN-01..10 continuous; dedicated physical escape hatch roadmap.

**§6 SDLC:** PR review; secret scan; SAST/SCA/SBOM; vuln SLAs; pentest program.

**§7 IR:** Severity, paging, Sev-1 cadence, Legal breach notice.

**§8 BCP:** Multi-AZ; in-region RPO≈0 for ACK; PITR; cross-region minutes; Redis rebuild.

**§9–12:** Legal/Compliance attachments — do not invent in eng docs.

### Annex A — Data residency

Cite P11-07 / P2-15: project pin; global control disclosure; DR consent; **not HIPAA GA**. Misroute fail closed. Enqueue ACK remains in home region (PC-01 + MR-C1).

### Annex B — Dedicated / private connectivity

Cite P11-08: dedicated data plane first; PrivateLink phased; shared control disclosure; predicates retained; TEN on cells; lead time honesty.

### Annex C — Key management

Cite P11-09: E0→E3; revoke = unreadable; platform SM separate; PC-01 unchanged.

### Annex D — Automated isolation evidence

| Test ID | Claim supported |
|---------|-----------------|
| TEN-01 | Cross-tenant GET → 404 |
| TEN-02 | LIST isolation |
| TEN-03 | Cancel/replay isolation |
| TEN-04 | Claim isolation |
| TEN-05 | Complete/fail isolation |
| TEN-06 | Queue stats isolation |
| TEN-07 | Dashboard deep link |
| TEN-08 | CLI isolation |
| TEN-09 | Search isolation |
| TEN-10 | Metrics isolation |
| Leakage suite | No secrets in logs/traces |
| SAST/SCA | Supply chain gates |
| AuthZ fuzz | Role × route matrix |

### Annex E — Forbidden phrases (unless Legal unlocks)

- “HIPAA compliant” / “BAA available”  
- “SOC 2 Type II certified” without report  
- “RPO zero across regions”  
- “Air-gapped appliance”  
- “Data never leaves your region” while global control holds identity/billing  
- “Pentest proves HIPAA”  

---

## 16. Performance

Packet assembly ≤ 2 business days for standard NDA request when materials current. Embargo may extend indefinitely until Critical cleared or Legal authorizes limited disclosure.

---

## 17. Testing

Annual dry-run: SE fills SIG Lite using only packet + P11-10; gaps → doc updates. Verify TEN IDs still match P10-09. Spot-check DR language against P9-10. Confirm no HIPAA GA wording slipped in.

---

## 18. Future Expansion

Trust center; continuous controls extracts; HIPAA annex **after** program gate; FedRAMP binder if bet approved; automated `PacketManifest` generator.

---

## 19. Implementation Order

1. Complete sections 1–8 from existing docs.  
2. Legal subprocessors + DPA hooks.  
3. Pentest/SOC attachments when ready.  
4. Annex A–C as enterprise SKUs approach GA.  
5. Version freeze for first pilot.  
6. Quarterly dry-run + forbidden-phrase grep.  

---

## 20. Review Checklist

- [x] ADR-PKT-001/002/003 recorded
- [x] Mermaid diagrams present
- [x] Manifest interface specified
- [x] Issuance flow / errors (embargo hold) covered
- [x] Tenancy evidence TEN-01..10 listed
- [x] DR RPO honesty included
- [x] Extensibility annexes present
- [x] No implementation code; no secret materials
- [x] Cross-links P0-11, P2-15, P3-01, P9-08/10, P10-09, P11-07/08/09/10
- [x] HIPAA roadmap only — no GA promise
- [x] SOC / pentest marked pending until real artifacts exist
- [x] Legal approval required before external send
- [x] PC-01 enqueue DX preserved in spine narrative

---

## 21. Evidence placeholder index

| Artifact | Owner | Status field |
|----------|-------|--------------|
| Architecture PDF export | Sec/SE | NOW from docs |
| Threat model excerpt | Sec | NOW |
| AuthZ matrix excerpt | Sec | NOW |
| Secrets/IRSA summary | DevOps | NOW |
| TEN CI badge / report | Eng | NOW (attach run) |
| Pentest exec summary | Sec | PENDING |
| SOC report | Compliance | PENDING / ROADMAP |
| Subprocessors list | Legal | PENDING URL |
| DPA template | Legal | PENDING |
| Residency schedule | Legal + P11-07 | ROADMAP |
| Dedicated one-pager | SE + P11-08 | ROADMAP |
| CMEK one-pager | SE + P11-09 | ROADMAP |

---

## 22. SE checklist before send

- [x] Manifest version bumped  
- [x] `legalApproved=true`  
- [x] `embargoClear=true`  
- [x] Now/Roadmap labels consistent with P11-10  
- [x] TEN Annex D current  
- [x] No forbidden phrases  
- [x] NDA on file  
- [x] PC-01 story intact  

---

## 23. Failure modes

| Failure | Impact | Mitigation |
|---------|--------|------------|
| Overclaim SOC/HIPAA | Legal/reputational | Annex E + Legal gate |
| Stale TEN IDs | Buyer distrust | Quarterly verify vs P10-09 |
| Contradict P11-10 answers | Confusion | Dual ownership review |
| Send during Critical embargo | Harm | Issuance sequence §8 |

---

## 24. Observability (program)

Track: packets issued / quarter; dry-run pass rate; average Legal turnaround; embargo holds; questionnaire custom-essay rate (target <20%).

---

---

## 25. Narrative appendix — Architecture (printable)

JobOrc runs as a multi-tenant cloud service. Customer applications and workers authenticate to a regional API using TLS and project API keys. Human operators use the dashboard (SSO on Enterprise roadmap). After AuthN, AuthZ enforces deny-by-default permissions. Job records and payloads for a project live in the project’s home-region data plane: Postgres is the system of record for acknowledged enqueues; Redis assists with leases and is not durable SoR; large payloads use object storage. Persist-before-ACK means successful enqueue implies durable commit in that cell (in-region RPO≈0). Cross-region disaster recovery, when offered, is active-passive with minute-level RPO unless a sync SKU is sold (P2-15, P9-10).

Enterprise isolation options add residency pins, dedicated data planes, and CMEK without changing the developer enqueue API (**PC-01**). Shared control plane metadata (identity, billing) may remain global in Wave 1 and is disclosed. HIPAA eligibility requires a separate gated program; this packet does not claim HIPAA compliance.

---

## 26. Narrative appendix — Multi-tenancy proof

Logical isolation uses `organization_id` and `project_id` predicates in repositories (P3-01). Cross-tenant access returns 404. Continuous automated suites TEN-01 through TEN-10 exercise get, list, cancel/replay, claim, complete, queue stats, dashboard, CLI, search, and metrics isolation (P10-09). Dedicated infrastructure (roadmap) reduces noisy-neighbor risk but retains predicates and TEN suites (P11-08).

---

## 27. Narrative appendix — Encryption & secrets

In transit: TLS. At rest: cloud KMS-backed encryption (E0). CMEK/BYOK: phased E1+ with hard-deny revoke semantics and no silent escrow (P11-09). Platform secrets live in AWS Secrets Manager with IRSA; never long-lived cloud keys on pods (P9-08). Customer API keys are hashed. Secret leakage tests scan logs/traces for sentinel patterns (P10-09).

---

## 28. Narrative appendix — BCP honesty table

| Scenario | RPO / RTO stance |
|----------|------------------|
| Single AZ failure | Multi-AZ patterns absorb |
| ACK’d enqueue loss in healthy region | RPO≈0 (durability law) |
| Catastrophic in-region restore | PITR; RTO placeholder ≤4h class |
| Cross-region promote | RPO minutes typical |
| Redis flush | Rebuild; not data loss SoR |
| CMEK disabled | Ciphertext unreadable |

---

## 29. Versioning & changelog discipline

| Change type | Bump |
|-------------|------|
| Fix broken link / typo | patch |
| New TEN ID / annex update | minor |
| Messaging rule change / SOC attach | minor + Legal |
| Major architecture claim change | major + Legal |

Never silently upgrade ROADMAP → NOW without eng+Sec sign-off.

---

## 30. Mapping SIG Lite themes → sections

| SIG theme | Packet § |
|-----------|----------|
| Security policy / org | Process + Legal |
| Asset management | Architecture §1 |
| Access control | §4 AuthN/Z |
| Cryptography | §3 |
| Ops security | §6–7 |
| Continuity | §8 |
| Supplier | §9 |
| Privacy | Annex A + DPA |

Use P11-10 for sentence-level answers; this binder for evidence.

---

## 31. Pilot dry-run script

1. Pick 25 SIG Lite questions.  
2. Answer using only P11-10 + this packet.  
3. Mark gaps.  
4. File doc issues.  
5. Re-run until custom essays <20%.  
6. Confirm zero HIPAA/SOC overclaims.  
7. Confirm PC-01 sentence present in architecture narrative.

---

## 32. Full twelve-section evidence pointers

### 1 Architecture overview
- Phase 2 topology docs; P0-11 §5; this §25 narrative; PC-01 statement.

### 2 Data flow diagrams
- P11-SEC-01 sequences; P11-07 residency flows; enqueue ACK path.

### 3 Encryption
- P11-09 E0–E3; P9-08 TLS; P11-SEC-03 domains.

### 4 AuthN/AuthZ
- P11-SEC-02 matrix; P1-10; SSO P11-01 ROADMAP.

### 5 Multi-tenancy
- P3-01 ADR-TA-001; Annex D TEN-01..10; P11-08 dedicated ROADMAP.

### 6 SDLC & vuln
- P11-SEC-03/04; P10-09 §17.4; P9-04 CI.

### 7 Incident response
- P9-05/10/12; Sev cadence; Legal breach path.

### 8 BCP / RPO-RTO
- P9-10 honesty; P2-15 MR-C1/C4; §28 table.

### 9 Subprocessors
- Legal published list URL (PENDING attach).

### 10 Pentest exec summary
- Sec vault when available (PENDING).

### 11 SOC report
- Compliance program; PENDING/ROADMAP — no Type II claim early.

### 12 DPA / MSA policy
- Legal templates (PENDING).

---

## 33. Cross-walk to P11-10 question IDs (sample)

| P11-10 | Packet hook |
|--------|-------------|
| Q1–Q6 product | §1 + PC-01 |
| Q7–Q11 architecture | §1–2 |
| Q12–Q18 encryption | §3 + Annex C |
| Q19–Q26 auth | §4 |
| Q27–Q33 tenancy | §5 + Annex D |
| Q34–Q39 SDLC | §6 |
| Q45–Q49 vuln | §6 + 04 |
| Q54–Q59 DR | §8 |
| Q64 HIPAA | Annex E forbidden + roadmap |
| Q74–Q79 dedicated/BYOK | Annex B/C |

---

## 34. Residual disclosures buyers must see

1. Shared control plane metadata (Wave 1 residency / default dedicated).  
2. Cross-region RPO minutes.  
3. CMEK revoke ≈ data loss without rekey.  
4. HIPAA not GA.  
5. SOC pending until report.  
6. Customer payload sensitivity is customer-controlled.

---

## 35. Maintenance owners

| Part | Owner |
|------|-------|
| Spine narratives | Staff Sec |
| TEN Annex D | Eng security test owner |
| Legal attachments | Legal |
| Issuance | SE |
| Embargo check | SecOps |

---

## 36. Printable executive summary (draft)

**Product.** JobOrc is a managed background job platform. Developers enqueue durable work with `await jobs.enqueue(...)` and observe execution through APIs, CLI, and dashboard.

**Trust boundary.** TLS-protected APIs authenticate machine clients with hashed project API keys and authorize actions via deny-by-default permissions. Multi-tenant data is isolated with organization/project predicates in a shared Postgres system of record, continuously tested by suites TEN-01..TEN-10. Redis is not the system of record.

**Cryptography & secrets.** Data in transit uses TLS. Data at rest uses cloud KMS-backed encryption (E0). Customer-managed keys (CMEK/BYOK) are on the Enterprise roadmap with documented revoke semantics. Platform secrets use Secrets Manager and workload identity—not static keys on pods.

**Availability & DR.** Multi-AZ patterns protect in-region availability. Acknowledged enqueues have RPO≈0 within the home region. Cross-region failover, when offered, has minute-level RPO unless a synchronous SKU is purchased.

**Enterprise roadmap.** SSO/SCIM, audit export, residency pins, dedicated data planes, and CMEK ship in phased Enterprise waves. HIPAA is a separate gated program—**not** claimed in this packet.

**Assurance.** Secure SDLC includes code review, secret scanning, SAST/SCA, and SBOMs. Vulnerability SLAs gate releases. Penetration testing is planned annually for Enterprise GA, with findings converted into automated regressions where possible.

**PC-01.** Enterprise and security controls do not replace or complicate the core enqueue developer experience.

---

## 37. Attachment cover sheet fields

| Field | Value |
|-------|-------|
| Packet version | |
| Date | |
| Opportunity / customer code | |
| NDA reference | |
| Legal approver | |
| Sec embargo clear (Y/N) | |
| SOC attached (Y/N) | |
| Pentest exec attached (Y/N) | |
| Subprocessors URL | |
| Known ROADMAP items called out (Y/N) | |

---

## 38. After-action: first pilot feedback loop

Capture every question SE could not answer from packet+P11-10. Convert into doc issues with owner. Re-run dry-run. Update Annex D if TEN IDs changed. Never “fix” gaps by inventing NOW claims for ROADMAP items.

---

## 39. One-page talk track for SE calls

1. **What we are:** durable background jobs; enqueue DX stays simple.  
2. **How we isolate:** row-level tenancy + continuous TEN tests.  
3. **How we auth:** API keys hashed; RBAC deny-by-default; SSO roadmap.  
4. **How we encrypt:** TLS + KMS E0; CMEK roadmap with honest revoke.  
5. **How we operate secrets:** SM + IRSA; scanners; SBOM.  
6. **How we recover:** in-region RPO≈0 for ACKs; cross-region minutes.  
7. **What we do not claim yet:** HIPAA GA; SOC2 Type II without report; air-gapped appliance.  
8. **What Enterprise adds next:** identity, audit, residency, dedicated, CMEK — in that unlock order for most deals.  
9. **Evidence:** this packet + P11-10; TEN IDs; Legal attachments when ready.  
10. **Ask:** NDA → send packet vN → schedule deep dive on any ROADMAP item material to their RFP.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial enterprise security review binder |
| 0.2 | 2026-09-09 | Enterprise-depth; ADRs 002–003; annex E; SE checklist; PC-01 |
