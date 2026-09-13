# P11-08 — Private Cloud & Dedicated Clusters

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P11-08` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Enterprise Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBORC-P0-11`), [`07-data-residency.md`](./07-data-residency.md) (`JOBORC-P11-07`), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) (`JOBORC-P2-15`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBORC-P3-01`), [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md), [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBORC-P9-08`), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBORC-P9-10`), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBORC-P10-09`) |
| **Blocks** | Enterprise Plus dedicated SKU GA; private connectivity quotes |
| **Related** | [`09-key-management-byok.md`](./09-key-management-byok.md), [`10-procurement-security-packet.md`](./10-procurement-security-packet.md), [`../10-security/`](../10-security/) |
| **Rule** | **Documentation only.** No Terraform/application code. |
| **Quality bar** | P0-11 isolation ladder · operable COGS · no “private cloud” overclaim · **PC-01** enqueue DX preserved |

---

## 1. Purpose

Defines JobOrc’s **isolation ladder** beyond shared multi-tenant SaaS: private connectivity, dedicated data plane, and full dedicated stack options demanded by Enterprise buyers ([`JOBORC-P0-11`](../00-product/11-enterprise-scope.md) §4.6). It operationalizes P3-01 escape hatches (schema/DB-per-tenant / dedicated cluster) without rewriting the shared product codebase.

**PC-01 (binding):** isolation is a **deployment & tenancy topology** concern gated by entitlements (`dedicated`, `private_link`). Customers keep `await jobs.enqueue(...)` — same SDK, same ACK semantics, same persist-before-ACK law (P2-15 MR-C1 / NFR-02). Only the regional/dedicated base URL and network path change.

This pack tells Sales, Sec, and Eng how to speak honestly about blast radius, shared-control residual risk, lead times, and COGS—without inventing a customer VPC appliance as the default path (rejected in P0-11).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| PCD-G1 | Offer dedicated **data plane** before full private cloud OS | SKU + runbook + first design partner |
| PCD-G2 | PrivateLink / PSC-class connectivity path | Phased DoD with cloud adapters |
| PCD-G3 | Clear noisy-neighbor and blast-radius story | Sales + Sec can explain in one slide |
| PCD-G4 | Same control plane patterns (SSO, audit, RBAC) | No fork of product codebase |
| PCD-G5 | Prove isolation with P10-09 suites + dedicated soak | TEN-01..10 green on dedicated cell |
| PCD-G6 | Honest COGS / lead-time | Order form expectations match ops capacity |
| PCD-G7 | Preserve PC-01 enqueue DX | Same enqueue API; config only |

### 2.1 Non-goals

- Default path = customer VPC install / air-gapped appliance (P0-11 reject as default).
- Guaranteeing HIPAA via dedicated infra alone — **roadmap only** (P0-11 §4.5). Dedicated SKU ≠ BAA eligibility.
- Per-customer source escrow as default.
- Replacing region pin ([`07-data-residency.md`](./07-data-residency.md)); dedicated cells still have geography (P2-15).
- Selling “private cloud” when only IP allowlist is delivered.
- Dropping `organization_id` predicates because the DB is single-tenant (defense in depth retained).

---

## 3. Scope

### 3.1 In scope

- Isolation tiers table and ADRs aligned to P0-11 §4.6  
- Network patterns (TLS public → IP allowlist → PrivateLink-class)  
- Dedicated data plane topology (Postgres / Redis / S3 / optional worker runtime)  
- Dedicated full-stack strategic option  
- Provisioning lifecycle, stand-up SLOs, deprovision / crypto-shred  
- Security, DR, testing implications (P9-08, P9-10, P10-09)  
- Entitlements, packaging, and disclosure language for shared control plane  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| CMEK/BYOK | [`09-key-management-byok.md`](./09-key-management-byok.md) |
| Residency pin semantics | [`07-data-residency.md`](./07-data-residency.md) |
| Questionnaire prose | [`10-procurement-security-packet.md`](./10-procurement-security-packet.md) |
| Full STRIDE encyclopedia | [`../10-security/01-threat-models.md`](../10-security/01-threat-models.md) |
| Legal MSA private-cloud definitions | Legal |

### 3.3 Acceptance criteria (doc)

- [x] Dedicated data plane selected before full private OS (P0-11 decision).
- [x] Tenancy model cites P3-01 hybrid design-for / escape hatches.
- [x] P9 secrets/DR cited for cell operations.
- [x] P10-09 TEN-01..10 required on dedicated cells.
- [x] HIPAA not promised as GA.
- [x] PC-01 enqueue preservation stated explicitly.
- [x] Review checklist present with unchecked boxes.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| PCD-R01 | Entitlement `dedicated` gates provisioning APIs and UI | P0 | P0-11 |
| PCD-R02 | Dedicated data plane isolates Postgres/Redis/S3 cell for one org (or contracted set) | P0 | P0-11 §4.6 |
| PCD-R03 | Shared control features (SSO/RBAC/audit) remain available without product fork | P0 | P0-11 principles |
| PCD-R04 | Private connectivity option: PrivateLink-class endpoint to API | P1 | P0-11 |
| PCD-R05 | IP allowlisting available as interim control | P1 | P0-11 |
| PCD-R06 | Cell inherits `home_region` residency rules | P0 | P11-07, P2-15 |
| PCD-R07 | Platform secrets via SM + IRSA per cell (no long-lived keys on pods) | P0 | P9-08 |
| PCD-R08 | Backups/PITR scoped to cell; restore runbooks distinct | P0 | P9-09/10 |
| PCD-R09 | Cross-tenant suites still pass; dedicated also runs soak vs noisy neighbor | P0 | P10-09 |
| PCD-R10 | Deprovision playbook: crypto-shred / wipe attestation | P1 | Compliance |
| PCD-R11 | Enqueue ACK commits in cell Postgres before success (persist-before-ACK) | P0 | P2-15 MR-C1 |
| PCD-R12 | SDK/CLI use same `jobs.enqueue` surface; only base URL / PrivateLink DNS differs | P0 | **PC-01** |
| PCD-R13 | Break-glass support access dual-controlled and audited per cell | P0 | P0-11 audit |
| PCD-R14 | Pin directory registers dedicated `apiBaseUrl` for entitled projects | P0 | P11-07 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| PCD-NFR-01 | Dedicated cell provision lead time | ≤ 10 business days standard; rush contractual | Ops |
| PCD-NFR-02 | Enqueue NFRs | Meet regional baselines on dedicated cell; ≤10% AuthZ/overhead vs shared (P0-11 §9) | P0-11 |
| PCD-NFR-03 | Patch SLA | Same or stricter than shared (P9-12) | P9-12 |
| PCD-NFR-04 | Capacity headroom | Documented burst; no silent unfair throttle vs shared | Sales |
| PCD-NFR-05 | Deprovision completeness | Wipe attestation within contracted window (e.g. ≤ 30 days) | Compliance |
| PCD-NFR-06 | PrivateLink attach | ≤ 5 business days after cell ready (typical) | Ops |

### 4.3 Decision ADR-PCD-001 — Isolation ladder order

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Full private cloud first | Max isolation story | COGS; ops nightmare | Reject as default |
| B. **Dedicated data plane first; private network; full stack strategic** | Matches P0-11 | Shared control plane residual risk | **Select** |
| C. Schema-per-tenant only | Cheaper | Weak noisy-neighbor CPU/IO story | Optional mid-tier only |

**Tradeoff:** Buyers who want “private cloud” language must be educated that dedicated data plane + PrivateLink is the operable GA path; full OS duplication is strategic only.

### 4.4 Decision ADR-PCD-002 — Control plane sharing

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fully dedicated control + data | Strongest | Duplicate SSO/billing | Strategic only |
| B. **Shared control / dedicated data** | Operable; SSO once | Metadata on shared control | **Select default Enterprise Plus** |
| C. Customer-managed K8s | Flexibility | Support unbounded | Reject default |

**Tradeoff:** Shared control means org names/emails/billing may live outside dedicated cell — disclose like residency Wave 1 (P11-07 ADR-DRSD-002). Never claim “no JobOrc metadata outside your cell” under default SKU.

### 4.5 Decision ADR-PCD-003 — Network path

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Public internet + mTLS/TLS only | Simple | Some buyers refuse | Baseline |
| B. IP allowlist | Fast interim | Spoof/ops churn | **Select interim** |
| C. **PrivateLink / PSC / Private Link** | Enterprise unlock | Cloud-specific | **Select phased GA** |

**Tradeoff:** Cloud-specific PrivateLink implementations increase eng cost; prefer adapter ports so product docs stay cloud-agnostic while Terraform modules specialize.

### 4.6 Decision ADR-PCD-004 — Keep tenancy predicates on dedicated DBs

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Drop `organization_id` on single-tenant DB | Slightly simpler queries | Code fork; TEN suites diverge | Reject |
| B. **Keep predicates + TEN-01..10** | Unified codepath; defense in depth | Tiny overhead | **Select** |

Aligns P3-01: dedicated is a **physical** escape hatch, not a license to weaken logical isolation discipline.

### 4.7 Decision ADR-PCD-005 — Worker placement

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Always JobOrc-hosted workers in dedicated cell | Simple DX | Customer may want own runners | Default |
| B. Customer workers hitting dedicated API only | Customer compute isolation | Network/ACL complexity | Supported |
| C. Hosted runners in JobOrc VPC as default | Attractive | Scope creep | Future (P0-11 future) |

**Select:** A default; B supported via worker API keys against dedicated endpoint (PC-01 unchanged).

---

## 5. Architecture

### 5.1 Trust topology

```mermaid
flowchart TB
  subgraph Customer["Customer network"]
    App[Apps / workers]
    VPC[Customer VPC]
  end

  subgraph JobOrcShared["Shared control plane — DISCLOSE"]
    SSO[SSO / RBAC / Billing]
    Edge[Edge / PrivateLink service]
    PinDir[Pin directory]
  end

  subgraph DedicatedCell["Dedicated data plane cell — home_region"]
    API[api]
    WRK[worker runtime optional]
    PG[(Postgres dedicated)]
    RD[(Redis)]
    S3[(Buckets)]
    SM[Secrets Manager + KMS]
  end

  App --> VPC
  VPC -->|PrivateLink or allowlist| Edge
  Edge --> SSO
  Edge --> PinDir
  Edge --> API
  API --> PG
  API --> RD
  API --> S3
  API --> SM
  WRK --> API
```

### 5.2 Tier definitions

| Tier | Isolation | Typical buyer | COGS | Status |
|------|-----------|---------------|------|--------|
| Shared multi-tenant | Logical row-level (P3-01 ADR-TA-001) | PLG / Pro | Low | NOW path |
| Enhanced logical (optional) | Schema-per-org or noisy-neighbor quotas | Mid | Medium | Optional mid-tier |
| **Dedicated data plane** | Dedicated PG/Redis/S3 cell; shared control | Enterprise Plus | Medium–High | ROADMAP E5–E6 |
| Dedicated full stack | Separate EKS + control services | Strategic | High | Strategic only |
| Private connectivity | Network path overlay on any tier | Regulated network teams | Additive | ROADMAP phased |

### 5.3 Alignment with residency (P2-15 / P11-07)

A dedicated cell **is** a regional cell with stronger physical isolation. `home_region` still governs geography. Cross-region DR for a dedicated cell requires the same consent + lag honesty as shared cells (P9-10). Dedicated does not invent a new residency model.

### 5.4 Alignment with tenancy (P3-01)

Shared multi-tenant DB remains the default. Dedicated operationalizes the escape hatch: physical instance (or cluster) for one org while the application still applies `organization_id` / `project_id` predicates (PC-07). Schema-per-tenant remains an optional mid-tier, not a substitute for dedicated when buyers demand noisy-neighbor elimination.

### 5.5 What “private cloud” means in JobOrc language

| Phrase buyers say | Honest JobOrc mapping |
|-------------------|------------------------|
| “Private cloud” | Dedicated data plane + private connectivity (default Enterprise Plus story) |
| “Single-tenant” | Dedicated data plane (logical single-tenant DB; shared control disclosed) |
| “VPC install / on-prem” | **Not offered** as default (P0-11 OUT) |
| “Air-gapped” | Not offered |

---

## 6. Folder Structure

Normative layout for later Phase 12 prompts (not implemented in this doc):

```text
infra/
  terraform/modules/joborc-cell/
    networking/
    data-plane/
    privatelink/
  k8s/overlays/dedicated-${customer_slug}-${region}/
ops/runbooks/
  dedicated-provision.md
  dedicated-deprovision.md
  privatelink-onboarding.md
  dedicated-break-glass.md
tests/security/dedicated/
  ten_on_cell.spec.md
  soak_vs_shared.spec.md
docs/11-enterprise/
  08-private-cloud-dedicated-clusters.md
```

---

## 7. Component Hierarchy

```text
OrderForm / Entitlement (`dedicated`, `private_link`)
  └── CellProvisioner
        ├── NetworkAttachment (allowlist | PrivateLink)
        ├── DataPlaneStack (EKS ns or cluster, RDS, Redis, S3)
        ├── SecretPlane (SM paths, IRSA roles)          # P9-08
        ├── PinDirectoryRegistration                   # P11-07
        ├── ObservabilitySink (cell metrics → central with redaction)
        └── DeprovisionOrchestrator (wipe + attestation)
```

Composition root selects cell DSN / Redis / bucket by pin + isolation tier. Domain Jobs BC remains unaware of “shared vs dedicated” beyond repository ports (P1 DI).

---

## 8. Data Flow

### 8.1 Happy path — dedicated enqueue (PC-01)

1. Sales enables `dedicated` entitlement with audit (`entitlement.dedicated.enabled`).
2. Ops/provisioner creates cell in contracted `home_region` (≤ 10 business days target).
3. Pin directory points project(s) at dedicated regional `apiBaseUrl`.
4. Customer configures PrivateLink or allowlist (`private_link` entitlement).
5. Customer SDK keeps `await jobs.enqueue(...)`; config points at dedicated DNS.
6. AuthN → AuthZ → tenant predicates → persist in cell Postgres → ACK (RPO≈0 in-cell).
7. Backups stay in cell account/region unless DR consent ([`07-...`](./07-data-residency.md), P9-10).

### 8.2 Migration shared → dedicated

1. Freeze or dual-run window (similar to residency pin migrate — no silent dual-write forever).
2. Logical dump of org/project slice from shared cell.
3. Restore into dedicated Postgres; copy blobs; verify counts/hashes.
4. Flip pin directory; drain shared workers for that org.
5. Audit `isolation.cell.cutover.completed`.
6. Retain shared snapshot per retention policy then shred per contract.

### 8.3 Deprovision

1. Dual-control request (`isolation.cell.deprovision` + second approver).
2. Disable API keys / PrivateLink; reject new enqueues.
3. Final backup optional (contractual).
4. Destroy RDS/Redis/S3; schedule KMS key delete if cell-local CMK.
5. Wipe attestation artifact stored for compliance; pin directory cleared.

---

## 9. Sequence Diagrams

### 9.1 PrivateLink connect

```mermaid
sequenceDiagram
  participant Cust as Customer VPC
  participant PL as PrivateLink endpoint
  participant Edge as JobOrc NLB / service
  participant API as Dedicated API

  Cust->>PL: Create endpoint to JobOrc service name
  PL->>Edge: Private TCP
  Cust->>API: HTTPS enqueue via private DNS
  API-->>Cust: 201 ACK
```

### 9.2 Dedicated provision

```mermaid
sequenceDiagram
  actor Ops as JobOrc Ops
  participant Prov as CellProvisioner
  participant Cloud as Cloud APIs
  participant Dir as Pin directory
  participant Aud as Audit

  Ops->>Prov: provision(org, region, tier)
  Prov->>Cloud: RDS/Redis/S3/EKS resources
  Prov->>Cloud: SM + IRSA roles
  Prov->>Dir: register dedicated base URL
  Prov->>Aud: isolation.cell.provisioned
```

### 9.3 Break-glass support (audited)

```mermaid
sequenceDiagram
  actor Support as JobOrc Support
  participant Dual as Dual-control gate
  participant Cell as Dedicated API/DB
  participant Aud as Audit

  Support->>Dual: request time-boxed access
  Dual->>Dual: second approver
  Dual->>Aud: isolation.break_glass.opened
  Support->>Cell: read-only diagnostics
  Dual->>Aud: isolation.break_glass.closed
```

---

## 10. Mermaid — Blast radius & ladder

```mermaid
flowchart LR
  SharedBad[Shared cell incident] -->|affects| ManyOrgs
  DedBad[Dedicated cell incident] -->|affects| OneOrg
  CtrlBad[Shared control incident] -->|SSO/billing| AllTiers
```

```mermaid
flowchart TB
  L0[Shared multi-tenant] --> L1[Enhanced logical]
  L1 --> L2[Dedicated data plane]
  L2 --> L3[Dedicated full stack]
  Net[PrivateLink / allowlist] -.-> L0
  Net -.-> L2
  Net -.-> L3
```

---

## 11. Database

| Topic | Spec |
|-------|------|
| Engine | Same logical schemas as P3; physical isolation via dedicated instance |
| Migrations | Same migration train; rolled per cell with canary (shared → dedicated cell canary) |
| Tenancy predicates | Still required (defense in depth even if single-tenant DB) — ADR-PCD-004 |
| Escape from shared | Logical dump + restore into dedicated; freeze window similar to pin migrate |
| Redis | Non-SoR (P3-01); cell-local; rebuildable from Postgres on loss (P9-10) |
| Backups | Cell-scoped PITR; encrypted; access controlled (P9-09) |

**Decision:** Do not drop `organization_id` columns in dedicated DBs — keeps codepath unified and TEN suites valid (P10-09).

Connection strings and RDS master passwords live in cell SM paths (P9-08); pods use IRSA — never long-lived keys in overlays.

---

## 12. Interfaces

```ts
type IsolationTier = "shared" | "dedicated_data_plane" | "dedicated_full_stack";

interface DedicatedCellSpec {
  orgId: string;
  region: string;
  tier: IsolationTier;
  connectivity: "public_tls" | "ip_allowlist" | "private_link";
  allowCidrs?: string[];
  privateLinkServiceName?: string;
}

interface CellStatus {
  cellId: string;
  state: "provisioning" | "ready" | "degraded" | "deprovisioning";
  apiBaseUrl: string;
  endpoints: { privatelink?: string };
  homeRegion: string;
}

interface EnqueueClientConfig {
  /** PC-01: same SDK; only base URL / DNS changes for dedicated cells */
  baseUrl: string;
  apiKey: string;
}
```

### Validation

- CIDRs must be unicast; reject `0.0.0.0/0` for “allowlist-only” SKUs unless explicitly public tier.  
- Region must match residency catalog (P11-07).  
- Tier upgrades audited; downgrades require data migration plan.  
- `dedicated` entitlement required before `provisioning` state.  
- PrivateLink service names must match JobOrc-published catalog per cloud.

---

## 13. API Design

| Method | Path | Notes |
|--------|------|-------|
| GET | `/v1/organizations/{id}/isolation` | Status; entitlement-aware |
| POST | `/v1/organizations/{id}/isolation/dedicated` | Entitlement + ops approval workflow |
| PUT | `/v1/organizations/{id}/isolation/network` | Allowlist / PrivateLink metadata |
| POST | `/v1/organizations/{id}/isolation/deprovision` | Dual control |
| GET | `/v1/projects/{id}/endpoints` | Returns dedicated base URL when pinned |

Errors: `JOBORC-ISOLATION-ENTITLEMENT`, `JOBORC-ISOLATION-PROVISIONING`, `JOBORC-ISOLATION-NETWORK_INVALID`, `JOBORC-ISOLATION-REGION_MISMATCH`, `JOBORC-ISOLATION-DEPROVISION_PENDING`.

Public job APIs (`POST /v1/jobs`, claim/complete) **unchanged** for PC-01 — only host/path base may be cell-specific.

---

## 14. Events

| Event | Notes |
|-------|-------|
| `isolation.cell.provisioned` | cellId, region, tier |
| `isolation.network.updated` | connectivity mode |
| `isolation.cell.cutover.completed` | shared → dedicated |
| `isolation.cell.deprovisioned` | wipe attestation ref |
| `isolation.break_glass.opened` | support access |
| `isolation.break_glass.closed` | time-box end |

Never include connection strings, PrivateLink account IDs beyond need-to-know hashes, or payload bodies.

---

## 15. Security

| Control | Detail | Tests / cite |
|---------|--------|--------------|
| Network | PrivateLink preferred; TLS always | NetworkPolicy smoke (P10-09) |
| Secrets | P9-08 SM + IRSA per cell | Secret leakage suite |
| Tenancy | Predicates + TEN-01..10 | P10-09 |
| Supply chain | Same SBOM/SAST gates on dedicated images | P10-09 §17.4 |
| Patch | Cell tracking in vuln CMDB | P9-12 |
| HIPAA | Not granted by dedicated SKU alone | **Roadmap only** P0-11 §4.5 |
| Insider | Dual control break-glass; audit | ENT-AUD |
| Backups | Encrypted; cell-scoped access | P9-09/10 |

Insider risk: dedicated reduces noisy neighbor but **JobOrc operators** still need break-glass — dual control + audit mandatory. Dedicated does not eliminate operator risk; it reduces cross-tenant blast radius for data-plane incidents.

Threat model links: TM-PLT-D1 (cell outage), TM-PLT-E1 (overbroad IRSA), enterprise residency misroute when cells span regions — see [`../10-security/01-threat-models.md`](../10-security/01-threat-models.md).

---

## 16. Performance & capacity

Dedicated cells sized to contracted RPS / enqueue p99. Noisy-neighbor elimination is the performance value prop; still enforce fair worker concurrency contracts so one queue cannot starve another **within** the org.

Capacity planning inputs: peak enqueue RPS, payload size distribution, worker concurrency, retention days, PITR window. Order forms must not promise shared-cell burst economics on dedicated without headroom fees.

Soak tests compare dedicated vs shared latency for the same workload class (P10-09 soak extension). Redis loss rebuild from Postgres must meet cell RTO targets (P9-10 — Redis non-SoR).

---

## 17. Testing

| Suite | Application |
|-------|-------------|
| TEN-01..10 | Run against dedicated cell fixtures (mandatory) |
| AuthZ fuzz | Unchanged matrix (P10-09 §23) |
| Soak | Isolated vs shared latency comparison |
| PrivateLink | Connectivity + DNS resolution e2e in staging analog |
| Deprovision | Verify no residual objects / key material |
| DR | Cell-local PITR drill (P9-10); include ≥1 dedicated cell quarterly once GA |
| Secret leakage | Same sentinels; cell log sinks |
| Misroute | Dedicated URL vs wrong shared host → fail closed |

Quarantining TEN suites on dedicated is **forbidden** without Staff Sec + Eng director (P10-09 ADR-ST-004).

---

## 18. Future Expansion

- Customer-hosted runners in JobOrc VPC with stronger isolation (P0-11 future).  
- Confidential VMs / TEE.  
- Automated cell right-sizing.  
- HIPAA architecture review track (**gated** — not implied by this SKU).  
- Multi-cell active-passive for dedicated (costly; consent + lag honesty).  
- Schema-per-tenant mid-tier packaging clarity.  

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | ADR-PCD-001..005 approval + SKU pricing input |
| 2 | Terraform module `joborc-cell` |
| 3 | Pin directory dedicated URL support |
| 4 | IP allowlist |
| 5 | PrivateLink GA (per cloud adapter) |
| 6 | Provision/deprovision runbooks + dual control |
| 7 | Security packet update ([`10-...`](./10-procurement-security-packet.md), [`../10-security/05-...`](../10-security/05-enterprise-security-review-packet.md)) |
| 8 | First design-partner cell + TEN green |
| 9 | Quarterly dedicated DR game day |

**Buyer unlock order reminder (P0-11):** do not sell dedicated before SSO/audit for most pipelines — wrong unlock order.

---

## 20. Review Checklist

- [x] Decisions include alternatives and rationale (ADR-PCD-001..005)
- [x] Mermaid diagrams for architecture, provision, blast radius, ladder
- [x] Interfaces and validation specified
- [x] Error handling and observability covered
- [x] Security and multi-tenancy considered; TEN-01..10 cited
- [x] Scalability and failure modes documented
- [x] Extensibility called out
- [x] No implementation code
- [x] Cross-links: P0-11, P2-15, P3-01, P9-08, P9-10, P10-09, P11-07
- [x] HIPAA roadmap only — no GA promise
- [x] Shared control plane disclosure explicit
- [x] PC-01 enqueue DX preserved (`jobs.enqueue` unchanged)
- [x] Private cloud language mapped honestly (no VPC appliance default)

---

## 21. Operations & DR

Dedicated cells follow P9-10 decision trees: app rollback vs PITR vs region promote. Redis remains non-SoR. Secrets recoverable via SM. Quarterly restore game days include **at least one dedicated cell** once GA.

RPO language identical honesty rules: in-cell ACK RPO≈0; cross-region promote **minutes** unless sync SKU (P2-15 MR-C4, P9-10). Never market dedicated as automatically multi-region RPO≈0.

Patching: cell images track same promote gates as shared (SAST/SCA/SBOM — P10-09 §17.4). Emergency patch may prioritize internet-facing shared edge, then dedicated cells by customer Sev contracts.

Observability: cell metrics labeled `cell_id` with redaction; central SRE dashboards must not leak cross-customer payloads. Support tools region- and cell-aware when residency ships.

---

## 22. Packaging & commercial notes

| Entitlement | Meaning |
|-------------|---------|
| `dedicated` | Dedicated data plane eligible |
| `private_link` | Private connectivity eligible |
| `sla_tier: custom` | Often paired |

Lead times and minimums are order-form fields; engineering must not promise same-day cells in docs. COGS model must include idle baseline RDS/Redis, PrivateLink NLB, backup storage, and on-call overhead per cell.

Sales enablement one-liner: “Dedicated data plane isolates your Postgres/Redis/object store in your home region; SSO and billing may remain on the shared control plane—we disclose that. Enqueue API stays the same.”

---

## 23. Failure modes

| Failure | Behavior | Customer impact |
|---------|----------|-----------------|
| Cell RDS outage | Fail closed enqueues; Multi-AZ failover if configured | Sev-1 for that org only |
| Shared control SSO outage | Dashboard/SSO humans impacted; machine API keys to cell may continue | Disclose dependency |
| PrivateLink misconfig | Connectivity loss; public TLS may be disabled by policy | Runbook: allowlist interim |
| Pin directory stale | Misroute fail closed (P11-07) | 4xx with correct endpoint hint |
| Deprovision half-done | Block new provision; escalate SecOps | Compliance risk — dual control |

---

## 24. Observability

| Signal | Purpose |
|--------|---------|
| `cell_provision_duration_seconds` | Lead-time SLO |
| `isolation_misroute_total` | Wrong host → cell |
| `cell_enqueue_ack_p99` | PC-01 NFR |
| `break_glass_open` | Insider risk |
| `cell_backup_age_seconds` | DR readiness |

Logs: structured; secret redaction (P10-09 leakage suite). No plaintext DEKs or SM values.

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial private cloud / dedicated clusters pack |
| 0.2 | 2026-09-09 | Enterprise-depth expansion; ADRs 004–005; PC-01; failure modes |
