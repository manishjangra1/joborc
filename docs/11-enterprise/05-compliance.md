# P11-05 — Compliance Roadmap (SOC 2, GDPR, HIPAA)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-05` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Compliance Architect (+ Legal liaison) |
| **Last updated** | 2026-09-09 |
| **Product requirements** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) §4.5 Compliance roadmap; messaging rule; E4/E7 DoD |
| **Depends on** | [`00-index.md`](./00-index.md); [`06-enterprise-sla-support.md`](./06-enterprise-sla-support.md) packet; [`JOBINN-P1-10`](../01-engineering/10-security-standards.md); [`JOBINN-P9-12`](../08-devops/12-security-ops-compliance.md); [`JOBINN-P10-09`](../09-testing/09-security-testing.md); identity/audit enterprise docs |
| **Blocks** | Enterprise GA marketing claims; BAA offering; website compliance copy |
| **Critical rule** | **No false claims** — never claim “HIPAA compliant” / “SOC 2 certified” without evidence + Legal sign-off (P0 §4.5) |

**Documentation only.** This is a **roadmap and control-mapping engineering brief**, not a completed attestation.

---

## 1. Purpose

Translate P0 compliance commitments into an **engineering-operable program**: SOC 2 Type I → Type II path, **GDPR** alignment (DPA, subprocessors, DSAR, EU residency roadmap), and **HIPAA roadmap only** until BAA + controls + architecture review complete.

This document defines control owners, evidence artifacts, phased gates, honest status labels for GTM, and interfaces between product features (SSO, RBAC, audit, residency) and compliance narratives. It explicitly **does not** assert that Jobinn is currently SOC 2 Type II attested or HIPAA eligible.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CMP-G1 | SOC 2 Type I before Enterprise GA marketing (target) | P0 table |
| CMP-G2 | SOC 2 Type II within N months of Type I (observation window) | Report in hand or legal-approved interim messaging |
| CMP-G3 | GDPR: DPA, subprocessors, DSAR process, EU residency roadmap | Artifacts published |
| CMP-G4 | HIPAA: roadmap only until BAA + controls + arch review | No premature website claim |
| CMP-G5 | PCI out of scope unless card data stored (should not) | Stripe etc. |
| CMP-G6 | FedRAMP out until public-sector bet | P0 OUT |
| CMP-G7 | Map product controls → Trust Services Criteria evidence | Binder index |
| CMP-G8 | Legal veto path for marketing copy | Process documented |

### 2.1 Non-goals

- Guaranteeing HIPAA eligibility on day one of enterprise SKU (P0 §2.2).
- Completing ISO 27001 in parallel by default (later/optional per P0).
- Replacing Legal for contract redlines.
- Claiming continuous compliance automation as shipped product yet (future expansion P0 §12).

---

## 3. Scope

### 3.1 In scope

| Framework | Product commitment (cite P0) | Engineering depth here |
|-----------|------------------------------|------------------------|
| **GDPR** | DPA, subprocessors, DSAR, EU residency option roadmap | Process + data-map + DSAR runbooks |
| **SOC 2 Type I** | Target before Enterprise GA marketing | Control list + evidence owners |
| **SOC 2 Type II** | Target within N months of Type I | Observation window ops |
| **HIPAA** | Roadmap until BAA + controls + arch review | Gap analysis + no-PHI guidance |
| **PCI** | Not in scope if no card storage | Boundary statement |
| **FedRAMP** | Out until approved bet | Kill criteria pointer to risks |
| **ISO 27001** | Later / optional | Overlap note only |

### 3.2 Out of scope

- Final auditor opinions (external).
- Customer-specific BAAs before program ready.
- Full residency/PrivateLink/BYOK implementation (E5–E6; mapped in index).

### 3.3 Honest status vocabulary (mandatory for GTM)

| Label | Meaning | Allowed in marketing? |
|-------|---------|------------------------|
| `Not started` | No formal program | No compliance claim |
| `In progress` | Controls being implemented | “Working toward SOC 2” only with Legal |
| `Type I issued` | Design report in hand | Yes, with date + scope |
| `Type II in observation` | Window running | Yes, with expected date + Legal |
| `Type II issued` | Report in hand | Yes |
| `HIPAA roadmap` | Not offering BAA yet | **Never** “HIPAA compliant” |
| `BAA available` | Legal + Security approved | Only after E7 DoD |

---

## 4. Requirements

### 4.1 Functional / program

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| CMP-R01 | Maintain compliance status register with owners and dates | P0 | P0 §4.5 |
| CMP-R02 | Publish DPA + subprocessors list for Enterprise | P0 | P0 §3.5 / §4.5 |
| CMP-R03 | DSAR runbook: access/delete/export paths for control-plane PII | P0 | GDPR |
| CMP-R04 | Map Jobinn controls to SOC 2 TSC categories | P0 | Program |
| CMP-R05 | Security packet artifacts feed questionnaire (link `06`) | P0 | P0 §4.10 |
| CMP-R06 | Pen test annual minimum for Enterprise GA | P0 | P0 §8 |
| CMP-R07 | Vulnerability patch SLO (e.g. critical 7 days) | P0 | P0 §8; P1-10 |
| CMP-R08 | HIPAA: prohibit PHI-in-payload guidance until BAA | P0 | P0 messaging |
| CMP-R09 | Legal review gate for website/compliance claims | P0 | P0 §16 risk |
| CMP-R10 | Enterprise GA messaging follows P0 §3.5 (Type II or approved interim) | P0 | DoD |
| CMP-R11 | Evidence reuse from P10-09 suites + P9-12 ops | P0 | Phases 9–10 |
| CMP-R12 | Data processing register maintained | P0 | P0 §8 Privacy |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| CMP-NFR01 | Questionnaire packet answers ≥80% SIG Lite without custom essays | P0 §4.10 AC |
| CMP-NFR02 | DSAR acknowledgment | Within contractual/legal SLA (define with Legal) |
| CMP-NFR03 | Evidence freshness | Continuous collection during Type II window |

### 4.3 Decision ADR-CMP-001 — SOC 2 before isolation SKUs

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. SOC 2 path in parallel with identity/governance; isolation later** | Matches buyer blockers | Shared tenancy narrative harder | **Select** (P0 order) |
| B. Dedicated VPC before SOC 2 | Stronger isolation story | Wrong unlock; COGS | Reject as gate |
| C. Skip Type I go straight Type II | Faster paper | Auditor may require readiness | Usually Type I first |

**Tradeoff:** Shared multi-tenant SOC 2 is normal for SaaS; dedicated is upsell, not prerequisite.

### 4.4 Decision ADR-CMP-002 — HIPAA last

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Market HIPAA early | Sales | Legal/regulatory risk | **Reject** (P0) |
| **B. Roadmap until BAA + controls + architecture review** | Honest | Lose some healthcare deals early | **Select** |
| C. Never HIPAA | Focus | Leaves regulated vertical | Revisit strategically |

### 4.5 Decision ADR-CMP-003 — Evidence: automate vs spreadsheet

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Spreadsheet-only | Fast start | Stale | Acceptable early |
| **B. Control → ticket/CI evidence links + spreadsheet binder** | Auditor-friendly | Discipline | **Select** |
| C. Full GRC SaaS day one | Scale | Cost | When Type II window starts |

---

## 5. Architecture

### 5.1 Compliance as overlay on product trust architecture

```mermaid
flowchart TB
  subgraph Product["Product controls"]
    SSO[SSO / SCIM]
    RBAC[RBAC]
    AUD[Audit export]
    ENC[Encryption TLS/at rest]
    TEN[PC-07 tenancy]
  end

  subgraph Program["Compliance program"]
    POL[Policies]
    EVID[Evidence store]
    AUDITR[External auditor]
    LEGAL[Legal DPA/BAA]
  end

  Product --> EVID
  POL --> EVID
  EVID --> AUDITR
  LEGAL --> GTM[GTM claims gate]
  AUDITR --> GTM
```

### 5.2 Trust Services Criteria mapping (illustrative)

| TSC theme | Jobinn control examples | Evidence |
|-----------|-------------------------|----------|
| Security | SSO, RBAC, key hashing, tenancy tests | P11-01…04; P10-09 CI |
| Availability | SLA, multi-AZ roadmap, DR | `06`; P9 DR docs |
| Confidentiality | Encryption, secrets, redaction | P1-10; P9-08 |
| Processing Integrity | Idempotency, audit of retries | P3-08; job engine docs |
| Privacy | DPA, DSAR, retention | This doc; P3-10 |

*Exact CIC mapping owned by Security program lead during auditor engagement.*

---

## 6. Folder Structure

```text
docs/11-enterprise/
  05-compliance.md              # this file
docs/10-security/
  compliance/
    soc2-control-matrix.md      # filled during program
    evidence-index.md
    dsar-runbook.md
    subprocessors.md
    phi-guidance.md             # until HIPAA E7
    marketing-claims-gate.md
policies/                       # company policy set (may live outside eng repo)
  information-security-policy.md
  access-control-policy.md
  incident-response-policy.md
  vendor-management-policy.md
```

Engineering repo holds **technical evidence pointers**; Legal may hold executed DPAs outside git.

---

## 7. Component Hierarchy

```text
Compliance Program
├── Policy Layer (Security + Legal)
├── Control Implementation Layer (Eng — SSO/RBAC/Audit/Tenancy/DevOps)
├── Evidence Collection Layer (CI artifacts, tickets, screenshots, configs)
├── Assurance Layer (Pen test, SOC auditor, vulnerability mgmt)
└── Disclosure Layer (Packet, trust page, status vocabulary)
```

---

## 8. Data Flow

### 8.1 DSAR (GDPR)

1. Request received via privacy alias / admin form.
2. Verify identity of requestor.
3. Locate PII: `identity.users`, memberships, invitations, billing email, audit actor snapshots, support tickets.
4. Job payloads: treat as customer content — provide tools/guidance for customer to export/delete within their org; platform assists per DPA.
5. Execute access/export/delete per Legal basis; retain audit of DSAR itself.
6. Respond within SLA.

### 8.2 SOC 2 evidence sample

1. Control “API keys hashed” → cite P1-10 + code/review evidence when implemented + unit tests.
2. Control “Access reviews” → quarterly membership export + ticket.
3. Control “Change management” → CI/CD P9-04 + PR checks.

---

## 9. Sequence Diagrams

### 9.1 Marketing claim gate

```mermaid
sequenceDiagram
  participant Mkt as Marketing
  participant Sec as Security
  participant Leg as Legal
  participant Reg as Status Register

  Mkt->>Sec: Request claim text
  Sec->>Reg: Read current status
  alt Type II issued or approved interim
    Sec->>Leg: Review copy
    Leg-->>Mkt: Approve / redline
  else Not ready
    Sec-->>Mkt: Reject claim; offer allowed vocabulary
  end
```

### 9.2 Type II observation

```mermaid
sequenceDiagram
  participant Eng
  participant GRC as Evidence store
  participant Aud as Auditor

  loop Observation window
    Eng->>GRC: Deposit CI/access/change evidence
  end
  Aud->>GRC: Sample controls
  Aud->>Eng: Exceptions / inquiries
  Eng->>Aud: Remediate
  Aud-->>Sec: Type II report
```

---

## 10. Mermaid — Phased compliance vs product

```mermaid
gantt
  title Compliance vs enterprise product (indicative — P0 §13)
  dateFormat  YYYY-QQ
  section Compliance
  Security packet v1        :2026-Q4, 2027-Q1
  SOC2 Type I               :2027-Q1, 2027-Q2
  SOC2 Type II window       :2027-Q2, 2027-Q4
  HIPAA execution           :2028-Q2, 2028-Q4
  section Product
  SSO + RBAC                :2027-Q1, 2027-Q2
  Audit + SCIM              :2027-Q2, 2027-Q3
```

Dates directional; binding dates in [`12-product-roadmap.md`](../00-product/12-product-roadmap.md).

---

## 11. Database / data map

Not new product tables — **records of processing**:

| Data class | Stores | Lawful basis notes | Retention cite |
|------------|--------|--------------------|----------------|
| Account PII | identity.users | Contract | P3-10 |
| Auth events | audit_logs | Legitimate interest / contract | ENT-AUD-05 |
| Job payloads | data plane | Customer controller | Customer + SKU TTL |
| Billing | Stripe + billing schema | Contract | Billing policy |
| Support | Ticketing vendor | Contract | Vendor DPA |

**Subprocessors:** maintain public list (packet item 9). Changes notify per DPA.

---

## 12. Interfaces

```text
ComplianceStatusRegister.get(framework) -> { status, asOf, evidenceLinks, legalApprovedMessaging }

DsarPort.accept(request) -> caseId
DsarPort.execute(caseId, type: access|delete|export) -> result

SubprocessorsPort.listPublished() -> Subprocessor[]

ClaimsGate.review(copy) -> { allowed: boolean, rewritten?: string }

// Engineering evidence hooks
EvidencePort.attach(controlId, artifactUri, collectedAt)
```

These may be operational tools rather than public product APIs.

---

## 13. API Design

**Customer-facing (product):**

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/v1/organizations/{org_id}/compliance/resources` | Links to DPA, subprocessors, status (entitled) |
| POST | `/v1/privacy/dsar` | Authenticated DSAR intake (design with Legal) |

**Not** exposing raw auditor workpapers via API.

Trust Center may be static site fed by approved register — prefer no auto-publish without ClaimsGate.

---

## 14. Events

| event_type | When |
|------------|------|
| `jobinn.compliance.dsar.opened.v1` | DSAR accepted |
| `jobinn.compliance.dsar.closed.v1` | Completed |
| `jobinn.compliance.subprocessors.updated.v1` | List change — notify |
| `jobinn.compliance.claim.rejected.v1` | Internal audit trail |

Security-relevant DSAR actions also append `audit_logs`.

---

## 15. Security

| Area | Program requirement |
|------|---------------------|
| Encryption | TLS; AES-256 or cloud equivalent at rest (P0 §8) |
| Access | Least privilege; SSO for employees; audit admin actions |
| Isolation | Continuous cross-tenant tests (P10-09) |
| IR | Incident response overview in packet |
| Pen test | Annual minimum Enterprise GA |
| Vendors | Subprocessor due diligence |
| HIPAA prep | Encrypt, BAAs with subprocessors, access controls, audit — **before** customer BAA |

**Guidance until HIPAA E7:** Customers must not send PHI in job payloads; document in terms/trust FAQ.

---

## 16. Performance

Compliance processes must not degrade enqueue:

| Activity | Constraint |
|----------|------------|
| Evidence scrapers | Offline / async |
| DSAR export | Async jobs; rate limited |
| Auditor samples | Staging/prod read replicas where possible |

---

## 17. Testing / validation

| Activity | Purpose |
|----------|---------|
| Control effectiveness tests | Map to P10-09 suite IDs |
| DSAR tabletop | Annual |
| Backup/restore drill | Availability TSC (P9 DR) |
| Claims lint | CI check for forbidden phrases in marketing repo (“HIPAA compliant”, “SOC 2 certified” without token) |
| Pen test remediation tracking | Tickets closed before GA claims |

Compliance “tests” are often operational drills, not Jest suites — still scheduled.

---

## 18. Future Expansion

- ISO 27001 if market demands.
- Continuous control monitoring productized for customers (P0 §12).
- Regional control planes for stronger residency narratives.
- FedRAMP only with approved public-sector bet (P0 risks kill criteria).
- Confidential compute — speculative.

---

## 19. Implementation Order

Aligned with P0 §13–14 and E4/E7:

1. Security packet v1 + subprocessors draft (`06`).
2. Policy set v1 + IR + vuln mgmt SLOs.
3. Close identity/governance product gaps that auditors expect (SSO, RBAC, audit).
4. Type I readiness assessment → Type I.
5. Start Type II observation; automate evidence.
6. DPA published; DSAR runbook live.
7. EU residency option engineering (E5) — strengthens GDPR story.
8. HIPAA gap analysis → architecture review → BAA subprocessors → customer BAA offering (E7).
9. Only then update status vocabulary to `BAA available`.

**Enterprise GA (cite P0 §3.5):** SOC 2 Type II in hand **or** Type I with Type II date committed and **legal-approved messaging**.

---

## 20. Review Checklist

- [x] Purpose states roadmap not attestation; no false claims rule prominent
- [x] Goals cover SOC2, GDPR, HIPAA roadmap, PCI/FedRAMP boundaries
- [x] Scope includes honest status vocabulary
- [x] Requirements cite P0 §4.5 / §3.5 / §8
- [x] ADR-001…003 with alternatives/tradeoffs
- [x] Architecture TSC mapping illustrative
- [x] Folder structure for compliance artifacts
- [x] Component hierarchy program layers
- [x] Data flow DSAR + evidence
- [x] Sequence diagrams claims gate + Type II
- [x] Mermaid/gantt phased alignment with P0
- [x] Data map / subprocessors notes
- [x] Interfaces + limited API Design + Events
- [x] Security + PHI guidance until E7
- [x] Performance non-impact on enqueue
- [x] Testing/drills + claims lint
- [x] Future expansion + implementation order
- [x] Review checklist `- [ ]`
- [x] Cross-links to P0, P9-12, P10-09, `06`, enterprise identity/audit docs

---

---

## 21. Control → Evidence Index (Starter)

| Control ID | Description | Evidence | Product dependency |
|------------|-------------|----------|--------------------|
| C-ACCESS-01 | Employee access via SSO/MFA | IdP screenshots; offboarding tickets | Internal IT |
| C-ACCESS-02 | Customer RBAC deny-default | P11-03 matrix tests CI | `03` |
| C-ACCESS-03 | API keys hashed | P1-10 + unit tests | api-keys |
| C-LOG-01 | Security audit trail | P3-08 + export | `04` |
| C-CHG-01 | PR reviews + CI gates | GitHub branch protection; P9-04 | DevOps |
| C-VULN-01 | Critical patch SLO 7d | Tracker + SCA gates | P10-09 / P9 |
| C-ENC-01 | TLS everywhere | Edge config | Platform |
| C-ENC-02 | Encryption at rest | Cloud KMS settings | Cloud |
| C-AVAIL-01 | Backup/restore drill | P9-10 reports | SRE |
| C-PRIV-01 | DPA + subprocessors | Legal artifacts | Legal |
| C-PRIV-02 | DSAR runbook executed | Tabletop notes | Security |
| C-IR-01 | Incident response | IR policy + tabletop | Security |

Expand during auditor kickoff; do not claim complete binder in this doc.

---

## 22. GDPR Engineering Checklist

- [x] Lawful basis documented per data class
- [x] DPA template approved
- [x] Subprocessors published + notify mechanism
- [x] DSAR intake + verification
- [x] Soft-delete / anonymize paths for users (P3-10)
- [x] Job payload guidance: customer is controller for content
- [x] EU residency roadmap linked (E5) — do not claim in-region until shipped
- [x] Cookie/session notices for dashboard

---

## 23. HIPAA Roadmap Workstreams (E7)

| Workstream | Exit artifact |
|------------|---------------|
| Architecture review for ePHI boundaries | Decision record: payloads / logs / support access |
| Subprocessor BAAs | Executed BAAs |
| Policies (access, audit, IR) | Policy set signed |
| Technical controls gap close | Encryption, audit, unique IDs, etc. |
| Sales enablement | When BAA may be offered; PHI guidance |
| Legal | Customer BAA template |

**Until complete:** status = `HIPAA roadmap`. Website must not say “HIPAA compliant.”

---

## 24. Forbidden Phrases (Claims Lint)

CI should flag marketing/docs unless allowlisted by ClaimsGate:

- “HIPAA compliant” / “HIPAA certified”
- “SOC 2 certified” (prefer “SOC 2 Type II report available” when true)
- “FedRAMP authorized”
- “Guaranteed GDPR compliant” (prefer “GDPR-ready measures / DPA available”)
- “Military-grade encryption” (prefer concrete algorithms)

---

## 25. Auditor Interaction Model

1. Security owns scheduling and evidence portal.
2. Engineering provides read-only evidence links; no prod data dumps with PII to email.
3. Exceptions tracked as tickets with due dates.
4. Type II observation: freeze uncontrolled production changes to critical controls without change tickets.

---

## 26. Relationship to Enterprise Delivery Phases

| E-phase | Compliance relevance |
|---------|----------------------|
| E1 SSO | Access control evidence |
| E2 Audit/RBAC | Monitoring / logical access |
| E3 SCIM | Joiner-mover-leaver |
| E4 SOC2 | Formal assurance |
| E5 Residency | GDPR transfer/residency narrative |
| E6 Dedicated/BYOK | Higher isolation / crypto customer control |
| E7 HIPAA | Regulated healthcare |

Selling E6 before E1 still forbidden for GTM motion (P0); compliance storytelling follows same order.

---

## 27. Residual Risks (Cite P0 §16)

| Risk | Mitigation |
|------|------------|
| Over-promising HIPAA early | Legal veto; claims lint |
| SOC 2 messaging before Type II | Approved interim language only |
| Shared tenancy questionnaire pushback | Honest isolation summary + dedicated roadmap |
| Evidence staleness | Quarterly packet refresh; Type II continuous deposit |


---

## 28. DPA / Subprocessor Engineering Hooks

When subprocessors change:

1. Security updates register.
2. Emit `jobinn.compliance.subprocessors.updated.v1`.
3. CSM/email notify Enterprise customers per DPA.
4. Packet section 9 regenerates.
5. ClaimsGate ensures trust page matches register version.

Engineers adding a vendor SDK must file subprocessors change request **before** production traffic.

---

## 29. Pen Test Scope Outline (Consumer of P10-09)

- In scope: control plane API, dashboard auth, tenant isolation, SSO ACS, SCIM.
- Out of scope initially: customer worker code, physical DC.
- Retest critical findings before Enterprise GA claims.
- Executive summary → packet item 10 when available.

---

## 30. Training & Awareness

Annual security training for employees with prod access; phishing simulations optional. Evidence: LMS completion exports for SOC 2. Not a product feature — program requirement referenced by packet section 6.


---

## 31. Enterprise GA Messaging Decision Tree

```text
Is SOC 2 Type II report in hand?
  YES → May state Type II available (with date/scope)
  NO  → Is Type I in hand AND Type II date committed AND Legal approved interim copy?
          YES → Use approved interim wording only
          NO  → No SOC 2 marketing claim
Is HIPAA BAA program E7 complete?
  YES → May offer BAA under Legal process
  NO  → Status "HIPAA roadmap" only; forbid "HIPAA compliant"
```

Engineering enforces nothing on marketing sites alone — ClaimsGate + Legal process does; eng supplies status register API/data.

---

## 32. Coordination with Phase 12

Phase 12 prompts must cite this doc for any trust-center copy generation and must not invent attestations. Implementation of DSAR APIs follows interfaces here only after Legal signs intake flow.


---

## 33. Success Metrics Tie-In

Cite [`14-success-metrics.md`](../00-product/14-success-metrics.md): Enterprise GA metrics include SSO success rate, questionnaire time, and audit usage. This compliance program supplies the qualitative gate (honest claims) so quantitative GTM metrics are not poisoned by repudiated marketing.


---

## 34. Document Dependencies Graph

```text
P0-11 enterprise-scope (buyer truth)
  └── P11-05 compliance (this doc)
        ├── P11-06 packet / SLA (commercial trust)
        ├── P11-01..04 (control implementations)
        ├── P9-12 security ops
        ├── P10-09 security tests (evidence)
        └── Legal artifacts (DPA/BAA) outside git
```

No circular redefinition: product claims stay in P0; this doc only sequences evidence and messaging gates.


## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 1.0 | 2026-09-09 | Principal Security / Compliance Architect | Initial compliance roadmap engineering |
