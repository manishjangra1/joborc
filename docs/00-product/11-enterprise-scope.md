# JobOrc Enterprise Scope

**Document ID:** `00-product/11-enterprise-scope`  
**Phase:** 0 — Vision & Foundation  
**Status:** Draft for product + security + GTM sign-off  
**Owner:** Product (Enterprise) + Security + Solutions Engineering  
**Last updated:** 2026-09-09  
**Related:** [`10-mvp-scope.md`](./10-mvp-scope.md) · [`12-product-roadmap.md`](./12-product-roadmap.md) · [`13-risks.md`](./13-risks.md) · [`14-success-metrics.md`](./14-success-metrics.md) · [`../10-security/`](../10-security/) · [`../11-enterprise/`](../11-enterprise/)

---

## 1. Purpose

This document defines **enterprise-grade product capabilities** for JobOrc beyond the MVP core loop (`await jobs.enqueue(...)`). It exists so that:

1. Early architecture (Phase 2–4) leaves **extension points** for SSO, SCIM, audit, RBAC, residency, and dedicated tenancy without a rewrite.
2. Sales, security reviews, and procurement can answer “when / what / how” with a single source of truth.
3. The company does **not** accidentally promise SOC 2 Type II, HIPAA BAA, or private cloud before delivery phases exist.
4. Packaging (SKU), support tiers, SLAs, and trust architecture are coherent.

Enterprise is **not** MVP. Per [`10-mvp-scope.md`](./10-mvp-scope.md), SSO/SCIM/audit export/BYOK/private cloud are OUT OF SCOPE for MVP. This document specifies what “Enterprise” means when we do ship it, in phases.

---

## 2. Goals

### 2.1 Primary goals

| ID | Goal | Rationale |
|----|------|-----------|
| EG-1 | Pass Fortune 500 / regulated buyer security questionnaires without custom one-offs each time | Scale GTM |
| EG-2 | Provide identity integration (SSO + lifecycle) that IT expects | Reduce shadow IT friction |
| EG-3 | Offer governance: RBAC, audit logs, retention controls | Compliance + internal controls |
| EG-4 | Offer isolation options: dedicated clusters / private networking / residency | Risk-sensitive workloads |
| EG-5 | Offer cryptographic control: KMS/BYOK roadmap | Finance / healthcare RFPs |
| EG-6 | Contractual clarity: SLA, support, DPA, BAA roadmap | Procurement |
| EG-7 | Preserve JobOrc DX — enterprise features must not make `enqueue` harder | Differentiation |

### 2.2 Non-goals

- Replacing customer SIEM products.
- Becoming an IdP.
- Guaranteeing HIPAA eligibility on day one of enterprise SKU.
- Building every isolation option before SSO/audit (wrong order for most deals).

### 2.3 Decision principle

**Ship trust in the order buyers block on:**

1. Legal + security packet (process)  
2. SSO  
3. Audit + RBAC depth  
4. SCIM  
5. Compliance reports (SOC 2)  
6. Data residency / private networking  
7. Dedicated infrastructure / BYOK  
8. HIPAA / higher regimes  

**Alternative:** Infrastructure-first (dedicated VPC before SSO) — rejected; most deals die on identity and questionnaires first; dedicated infra is high COGS.

---

## 3. Scope

### 3.1 IN SCOPE (Enterprise product program)

- SSO via SAML 2.0 and OIDC
- SCIM 2.0 user/group provisioning (phased)
- RBAC beyond Owner/Member (org roles, project roles, API key scopes)
- Immutable-ish audit logs (view + export)
- Compliance program roadmap: SOC 2 Type I → Type II; GDPR alignment; HIPAA roadmap
- Security review packet (standardized)
- Data residency options (region pin)
- Private connectivity options (PrivateLink / equivalent) — phased
- Dedicated / single-tenant cluster SKU — phased
- KMS and BYOK roadmap
- Enterprise SLA and support tiers
- Procurement artifacts (MSA, DPA, order form, subprocessors)
- Enterprise packaging / SKUs / feature gates
- Admin APIs for automation (keys, users, audit export)
- Session and access policies (MFA enforcement via IdP; SCIM deprovision)

### 3.2 OUT OF SCOPE (Enterprise program — explicitly not promised)

- JobOrc as a replacement for customer IAM (Okta/Azure AD remain source of truth)
- On-prem air-gapped appliance (different product motion; revisit only with strategic deal)
- Custom protocol SSO beyond SAML/OIDC
- Customer-written authorization plugins inside JobOrc control plane
- Guaranteed FedRAMP without a dedicated public-sector program
- Per-customer full source code escrow as default (handle via legal exception)
- Unlimited custom retention without pricing
- Real-time sync of all job payloads into customer SIEM by default (export APIs instead)

### 3.3 IN SCOPE vs MVP — boundary table

| Capability | MVP | Enterprise |
|------------|-----|------------|
| Email login | Yes | Yes (may disable password when SSO enforced) |
| SSO | No | Yes |
| SCIM | No | Yes (phase 2 of enterprise) |
| Roles | Owner/Member | Multi-role RBAC |
| Audit export | Internal events only | Customer-visible + export |
| SOC 2 report | Not required | Required for Enterprise GA |
| Residency | Single region | Pin / multi-region options |
| Dedicated cluster | No | SKU |
| BYOK | No | Roadmap then SKU |
| SLA | Best effort beta | Contractual |

### 3.4 Acceptance criteria (program)

- [ ] Every enterprise capability has a phase, owner, and dependency.
- [ ] Security packet v1 exists before first enterprise pilot.
- [ ] Feature flags / entitlements model defined at product level (see roadmap).
- [ ] No enterprise claim in marketing without a linked DoD.

### 3.5 Definition of Done — Enterprise product phases

See §15. Program DoD for “Enterprise GA”:

1. SSO + RBAC + audit export generally available.
2. SOC 2 Type II in hand (or Type I with Type II date committed and legal-approved messaging).
3. DPA + subprocessors + SLA published.
4. Support tier with 24×7 Sev-1 path for Enterprise SKU.
5. At least one dedicated or private-connectivity option GA **or** explicitly sold as limited preview with CAP.

---

## 4. Requirements

### 4.1 Identity — SSO (SAML / OIDC)

#### Requirements

| ID | Requirement |
|----|-------------|
| ENT-ID-01 | Org admin can configure SAML 2.0 IdP (metadata URL or XML) |
| ENT-ID-02 | Org admin can configure OIDC IdP (client id/secret, issuer, scopes) |
| ENT-ID-03 | Support SP-initiated SSO; document IdP-initiated if supported |
| ENT-ID-04 | Just-in-time (JIT) provisioning of users on first SSO login |
| ENT-ID-05 | Map IdP groups/claims to JobOrc roles (configurable) |
| ENT-ID-06 | Enforce SSO for an org (“disable password login”) |
| ENT-ID-07 | Session timeout / re-auth policies respect enterprise needs (configurable bounds) |
| ENT-ID-08 | Break-glass local admin account with strict controls and audit |

#### Alternatives

| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| Build SAML from scratch | Control | High risk | Reject |
| Use battle-tested SSO component / vendor (e.g. WorkOS, Auth0 org, Clerk enterprise) | Speed, correctness | Cost, dependency | **Preferred early** |
| Only OIDC | Simpler | Misses many enterprises on SAML | Reject as sole option |

**Tradeoff:** Buy vs build — for pre-PMF enterprise, **buy/integrate** unless core competency. Re-evaluate COGS at scale.

#### Acceptance criteria

- Okta, Azure AD, and Google Workspace as documented reference IdPs.
- Failed SSO attempts visible to org admin (without leaking secrets).
- Clock skew and certificate rotation runbooks exist.

### 4.2 SCIM

| ID | Requirement |
|----|-------------|
| ENT-SCIM-01 | SCIM 2.0 endpoint for Users and Groups |
| ENT-SCIM-02 | Create/update/deactivate users |
| ENT-SCIM-03 | Group push mapped to roles or teams |
| ENT-SCIM-04 | Bearer token or equivalent auth for SCIM client |
| ENT-SCIM-05 | Deprovision within target SLO (e.g. ≤ 15 minutes) |

**Phasing:** JIT SSO first; SCIM next. Many deals accept JIT initially.

### 4.3 RBAC

#### Role model (product)

| Scope | Example roles | Permissions (illustrative) |
|-------|---------------|----------------------------|
| Organization | Org Owner, Org Admin, Org Billing, Org Auditor | SSO config, SCIM, billing, audit read |
| Project | Project Admin, Developer, Viewer | Keys, jobs, retries, read-only |
| Environment | Same as project or inherited | Prod protection rules |
| API keys | `enqueue`, `worker`, `admin:read` scopes | Least privilege |

**Decision:** Hierarchical RBAC with deny-by-default.  
**Alternative:** ABAC early — deferred (complexity).  
**Alternative:** Flat roles only — insufficient for enterprise auditors.

#### Prod protection (SHOULD then MUST)

- Require dual control or role gate for “delete environment,” “revoke all keys,” “purge jobs.”
- Optional approval workflows — Later.

### 4.4 Audit logs

| ID | Requirement |
|----|-------------|
| ENT-AUD-01 | Record security-relevant events: login, SSO config change, key create/revoke, role change, retry, export, admin API |
| ENT-AUD-02 | Records include actor, timestamp, IP/user-agent (where available), target, outcome |
| ENT-AUD-03 | Tamper-evident storage design goal (WORM-ish or append-only + integrity) |
| ENT-AUD-04 | UI search/filter + CSV/JSON export |
| ENT-AUD-05 | Retention configurable per SKU (e.g. 90 days standard, 1 year enterprise) |
| ENT-AUD-06 | Optional export to customer bucket / SIEM webhook — phased |

**OUT:** Full request logging of every enqueue payload by default (PII/cost) — opt-in advanced.

### 4.5 Compliance roadmap

| Framework | Product commitment | Notes |
|-----------|-------------------|-------|
| **GDPR** | DPA, subprocessors, DSAR process, EU residency option roadmap | Required for EU enterprise |
| **SOC 2 Type I** | Target before Enterprise GA marketing | Controls design |
| **SOC 2 Type II** | Target within N months of Type I | Observation window |
| **ISO 27001** | Later / optional | Overlap with SOC |
| **HIPAA** | Roadmap only until BAA + controls + architecture review complete | No PHI in JobOrc payloads guidance until then |
| **PCI** | Not in scope unless JobOrc stores card data (it should not) | Use Stripe etc. |
| **FedRAMP** | Out until public sector bet approved | Kill criteria in risks |

**Messaging rule:** Never claim “HIPAA compliant” without BAA + legal + security sign-off.

### 4.6 Private cloud / dedicated clusters / residency

#### Data residency

- Customer selects primary region for job data and metadata.
- Cross-region replication only with explicit consent.
- Control plane may remain global initially with regional data plane — **document trust implications**.

#### Private connectivity

- AWS PrivateLink / GCP PSC / Azure Private Link style access to API — phased.
- IP allowlisting as interim control.

#### Dedicated clusters

| Option | Isolation | COGS | When |
|--------|-----------|------|------|
| Shared multi-tenant | Logical | Low | Default |
| Dedicated data plane | Stronger | Medium | Enterprise plus |
| Dedicated full stack | Strongest | High | Strategic |

**Decision:** Offer **dedicated data plane** before full private cloud OS.  
**Alternative:** Only VPC install — reject as default enterprise path (ops nightmare).

### 4.7 KMS / BYOK

| Phase | Capability |
|-------|------------|
| E0 | JobOrc-managed keys in cloud KMS; encryption at rest documented |
| E1 | CMEK: customer provides KMS key JobOrc uses |
| E2 | BYOK / external key manager patterns where cloud allows |
| E3 | Envelope encryption details in security whitepaper |

**Acceptance:** Key rotation runbook; job data unreadable after customer revoke (with documented recovery implications).

### 4.8 SLAs

| Class | Monthly uptime | Credits | Exclusions |
|-------|----------------|---------|------------|
| Pro | 99.9% | Standard | Beta features, force majeure |
| Enterprise | 99.95% (or 99.9% until architecture proves) | Enhanced | Scheduled maintenance windows per MSA |
| Dedicated | Custom | Custom | Custom |

**Product rule:** Do not sell 99.99% until multi-AZ + proven ops and error budget culture exist.

**Latency SLOs** may be informational in enterprise contracts initially; availability first.

### 4.9 Support tiers

| Tier | Response Sev-1 | Channels | CSM | Architecture review |
|------|----------------|----------|-----|---------------------|
| Community / Beta | Best effort | Discord/forum | No | No |
| Pro | 1 business day | Email | No | No |
| Enterprise | 1 hour 24×7 | Email + Slack connect + phone bridge | Yes | Annual |
| Strategic | 15–30 min | Named | Yes | Quarterly |

Support is a **product** — staffing model must match sold SLAs (see risks).

### 4.10 Procurement & security review packet

**Packet contents (v1):**

1. Architecture overview (product + trust boundaries)  
2. Data flow diagrams  
3. Encryption (in transit / at rest)  
4. AuthN/AuthZ model  
5. Multi-tenancy isolation summary  
6. SDLC & vulnerability management summary  
7. Incident response overview  
8. Business continuity / RPO-RTO summary  
9. Subprocessors list  
10. Penetration test executive summary (when available)  
11. SOC report (when available)  
12. Sample DPA / MSA redlines policy  

**Acceptance:** Packet answers ≥ 80% of standard SIG Lite / CAIQ questions without custom essays.

---

## 5. Architecture (Product / Trust)

### 5.1 Trust boundaries

```mermaid
flowchart TB
  subgraph Customer["Customer trust domain"]
    IdP["Customer IdP<br/>Okta / Entra / Google"]
    Apps["Customer apps + workers"]
    SIEM["Customer SIEM / Bucket"]
    KMS_C["Customer KMS optional"]
  end

  subgraph JobOrc["JobOrc enterprise SaaS"]
    Edge["Edge / TLS termination"]
    SSO["SSO / Session service"]
    RBAC["RBAC evaluator"]
    API["Job APIs"]
    Aud["Audit log service"]
    Data["Regional job data"]
    KMS_J["JobOrc or CMEK"]
  end

  IdP -->|"SAML/OIDC"| SSO
  IdP -->|"SCIM"| SSO
  Apps -->|"mTLS/TLS + API keys"| Edge
  Edge --> API
  SSO --> RBAC
  RBAC --> API
  API --> Data
  Data --> KMS_J
  KMS_C -.->|CMEK| KMS_J
  Aud --> SIEM
  API --> Aud
  SSO --> Aud
```

### 5.2 Principles

1. **Identity provider of record is the customer IdP** for humans.
2. **API keys remain first-class** for machines; SSO does not replace worker auth.
3. **Audit is cross-cutting** — every control-plane mutation emits an event.
4. **Entitlements gate enterprise features** — shared codebase, SKU-gated.
5. **Residency is a data-plane property**; leaking metadata cross-region is a product bug.

### 5.3 Alternatives for tenancy

| Model | Pros | Cons | When |
|-------|------|------|------|
| Shared | Efficient | Noisy neighbor / perception | Default |
| Siloed schemas | Stronger logical | Ops complexity | Mid |
| Dedicated cluster | Sales unlock | Cost | Enterprise plus |

---

## 6. Data Flow

### 6.1 SSO login

```mermaid
sequenceDiagram
  actor U as User
  participant J as JobOrc
  participant IdP as Customer IdP

  U->>J: Open dashboard
  J->>U: Redirect to IdP
  U->>IdP: Authenticate + MFA
  IdP->>J: SAML assertion / OIDC tokens
  J->>J: Validate, map roles, create session
  J->>Aud: audit.login.success
  J->>U: Session established
```

### 6.2 SCIM deprovision

1. IdP sends SCIM deactivate.  
2. JobOrc disables user login.  
3. Active sessions revoked within SLO.  
4. API keys owned solely by user — policy choice: **revoke vs retain with transfer** (document; prefer org-owned keys).  
5. Audit event emitted.

### 6.3 Audit export

1. Admin requests export or configures sink.  
2. JobOrc streams events (no payload secrets by default).  
3. Integrity checksum provided for batch exports.

---

## 7. Interfaces (Product)

### 7.1 Admin

```text
configureSSO(saml|oidc config)
testSSOConnection()
enforceSSO(boolean)
configureSCIM(token lifecycle)
assignRole(user, role, scope)
listAuditEvents(filter) -> page
exportAuditEvents(filter) -> async job
setRetentionPolicy(days)
setResidency(region)
```

### 7.2 Entitlements

```text
entitlements: {
  sso: boolean
  scim: boolean
  audit_export: boolean
  rbac_advanced: boolean
  residency_choice: boolean
  dedicated: boolean
  byok: boolean
  sla_tier: "pro" | "enterprise" | "custom"
  support_tier: "pro" | "enterprise" | "strategic"
}
```

### 7.3 Validation (SSO config)

- Metadata URL must be HTTPS.
- Certificate not expired at save time (warn if < 30 days).
- ACS URL and Entity ID immutable display for IdP config.
- OIDC client secret stored encrypted; never returned in full after save.

---

## 8. Security

Enterprise security is both **feature** and **posture**:

| Area | Requirement |
|------|-------------|
| Encryption | TLS everywhere; AES-256 at rest or cloud equivalent |
| Key mgmt | Cloud KMS; CMEK path documented |
| Isolation | Automated cross-tenant tests continuous |
| Secrets | No plaintext API keys at rest |
| Admin actions | Audited + MFA via IdP |
| Break-glass | Dual control + time-limited |
| Vulnerability | SLA for patching criticals (e.g. 7 days) |
| Pen test | Annual minimum for Enterprise GA |
| Privacy | Data processing register; DSAR runbook |

**Threat focus:** token theft, confused deputy between orgs, SCIM token leak, insider admin abuse, residency misconfiguration.

---

## 9. Performance

Enterprise features must not degrade core enqueue NFRs from MVP:

| Surface | Constraint |
|---------|------------|
| Enqueue path | RBAC check cached; p99 budget increase ≤ 10% |
| Audit write | Async via outbox; must not block enqueue ACK |
| SSO login | ≤ 3 s added vs IdP time under normal conditions |
| Audit query | p50 ≤ 3 s for 7-day window typical org |
| SCIM | Burst-friendly; rate limit documented |

**Tradeoff:** Sync audit vs async — **async with reliable outbox** selected so DX latency remains sacred.

---

## 10. Testing

| Theme | Examples |
|-------|----------|
| SSO | Reference IdP matrices; negative cert tests |
| RBAC | Permission matrix tests; privilege escalation suites |
| Audit | Completeness sampling; export integrity |
| SCIM | Okta/Azure provisioning labs |
| Residency | Prove objects not stored outside pin |
| Isolation | Dedicated vs shared soak tests |
| Entitlements | Feature gate negative tests |
| Chaos | IdP outage behavior (cached sessions policy) |

**DoD for Enterprise SSO GA:** Three customer IdPs in production for 30 days with < 1% login failure attributable to JobOrc.

---

## 11. Enterprise Packaging

### 11.1 SKUs (product-level)

| SKU | Includes (illustrative) |
|-----|-------------------------|
| Free / Beta | MVP core, community support |
| Pro | Higher limits, email support, longer retention |
| Enterprise | SSO, advanced RBAC, audit export, DPA, SLA, CSM path |
| Enterprise Plus | SCIM, residency, private link, dedicated options, BYOK when ready |

Exact pricing is GTM-owned; **entitlement mapping** is product-owned.

### 11.2 Feature flag philosophy (enterprise)

- Code exists behind entitlements; sales cannot enable via spreadsheet alone — use admin tooling with audit.
- Beta enterprise features flagged separately from contractual GA.
- Kill switch for buggy enterprise features without affecting core enqueue.

---

## 12. Future Expansion

- Continuous controls monitoring productized for customers.
- Customer-managed workers inside JobOrc VPC (hosted runners) with enterprise isolation.
- Confidential compute / TEE for payload processing — speculative.
- Marketplace of approved subprocessors automation.
- Public sector / FedRAMP track (gated bet).
- Regional control planes (not only data planes).

---

## 13. Phased Enterprise Delivery

```mermaid
gantt
  title Enterprise capability phases (indicative)
  dateFormat  YYYY-QQ
  axisFormat  %Y-%q

  section Trust foundation
  Security packet v1           :a1, 2026-Q4, 2027-Q1
  SOC2 Type I                  :a2, 2027-Q1, 2027-Q2
  SOC2 Type II window          :a3, 2027-Q2, 2027-Q4

  section Identity
  SSO SAML+OIDC                :b1, 2027-Q1, 2027-Q2
  Advanced RBAC                :b2, 2027-Q1, 2027-Q2
  SCIM                         :b3, 2027-Q2, 2027-Q3

  section Governance
  Audit UI + export            :c1, 2027-Q2, 2027-Q3
  SIEM sink                    :c2, 2027-Q3, 2027-Q4

  section Isolation
  Residency pin                :d1, 2027-Q3, 2027-Q4
  PrivateLink                  :d2, 2027-Q4, 2028-Q1
  Dedicated data plane         :d3, 2028-Q1, 2028-Q2
  CMEK/BYOK                    :d4, 2028-Q2, 2028-Q3

  section Regulated
  HIPAA roadmap execution      :e1, 2028-Q2, 2028-Q4
```

*Dates are directional; binding dates live in [`12-product-roadmap.md`](./12-product-roadmap.md).*

### Phase DoD summaries

| Phase | Definition of Done |
|-------|--------------------|
| E1 Identity | SSO GA + enforce SSO + role mapping + break-glass |
| E2 Governance | Audit export GA + retention SKUs + RBAC matrix complete |
| E3 Lifecycle | SCIM GA + deprovision SLO met |
| E4 Compliance | SOC 2 Type II + security packet v2 |
| E5 Isolation | Residency + one private connectivity path |
| E6 Crypto/Dedicated | CMEK or dedicated data plane GA |
| E7 HIPAA | BAA offering + architecture controls + sales enablement |

---

## 14. Implementation Order (Product)

1. Entitlements model + org feature gates  
2. Security review packet v1 (parallel)  
3. Advanced RBAC (needed by SSO mapping)  
4. SSO SAML + OIDC  
5. Audit log customer UI + export  
6. SCIM  
7. SLA/support packaging live in contracts  
8. Residency  
9. Private networking  
10. Dedicated clusters  
11. CMEK/BYOK  
12. HIPAA program (legal + security + eng)

**Do not** sell dedicated clusters before SSO/audit — wrong unlock order for most pipelines.

---

## 15. Go-to-Market Alignment

| Motion | Need from this doc |
|--------|--------------------|
| Security questionnaire | Packet + architecture diagrams |
| Procurement | MSA/DPA/SLA/support matrix |
| Pilot | SSO + RBAC minimum |
| Expansion | SCIM + audit + residency |
| Strategic | Dedicated + BYOK + custom SLA |

Solutions engineering owns reference architectures; product owns entitlement truth.

---

## 16. Risks Specific to Enterprise Scope

| Risk | Mitigation |
|------|------------|
| Over-promising HIPAA early | Legal veto on website copy |
| Support SLA without staffing | Hire before selling 24×7 |
| SSO edge cases explode support | Limit to documented IdPs initially |
| Dedicated COGS kills margin | Minimum ACV + capacity planning |
| Audit volume cost | Sampling + tiered retention pricing |

Full register: [`13-risks.md`](./13-risks.md).

---

## 17. Review Checklist

- [ ] Purpose distinguishes enterprise from MVP clearly.
- [ ] Goals include preserving `enqueue` DX.
- [ ] IN / OUT OF SCOPE lists are explicit.
- [ ] SSO SAML + OIDC requirements and buy/build decision documented.
- [ ] SCIM phased after JIT SSO.
- [ ] RBAC scopes and roles specified with deny-by-default.
- [ ] Audit requirements include export, retention, async write.
- [ ] Compliance roadmap (SOC2, GDPR, HIPAA) with messaging rules.
- [ ] Private cloud / dedicated / residency options and COGS tradeoffs.
- [ ] KMS/BYOK phased.
- [ ] SLA and support tiers aligned and sellable only when operable.
- [ ] Security review packet contents listed.
- [ ] Enterprise packaging / entitlements defined.
- [ ] Mermaid trust architecture and SSO sequence present.
- [ ] Performance constraint: enqueue path protected.
- [ ] Testing themes and SSO GA DoD defined.
- [ ] Phased delivery + implementation order correct for buyer blockers.
- [ ] Future expansion and kill/gates referenced to roadmap/risks.
- [ ] No implementation code.
- [ ] Acceptance criteria and Definitions of Done per phase present.
- [ ] Cross-links to MVP, roadmap, risks, metrics, security folders.

---

## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 0.1 | 2026-09-09 | Product Enterprise / Security | Initial enterprise scope |
