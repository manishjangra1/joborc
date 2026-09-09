# Phase 11 — Enterprise Engineering Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-00` |
| **Phase** | 11 — Enterprise |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Principal Security / Enterprise Architect |
| **Last updated** | 2026-09-09 |
| **Product source of truth** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBINN-P0-11`) — **do not redefine buyer requirements; deepen engineering** |
| **Depends on** | P0 enterprise scope; [`JOBINN-P1-10`](../01-engineering/10-security-standards.md) RBAC skeleton; [`JOBINN-P3-03`](../03-database/03-identity-organizations-schema.md) identity stubs; [`JOBINN-P3-08`](../03-database/08-audit-events-schema.md) audit schema; [`JOBINN-P4-AUTH`](../04-backend/auth/README.md) / [`JOBINN-P4-ORGS`](../04-backend/organizations/README.md); [`JOBINN-P10-09`](../09-testing/09-security-testing.md) security testing |
| **Blocks** | Phase 12 enterprise implementation prompts; procurement packet depth; marketing claims gated by DoD |
| **Related** | [`../10-security/`](../10-security/) · [`../05-frontend/pages/16-audit.md`](../05-frontend/pages/16-audit.md) · [`README.md`](./README.md) |
| **Invariant** | **PC-01** — enterprise must not make `await jobs.enqueue(...)` harder |

---

## 1. Purpose

This index is the **authorized catalog** for Phase 11 Enterprise engineering documentation. It maps every material claim in Phase 0 [`11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) to an engineering counterpart under `docs/11-enterprise/`, states exit criteria for the phase, and freezes **delivery phasing** so implementers, Solutions Engineering, and GTM share one unlock order.

Phase 11 **deepens** product requirements into architecture, schemas, APIs, events, security controls, performance budgets, and test packs. It does **not** invent new buyer promises (SOC 2 Type II in hand, HIPAA BAA, FedRAMP, air-gapped appliances, etc.) beyond what P0 already scoped as roadmap vs GA.

**Documentation only.** Implementation waits for Phase 12 prompts that cite these specs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P11-G1 | Every P0 enterprise IN-SCOPE capability has an engineering owner doc | Mapping table complete (§5) |
| P11-G2 | Preserve PC-01 / EG-7: enqueue DX sacred | Enqueue NFR deltas ≤ P0 §9 budgets |
| P11-G3 | Ship trust in buyer-blocker order | Phasing matches P0 §2.3 / §13 |
| P11-G4 | Entitlements gate features; shared codebase | Feature flags + SKU map documented |
| P11-G5 | Cite prior phases; no schema rewrite | Extends P3-03 stubs / P3-08 audit / P4 auth |
| P11-G6 | Honest compliance messaging | No false SOC2/HIPAA claims (§05) |
| P11-G7 | Security testing handoff from P10 | Enterprise packs consume ST suite IDs |

### 2.1 Non-goals

- Redefining MVP vs Enterprise boundary (owned by P0 / `10-mvp-scope.md`).
- Implementing code or generating Phase 12 prompts in this phase’s exit.
- Completing every isolation option (PrivateLink, dedicated, BYOK) before SSO/audit — wrong order per P0.
- Replacing customer IdP / SIEM products (P0 §2.2 non-goals).

---

## 3. Scope

### 3.1 Documents in this phase (authorized set)

| Doc | Title | Primary P0 claims |
|-----|-------|-------------------|
| [`00-index.md`](./00-index.md) | Catalog, mapping, exit, phasing | Program DoD, EG-*, packaging |
| [`01-sso-saml-oidc.md`](./01-sso-saml-oidc.md) | SAML 2.0 + OIDC, JIT, session linking | ENT-ID-01…08 |
| [`02-scim.md`](./02-scim.md) | SCIM 2.0 users/groups, deprovision | ENT-SCIM-01…05 |
| [`03-rbac.md`](./03-rbac.md) | Roles/permissions beyond owner/member | §4.3 RBAC; EG-3 |
| [`04-audit-logs.md`](./04-audit-logs.md) | Immutable audit, export, SIEM, retention | ENT-AUD-01…06 |
| [`05-compliance.md`](./05-compliance.md) | SOC2 path, GDPR DPA, HIPAA roadmap | §4.5 compliance |
| [`06-enterprise-sla-support.md`](./06-enterprise-sla-support.md) | SLAs, support tiers, questionnaire packet outline | §4.8–4.10 |
| [`07-data-residency.md`](./07-data-residency.md) | Region pin; control vs data plane trust | §4.6 residency (E5) |
| [`08-private-cloud-dedicated-clusters.md`](./08-private-cloud-dedicated-clusters.md) | Private connectivity + dedicated tenancy | §4.6 (E5–E6) |
| [`09-key-management-byok.md`](./09-key-management-byok.md) | KMS / CMEK / BYOK roadmap | §4.7 (E6) |
| [`10-procurement-security-packet.md`](./10-procurement-security-packet.md) | Questionnaire draft answers (complements `06`) | §4.10 |

### 3.2 Isolation / crypto wave (E5–E6) — present; delivery still after identity/governance

Follow-on specs exist for residency, private/dedicated, and BYOK. **Delivery order does not change:** do not sell or GA these ahead of SSO/audit (P0 §2.3 / §14). HIPAA execution remains roadmap-only in [`05-compliance.md`](./05-compliance.md) until E7.

| Capability | P0 phase | Engineering home |
|------------|----------|------------------|
| Data residency pin | E5 | [`07-data-residency.md`](./07-data-residency.md) |
| Private connectivity / dedicated | E5–E6 | [`08-private-cloud-dedicated-clusters.md`](./08-private-cloud-dedicated-clusters.md) |
| CMEK / BYOK | E6 | [`09-key-management-byok.md`](./09-key-management-byok.md) |
| Questionnaire answer depth | Parallel | [`10-procurement-security-packet.md`](./10-procurement-security-packet.md) + [`06`](./06-enterprise-sla-support.md) |
| HIPAA execution | E7 | [`05-compliance.md`](./05-compliance.md) roadmap only |

**Decision ADR-P11-001 — Buyer-blocker docs first; isolation/BYOK as ordered follow-ons**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only isolation docs before SSO | — | Wrong unlock | Reject |
| **B. Identity/governance/compliance/SLA + isolation/BYOK follow-ons in catalog** | Matches P0 order; complete map | Consistency across more docs | **Select** |
| C. Marketing one-pagers only | Fast | Unimplementable | Reject |

**Tradeoff:** Catalog completeness vs discipline to ship E1–E4 before selling E5–E6.

### 3.3 Out of scope (explicit — cite P0 §3.2)

- Jobinn as customer IAM replacement.
- On-prem air-gapped appliance.
- Custom SSO beyond SAML/OIDC.
- Customer-written authorization plugins in control plane.
- FedRAMP without public-sector program.
- Default source-code escrow.
- Unlimited custom retention without pricing.
- Real-time full job-payload SIEM sync by default.

---

## 4. Requirements

### 4.1 Program requirements (engineering)

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| P11-R01 | Cite P0 requirement IDs (ENT-*) in every capability doc; do not invent conflicting buyer language | P0 | P0 §4 |
| P11-R02 | Preserve PC-01: machine `enqueue` path remains API-key auth; SSO is human dashboard path | P0 | P0 §5.2 #2; EG-7 |
| P11-R03 | Extend P3-03 `sso_configs` / oauth stubs; do not replace org/user roots | P0 | P3-03 |
| P11-R04 | Extend P3-08 `audit_logs` for customer UI/export; async/outbox so enqueue ACK not blocked | P0 | P0 §9; P3-08 |
| P11-R05 | Deepen P1-10 permission strings; roles remain bundles | P0 | P1-10 §11.3 |
| P11-R06 | Auth/Orgs services gain enterprise adapters without Principal shape break | P0 | P4-AUTH / P4-ORGS |
| P11-R07 | Enterprise security tests **consume** P10-09 suites; add SSO/SCIM packs | P0 | P10-09 §3.2 |
| P11-R08 | Entitlements model gates GA features; sales enablement via audited admin tooling | P0 | P0 §7.2, §11.2 |
| P11-R09 | Compliance docs forbid false “HIPAA compliant” / “SOC 2 certified” without evidence | P0 | P0 §4.5 messaging rule |
| P11-R10 | Delivery order: SSO → audit+RBAC → SCIM → SOC2 → residency → dedicated/BYOK → HIPAA | P0 | P0 §2.3 |

### 4.2 Decision ADR-P11-002 — Shared codebase + entitlement gates

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Separate enterprise fork | Strong isolation story | Dual maintenance kills velocity | Reject |
| **B. One codebase; SKU entitlements** | DX + ops efficiency | Misconfiguration risk | **Select** (P0 §5.2 #4) |
| C. Separate deployable control plane for enterprise | Isolation | Cost; drift | Reject until dedicated SKU |

**Tradeoff:** Feature-kill switches and entitlement tests (P10 + P11) mitigate accidental GA of unfinished controls.

---

## 5. Architecture

### 5.1 Phase 11 in the platform

```mermaid
flowchart TB
  subgraph P0["Phase 0 Product"]
    ENT[11-enterprise-scope.md]
  end

  subgraph P11["Phase 11 Engineering"]
    IDX[00-index]
    SSO[01-sso]
    SCIM[02-scim]
    RBAC[03-rbac]
    AUD[04-audit]
    CMP[05-compliance]
    SLA[06-sla-support]
  end

  subgraph Priors["Prior phases consumed"]
    P1[P1-10 RBAC skeleton]
    P3I[P3-03 identity stubs]
    P3A[P3-08 audit_logs]
    P4[P4 Auth + Orgs]
    P10[P10-09 security tests]
  end

  ENT --> IDX
  IDX --> SSO & SCIM & RBAC & AUD & CMP & SLA
  P1 --> RBAC
  P3I --> SSO & SCIM
  P3A --> AUD
  P4 --> SSO & RBAC
  P10 --> SSO & SCIM & RBAC & AUD
```

### 5.2 Trust principles (cite P0 §5.2)

1. Customer IdP is source of truth for humans.
2. API keys remain first-class for machines — **SSO does not replace worker auth** (PC-01).
3. Audit is cross-cutting; control-plane mutations emit events.
4. Entitlements gate enterprise features.
5. Residency is a data-plane property (later wave).

### 5.3 Buyer-blocker delivery order (normative)

```mermaid
flowchart LR
  L[Legal + security packet] --> S[SSO]
  S --> A[Audit + RBAC depth]
  A --> C[SCIM]
  C --> SOC[SOC 2 reports]
  SOC --> R[Residency / private net]
  R --> D[Dedicated / BYOK]
  D --> H[HIPAA]
```

**Alternative rejected (P0):** Infrastructure-first dedicated VPC before SSO — most deals die on identity and questionnaires; dedicated infra is high COGS.

---

## 6. Folder Structure

```text
docs/11-enterprise/
├── README.md
├── 00-index.md               # This catalog
├── 01-sso-saml-oidc.md       # E1
├── 02-scim.md                # E3
├── 03-rbac.md                # E1–E2
├── 04-audit-logs.md          # E2
├── 05-compliance.md          # E4 / E7 roadmap
├── 06-enterprise-sla-support.md
├── 07-data-residency.md      # E5
├── 08-private-cloud-dedicated-clusters.md  # E5–E6
├── 09-key-management-byok.md # E6
└── 10-procurement-security-packet.md

docs/10-security/             # Cross-cutting threat models / packet (consumes P11)
```

Illustrative application packages (implement in Phase 12):

```text
packages/
  application-sso/
  application-scim/
  application-rbac/
  application-audit-export/
  infra-identity-postgres/   # extends P3-03 migrations
  infra-audit-postgres/      # extends P3-08
apps/
  api/src/routes/v1/
    sso/
    scim/
    audit/
    rbac/
```

---

## 7. Component Hierarchy

```text
Enterprise Program
├── Identity Plane
│   ├── SSO Adapter (SAML / OIDC)     → 01
│   ├── JIT Provisioner               → 01
│   ├── Session Linker (P4 sessions)  → 01
│   └── SCIM Endpoint                 → 02
├── Authorization Plane
│   ├── Permission Catalog (P1-10)    → 03
│   ├── Role Bundles + Custom Roles   → 03
│   └── AuthzPolicyEngine             → P4 + 03
├── Governance Plane
│   ├── Audit Append (P3-08)          → 04
│   ├── Export / SIEM Sink            → 04
│   └── Retention Policy              → 04 + P3-10
├── Trust & Compliance Plane
│   ├── Controls Evidence             → 05
│   ├── DPA / Subprocessors           → 05 + 06
│   └── Messaging Gate                → 05
└── Commercial Trust Plane
    ├── SLA / Error Budgets           → 06
    ├── Support Tiers                 → 06
    └── Security Questionnaire Packet → 06
```

---

## 8. Data Flow

### 8.1 Human vs machine paths (PC-01)

```mermaid
flowchart LR
  subgraph Humans
    U[User] --> IdP[Customer IdP]
    IdP -->|SAML/OIDC| SSO[SSO Service]
    SSO --> Sess[P4 Session]
    Sess --> Dash[Dashboard]
  end

  subgraph Machines
    App[Customer app] -->|API key| Edge[API Edge]
    Edge --> Enq[enqueue]
  end

  Dash -.->|admin only| Ent[Entitlements / RBAC]
  Enq --> RBAC{cached key scopes}
  RBAC --> Jobs[Data plane]
```

**Invariant:** Enabling SSO for an org must not require changes to worker or SDK enqueue code paths.

### 8.2 Cross-cutting audit

Every SSO config change, SCIM mutation, role bind, key revoke, audit export, and break-glass use writes `audit_logs` (P3-08) and optionally outbox for SIEM (ENT-AUD-06 phased).

---

## 9. Sequence Diagrams

### 9.1 Enterprise pilot minimum path

```mermaid
sequenceDiagram
  participant SE as Solutions Eng
  participant Cust as Customer IT
  participant J as Jobinn
  participant IdP as Customer IdP

  SE->>Cust: Security packet v1 (06)
  Cust->>J: Enable Enterprise entitlements
  Cust->>J: Configure SSO (01)
  J->>IdP: Metadata / OIDC discovery
  Cust->>J: Map groups → roles (03)
  Cust->>J: Enforce SSO
  Note over J: Audit export optional for pilot (04)
  Cust->>J: Later SCIM (02)
```

---

## 10. Mermaid — Mapping Phase 0 claims → engineering docs

```mermaid
flowchart TB
  subgraph Claims["P0 Claims"]
    ID[ENT-ID-*]
    SC[ENT-SCIM-*]
    RB[RBAC §4.3]
    AU[ENT-AUD-*]
    CO[Compliance §4.5]
    SL[SLA §4.8 + Support §4.9 + Packet §4.10]
  end

  ID --> D01[01-sso]
  SC --> D02[02-scim]
  RB --> D03[03-rbac]
  AU --> D04[04-audit]
  CO --> D05[05-compliance]
  SL --> D06[06-sla]
```

---

## 11. Database

Phase 11 **extends** prior schemas; normative DDL lives in capability docs and P3:

| Domain | Base | Extension |
|--------|------|-----------|
| SSO | `identity.sso_configs` stub (P3-03) | Protocol fields, secrets refs, enforce flags — `01` |
| SCIM | Stub / future `scim_tokens` (P3 ER) | Tokens, cursor state — `02` |
| RBAC | `memberships.role` owner\|member | Role tables / bindings — `03` |
| Audit | `audit_logs` (P3-08) | Export jobs, sinks, retention — `04` |
| Entitlements | Billing `PlanFeature` | Org entitlement overlay — cite billing + `06` |

---

## 12. Interfaces

Program-level ports (detailed in child docs):

```text
EntitlementPort.has(orgId, feature) -> boolean
SsoConfigPort.configure / test / enforce
ScimTokenPort.issue / rotate / revoke
RbacPort.expand(principal) -> PermissionSet
AuditQueryPort.search / export
AuditSinkPort.configureWebhook / configureBucket
ComplianceEvidencePort.listPacketArtifacts()  // ops, not product API
SupportSlaPort.tier(orgId) -> SupportTier     // commercial + routing
```

---

## 13. API Design

Enterprise admin APIs are **session-authenticated**, org-scoped, entitlement-gated. Machine SCIM uses bearer tokens (ENT-SCIM-04). Public job APIs unchanged:

| Surface | Auth | Notes |
|---------|------|-------|
| `/v1/jobs` enqueue | API key | **Unchanged** — PC-01 |
| `/v1/organizations/{id}/sso` | Session + `org:admin` | `01` |
| `/v1/scim/v2/*` | SCIM bearer | `02` |
| `/v1/organizations/{id}/roles` | Session + RBAC admin | `03` |
| `/v1/organizations/{id}/audit-logs` | Session + `audit:read` | `04` |

Error model: Problem+JSON (`JOBINN-P1-06`); entitlement miss → clear upgrade / forbidden codes without leaking sibling-tenant existence (PC-07).

---

## 14. Events

| event_type | Emitter | Consumer |
|------------|---------|----------|
| `jobinn.identity.sso.config_updated.v1` | SSO | Audit, metrics |
| `jobinn.identity.sso.login.success.v1` | SSO | Audit |
| `jobinn.identity.scim.user.deactivated.v1` | SCIM | Session revoke, audit |
| `jobinn.identity.membership.role_changed.v1` | RBAC/Orgs | Audit |
| `jobinn.audit.export.completed.v1` | Audit | Notify admin |
| `jobinn.audit.sink.delivered.v1` | Audit sink | Ops metrics |

Naming follows Phase 1 conventions; payloads never include secrets or full job bodies (ENT-AUD OUT).

---

## 15. Security

| Area | Phase 11 stance |
|------|-----------------|
| Tenancy | P1-10 T-1…T-8 + P10-09 isolation suites mandatory |
| Secrets | OIDC client secrets / SCIM tokens encrypted at rest; show-once |
| Break-glass | ENT-ID-08 — dual control + audit |
| Supply chain | P10-09 SAST/SCA gates continue |
| Threat models | Expand in `docs/10-security/` consuming these specs |
| Messaging | Legal veto on compliance claims (P0) |

**Threat focus (P0 §8):** token theft, confused deputy, SCIM token leak, insider admin abuse, residency misconfiguration (later).

---

## 16. Performance

Cite P0 §9 — enterprise features must not degrade core enqueue NFRs:

| Surface | Constraint |
|---------|------------|
| Enqueue path | RBAC check cached; p99 budget increase ≤ 10% |
| Audit write | Async via outbox / TX design; must not block enqueue ACK |
| SSO login | ≤ 3 s added vs IdP time under normal conditions |
| Audit query | p50 ≤ 3 s for 7-day window typical org |
| SCIM | Burst-friendly; rate limit documented |

**Decision:** Async audit with reliable outbox for non-blocking paths — DX latency sacred.

---

## 17. Testing

| Theme | Owner doc | Consumes |
|-------|-----------|----------|
| Tenancy / secret leakage / SAST | P10-09 | Baseline CI |
| SSO IdP matrices | `01` | Reference IdPs Okta/Entra/Google |
| SCIM provisioning labs | `02` | Deprovision SLO |
| RBAC matrix / escalation | `03` | Extends ST-R05 / ST-R12 |
| Audit completeness / export integrity | `04` | P3-08 immutability |
| Compliance evidence sampling | `05` | Process, not unit tests |
| SLA / support runbook drills | `06` | Ops |

**SSO GA DoD (P0 §10):** Three customer IdPs in production for 30 days with &lt; 1% login failure attributable to Jobinn.

---

## 18. Future Expansion

- Full docs for residency, PrivateLink, dedicated data plane, CMEK/BYOK.
- Continuous controls monitoring productized for customers (P0 §12).
- Regional control planes (not only data planes).
- FedRAMP track only if public-sector bet approved (P0 OUT until then).
- Confidential compute / TEE — speculative.

---

## 19. Implementation Order

Aligned with P0 §14 (product) and engineering dependencies:

1. Entitlements model + org feature gates (Billing + Orgs).
2. Security review packet v1 outline (`06`, parallel).
3. Advanced RBAC (`03`) — needed by SSO mapping.
4. SSO SAML + OIDC (`01`).
5. Audit customer UI + export (`04`).
6. SCIM (`02`).
7. SLA/support packaging live in contracts (`06`).
8. Compliance evidence binders toward SOC 2 (`05`).
9. Residency → private networking → dedicated → CMEK/BYOK → HIPAA.

**Do not** sell dedicated clusters before SSO/audit (P0 §14).

### 19.1 Delivery phasing (E1–E7)

| Phase | Definition of Done (cite P0 §13) | Primary docs |
|-------|----------------------------------|--------------|
| E1 Identity | SSO GA + enforce SSO + role mapping + break-glass | `01`, `03` |
| E2 Governance | Audit export GA + retention SKUs + RBAC matrix complete | `04`, `03` |
| E3 Lifecycle | SCIM GA + deprovision SLO met | `02` |
| E4 Compliance | SOC 2 Type II **or** Type I + Type II date + legal-approved messaging; packet v2 | `05`, `06` |
| E5 Isolation | Residency + one private connectivity path | Follow-on |
| E6 Crypto/Dedicated | CMEK or dedicated data plane GA | Follow-on |
| E7 HIPAA | BAA offering + architecture controls + sales enablement | `05` |

**Enterprise GA (program DoD — P0 §3.5):** SSO + RBAC + audit export GA; SOC 2 Type II in hand (or Type I with committed Type II date + legal messaging); DPA + subprocessors + SLA published; 24×7 Sev-1 support path; dedicated **or** private-connectivity GA **or** limited preview with CAP.

---

## 20. Mapping Table — Phase 0 claims → engineering docs

| P0 claim / ID | Engineering doc | Prior phase cite | Exit evidence |
|---------------|-----------------|------------------|---------------|
| EG-1 Questionnaire scale | `06` | — | Packet answers ≥80% SIG Lite |
| EG-2 Identity integration | `01`, `02` | P4-AUTH stubs | SSO GA + SCIM phase |
| EG-3 Governance RBAC/audit | `03`, `04` | P1-10, P3-08 | Matrix + export |
| EG-4 Isolation options | `07`, `08` | P9 multi-region | After E1–E4 delivery |
| EG-5 KMS/BYOK | `09` | P0 §4.7 | E6 DoD |
| EG-6 SLA/DPA/BAA roadmap | `05`, `06`, `10` | — | Contract + packet artifacts |
| EG-7 / PC-01 enqueue DX | All | MVP NFR | Perf budgets tested |
| ENT-ID-01…08 | `01` | P3-03 sso_configs | AC: Okta/Entra/Google |
| ENT-SCIM-01…05 | `02` | P3 ER stubs | Deprovision ≤15m |
| RBAC multi-role | `03` | P1-10, P4-ORGS | Deny-default matrix |
| ENT-AUD-01…06 | `04` | P3-08, P6-16 UI | Export + retention |
| SOC2 / GDPR / HIPAA | `05` | P9-12 | Honest status labels |
| SLA / support / packet | `06` | P0 §4.8–4.10 | Sellable only when operable |
| Feature entitlements | `00`, `06`, Billing | P0 §7.2 | Audited enablement |
| Security testing enterprise packs | `01`–`04` | P10-09 | Suite IDs linked |

---

## 21. Review Checklist

- [x] Purpose cites P0 as source of truth; documentation-only stated
- [x] Goals include PC-01 / EG-7 enqueue preservation
- [x] Scope lists authorized docs + deferred isolation/BYOK honestly
- [x] Requirements table cites ENT-* and prior phases
- [x] Architecture + buyer-blocker order mermaid present
- [x] Folder structure + component hierarchy present
- [x] Data flow distinguishes human SSO vs machine API keys
- [x] Sequence diagram for pilot path present
- [x] Mapping table Phase 0 → engineering complete
- [x] Database extensions vs P3 stubs clarified
- [x] Interfaces / API / Events sketched at program level
- [x] Security, Performance, Testing cite P0 §8–10 and P10-09
- [x] Future expansion + Implementation Order match P0 §12–14
- [x] E1–E7 DoD and Enterprise GA exit criteria listed
- [x] Decisions include alternatives and tradeoffs (ADR-P11-001/002)
- [x] No false compliance claims
- [x] Cross-links valid to P0, P1-10, P3-03, P3-08, P4, P10-09
- [x] Review checklist uses `- [ ]` items

---

---

## 22. Failure Modes & Operability

| Failure | Customer impact | Mitigation | Cite |
|---------|-----------------|------------|------|
| IdP outage | Dashboard login fails; **enqueue continues** via API keys | Cached sessions policy; status page; PC-01 | P0 §10 chaos; `01` |
| SCIM token leak | Malicious deprovision / user create | Rotate token; audit; alert mass changes | `02` |
| RBAC mis-bind | Over-privilege | Allowlisted mappings; escalation tests | `03`; P10-09 |
| Audit sink down | SIEM lag; product SoR intact | Retry/DLQ; SoR in `audit_logs` | `04` |
| Overclaimed compliance copy | Legal/regulatory risk | ClaimsGate + status vocabulary | `05` |
| 24×7 sold unstaffed | Missed Sev-1 | Hire-before-sell gate | `06` |
| Entitlement drift (sales spreadsheet) | Feature without controls | Audited admin tooling only | P0 §11.2 |

**Operability principle:** Enterprise extras degrade independently; core job APIs keep error budget priority.

---

## 23. Observability (Program)

| Signal | Use |
|--------|-----|
| `sso.login.success/failure` rates | SSO GA DoD |
| `scim.deprovision.latency_ms` | ENT-SCIM-05 |
| `authz.deny` by permission | Abuse / misconfig |
| `audit.export.duration` / checksum failures | Governance |
| `sla.uptime_ratio` | Credits |
| Enqueue p99 vs baseline | PC-01 regression gate |

Dashboards live under P9 monitoring; enterprise SLOs annotated, not replacing MVP NFRs.

---

## 24. Entitlement Crosswalk

| Entitlement (P0 §7.2) | Unlock docs | Min RBAC |
|----------------------|-------------|----------|
| `sso` | `01` | `sso:manage` / `org:admin` |
| `scim` | `02` | `scim:manage` |
| `rbac_advanced` | `03` custom roles | `roles:manage` |
| `audit_export` | `04` | `audit:read` / `audit:export` |
| `residency_choice` | E5 — `07` | `org:admin` |
| `dedicated` | E6 — `08` | — |
| `byok` | E6 — `09` | — |
| `sla_tier` | `06` | commercial |
| `support_tier` | `06` | commercial |

Billing owns persistence; Organizations/Authz consume via `EntitlementPort`.

---

## 25. Traceability Matrix (Requirements → Tests)

| Requirement family | Unit | Integration | E2E / Lab | Ops drill |
|--------------------|------|-------------|-----------|-----------|
| ENT-ID-* | Assertion validate | JIT session | Okta/Entra/Google | Cert rotation |
| ENT-SCIM-* | Patch parser | Deactivate+revoke | Okta/Azure labs | Token rotate |
| RBAC §4.3 | Matrix expand | Route authorize | Dashboard negative | Access review |
| ENT-AUD-* | Redaction | Export checksum | UI entitled | Retention GC |
| Compliance §4.5 | Claims lint | — | — | DSAR tabletop; Type II sampling |
| SLA/Support §4.8–4.10 | Credit math | Entitlement route | Status synthetic | Sev-1 game day |

P10-09 remains the CI backbone; Phase 11 adds packs without quarantining tenancy suites.

---

## 26. RACI (Enterprise Program)

| Workstream | Responsible | Accountable | Consulted | Informed |
|------------|-------------|-------------|-----------|----------|
| SSO/SCIM eng | Identity eng | Staff identity | Security | SE/GTM |
| RBAC/Audit eng | Platform eng | Staff platform | Security | Product |
| SOC2/HIPAA program | Security | CISO/Head of Sec | Legal, Eng | GTM |
| Packet | Solutions Eng | Security | Legal | Sales |
| SLA/Support ops | Support + SRE | COO/Head of Eng | Legal, Finance | CSM |
| Entitlements | Billing eng | Product | Sales ops | Finance |

---

## 27. Open Questions (Non-blocking; track in roadmap)

1. Exact `N` months Type I → Type II (Legal + auditor).
2. Default JIT role when no group match (deny vs viewer) — product flag.
3. Whether IdP-initiated SSO enters GA or stays documented-only.
4. Per-org vs shared uptime reporting for early Enterprise (pre-dedicated).
5. Timing of follow-on docs `07`–`10` (residency → BYOK).

None redefine P0 buyer requirements; they schedule engineering choices.


## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 1.0 | 2026-09-09 | Principal Security / Enterprise Architect | Authorized Phase 11 catalog |
