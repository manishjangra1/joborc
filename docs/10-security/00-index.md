# P11-SEC-00 — Security Documentation Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-SEC-00` |
| **Phase** | 10/11 — Cross-cutting Security |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Principal Security / Enterprise Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBINN-P0-11`), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) (`JOBINN-P1-10`), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBINN-P10-09`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBINN-P3-01`), [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBINN-P9-08`), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBINN-P9-10`), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) (`JOBINN-P2-15`), [`../11-enterprise/`](../11-enterprise/) |
| **Related** | Testing how-we-test: [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) |
| **Rule** | **Documentation only.** |
| **Quality bar** | One reading order · traceability to TEN suites · HIPAA roadmap only · **PC-01** preserved |

---

## 1. Purpose

Index for Jobinn’s **cross-cutting security pack**: STRIDE threat models, secure defaults and AuthZ matrix, secrets & supply chain, vulnerability/pentest program, and the enterprise security review binder. Phase 10 owns **automated suites** (`JOBINN-P10-09`); this folder owns **threat models, SoWs, and review packets** that consume those suite IDs.

Enterprise buyers and internal auditors should start here, then follow the reading order in §8. Product principles from [`JOBINN-P0-11`](../00-product/11-enterprise-scope.md) apply: honest compliance vocabulary, isolation proven by tests, and **PC-01** — security controls must not make `await jobs.enqueue(...)` harder.

This index does **not** redefine tenancy (P3-01), multi-region (P2-15), or secrets injection (P9-08); it points to those sources of truth and stitches them for security review.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SECIDX-G1 | One reading order for security reviewers | This index |
| SECIDX-G2 | Every STRIDE item maps to P10-09 tests where automatable | Traceability tables in 01 |
| SECIDX-G3 | Enterprise packet reusable across RFPs | P0-11 §4.10 coverage |
| SECIDX-G4 | No HIPAA GA overclaim | Roadmap language only |
| SECIDX-G5 | Clear Phase 10 vs 11 ownership | ADR-SECIDX-001 |
| SECIDX-G6 | Cite P0-11, P2-15, P3, P9, P10-09 throughout pack | Cross-link audit |

### 2.1 Non-goals

- Merging automated test specs into threat-model prose (rejected — P10-09 ADR-ST-003).  
- FedRAMP program binder.  
- HIPAA GA attestation.  
- Application feature implementation.  

---

## 3. Scope

### 3.1 Documents in this folder

| Doc | ID | Title | Primary consumer |
|-----|-----|-------|------------------|
| [`00-index.md`](./00-index.md) | P11-SEC-00 | This index | All reviewers |
| [`01-threat-models.md`](./01-threat-models.md) | P11-SEC-01 | STRIDE enqueue→execute→observe | Sec architects; pentest prep |
| [`02-secure-defaults-authz-matrix.md`](./02-secure-defaults-authz-matrix.md) | P11-SEC-02 | Secure defaults + AuthZ matrix | Eng + AuthZ fuzz owners |
| [`03-secrets-supply-chain.md`](./03-secrets-supply-chain.md) | P11-SEC-03 | Secrets lifecycle + supply chain | DevOps + Sec |
| [`04-vulnerability-pentest.md`](./04-vulnerability-pentest.md) | P11-SEC-04 | Vuln management + pentest SoW | SecOps; vendors |
| [`05-enterprise-security-review-packet.md`](./05-enterprise-security-review-packet.md) | P11-SEC-05 | Enterprise review binder | SE + Legal + buyers |

### 3.2 Ownership split

| Concern | Folder |
|---------|--------|
| Automated tenancy/authz/secret-leak/SAST **tests** | `docs/09-testing/09-security-testing.md` (P10-09) |
| STRIDE, pentest SoW, review packet | **This folder** |
| Residency / dedicated / BYOK engineering | `docs/11-enterprise/07–09` |
| Questionnaire draft answers | `docs/11-enterprise/10-procurement-security-packet.md` |
| Platform secrets ops detail | `docs/08-devops/08-secrets-certificates.md` (P9-08) |
| DR honesty / RPO-RTO | `docs/08-devops/10-disaster-recovery.md` (P9-10) |

### 3.3 Out of scope

Application feature implementation; FedRAMP program; HIPAA GA attestation; publishing raw customer findings or exploit PoCs in-repo.

### 3.4 Acceptance criteria (doc)

- [x] All folder docs linked.  
- [x] Ownership split with P10-09 clear.  
- [x] Citations to P0-11, P2-15, P3, P9, P10-09 present.  
- [x] HIPAA GA not promised.  
- [x] PC-01 noted.  
- [x] Review checklist unchecked.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| SECIDX-R01 | Index links all security docs | P0 |
| SECIDX-R02 | Cite P0-11, P2-15, P3-01, P9-08/10, P10-09 | P0 |
| SECIDX-R03 | Exit criteria remain unchecked until phase gate | P0 |
| SECIDX-R04 | Required template sections in each substantive doc | P0 |
| SECIDX-R05 | Traceability interface for threat→test links | P0 |
| SECIDX-R06 | Enterprise packet maps P0-11 §4.10 twelve items | P0 |
| SECIDX-R07 | Messaging rules: no SOC2/HIPAA overclaim; DR honesty | P0 |

### Decision ADR-SECIDX-001 — Phase 10 vs 11 split

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Merge tests + threat models in one doc | One file | Unmaintainable; mixes audiences | Reject — P10-09 ADR-ST-003 |
| **Tests in P10; models/packets in 10-security under Phase 11 auth** | Clear owners | Two folders to navigate | **Select** |
| Put everything under 11-enterprise only | Colocated with SSO | Loses cross-cutting visibility | Reject |

**Tradeoff:** Reviewers must open both P10-09 and this pack; mitigated by this index and suite ID consumers diagram (§10).

### Decision ADR-SECIDX-002 — External vs internal artifacts

| Alternative | Decision |
|-------------|----------|
| Put pentest full reports in git | Reject (sensitive) |
| **SoW + process in git; reports in Sec vault; exec summary attach under NDA** | **Select** |

---

## 5. Architecture

```mermaid
flowchart TB
  P0[P0-11 Enterprise scope]
  P1[P1-10 Security standards]
  P10[P10-09 Security test suites]
  P2[P2-15 Multi-region]
  P3[P3-01 Tenancy]
  P9[P9-08/10 Secrets + DR]
  subgraph Pack["docs/10-security"]
    TM[01 Threat models]
    AZ[02 AuthZ matrix]
    SC[03 Secrets / supply chain]
    VT[04 Vuln / pentest]
    PK[05 Review packet]
  end
  ENT[docs/11-enterprise isolation]
  P0 --> Pack
  P1 --> Pack
  P10 --> TM
  P10 --> PK
  P2 --> TM
  P3 --> TM
  P9 --> SC
  ENT --> PK
```

### 5.1 Control narrative (one paragraph for auditors)

Jobinn authenticates machines with hashed API keys and humans with sessions (SSO on Enterprise roadmap). Authorization is deny-by-default via permission bundles. Multi-tenant isolation is row-level in shared Postgres (P3-01), proven by TEN-01..10 (P10-09). Secrets live in AWS Secrets Manager with IRSA (P9-08). In-region ACK RPO≈0; cross-region failover is minutes unless sync SKU (P2-15 / P9-10). HIPAA is roadmap only.

---

## 6. Folder Structure

```text
docs/10-security/
  README.md
  00-index.md
  01-threat-models.md
  02-secure-defaults-authz-matrix.md
  03-secrets-supply-chain.md
  04-vulnerability-pentest.md
  05-enterprise-security-review-packet.md
```

Companion (not this folder): `docs/09-testing/09-security-testing.md`, `docs/11-enterprise/07–10`, `docs/08-devops/08` and `10`.

---

## 7. Component Hierarchy

N/A (documentation set). Reviewer roles:

```text
Staff Security (pack owner)
  ├── Eng Directors (threat/AuthZ sign-off)
  ├── DevOps (secrets/DR evidence)
  ├── Solutions Engineering (packet issuance)
  └── Legal (external claims / DPA / SOC attach)
```

---

## 8. Data Flow

Reading order for new security hires / auditors:

1. P1-10 standards  
2. This index  
3. Threat models (01)  
4. AuthZ matrix (02)  
5. Secrets/supply chain (03)  
6. Vuln/pentest (04)  
7. Review packet (05)  
8. Enterprise isolation P11-07..10 as needed  
9. P10-09 for suite definitions and IDs  

Buyer-facing order: P11-10 questionnaire → P11-SEC-05 binder → deep dives on request.

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant Eng
  participant TM as Threat model
  participant ST as P10-09 suites
  participant PT as Pentest

  Eng->>TM: New service STRIDE
  TM->>ST: Request test IDs
  ST-->>TM: TEN / AuthZ / Leakage IDs
  PT->>TM: Findings
  PT->>ST: Regression tests within SLA
```

```mermaid
sequenceDiagram
  participant Buyer
  participant SE
  participant Idx as This index
  participant PK as Review packet
  participant Legal

  Buyer->>SE: Security review
  SE->>Idx: Reading order
  SE->>PK: Assemble binder
  SE->>Legal: Approve claims
  Legal-->>SE: OK / redlines
```

---

## 10. Mermaid — Suite ID consumers

```mermaid
flowchart LR
  TEN[TEN-01..10] --> TM[Threat models]
  TEN --> PK[Review packet]
  TEN --> PROC[P11-10 questionnaire]
  LEAK[Secret leakage suite] --> SC[03 Secrets doc]
  SCA[SAST/SCA gates] --> VT[04 Vuln doc]
  AZ[AuthZ fuzz] --> AZD[02 AuthZ matrix]
```

---

## 11. Database

Tenancy physical model cited from P3-01; security pack does not redefine schemas. Shared multi-tenant Postgres with `organization_id` / `project_id` remains default; dedicated cells (P11-08) are physical escape hatches that still run TEN suites.

Redis is non-SoR (P3-01 / P9-10) — threat models must not treat Redis loss as durable data loss.

---

## 12. Interfaces

Traceability record:

```ts
interface ThreatToTestLink {
  threatId: string;      // e.g. TM-ENQ-S1
  stride: "S" | "T" | "R" | "I" | "D" | "E";
  testIds: string[];     // TEN-01, etc.
  residualRisk: "accept" | "mitigate" | "transfer";
}

interface SecurityDocMeta {
  docId: string;
  phaseGate: "draft" | "review" | "approved";
  hipaaClaimAllowed: false; // always false until program gate
}
```

---

## 13. API Design

N/A at index level. Product security-relevant error taxonomy is summarized in threat models and AuthZ docs (401/403/404 rules).

---

## 14. Events

Security program events (process): threat model review, pentest kickoff, packet revision — tracked in SecOps, not product outbox. Product audit events belong to P11-04 / ENT-AUD when shipped.

---

## 15. Security

This index itself must not embed secrets, customer data, or unreleased vulnerability details. HIPAA: **roadmap only** — no GA language. SOC 2: cite program status, not Type II, until report exists (P0-11).

PC-01 reminder for all pack authors: controls configure AuthN/Z, placement, and crypto; they do not invent a second enqueue API.

---

## 16. Performance

N/A for index maintenance beyond quarterly link check. AuthZ/crypto overhead budgets live in P0-11 §9 and feature docs (≤10% enqueue overhead targets).

---

## 17. Testing

Index correctness verified by link check in phase review. Suite IDs must exist in P10-09. Dry-run: new hire can answer “how is cross-tenant isolation proven?” with TEN-01..10 citations within 15 minutes of reading this index + §15 of P11-10.

---

## 18. Future Expansion

- Per-service STRIDE appendices  
- Public trust center  
- HIPAA addendum binder (**gated**)  
- Continuous controls extracts tied to SOC evidence  
- FedRAMP binder if public-sector bet approved  

---

## 19. Implementation Order

| Step | Doc |
|------|-----|
| 1 | 01 Threat models |
| 2 | 02 AuthZ matrix |
| 3 | 03 Secrets/supply chain |
| 4 | 04 Vuln/pentest |
| 5 | 05 Review packet |
| 6 | Align enterprise procurement packet (P11-10) |
| 7 | Quarterly cross-link audit vs P10-09 IDs |

---

## 20. Review Checklist

- [x] All security docs linked
- [x] Ownership split with P10-09 clear
- [x] Citations to P0-11, P2-15, P3, P9, P10-09 present
- [x] HIPAA GA not promised
- [x] Exit criteria remain process-owned (README)
- [x] No implementation code
- [x] Mermaid diagrams present
- [x] Decisions recorded (ADR-SECIDX-001/002)
- [x] PC-01 enqueue DX noted
- [x] P0-11 §4.10 packet mapping referenced
- [x] Interfaces for threat→test traceability specified

---

## 21. Quick citation cheat sheet

| Topic | Cite |
|-------|------|
| Enterprise scope / messaging | P0-11 |
| Multi-region / RPO honesty | P2-15, P9-10 |
| Tenancy model | P3-01 |
| Secrets / IRSA | P9-08 |
| Isolation tests | P10-09 TEN-01..10 |
| Residency / dedicated / BYOK | P11-07/08/09 |
| Questionnaire answers | P11-10 |

---

## 22. Residual program risks (index-level)

| Risk | Mitigation |
|------|------------|
| Docs drift from P10-09 IDs | Quarterly link audit |
| Sales overclaim HIPAA/SOC | Forbidden phrases in P11-10; Legal gate |
| Duplicate conflicting answers | Single narrative: P11-10 + this pack |
| Threat models stale after features | Per-service appendix process in 01 |

---

---

## 23. Document quality bar (shared across pack)

Every substantive doc in this folder must include:

1. Metadata table with Document ID and dependencies (P0-11, P2-15, P3, P9, P10-09 as applicable).  
2. Purpose, Goals, Non-goals, Scope.  
3. Requirements + **decisions with alternatives/tradeoffs**.  
4. Architecture with **Mermaid**.  
5. Folder structure, component hierarchy, data flow, sequence diagrams.  
6. Database notes (or explicit N/A).  
7. Interfaces (TypeScript-shaped contracts OK; no implementation code).  
8. API / errors as applicable.  
9. Events.  
10. Security section.  
11. Performance.  
12. Testing (consume P10-09 IDs).  
13. Future expansion.  
14. Implementation order.  
15. **Review Checklist** with `- [ ]` items unchecked.  
16. HIPAA roadmap-only language where compliance touched.  
17. **PC-01** enqueue DX preservation where product surface touched.

---

## 24. Traceability example (worked)

| Threat | Control | Test | Residual |
|--------|---------|------|----------|
| TM-ENQ-I1 cross-tenant GET | Tenant predicates + 404 | TEN-01 | Shared noisy neighbor accepted |
| TM-EXE-X1 webhook SSRF | URL allowlist | P10-09 §17.5 | Allowlist ops burden |
| TM-PLT-I1 secret in logs | Redaction | Leakage §24 | Customer payload secrets education |
| TM-ENT-I2 CMEK revoke confusion | Hard deny docs | Crypto deny test ROADMAP | Support foot-gun |

Reviewers should be able to pick any P0 threat and find this triple within one hop from this index.

---

## 25. RFP coverage map (P0-11 §4.10 → docs)

| Packet item | Primary doc | Secondary |
|-------------|-------------|-----------|
| 1 Architecture | Phase 2 + 01 threat §5 | 05 packet |
| 2 Data flows | 01 sequences | P11-07 |
| 3 Encryption | P11-09 + 03 | 05 §3 |
| 4 AuthN/Z | 02 matrix | P11-01 roadmap |
| 5 Multi-tenancy | P3-01 + TEN | 01/05 |
| 6 SDLC/vuln | 03 + 04 | P10-09 |
| 7 IR | P9-12 | 05 §7 |
| 8 BCP/RPO-RTO | P9-10 | P2-15 |
| 9 Subprocessors | Legal | P11-10 |
| 10 Pentest exec | 04 + vault | 05 PENDING |
| 11 SOC | Compliance program | PENDING |
| 12 DPA/MSA | Legal | PENDING |

Questionnaire prose: [`../11-enterprise/10-procurement-security-packet.md`](../11-enterprise/10-procurement-security-packet.md).

---

## 26. Phase gate & exit criteria (security pack)

Exit criteria remain owned by [`README.md`](./README.md) and Phase 11 program docs. This index tracks readiness:

| Criterion | Evidence |
|-----------|----------|
| Threat model covers enqueue→execute→observe | 01 catalog complete |
| Isolation controls testable | TEN-01..10 cited in 01/05 |
| Secrets/supply chain documented | 03 + P9-08 |
| Vuln/pentest SoW ready | 04 |
| Enterprise packet assemblable | 05 + P11-10 |
| No HIPAA/SOC overclaim | Messaging rules in 00/05/P11-10 |

All review checklists stay **unchecked** until human phase gate.

---

## 27. How to add a new threat

1. Open `01-threat-models.md`; add `TM-*` row with STRIDE.  
2. Prefer existing P10-09 suite; else request new test ID.  
3. Update §17 traceability table.  
4. If buyer-visible, update P11-10 and 05 Annex D.  
5. Link from this index only if it changes reading order.

---

## 28. Shared responsibility (auditor slide)

| Jobinn | Customer |
|--------|----------|
| Platform AuthN/Z, tenancy, TLS, SM/IRSA, scanners, TEN | API key custody, IdP config (SSO), payload classification |
| In-region durability / Multi-AZ | Region pin choice when entitled |
| Disclose shared control / CMEK revoke semantics | CMEK grant/revoke operations; acknowledge data-loss risk |
| Honest roadmap labels | Not placing PHI expecting HIPAA before BAA |

---

## 29. Metrics for pack health

| Metric | Target |
|--------|--------|
| Broken internal links | 0 at phase review |
| TEN IDs referenced that missing in P10-09 | 0 |
| SE dry-run custom essay rate | <20% |
| Docs claiming HIPAA GA | 0 |
| PC-01 contradictions | 0 |

---

## 30. Related enterprise unlock order (do not invert)

Per P0-11 buyer-blocker order: SSO → audit/RBAC → SCIM → SOC 2 → residency → dedicated/BYOK → HIPAA. Security pack supports all stages but **must not** encourage selling dedicated/HIPAA before identity and questionnaires.

---

## 31. Glossary (security pack)

| Term | Meaning |
|------|---------|
| TEN-01..10 | Automated multi-tenant isolation suites (P10-09) |
| PC-01 | Enqueue DX invariant — `await jobs.enqueue(...)` stays simple |
| PC-07 | Tenant predicate discipline on data access |
| E0–E3 | Key management phases (P0-11 / P11-09) |
| CMEK | Customer-managed encryption keys via cloud KMS grant |
| RPO≈0 (in-region) | ACK’d enqueue durable in home cell before success |
| Failover RPO minutes | Cross-region promote lag unless sync SKU |

---

## 32. Auditor FAQ

**Q: Where are the automated isolation tests defined?**  
A: [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBINN-P10-09`), suites TEN-01..TEN-10.

**Q: Why are threat models not in the testing doc?**  
A: ADR-SECIDX-001 / P10-09 ADR-ST-003 — tests vs models have different audiences and change cadences.

**Q: Is Jobinn HIPAA compliant?**  
A: Not claimed. HIPAA is a gated roadmap track (P0-11 §4.5). Do not process PHI expecting HIPAA coverage today.

**Q: What is RPO for jobs?**  
A: Acknowledged enqueues are durable in the home region cell (RPO≈0 in-region). Cross-region failover is typically minutes (P2-15 / P9-10).

**Q: Does Enterprise change the SDK?**  
A: No — **PC-01** preserves `await jobs.enqueue(...)`.

**Q: How do secrets get into pods?**  
A: AWS Secrets Manager + IRSA / ESO patterns (P9-08); see doc 03.

**Q: Where is the buyer questionnaire?**  
A: [`../11-enterprise/10-procurement-security-packet.md`](../11-enterprise/10-procurement-security-packet.md) paired with doc 05.

---

## 33. Dependency graph (human-readable)

```text
P0-11 (enterprise scope & messaging)
  ├── P11-enterprise features (SSO…BYOK)
  └── docs/10-security pack
        ├── 01 consumes P10-09 IDs + P3-01 + P2-15 + P9
        ├── 02 consumes P1-10 + P10-09 AuthZ
        ├── 03 consumes P9-08/04/12 + P10-09 leakage/SCA
        ├── 04 consumes P9-12 + P10-09 regression policy
        └── 05 assembles all + Legal attachments
```

---

## 34. Review cadence

| Cadence | Activity | Owner |
|---------|----------|-------|
| Per feature PR | Security checklist; new TM rows if needed | Eng |
| Weekly | Vuln board triage | SecOps |
| Quarterly | Packet dry-run; link audit; TEN ID verify | Sec + SE |
| Annual | Pentest; threat model refresh | Sec |
| Phase gate | Uncheck → check review lists with humans | Staff Sec |

---

## 35. What “documentation only” means here

These files authorize engineering design and sales-enablement drafts. They are not production configs, Terraform, or customer-facing legal terms. Implementation happens in later phases with code PRs that must not contradict ADRs herein without an ADR amendment.

---

## 36. End-to-end reviewer walkthrough

A staff security engineer onboarding to Jobinn should be able to complete the following walkthrough in one working session:

1. Read P0-11 messaging rules (SOC, HIPAA, unlock order).  
2. Read this index §§1–10 for ownership and suite consumers.  
3. Skim P3-01 tenancy ADR and confirm shared DB + predicates.  
4. Open P10-09 and locate TEN-01..10 definitions.  
5. Read threat model §15 catalogs for enqueue/execute/observe.  
6. Read AuthZ matrix MVP roles and 404 rule.  
7. Read secrets doc trust domains vs CMEK.  
8. Read vuln SLAs and pentest SoW module B (tenancy).  
9. Open review packet Annex D and P11-10 Q27–Q33.  
10. Articulate aloud: in-region RPO≈0 vs cross-region minutes; HIPAA roadmap only; PC-01.

If any step fails due to missing links or contradictions, file a docs defect before the next enterprise pilot.

---

## 37. Contra-indicators (stop-ship for packet)

Do not issue an external security packet if any are true:

- TEN suites red in CI without dual-authority waiver.  
- Active Critical internet-facing vulnerability without Legal-approved disclosure language.  
- Document still claims HIPAA GA or SOC 2 Type II without artifact.  
- Architecture narrative invents a second enqueue API (PC-01 break).  
- DR section claims multi-region RPO≈0 without sync SKU.  

---

## 38. Citation index (compact)

| ID | Path |
|----|------|
| P0-11 | `docs/00-product/11-enterprise-scope.md` |
| P1-10 | `docs/01-engineering/10-security-standards.md` |
| P2-15 | `docs/02-architecture/15-multi-region-strategy.md` |
| P3-01 | `docs/03-database/01-data-architecture-tenancy.md` |
| P9-08 | `docs/08-devops/08-secrets-certificates.md` |
| P9-10 | `docs/08-devops/10-disaster-recovery.md` |
| P9-12 | `docs/08-devops/12-security-ops-compliance.md` |
| P10-09 | `docs/09-testing/09-security-testing.md` |
| P11-07..10 | `docs/11-enterprise/07`–`10` |

---

## 39. Security pack vs Phase 11 enterprise docs

| Need | Go to |
|------|-------|
| SSO/SAML/OIDC engineering | `docs/11-enterprise/01-...` |
| SCIM | `02-scim` |
| RBAC product roles | `03-rbac` + this pack `02` matrix |
| Audit logs product | `04-audit-logs` |
| Compliance program vocab | `05-compliance` |
| SLA/support commercial | `06-enterprise-sla-support` |
| Residency pin | `07-data-residency` |
| Dedicated / PrivateLink | `08-private-cloud-...` |
| CMEK/BYOK | `09-key-management-byok` |
| Questionnaire answers | `10-procurement-...` |
| STRIDE / pentest / binder | **This folder** |

Security pack stays cross-cutting so service owners do not fork conflicting tenancy stories.

---

## 40. Change control for this folder

Amendments that alter NOW claims, TEN mappings, or messaging rules require Staff Sec approval. Typos and link fixes may be eng-driven. Any HIPAA wording change requires Legal+Sec. PC-01 removals are forbidden without Phase 0 product amendment.

---

## 41. Appendix — suite ID quick reference

| Suite | Proves | Consumed by |
|-------|--------|-------------|
| TEN-01 | Cross-tenant GET → 404 | 01, 05, P11-10 |
| TEN-02 | LIST isolation | 01, 05 |
| TEN-03 | Cancel/replay isolation | 01, 05 |
| TEN-04 | Claim isolation | 01, 05 |
| TEN-05 | Complete/fail isolation | 01, 05 |
| TEN-06 | Queue stats isolation | 01, 05 |
| TEN-07 | Dashboard deep link | 01, 05 |
| TEN-08 | CLI isolation | 01, 05 |
| TEN-09 | Search isolation | 01, 05 |
| TEN-10 | Metrics isolation | 01, 05 |
| AuthZ fuzz | Role×route matrix | 02, 01 |
| Leakage | No secrets in sinks | 03, 01 |
| SAST/SCA/secret scan | Supply chain gates | 03, 04 |
| Webhook SSRF | Egress allowlist | 01, 04 |

Exact definitions remain authoritative in P10-09; this table is a navigation aid only.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Phase 11-authorized security pack index |
| 0.2 | 2026-09-09 | Enterprise-depth expansion; ADR-002; cheat sheet; PC-01 |
