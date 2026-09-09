# P11-09 — Key Management & BYOK

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P11-09` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Enterprise Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBINN-P0-11`), [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBINN-P9-08`), [`../08-devops/09-backup.md`](../08-devops/09-backup.md), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBINN-P9-10`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBINN-P3-01`), [`07-data-residency.md`](./07-data-residency.md), [`08-private-cloud-dedicated-clusters.md`](./08-private-cloud-dedicated-clusters.md), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBINN-P10-09`), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) (`JOBINN-P1-10`) |
| **Blocks** | CMEK/BYOK SKU GA; encryption whitepaper claims |
| **Related** | [`10-procurement-security-packet.md`](./10-procurement-security-packet.md), [`../10-security/03-secrets-supply-chain.md`](../10-security/03-secrets-supply-chain.md) |
| **Rule** | **Documentation only.** No real key material, ARNs with account IDs, or crypto implementation code. |
| **Quality bar** | Cloud KMS envelope norms · honest revoke implications · P0-11 E0→E3 phases · **PC-01** enqueue DX preserved |

---

## 1. Purpose

Specifies Jobinn’s **cryptographic key management roadmap** from Jobinn-managed cloud KMS (E0) through customer-managed keys / CMEK (E1) and external BYOK patterns (E2), with envelope encryption narrative (E3) for security whitepapers ([`JOBINN-P0-11`](../00-product/11-enterprise-scope.md) §4.7).

Aligns platform secrets operations ([`JOBINN-P9-08`](../08-devops/08-secrets-certificates.md)) with customer data encryption expectations, residency ([`JOBINN-P11-07`](./07-data-residency.md)), and dedicated cells ([`JOBINN-P11-08`](./08-private-cloud-dedicated-clusters.md)).

**PC-01:** CMEK/BYOK must not change the developer surface of `await jobs.enqueue(...)`. Encryption is a composition-root / storage concern. Enqueue ACK still means durable commit of ciphertext (and metadata) in the home-region / cell SoR (P2-15 MR-C1). Callers do not pass DEKs or wrap keys in the enqueue API.

**Messaging:** CMEK ≠ HIPAA GA. HIPAA remains **roadmap only** until BAA + controls + architecture review complete (P0-11 §4.5).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| KM-G1 | Document E0 defaults (Jobinn-managed KMS) | Trust packet accurate |
| KM-G2 | Define CMEK contract (E1) | Key ARN/policy checklist |
| KM-G3 | BYOK / external KMS patterns (E2) where cloud allows | Feasibility matrix |
| KM-G4 | Rotation + revoke runbooks | Unreadable-after-revoke semantics documented |
| KM-G5 | No DIY crypto (P1-10) | Only approved primitives |
| KM-G6 | Test hooks | Leakage + entitlement negatives via P10-09 |
| KM-G7 | Preserve PC-01 | Enqueue API unchanged under CMEK |

### 2.1 Non-goals

- Shipping BYOK in MVP (explicit non-goal in P9-08).  
- **HIPAA GA** via CMEK — roadmap only.  
- Customer holding Jobinn platform DB credentials.  
- Homomorphic encryption / client-side-only SoR (breaks workers).  
- Escrow copies of customer CMEK material that undermine revoke (ADR-KM-003).  
- Using customer CMEK to wrap Jobinn platform secrets (separate trust domain).  

---

## 3. Scope

### 3.1 In scope

- Key hierarchy (platform vs customer data keys)  
- Envelope encryption model  
- CMEK policy requirements and cross-account grants  
- Rotation, revoke, break-glass (platform only)  
- Interaction with backups/DR (P9-09/10) and residency (P11-07 / P2-15)  
- API/entitlements (`byok`)  
- Security testing (P10-09)  
- Whitepaper depth (E3) outline  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| API key hashing (product auth) | P1-10 / P4 api-keys |
| TLS cert issuance | P9-08 |
| Procurement Q&A prose | [`10-procurement-security-packet.md`](./10-procurement-security-packet.md) |
| Platform SM injection mechanics deep dive | P9-08 + [`../10-security/03-secrets-supply-chain.md`](../10-security/03-secrets-supply-chain.md) |

### 3.3 Acceptance criteria (doc)

- [x] E0→E3 phases match P0-11 §4.7.  
- [x] Revoke = unreadable semantics explicit; no silent escrow.  
- [x] Platform SM vs customer CMEK domains separated.  
- [x] P9-08/10 and P10-09 cited.  
- [x] HIPAA roadmap only.  
- [x] PC-01 stated.  
- [x] Review checklist unchecked.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| KM-R01 | E0: customer data at rest encrypted with cloud KMS-backed keys | P0 | P0-11 E0 |
| KM-R02 | E1: customer may supply CMEK; Jobinn encrypts DEKs under CMEK | P0 | P0-11 E1 |
| KM-R03 | Revoke/disable CMEK → Jobinn cannot decrypt resident ciphertext (documented recovery limits) | P0 | P0-11 acceptance |
| KM-R04 | Key rotation runbook without full table rewrite where envelope allows | P0 | P9-08 discipline |
| KM-R05 | Entitlement `byok` gates CMEK APIs | P0 | P0-11 |
| KM-R06 | Platform secrets remain in Jobinn SM; never customer CMEK for Jobinn infra passwords | P0 | P9-08 trust boundary |
| KM-R07 | Key events audited | P0 | ENT-AUD |
| KM-R08 | Regional KMS keys align with `home_region` when provider supports | P1 | P11-07, P2-15 |
| KM-R09 | Backup snapshots encrypted under keys consistent with policy | P0 | P9-09/10 |
| KM-R10 | No plaintext DEKs in logs/traces | P0 | P10-09 leakage suite |
| KM-R11 | Enqueue/read paths use EnvelopeService; SDK unchanged | P0 | **PC-01** |
| KM-R12 | AAD/GCM binds org/project ids for tenant isolation | P0 | P3-01, TEN |
| KM-R13 | Fail closed on KMS deny / outage for decrypt paths | P0 | Ops |
| KM-R14 | Probe endpoint validates CMEK grant without storing customer plaintext | P1 | Onboarding |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| KM-NFR-01 | Envelope decrypt on enqueue/read path | p99 budget increase ≤ 5% with cached DEK | P0-11 §9 |
| KM-NFR-02 | KMS availability dependence | Document failure mode; fail closed on decrypt | Ops |
| KM-NFR-03 | Rotation dual-version window | Configurable; default ≥ 24h | P9-08 |
| KM-NFR-04 | DEK cache TTL | Short; hard memory cap per process | Sec |
| KM-NFR-05 | CMEK registration | Idempotent; audited | ENT-AUD |

### 4.3 Decision ADR-KM-001 — Envelope encryption

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Provider-only volume encryption | Simple | Weak CMEK story | Insufficient alone for E1 |
| B. **Envelope: DEK per object/tenant slice; KEK in KMS/CMEK** | Industry standard; rotatable | Complexity | **Select** |
| C. Client-side encryption only | Customer control | Breaks server-side workers/search | Reject as sole model |

**Tradeoff:** Envelope adds unwrap latency; mitigated with bounded DEK cache. Volume encryption remains defense-in-depth under E0/E1.

### 4.4 Decision ADR-KM-002 — CMEK vs true external BYOK

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Jobinn-managed only | Ops easy | Fails finance RFPs | E0 baseline |
| B. **CMEK in customer cloud KMS (grant Jobinn role)** | Common enterprise pattern | Cross-account IAM | **Select E1** |
| C. Customer HSM on-prem exclusive | Max control | Latency; availability | E2 limited / strategic |

**Tradeoff:** Cross-account grants are the enterprise sweet spot; on-prem HSM exclusive is strategic because it couples Jobinn availability to customer HSM SLOs.

### 4.5 Decision ADR-KM-003 — Revoke semantics

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Soft revoke with Jobinn escrow copy | Recoverable | Undermines CMEK promise | **Reject** for CMEK SKU |
| B. **Hard deny decrypt after customer disable; backups also undereadable** | Honest CMEK | Customer foot-gun; support drama | **Select** with warnings |
| C. Time-delayed destroy | Safer ops | Weaker guarantee | Optional grace contractual |

**Tradeoff:** Accept support load; document that revoke ≈ intentional data loss without prior rekey to Jobinn-managed. Sales must train on this before quoting CMEK.

### 4.6 Decision ADR-KM-004 — What gets enveloped

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Entire Postgres volume only | Simple | Weak field story | E0 baseline insufficient alone for E1 narrative |
| B. **Payload blobs + sensitive columns; metadata may remain for routing** | Practical | Classification discipline | **Select E1 default** |
| C. Encrypt all columns including ids | Max paranoia | Breaks indexes/ops | Reject v1 |

**Tradeoff:** Job ids, status, queue names may remain queryable; payload bodies and customer secret values are enveloped. Disclose classification in trust packet.

### 4.7 Decision ADR-KM-005 — Platform vs customer key domains

Never wrap Jobinn RDS passwords, API pepper, or Stripe webhooks under customer CMEK. Platform SM (P9-08) is a separate trust domain so customer revoke cannot brick Jobinn multi-tenant control or other tenants’ cells.

---

## 5. Architecture

### 5.1 Envelope planes

```mermaid
flowchart TB
  subgraph CustomerKMS["Customer KMS optional E1"]
    CMEK[Customer CMK]
  end

  subgraph Jobinn["Jobinn cell / region"]
    API[api / workers]
    KMSJ[Jobinn KMS / SM]
    DEK[Data encryption keys]
    Data[(Postgres / S3 ciphertext)]
  end

  CMEK -->|encrypt DEK| DEK
  KMSJ -->|E0 wrap DEK| DEK
  API -->|envelope encrypt/decrypt| DEK
  DEK --> Data
```

### 5.2 Key hierarchy

| Layer | E0 | E1 CMEK |
|-------|----|---------|
| KEK | Jobinn CMK in cloud KMS | Customer CMK; Jobinn has `Encrypt/Decrypt` via grant |
| DEK | Generated per tenant-slice or blob | Same; wrapped under customer KEK |
| Platform secrets | Jobinn SM only | Unchanged — separate trust domain |

### 5.3 E0→E3 roadmap (indicative)

| Phase | Capability | Buyer-facing |
|-------|------------|--------------|
| E0 | Jobinn-managed KMS; at-rest encryption documented | NOW / baseline |
| E1 | CMEK registration + envelope under customer CMK | ROADMAP Enterprise Plus |
| E2 | External key manager patterns where cloud allows | ROADMAP strategic |
| E3 | Whitepaper-depth diagrams & threat notes | ROADMAP with E1/E2 |

Dates in Gantt below are directional; binding roadmap lives in P0-11. **HIPAA execution remains a separate gated track.**

### 5.4 Interaction with dedicated cells (P11-08)

Dedicated cells may use cell-local Jobinn CMK (E0) or customer CMEK (E1). Revoke still fails closed for that cell’s ciphertext. Shared control plane metadata is not covered by customer CMEK unless explicitly scoped (Wave 1: not covered — disclose).

---

## 6. Folder Structure

```text
packages/
  infra-crypto/
    envelope-port.ts
    kms-adapter.ts          # cloud KMS
    cmek-adapter.ts
ops/runbooks/
  kms-rotation.md
  cmek-onboarding.md
  cmek-revoke-incident.md
tests/security/crypto/
  envelope_roundtrip.spec.md
  cmek_deny_decrypt.spec.md
  dek_leakage_sentinel.spec.md
docs/11-enterprise/
  09-key-management-byok.md
```

Domain never imports cloud KMS SDKs; adapters at composition root (P1 DI).

---

## 7. Component Hierarchy

```text
CryptoPort (application)
  └── EnvelopeService
        ├── KekProvider (JobinnKms | CustomerCmek)
        ├── DekStore (wrapped blobs / columns)
        ├── DekCache (TTL + memory cap)
        └── AuditEmitter
```

Jobs BC calls `seal`/`open` via port; enqueue handler remains permission + persistence focused (PC-01).

---

## 8. Data Flow

### 8.1 Write path (enqueue / store payload)

1. Generate DEK (CSPRNG via approved lib — P1-10).  
2. Encrypt payload/fields with DEK (AES-256-GCM or cloud equivalent).  
3. Bind AAD: `organizationId`, `projectId`, purpose.  
4. Wrap DEK with KEK (Jobinn or CMEK).  
5. Store ciphertext + wrapped DEK + key version in regional/cell SoR.  
6. Zeroize plaintext DEK in memory ASAP.  
7. ACK enqueue only after durable commit (P2-15).

### 8.2 Read / worker execute path

1. Load ciphertext + wrapped DEK + version.  
2. Unwrap DEK via KEK (cache hit preferred).  
3. Decrypt; worker executes customer code/side effects.  
4. Never log plaintext payload or DEK (P10-09 leakage).

### 8.3 Revoke

1. Customer disables CMK / removes grant.  
2. Decrypt calls fail closed.  
3. API returns `JOBINN-CRYPTO-KEY_UNAVAILABLE`.  
4. Alert customer + Jobinn SecOps; **no escrow unwrap**.  
5. Optional contractual grace only if sold as C (ADR-KM-003 optional) — default is hard deny.

### 8.4 Rotation

1. New KEK version or new DEK generation policy.  
2. Dual-read window: old + new versions unwrapable.  
3. Background rewrap job for blobs/columns.  
4. Retire old version after window; audit `crypto.rotation.completed`.

---

## 9. Sequence Diagrams

### 9.1 CMEK wrap on enqueue

```mermaid
sequenceDiagram
  participant SDK as Customer SDK
  participant API as API
  participant Env as EnvelopeService
  participant CK as Customer KMS

  SDK->>API: POST /v1/jobs (enqueue)
  API->>Env: seal(plaintext, tenant)
  Env->>Env: create DEK
  Env->>CK: Encrypt(DEK) via grant
  CK-->>Env: wrapped DEK
  Env-->>API: ciphertext + meta
  API-->>SDK: 201 ACK
```

### 9.2 Revoke impact

```mermaid
sequenceDiagram
  actor Admin as Customer KMS Admin
  participant CK as Customer KMS
  participant API as Jobinn API

  Admin->>CK: Disable key / deny Jobinn role
  API->>CK: Decrypt(wrapped DEK)
  CK-->>API: AccessDenied
  API-->>API: fail closed
```

### 9.3 CMEK onboarding probe

```mermaid
sequenceDiagram
  actor Admin as Org Admin
  participant API as Jobinn API
  participant CK as Customer KMS

  Admin->>API: PUT encryption/cmek
  API->>CK: Encrypt/Decrypt probe bytes
  CK-->>API: OK
  API->>API: persist key ref + audit
  API-->>Admin: registered
```

---

## 10. Mermaid — E0→E3 roadmap

```mermaid
gantt
  title Key management phases (indicative)
  dateFormat YYYY-QQ
  section Keys
  E0 Jobinn KMS           :a1, 2027-Q1, 2027-Q2
  E1 CMEK                 :a2, 2028-Q2, 2028-Q3
  E2 External BYOK patterns :a3, 2028-Q3, 2028-Q4
  E3 Whitepaper depth     :a4, 2028-Q3, 2028-Q4
```

```mermaid
flowchart TB
  subgraph Domains["Trust domains — never mix"]
    PS[Platform SM secrets]
    CD[Customer data DEKs]
    CK[Customer CMEK KEK]
  end
  PS -.->|forbidden wrap| CK
  CD --> CK
  CD --> JK[Jobinn KMS E0]
```

---

## 11. Database

| Concern | Spec |
|---------|------|
| Columns | `key_version`, `wrapped_dek`, ciphertext fields / blob pointers |
| Search | No plaintext search over CMEK fields unless separate index strategy approved |
| Backups | Snapshots contain ciphertext; restore still needs KEK availability (P9-10) |
| Tenancy | DEK scope includes org/project ids in AAD/GCM additional data (P3-01) |
| Migrations | Additive columns; dual-version readers during rollout |

Indexes on status/queue/created_at remain on plaintext metadata as needed for workers. Payload ciphertext is opaque.

---

## 12. Interfaces

```ts
interface SealRequest {
  tenant: { organizationId: string; projectId: string };
  plaintext: Uint8Array;
  purpose: "job_payload" | "secret_value" | "export_bundle";
}

interface SealResult {
  ciphertext: Uint8Array;
  wrappedDek: Uint8Array;
  keyVersion: string;
  kekProvider: "jobinn_kms" | "customer_cmek";
}

interface KekProvider {
  wrap(dek: Uint8Array, context: SealRequest["tenant"]): Promise<Uint8Array>;
  unwrap(wrapped: Uint8Array, context: SealRequest["tenant"]): Promise<Uint8Array>;
}

interface CmekRegistration {
  projectId: string;
  keyRef: string; // opaque catalog id — not raw ARN in public docs
  region: string;
}
```

### Validation

- CMEK key id must be in allowlisted customer account pattern.  
- Key policy must permit Jobinn role only least-privilege encrypt/decrypt (no `*`).  
- Region of CMK should match `home_region` when required by SKU (P11-07).  
- Entitlement `byok` required.  
- Reject registration if probe encrypt/decrypt fails.

---

## 13. API Design

| Method | Path | Notes |
|--------|------|-------|
| GET | `/v1/projects/{id}/encryption` | Status: provider, key version |
| PUT | `/v1/projects/{id}/encryption/cmek` | Register CMEK; entitlement `byok` |
| POST | `/v1/projects/{id}/encryption/rotate` | Start rotation |
| POST | `/v1/projects/{id}/encryption/test` | Encrypt/decrypt probe |
| DELETE | `/v1/projects/{id}/encryption/cmek` | Controlled rekey to Jobinn-managed before disable |

Errors: `JOBINN-CRYPTO-ENTITLEMENT`, `JOBINN-CRYPTO-KEY_INVALID`, `JOBINN-CRYPTO-KEY_UNAVAILABLE`, `JOBINN-CRYPTO-ROTATION_IN_PROGRESS`, `JOBINN-CRYPTO-REGION_MISMATCH`.

Job enqueue/claim/complete routes **unchanged** (PC-01).

---

## 14. Events

| Event | Notes |
|-------|-------|
| `crypto.cmek.registered` | key id hash, region |
| `crypto.rotation.completed` | fromVersion → toVersion |
| `crypto.kek.unavailable` | Sev paging |
| `crypto.cmek.revoked_detected` | Incident |
| `crypto.rekey_to_jobinn.completed` | Escape hatch before customer destroy |

Never emit DEKs, plaintext, or full key ARNs in customer-visible audit exports without hashing/redaction policy.

---

## 15. Security

| Topic | Control | P10-09 / cite |
|-------|---------|---------------|
| Memory | Short-lived DEKs; no log | Leakage suite |
| Supply chain | Approved crypto libs only | SAST/SCA §17.4 |
| Tenancy | AAD binds tenant | TEN-01..10 + crypto tests |
| Privilege | IRSA to KMS only | P9-08 |
| HIPAA | CMEK ≠ HIPAA GA | Roadmap messaging |
| Revoke honesty | No escrow | ADR-KM-003 |
| Dedicated | Cell-local KMS ok | P11-08 |

Threat links: TM-ENT-I2 (CMEK revoke confusion), TM-ENQ-I3 (payload in logs), TM-PLT-I1 (secrets in CI) — [`../10-security/01-threat-models.md`](../10-security/01-threat-models.md).

---

## 16. Performance

Cache unwrapped DEKs in-process with strict TTL and hard memory limits. KMS outage → fail closed reads/writes needing decrypt/encrypt; health shows `crypto_degraded`. Enqueue p99 must remain within regional budgets (P0-11 §9); measure envelope overhead in soak.

Batch unwrap where workers claim N jobs — still per-tenant AAD. Avoid global DEK for all tenants (tenancy blast radius).

---

## 17. Testing

| Case | Expect | Cite |
|------|--------|------|
| E0 roundtrip | Seal/open OK | Unit/integ |
| CMEK deny | After grant remove → `KEY_UNAVAILABLE` | Crypto suite |
| Rotation dual-read | Old + new version readable in window | Crypto suite |
| Leakage | Sentinels never in logs | P10-09 §24 |
| TEN-01..10 | Still pass with encrypted payloads | P10-09 |
| Backup restore | Needs KEK; document drill | P9-10 |
| Entitlement off | CMEK APIs → entitlement error | AuthZ |
| PC-01 smoke | Same enqueue client works E0 vs E1 | Contract |

---

## 18. Future Expansion

- External key managers (E2) beyond cloud CMEK.  
- Per-field encryption policies.  
- Customer-held client-side keys for select fields (limited; worker implications).  
- HIPAA crypto architecture review (**gated**).  
- Sigstore / key attestation narratives for whitepaper E3.  

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | E0 documentation + volume/provider encryption verification |
| 2 | Envelope port + Jobinn KMS adapter |
| 3 | CMEK registration API + IAM runbook |
| 4 | Rotation + revoke incident runbook |
| 5 | Backup/DR key dependency drills (P9-10) |
| 6 | Whitepaper E3 diagrams |
| 7 | Procurement packet update |
| 8 | Dedicated-cell CMEK matrix (P11-08) |

---

## 20. Review Checklist

- [x] Decisions ADR-KM-001..005 with tradeoffs
- [x] Mermaid diagrams present
- [x] Interfaces and validation specified
- [x] Error handling and observability covered
- [x] Security and multi-tenancy considered
- [x] Scalability and failure modes (KMS outage, revoke) documented
- [x] Extensibility E0→E3 called out
- [x] No implementation code / no real keys
- [x] Cross-links: P0-11, P2-15, P3-01, P9-08, P9-10, P10-09, P11-07/08
- [x] HIPAA roadmap only
- [x] Platform vs customer key domains separated
- [x] Revoke = unreadable semantics explicit
- [x] PC-01 enqueue DX preserved

---

## 21. DR and backup interaction

Per P9-10: restoring a snapshot without KEK availability restores **opaque ciphertext**. Game days must include “CMEK disabled” tabletop. Active-passive residency DR must replicate wrapped DEKs **and** ensure passive region can call KEK (multi-region CMK or replicated grants) — otherwise promote fails closed.

In-region ACK RPO≈0 still holds: ciphertext is durable before ACK. Cross-region failover RPO remains **minutes** unless sync SKU (P2-15) — encryption does not change that honesty rule.

Redis never stores long-lived plaintext payloads as SoR; leases may reference job ids only.

---

## 22. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-KM-001 | Envelope encryption |
| ADR-KM-002 | CMEK E1 primary enterprise unlock |
| ADR-KM-003 | Hard deny after revoke; no silent escrow |
| ADR-KM-004 | Envelope payloads/sensitive columns; metadata practical |
| ADR-KM-005 | Platform SM ≠ customer CMEK domain |

---

## 23. CMEK policy checklist (E1 onboarding)

| Check | Required |
|-------|----------|
| Customer CMK in allowed region | Yes for residency SKU |
| Grant Jobinn role Encrypt/Decrypt only | Yes |
| No Jobinn admin on key policy beyond need | Yes |
| Probe encrypt/decrypt succeeds | Yes |
| Customer acknowledges revoke = data loss risk | Yes (UI checkbox + audit) |
| Entitlement `byok` active | Yes |
| Dual-control disable of CMEK from Jobinn side | Yes |

---

## 24. Failure modes

| Failure | Behavior |
|---------|----------|
| KMS throttling | Retry with jitter; then fail closed; metric |
| Grant removed | `KEY_UNAVAILABLE`; page customer |
| Wrong-region CMK | Reject registration |
| Cache poison attempt | AAD mismatch → fail decrypt |
| Rekey interrupted | Dual-version read until repair |

---

## 25. Observability

| Signal | Purpose |
|--------|---------|
| `crypto_unwrap_latency_ms` | NFR |
| `crypto_kek_unavailable_total` | Sev |
| `crypto_rotation_lag` | Ops |
| `crypto_cmek_probe_failures` | Onboarding |

Health: `/readyz` may stay up while crypto degraded for non-encrypted paths; encrypted enqueue/read fail closed with clear Problem+JSON.

---

## 26. Packaging

| Entitlement | Meaning |
|-------------|---------|
| (none) | E0 Jobinn-managed |
| `byok` | CMEK APIs eligible (E1+) |

Do not bundle HIPAA BAA with `byok` automatically. Buyer unlock order (P0-11): SSO/audit before crypto for most pipelines.

---

---

## 27. Whitepaper E3 outline (security reviewers)

E3 does not invent new product capabilities; it packages E0/E1/E2 into diagrams suitable for finance RFPs and whitepapers.

| Whitepaper section | Content source |
|--------------------|----------------|
| Encryption in transit | TLS; deny cleartext (P9-08, P1-10) |
| Encryption at rest | Volume + envelope (ADR-KM-001) |
| Key hierarchy | §5.2 |
| CMEK grant model | §23 checklist |
| Revoke semantics | ADR-KM-003 honesty |
| Backup/DR dependency | §21; P9-10 |
| Tenancy + AAD | P3-01; TEN suites |
| What CMEK does not cover | Shared control metadata; platform SM; HIPAA |

**PC-01 slide:** “Developers still call `await jobs.enqueue(...)`. Encryption is transparent to the SDK.”

---

## 28. Cross-cloud feasibility notes (E2)

| Pattern | Feasibility | Notes |
|---------|-------------|-------|
| Cross-account cloud CMEK | High | Primary E1 |
| Customer CloudHSM-backed CMK | Medium | Latency/SLO coupling |
| On-prem exclusive HSM over VPN | Low–Medium | Strategic only; availability risk |
| Bring-your-own wrapping key file | Low | Operational anti-pattern; reject default |

Do not promise E2 timelines in Sales decks beyond P0-11 directional roadmap.

---

## 29. Worker & search implications

Workers must unwrap payloads to execute customer work. Client-side-only encryption as sole model breaks workers and any server-side search/index (ADR-KM-001-C rejected). If a future “client-held field encryption” SKU appears, it must be limited fields with explicit non-searchability disclosed.

Idempotency keys and job type metadata remain available for routing without decrypting full payloads where classification allows (ADR-KM-004).

---

## 30. Compliance messaging matrix

| Claim | Allowed? |
|-------|----------|
| Encryption at rest with cloud KMS (E0) | Yes when implemented/documented |
| CMEK available | Only when SKU GA |
| “Customer controls keys” without revoke honesty | **No** |
| HIPAA via CMEK | **No** — roadmap only |
| PCI via CMEK | N/A — no PAN storage |
| Multi-region RPO≈0 because encrypted | **No** — P2-15/P9-10 honesty |

---

## 31. Operational runbook index

| Runbook | Trigger |
|---------|---------|
| `cmek-onboarding.md` | New `byok` customer |
| `kms-rotation.md` | Scheduled or Sev |
| `cmek-revoke-incident.md` | Grant removed / key disabled |
| `rekey-to-jobinn.md` | Customer leaving CMEK SKU |
| `dr-cmek-tabletop.md` | Quarterly game day (P9-10) |

Each runbook must state PC-01 smoke: enqueue ACK still works after rotation when KEK available; fails closed with `KEY_UNAVAILABLE` when not.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial KMS/BYOK engineering pack |
| 0.2 | 2026-09-09 | Enterprise-depth expansion; ADR-004/005; PC-01; checklists |
