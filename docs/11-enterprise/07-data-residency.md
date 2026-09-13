# P11-07 — Data Residency

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P11-07` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Enterprise Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBORC-P0-11`), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) (`JOBORC-P2-15`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBORC-P3-01`), [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBORC-P9-08`), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBORC-P9-10`), [`../08-devops/11-multi-region-ops.md`](../08-devops/11-multi-region-ops.md), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBORC-P10-09`) |
| **Blocks** | Enterprise residency SKU GA claims; customer DPA region schedules; Phase 12 residency routing prompts |
| **Related** | [`08-private-cloud-dedicated-clusters.md`](./08-private-cloud-dedicated-clusters.md), [`09-key-management-byok.md`](./09-key-management-byok.md), [`10-procurement-security-packet.md`](./10-procurement-security-packet.md), [`../10-security/`](../10-security/) |
| **Rule** | **Documentation only.** No IaC, no application code, no live account IDs. |
| **Quality bar** | Stripe region honesty · Supabase residency clarity · no false “data never leaves” claims |

---

## 1. Purpose

This document is the **engineering counterpart** to Phase 0 enterprise residency requirements ([`JOBORC-P0-11`](../00-product/11-enterprise-scope.md) §4.6): how JobOrc pins job data and payloads to a customer-selected **home region**, what may still touch a global control plane, how DR and backups interact with residency promises, and how isolation is proven with [`JOBORC-P10-09`](../09-testing/09-security-testing.md) suite IDs.

It deepens—not redefines—[`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md): **region pin** (single-writer per project) plus optional **active-passive** DR. MVP remains single-region; this pack specifies Enterprise wave delivery so implementers do not invent topology later.

North-star preserved: `await jobs.enqueue(...)` ACK stays **persist-before-ACK in the home region** (MR-C1 / NFR-02). Residency must not make enqueue harder than a regional endpoint selection.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DRSD-G1 | Authoritative pin model for org/project | `home_region` semantics match P2-15 §5.2 |
| DRSD-G2 | Explicit data-class residency matrix | Legal / GTM can quote without inventing |
| DRSD-G3 | Control-plane vs data-plane honesty | Metadata leakage disclosed, not hidden |
| DRSD-G4 | Misroute fail-closed | Cross-region enqueue without pin consent rejected or redirected safely (MR-R05) |
| DRSD-G5 | DR honesty | Failover RPO minutes never sold as RPO≈0 (MR-C4, P9-10) |
| DRSD-G6 | Testable residency | Evidence maps to P10-09 TEN / residency cases |
| DRSD-G7 | Entitlement gating | `residency_choice` SKU flag from P0-11 |

### 2.1 Non-goals

- Shipping second region in MVP / beta without Enterprise wave authorization.
- Guaranteeing **HIPAA** residency or BAA eligibility — **roadmap only** per P0-11 §4.5; no GA claim in this doc.
- Active-active multi-writer for the same project (rejected first wave — P2-15 ADR).
- On-prem air-gapped appliance (P0-11 out of scope).
- Replacing customer legal advice; DPA schedules are Legal-owned, informed by this matrix.

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Region catalog | Supported pins, naming, entitlement |
| Pin lifecycle | Create, change, freeze, migrate |
| Data classification | Jobs SoR, blobs, Redis, logs, billing, support |
| Routing | Edge → regional API; worker affinity |
| Replication consent | Explicit opt-in; default no cross-region copy of payloads |
| DR / backup interaction | In-region Multi-AZ vs cross-region standby |
| Observability residency | Metrics, traces, support tooling |
| Validation & errors | `JOBORC-*` codes for misroute / pin violations |
| Security & testing | STRIDE links; TEN suite consumption |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Dedicated cluster SKU topology | [`08-private-cloud-dedicated-clusters.md`](./08-private-cloud-dedicated-clusters.md) |
| CMEK / BYOK key residency | [`09-key-management-byok.md`](./09-key-management-byok.md) |
| Questionnaire narrative answers | [`10-procurement-security-packet.md`](./10-procurement-security-packet.md) |
| Full STRIDE encyclopedia | [`../10-security/01-threat-models.md`](../10-security/01-threat-models.md) |
| Contracted SLA legal text | Legal + [`enterprise SLA` future docs] |

### 3.3 Acceptance criteria (doc)

- [x] Pin model cites P2-15 and P3-01 escape hatches.
- [x] Data-class matrix distinguishes “must stay in pin” vs “may be global with disclosure.”
- [x] DR claims separate ACK RPO≈0 from failover RPO minutes (P9-10).
- [x] HIPAA mentioned only as roadmap, never as GA.
- [x] Review checklist present with unchecked boxes.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| DRSD-R01 | Customer with `residency_choice` entitlement can set project `home_region` from published catalog | P0 | P0-11 ENT residency, MR-R01 |
| DRSD-R02 | Job rows, attempts, idempotency, outbox, and payload blobs for a project reside in `home_region` | P0 | MR-R02, P3-01, P2-12 |
| DRSD-R03 | Enqueue ACK commits in home-region Postgres before success response | P0 | MR-R03, NFR-02 |
| DRSD-R04 | Cross-region write without pin match fails closed or redirects to correct regional endpoint | P0 | MR-R05 |
| DRSD-R05 | Workers claim only queues whose project pin matches the regional data plane they authenticate to | P0 | P2-15 §5.2 |
| DRSD-R06 | Cross-region replication of job payloads requires explicit org admin consent + audit event | P0 | P0-11 §4.6 |
| DRSD-R07 | Org default `home_region` applies to new projects; project pin is authoritative | P0 | P2-15 |
| DRSD-R08 | Pin change is a controlled migration workflow — not silent dual-write | P0 | This doc ADR |
| DRSD-R09 | Support tooling access to resident data is audited and region-aware | P1 | P0-11 audit |
| DRSD-R10 | Entitlement off → pin APIs return entitlement error; no silent global write | P0 | P0-11 entitlements |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| DRSD-NFR-01 | Enqueue p99 budget | Regional; ≤10% overhead vs single-region baseline for AuthZ/pin lookup | P0-11 §9 |
| DRSD-NFR-02 | Pin metadata read | Cached; stale pin ≤ 60s with fail-closed on conflict | Ops |
| DRSD-NFR-03 | Misroute detection | Logged + metric; customer-visible error within one RTT | Observability |
| DRSD-NFR-04 | Residency evidence | Continuous tests; TEN-01..10 plus residency cases | P10-09 |
| DRSD-NFR-05 | Failover honesty | Marketing/docs never claim RPO≈0 across regions without sync standby SKU | MR-C4, P9-10 |

### 4.3 Decision ADR-DRSD-001 — Pin granularity

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Org-only pin | Simple | Cannot split EU app vs US analytics project | Insufficient for enterprise |
| B. **Project pin authoritative; org default** | Matches P2-15; commercial flexibility | Routing complexity | **Select** |
| C. Environment-level pin (prod EU / staging US) | Attractive | Split-brain, key sprawl | **Reject v1**; environments inherit project |

**Tradeoff:** Project pin increases catalog and endpoint documentation burden; accepted because residency buyers often isolate regulated projects only.

### 4.4 Decision ADR-DRSD-002 — Control plane locality

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fully regional control plane day one | Strongest residency story | Duplicates billing/SSO; high COGS | Defer |
| B. **Global control plane + regional data plane** with disclosure | Matches P0-11 / P2-15; shippable | Metadata leakage (emails, org names, billing) | **Select Wave 1** |
| C. Claim “no data leaves region” while global IdP/billing | Marketing | False claim | **Forbidden** |

**Selected:** Wave 1 = **B**. Trust packet and DPA schedule must list global metadata classes.

### 4.5 Decision ADR-DRSD-003 — Pin change

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Instant flip DNS only | Fast | Orphans blobs / split SoR | Reject |
| B. **Export + import migration job with freeze window** | Correctness; audit | Downtime / dual-run cost | **Select** |
| C. Async dual-write forever | Zero downtime | Conflict hell; residency violation risk | Reject |

**Tradeoff:** Brief freeze or read-only window preferred over silent dual-write. Documented in customer runbook.

### 4.6 Decision ADR-DRSD-004 — DR replica vs residency

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Never replicate outside pin | Strong residency | Region disaster = hard outage | Too rigid for many buyers |
| B. **Optional active-passive DR pair with explicit consent + lag honesty** | Continuity | Passive region holds ciphertext/copies | **Select** as Enterprise Plus option |
| C. Sync cross-region ACK | RPO≈0 story | Latency; cost; still residency nuance | Separate SKU only if sold |

Aligns P9-10: in-region ACK RPO≈0; cross-region failover **RPO minutes** unless sync standby sold.

---

## 5. Architecture

### 5.1 Trust & residency planes

```mermaid
flowchart TB
  subgraph Global["Global / light control plane — DISCLOSE"]
    Edge[Geo DNS / edge]
    Id["Identity / SSO sessions"]
    Bill[Billing + entitlements]
    PinDir["Pin directory / region resolver"]
  end

  subgraph EU["home_region = eu-west-1"]
    APIeu[api regional]
    WReu[workers]
    PGeu[(Postgres SoR)]
    RDeu[(Redis leases)]
    S3eu[(Payload blobs)]
  end

  subgraph US["home_region = us-east-1"]
    APIus[api regional]
    PGus[(Postgres SoR)]
    S3us[(Payload blobs)]
  end

  Edge --> PinDir
  PinDir -->|project pin EU| APIeu
  PinDir -->|project pin US| APIus
  Id -.->|user email / org id| Bill
  APIeu --> PGeu & RDeu & S3eu
  APIus --> PGus & S3us
  PGeu -.->|optional consented DR| US
```

### 5.2 Components

| Component | Responsibility |
|-----------|----------------|
| Region catalog | Published codes (`us-east-1`, `eu-west-1`, …); entitlement mapping |
| Pin directory | Maps `project_id` → `home_region` + regional base URL |
| Regional API | Enqueue / claim / complete against regional Postgres |
| Regional workers | Authenticate to regional endpoint; lease Redis local |
| Blob store | Tenant-scoped keys in regional bucket (P3-01 patterns) |
| Consent store | DR replication / analytics export flags + audit |
| Migration orchestrator | Freeze → copy → cutover → verify |

### 5.3 Alignment with tenancy (P3-01)

Shared multi-tenant DB **per region cell** remains default (ADR-TA-001). Residency is **which cell**, not “DB-per-tenant.” Dedicated clusters ([`08-...`](./08-private-cloud-dedicated-clusters.md)) may later place a single tenant in a cell; residency rules still apply to that cell’s geography.

Row-level `organization_id` / `project_id` predicates (PC-07) remain mandatory inside each cell. Residency does not replace tenancy tests TEN-01..10.

---

## 6. Folder Structure

Normative layout for Phase 12 prompts (not implemented here):

```text
packages/
  application-control/ports/
    region-pin-repository.ts
    region-resolver.ts
  application-jobs/
    # composition root selects regional DSN by pin
infra/
  k8s/overlays/
    prod-us-east-1/
    prod-eu-west-1/
  terraform/modules/region-cell/
docs/11-enterprise/
  07-data-residency.md          # this file
tests/security/residency/
  pin_misroute.spec.md
  blob_region_assert.spec.md
```

---

## 7. Component Hierarchy

```text
EntitlementGate (residency_choice)
  └── OrgAdmin UI / Admin API setResidency
        └── PinDirectory (control)
              └── RegionResolver (API gateway / SDK config)
                    └── Regional Data Plane
                          ├── Jobs BC (Postgres)
                          ├── Lease / ready (Redis)
                          └── Payload blobs (S3)
```

Controllers never hardcode region strings; composition root injects resolver config ([`JOBORC-P1-03`](../01-engineering/03-folder-structures.md) DI).

---

## 8. Data Flow

### 8.1 Enqueue with correct pin

1. Client SDK configured with regional base URL (or discovers via pin API).
2. Edge resolves project → region; if URL host ≠ pin, return redirect or `JOBORC-RESIDENCY-MISROUTE`.
3. AuthN API key → AuthZ → tenant scope (P3-01).
4. Persist job + outbox in regional Postgres; large payload to regional S3.
5. ACK to client (RPO≈0 in-region).
6. Audit: `job.enqueued` stays regional; optional aggregate counter may update global billing asynchronously **without payload**.

### 8.2 Misroute

1. Client hits US API for EU-pinned project.
2. Resolver detects mismatch.
3. Fail closed: no US write of EU job body.
4. Response includes correct regional endpoint hint (no foreign payload leak).
5. Metric `residency_misroute_total{from,to}` incremented.

### 8.3 Consented DR replicate

1. Org admin enables `dr_passive_region` with consent checkbox + MFA via IdP.
2. Audit `residency.dr_consent.enabled`.
3. Async replication of Postgres/S3 per P2-15 / P9-10 — **lag visible**.
4. Promote only via Sev-1 runbook; customer notified of RPO implications.

---

## 9. Sequence Diagrams

### 9.1 Successful regional enqueue

```mermaid
sequenceDiagram
  participant SDK as Customer SDK
  participant Edge as Edge / Resolver
  participant API as Regional API
  participant PG as Postgres home
  participant S3 as Regional S3

  SDK->>Edge: POST /v1/jobs (project P)
  Edge->>Edge: pin(P)=eu-west-1; host matches
  Edge->>API: forward
  API->>API: AuthN/Z + TenantScope
  API->>PG: BEGIN; insert job+outbox; COMMIT
  API->>S3: put blob if oversized
  API-->>SDK: 201 job id (ACK)
```

### 9.2 Pin change migration (freeze)

```mermaid
sequenceDiagram
  actor Admin as Org Admin
  participant Ctrl as Control plane
  participant Src as Region A SoR
  participant Dst as Region B SoR
  participant Aud as Audit

  Admin->>Ctrl: request pin change A→B
  Ctrl->>Aud: residency.pin_change.requested
  Ctrl->>Src: freeze writes (read-only / reject enqueue)
  Ctrl->>Src: export tenant slice
  Ctrl->>Dst: import + verify counts/hashes
  Ctrl->>Ctrl: update pin directory
  Ctrl->>Aud: residency.pin_change.completed
  Ctrl-->>Admin: cutover complete; new endpoint
```

---

## 10. Mermaid — Data class residency matrix (summary)

```mermaid
flowchart LR
  subgraph MustPin["MUST reside in home_region"]
    J[Job rows / attempts]
    O[Outbox]
    B[Payload blobs]
    L[Lease Redis]
  end
  subgraph Disclose["MAY be global — DISCLOSE"]
    U[User emails / SSO]
    Bill[Billing records]
    Ent[Entitlements]
    Pin[Pin directory]
  end
  subgraph Ops["OPS — minimize / anonymize"]
    M[Aggregated metrics]
    T[Traces sampled]
    S[Support tickets meta]
  end
```

---

## 11. Database

| Concern | Spec |
|---------|------|
| Pin columns | `organizations.home_region`, `projects.home_region` (P3-01 / P3-09 index hooks) |
| Cell topology | One Postgres primary **per region cell**; not cross-cell joins for job SoR |
| IDs | UUIDv7 globally unique — safe across cells (P2-15 anti-corner) |
| Redis | Per-cell; rebuild from Postgres; never cross-region SoR |
| S3 keys | Include org/project; bucket per region |
| Backups | In-region PITR default (P9-09); cross-region backup copy only with consent / DR SKU |
| Tenancy | Predicates unchanged inside cell (ADR-TA-001/002) |

**Escape hatch:** Dedicated DB-per-tenant still sits **inside** a region cell ([`08-...`](./08-private-cloud-dedicated-clusters.md)); residency geography does not flip tenancy ADR.

---

## 12. Interfaces

```ts
type RegionCode = "us-east-1" | "eu-west-1" | "ap-southeast-1"; // catalog grows via config

interface RegionPin {
  organizationId: string;
  projectId: string;
  homeRegion: RegionCode;
  regionalApiBaseUrl: string;
  drPassiveRegion?: RegionCode; // requires consent
  updatedAt: string;
  updatedBy: string;
}

interface RegionResolver {
  resolve(projectId: string): Promise<RegionPin>;
  assertHostMatchesPin(host: string, pin: RegionPin): void;
}

interface ResidencyConsent {
  orgId: string;
  purpose: "dr_passive" | "analytics_aggregate" | "support_export";
  regions: RegionCode[];
  grantedBy: string;
  grantedAt: string;
  evidenceRef: string; // audit id
}

interface PinMigrationJob {
  id: string;
  projectId: string;
  from: RegionCode;
  to: RegionCode;
  state: "requested" | "frozen" | "copying" | "verifying" | "cutover" | "failed" | "completed";
}
```

### 12.1 Validation rules

| Field | Rule |
|-------|------|
| `homeRegion` | Must be in published catalog + entitled |
| Pin change | Target region live and healthy; source drainable |
| Consent | Purpose enum; cannot enable DR without `dr_passive` purpose |
| Regional URL | HTTPS only; matches pin’s configured endpoint |

---

## 13. API Design

Illustrative Admin / Control routes (versioned `/v1`):

| Method | Path | Notes |
|--------|------|-------|
| GET | `/v1/regions` | Public catalog of pins + status |
| GET | `/v1/projects/{id}/residency` | Requires project admin |
| PUT | `/v1/projects/{id}/residency` | Entitlement `residency_choice`; audit |
| POST | `/v1/projects/{id}/residency/migrations` | Start pin change |
| GET | `/v1/projects/{id}/residency/migrations/{mid}` | Status |
| POST | `/v1/organizations/{id}/residency/consents` | DR / export consents |

### 13.1 Error codes

| Code | When |
|------|------|
| `JOBORC-RESIDENCY-MISROUTE` | Host/region ≠ pin; no write performed |
| `JOBORC-RESIDENCY-ENTITLEMENT` | SKU lacks `residency_choice` |
| `JOBORC-RESIDENCY-PIN_FROZEN` | Migration freeze active |
| `JOBORC-RESIDENCY-CONSENT_REQUIRED` | Cross-region copy without consent |
| `JOBORC-RESIDENCY-REGION_UNAVAILABLE` | Target cell not ready |
| `JOBORC-NOT_FOUND-*` | Cross-tenant still 404 per ADR-ST-002 (P10-09) |

Problem+JSON must not leak foreign-region payloads or sibling tenant names (P1-06, ST-R08).

---

## 14. Events

| Event | Bus / outbox | Payload notes |
|-------|--------------|---------------|
| `residency.pin.updated` | Control outbox | projectId, from, to — no job bodies |
| `residency.pin_change.completed` | Control | migration id, counts, checksum |
| `residency.dr_consent.enabled` | Control | purpose, regions |
| `residency.misroute.observed` | Ops metric/event | fromHost, projectId hash |
| `job.enqueued` | Regional jobs outbox | stays in home region |

Audit records follow P0-11 ENT-AUD-*: actor, IP, target, outcome. Payload secrets never in audit bodies.

---

## 15. Security

| Threat | Control | Test IDs (P10-09) |
|--------|---------|-------------------|
| Cross-tenant read via wrong region | Tenant predicates + TEN suite | TEN-01..10 |
| Residency bypass by hitting alternate cell | Resolver assert + reject | Residency misroute cases (Phase 11 add) |
| Existence oracle across regions | 404 default | ADR-ST-002 |
| Insider support exfil | Region-aware break-glass + audit | P9-12 / SEC review |
| DR replica treated as “no copy” | Consent + disclosure | Questionnaire honesty |
| Log leakage of payloads during migrate | Redaction harness | Secret leakage suite §17.3 |
| Supply chain implant in regional image | SAST/SCA/SBOM gates | §17.4 |

**HIPAA:** Do **not** market EU/US pins as HIPAA-compliant storage. HIPAA remains **roadmap** pending BAA + architecture review (P0-11 §4.5). Guidance until then: customers must not place PHI in JobOrc job payloads under a HIPAA reliance theory.

Encryption at rest uses cell KMS (E0) progressing to CMEK/BYOK ([`09-...`](./09-key-management-byok.md)); key geography should match pin where cloud KMS allows.

---

## 16. Performance

| Path | Expectation |
|------|-------------|
| Pin resolve | Memory/Redis cache; single-digit ms |
| Enqueue | Dominated by regional Postgres commit — same NFR class as MVP |
| Cross-region SDK | Customer places workers near pin; JobOrc does not magically make EU enqueue fast from US-only client |
| Migration | Throughput bounded; progress metrics required |

**Tradeoff:** Geo-DNS sticky routing vs explicit regional URLs — **prefer explicit regional base URLs in Enterprise SDK config** for honesty; DNS assist optional.

---

## 17. Testing

| Theme | Cases | Cite |
|-------|-------|------|
| Tenancy inside cell | TEN-01..10 unchanged | P10-09 |
| Misroute | Enqueue to wrong region → error, zero rows in wrong PG | DRSD-R04 |
| Blob locality | Object URI region matches pin | DRSD-R02 |
| Worker affinity | EU worker cannot claim US pin queue | DRSD-R05 |
| Consent gate | Replication blocked without consent | DRSD-R06 |
| Freeze | Enqueue during migration → `PIN_FROZEN` | ADR-DRSD-003 |
| AuthZ | Viewer cannot change pin | AuthZ matrix / fuzz |
| Secret leakage | Migration logs redacted | §17.3 P10-09 |
| DR drill | Promote passive; measure lag ≠ claim RPO≈0 | P9-10 |

Property test (nightly): random projects across two cells; assert no cross-cell SoR rows for foreign pins.

---

## 18. Future Expansion

| Horizon | Item |
|---------|------|
| Wave 2 | Additional pins (APAC, more EU) |
| Regional control planes | Reduce global metadata footprint |
| Customer-managed region | Strategic only; support nightmare (P2-15 deferred) |
| Confidential compute | Speculative payload processing |
| HIPAA track | Only after BAA + controls program — **not promised by residency GA** |
| FedRAMP | Separate public-sector program (P0-11 out) |

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve ADR-DRSD-001..004 + data-class matrix with Legal |
| 2 | Persist `home_region` (already reserved in P3) + pin directory service |
| 3 | Regional cell overlay for second region (Enterprise wave) |
| 4 | Edge resolver + SDK regional base URL docs |
| 5 | Misroute errors + metrics |
| 6 | Consent + audit for DR |
| 7 | Migration orchestrator |
| 8 | Residency tests wired to P10-09 harness |
| 9 | Procurement packet update ([`10-...`](./10-procurement-security-packet.md)) |
| 10 | GA checklist: three reference customers on two pins |

---

## 20. Review Checklist

- [x] Decisions ADR-DRSD-001..004 include alternatives and rationale
- [x] Mermaid diagrams present for planes, enqueue, migration
- [x] Interfaces and validation rules specified
- [x] Error handling (`JOBORC-RESIDENCY-*`) and observability covered
- [x] Security and multi-tenancy considered; TEN-01..10 cited
- [x] Scalability and failure modes (misroute, freeze, DR lag) documented
- [x] Extensibility / replaceability (catalog growth, dedicated cells) called out
- [x] No implementation code; documentation only
- [x] Cross-links valid: P0-11, P2-15, P3-01, P9-08, P9-10, P10-09
- [x] HIPAA referenced as roadmap only — no GA promise
- [x] Control-plane metadata disclosure explicit
- [x] ACK RPO≈0 vs failover RPO minutes not conflated

---

## 21. Data classification detail (normative)

### 21.1 Must remain in home region (default)

| Data class | Store | Notes |
|------------|-------|-------|
| Job definition / state | Postgres jobs schema | SoR |
| Attempts, errors (redacted) | Postgres | May contain customer strings — treat as resident |
| Idempotency keys / fingerprints | Postgres | Resident |
| Outbox messages | Postgres | Resident until published in-region |
| Inline payloads | Postgres | Resident |
| Oversized payloads | Regional object storage | Pointer in PG |
| Lease / ready / rate keys | Redis | Ephemeral; cell-local |
| Customer project secrets (product) | Secrets BC + KMS | Resident when feature enabled |
| Audit events for data-plane actions | Prefer regional audit partition | Export may leave with consent |

### 21.2 May be global — must disclose in DPA / trust packet

| Data class | Why global | Minimization |
|------------|------------|--------------|
| Organization name, slug | Billing / support | No job payloads |
| User email, SSO subject | Identity | IdP remains source of truth |
| Entitlements / SKU flags | Feature gates | Booleans / enums |
| Pin directory | Routing | projectId → region only |
| Invoices, payment refs | Stripe / billing | No card PAN in JobOrc (PCI out) |
| Status page incident blurbs | Comms | Aggregated |

### 21.3 Operational telemetry

| Signal | Policy |
|--------|--------|
| Metrics labels | `organization_id` allowed; **never** raw payloads |
| Traces | Sampled; attribute denylist per P10-09 §24.3 |
| Logs | Redaction harness; residency migrate logs scrubbed |
| Support break-glass | Time-boxed, dual control, region-scoped role |

### 21.4 Backups and log archives

In-region backups are the default continuity mechanism (P9-09 / P9-10). Copying backup snapshots to another geography is a **residency-relevant event**: either forbidden by SKU, or allowed only under DR consent with documented locations. Log archives shipped to a central SIEM must exclude payload bodies by default (P0-11 audit OUT: full payload logging opt-in only).

---

## 22. Worker, SDK, and CLI posture

| Surface | Rule |
|---------|------|
| SDK | Enterprise docs show `baseUrl` per pin; auto-geo without pin check is unsafe |
| Worker | Connect to regional API; key scoped to project pin |
| CLI | `joborc config set region` / endpoint; TEN-08 still applies for cross-tenant |
| Dashboard | Session may be global IdP; **data fetches** go to regional BFF/API for pinned projects |
| Webhooks | Delivered from regional egress IPs documented per pin |

---

## 23. Failure modes

| Failure | Behavior |
|---------|----------|
| Pin directory stale | Short TTL cache; on conflict fail closed |
| Regional PG down | In-region Multi-AZ failover (minutes); not silent US write |
| Passive DR lag spike | Surface lag metric; do not ACK as if sync |
| Migration verify mismatch | Abort cutover; keep source pin; alert Sev-1 |
| Entitlement removed | Existing pin honored read-only or grace per Legal; new changes blocked |

---

## 24. Decisions summary table

| ADR | Decision |
|-----|----------|
| ADR-DRSD-001 | Project pin authoritative; org default |
| ADR-DRSD-002 | Global control + regional data plane Wave 1 with disclosure |
| ADR-DRSD-003 | Pin change via freeze + migrate, not dual-write |
| ADR-DRSD-004 | Optional consented active-passive DR; lag honesty |

---

## 25. Traceability

| Product / arch ID | This doc |
|-------------------|----------|
| P0-11 EG-4, §4.6 residency | Requirements + SKU gate |
| P2-15 MR-R01..R06, MR-C1/C4 | Pin, ACK, failover honesty |
| P3-01 shared cell + escape hatches | Tenancy inside region |
| P9-08 secrets geography | KMS/SM per cell |
| P9-10 DR planes | RPO language |
| P10-09 TEN-01..10, leakage, SCA | Proof harness |

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 11 data residency engineering pack |
