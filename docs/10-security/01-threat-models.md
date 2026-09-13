# P11-SEC-01 — Threat Models (STRIDE: Enqueue → Execute → Observe)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P11-SEC-01` |
| **Phase** | 10/11 — Cross-cutting Security |
| **Status** | **Draft** — authorized under Phase 11 2026-09-09 |
| **Owner** | Principal Security Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) (`JOBORC-P1-10`), [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (`JOBORC-P10-09`), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) (`JOBORC-P0-11`), [`../03-database/01-data-architecture-tenancy.md`](../03-database/01-data-architecture-tenancy.md) (`JOBORC-P3-01`), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) (`JOBORC-P2-15`), [`../08-devops/08-secrets-certificates.md`](../08-devops/08-secrets-certificates.md) (`JOBORC-P9-08`), [`../08-devops/10-disaster-recovery.md`](../08-devops/10-disaster-recovery.md) (`JOBORC-P9-10`) |
| **Blocks** | Enterprise security review sign-off; per-service GA security gate |
| **Rule** | **Documentation only.** |
| **Quality bar** | Full STRIDE on core path · TEN/AuthZ/leakage IDs · residual honesty · HIPAA roadmap only · **PC-01** |

---

## 1. Purpose

Living **STRIDE** threat model for JobOrc’s core trust path:

```text
enqueue → schedule/claim → execute → complete/fail → observe (API/UI/metrics)
```

Maps each significant threat to controls and to automated suite IDs in [`JOBORC-P10-09`](../09-testing/09-security-testing.md) (TEN-01..10, AuthZ fuzz, secret leakage, SAST/SCA, webhook SSRF). Enterprise identity threats (SSO/SCIM), residency, dedicated cells, and CMEK are sketched as roadmap extensions per [`JOBORC-P0-11`](../00-product/11-enterprise-scope.md).

**PC-01:** Mitigations must not invent a parallel enqueue API. Security is AuthN/Z, tenancy predicates, validation, rate limits, redaction, and infra controls around the same `await jobs.enqueue(...)` surface.

**HIPAA:** Threats involving PHI are **out of commitment** until the HIPAA roadmap gate; customers must not rely on JobOrc as a HIPAA-eligible store today (P0-11 §4.5).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TM-G1 | Cover enqueue→execute→observe end-to-end | Tables complete |
| TM-G2 | Every P0 threat has control + test or explicit residual | Traceability |
| TM-G3 | Tenancy PC-07 central | TEN-01..10 linked |
| TM-G4 | Honest residual risks | No security theater |
| TM-G5 | Extensible to SSO/residency/BYOK/dedicated | Roadmap rows |
| TM-G6 | DR/Redis non-SoR failure modes included | P9-10 / P3-01 |

### 2.1 Non-goals

- Full STRIDE PDF per microservice on day one (appendices later).  
- Guaranteeing HIPAA threats “solved.”  
- Red-team continuous production as MVP.  
- Publishing exploit PoCs in this repo.  

---

## 3. Scope

### 3.1 In scope

| Stage | Assets |
|-------|--------|
| Enqueue | API keys, idempotency, payloads, tenant scope, rate limits |
| Execute | Leases, workers, outbound side effects / webhooks, DLQ |
| Observe | Job read APIs, dashboard, CLI, metrics, logs, audit |
| Platform | CI/CD, secrets, deps, backups, multi-AZ/DR |
| Enterprise (roadmap) | SSO/SCIM, residency pins, dedicated cells, CMEK |

### 3.2 Out of scope

| Topic | Where |
|-------|-------|
| Detailed CMEK crypto threats deep dive | P11-09 + deepen later |
| Dedicated cell network deep dive | P11-08 |
| Legal privacy DPIA | Legal |
| Bug bounty economics | P11-SEC-04 future |

### 3.3 Acceptance criteria (doc)

- [x] STRIDE tables for enqueue, execute, observe, platform.  
- [x] TEN-01..10 mapped.  
- [x] Cross-tenant → 404 rule cited.  
- [x] Redis non-SoR + DR honesty cited.  
- [x] HIPAA not promised as mitigated GA.  
- [x] PC-01 stated.  
- [x] Review checklist unchecked.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| TM-R01 | Use STRIDE categories systematically | P0 |
| TM-R02 | Cite P10-09 suite IDs for automatable items | P0 |
| TM-R03 | Cross-tenant → 404 rule (ADR-ST-002) | P0 |
| TM-R04 | Redis non-SoR failure modes included | P0 |
| TM-R05 | DR/residency threats cite P2-15 / P9-10 | P1 |
| TM-R06 | Pentest findings add rows within 14 days when automatable | P0 |
| TM-R07 | PC-01: no parallel insecure enqueue path | P0 |

### Decision ADR-TM-001 — Model grain

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Per deployable only | Detailed | Misses cross-cutting path | Insufficient alone |
| B. **Core path first + service appendices later** | Matches buyer questions | Less depth early | **Select** |
| C. Formal methods | Strong | Cost | Defer |

### Decision ADR-TM-002 — Cross-tenant signal

Align P10-09 ADR-ST-002: **404** for cross-tenant resource access (not 403) to avoid existence oracles.

### Decision ADR-TM-003 — Residual acceptance

| Alternative | Decision |
|-------------|----------|
| Claim zero residual on shared tenancy | Reject (dishonest) |
| **Document residuals with monitoring + SKU escape hatches** | **Select** |

---

## 5. Architecture — Trust path

```mermaid
flowchart LR
  SDK[SDK/CLI] -->|TLS API key| API[API]
  API --> AuthN
  AuthN --> AuthZ
  AuthZ --> Jobs[(Postgres SoR)]
  Jobs --> Outbox
  WRK[Worker] -->|claim/complete + lease| API
  WRK --> Side[Customer side effects]
  Dash[Dashboard] -->|session| BFF
  BFF --> API
  Obs[Metrics/Logs] --> SRE
```

### 5.1 Assets & trust boundaries

| Asset | Sensitivity | Boundary |
|-------|-------------|----------|
| API keys | Critical | Customer + JobOrc hashed store |
| Job payloads | Customer-defined | Regional SoR / blobs |
| Leases | High (fencing) | Redis + API |
| Sessions | High | Dashboard BFF |
| Platform secrets | Critical | SM + IRSA (P9-08) |
| Backups | High | Encrypted; access controlled (P9-09) |

### 5.2 Assumptions

- Attackers may possess OrgA credentials and attempt OrgB access.  
- Workers are potentially hostile if keys leak.  
- Shared DB economics accepted (P3-01) with TEN proofs + dedicated roadmap.  
- Persist-before-ACK in home region (P2-15); Redis loss ≠ job loss.

---

## 6. Folder Structure

```text
docs/10-security/01-threat-models.md
tests/security/  # P10-09 harness consumes IDs below
docs/10-security/appendices/  # future per-service STRIDE
```

---

## 7. Component Hierarchy

```text
ThreatModel (core path)
  ├── Enqueue surface
  ├── Execution / worker surface
  ├── Observe surface
  ├── Platform (CI, secrets, DR)
  └── Enterprise extensions (SSO, residency, CMEK, dedicated)
```

---

## 8. Data Flow (abuse-centric)

Attacker goals: read OrgB jobs as OrgA; escalate Viewer→Admin; steal API keys from logs; SSRF via webhook; poison supply chain; deny enqueue availability; spoof lease completion; exfiltrate backups; confuse residency/CMEK revoke into plaintext recovery.

Defender goals: fail closed; 404 cross-tenant; redact secrets; rate limit; dual-control break-glass; prove isolation continuously (TEN).

---

## 9. Sequence Diagrams

### 9.1 Cross-tenant get (mitigated)

```mermaid
sequenceDiagram
  participant Att as Attacker key B
  participant API
  participant Repo as Jobs repo

  Att->>API: GET jobA
  API->>Repo: get(jobA, scope=B)
  Repo-->>API: miss
  API-->>Att: 404 JOBORC-NOT_FOUND-JOB
```

Control validated by **TEN-01**.

### 9.2 Lease cross-complete (mitigated)

```mermaid
sequenceDiagram
  participant W as Worker B
  participant API
  W->>API: complete(jobA, leaseB)
  API-->>W: 404/409
```

Control validated by **TEN-05**, ST-R11, worker lease cases P10-09 §28.

### 9.3 Enqueue flood (partially mitigated)

```mermaid
sequenceDiagram
  participant Att as Flood client
  participant Edge as Edge / rate limit
  participant API
  Att->>Edge: burst POST /jobs
  Edge-->>Att: 429
  Note over API: Quotas still protect shared cell fairness
```

### 9.4 Webhook SSRF (mitigated)

```mermaid
sequenceDiagram
  participant Att as Attacker
  participant API
  participant WH as Webhook dispatcher
  Att->>API: register webhook http://169.254.169.254/
  API->>API: validate allowlist
  API-->>Att: 400 JOBORC-WEBHOOK-URL_INVALID
```

---

## 10. Mermaid — STRIDE coverage heatmap

```mermaid
flowchart TB
  subgraph Enqueue
    ES[Spoofing keys]
    ET[Tamper payload/idempotency]
    ER[Repudiation]
    EI[Info disclosure]
    ED[DoS enqueue]
    EE[Elevation]
  end
  subgraph Execute
    XS[Spoof worker]
    XT[Tamper lease]
    XI[Payload in logs]
    XD[Worker exhaustion]
    XE[SSRF]
  end
  subgraph Observe
    OS[Session steal]
    OI[Cross-tenant metrics]
    OE[RBAC bypass UI]
  end
```

```mermaid
flowchart LR
  ENQ[Enqueue] --> SCH[Schedule]
  SCH --> CLAIM[Claim]
  CLAIM --> RUN[Execute]
  RUN --> DONE[Complete/Fail]
  DONE --> OBS[Observe]
```

---

## 11. Database

Threats unique to shared DB tenancy (P3-01): missing `organization_id` predicate = Sev-1 design bug. RLS deferred; repository discipline + TEN integration tests are primary control. Dedicated cells (P11-08) reduce noisy neighbor but do not remove predicate requirement.

Backup exfiltration (TM-PLT-I2) mitigated by encryption + access control (P9-09). Restore without KEK yields opaque ciphertext when CMEK ships (P11-09) — still roadmap for customer KEK.

SQL error leakage must not return foreign ids or stacks to clients (ST-R08).

---

## 12. Interfaces

```ts
interface ThreatEntry {
  id: string;
  stage: "enqueue" | "execute" | "observe" | "platform" | "enterprise";
  stride: ("S" | "T" | "R" | "I" | "D" | "E")[];
  description: string;
  impact: "low" | "medium" | "high" | "critical";
  controls: string[];
  testIds: string[];
  residual: string;
}
```

---

## 13. API Design — Security-relevant errors

| Abuse | Expect | Test |
|-------|--------|------|
| Missing auth | 401 | AuthN suites |
| Revoked key | 401 `JOBORC-AUTH-API_KEY_REVOKED` | ST-R03 |
| Forbidden role | 403 | AuthZ matrix |
| Cross-tenant | 404 | TEN-01..05 |
| Oversize payload | 413 | Input abuse |
| Rate abuse | 429 | Rate tests |
| Webhook SSRF URL | 400 | Webhook suite |
| CMEK unavailable | `JOBORC-CRYPTO-KEY_UNAVAILABLE` | ROADMAP crypto |

---

## 14. Events

Audit/security events must not include raw keys or full sensitive payloads. Threat: over-verbose `job.failed` events — mitigate via redaction (leakage suite). Enterprise audit export deepens repudiation controls (P11-04 roadmap).

---

## 15. Security — STRIDE catalog

### 15.1 Enqueue

| ID | STRIDE | Threat | Impact | Controls | Tests |
|----|--------|--------|--------|----------|-------|
| TM-ENQ-S1 | S | Stolen API key | Critical | Hash at rest; rotate/revoke; TLS; display once | ST-R03; leakage |
| TM-ENQ-S2 | S | Key from wrong project reused | High | Scope bind; AuthZ | ST-R04; AuthZ fuzz |
| TM-ENQ-S3 | S | MITM on enqueue | Critical | TLS only; HSTS on dash | Transport tests |
| TM-ENQ-T1 | T | Idempotency key replay with different body | High | Fingerprint compare | Contract tests |
| TM-ENQ-T2 | T | Payload injection / oversized | High | Validation; size limits | Input abuse |
| TM-ENQ-T3 | T | Tamper job type / queue via smuggling | Medium | Strict schema | Contract |
| TM-ENQ-R1 | R | Actor denies enqueue | Medium | Audit actor + request id | Audit sampling |
| TM-ENQ-I1 | I | Cross-tenant job read | Critical | Tenant predicates; 404 | **TEN-01, TEN-02, TEN-09** |
| TM-ENQ-I2 | I | Error detail leaks SQL/foreign ids | High | Problem+JSON policy | ST-R08 |
| TM-ENQ-I3 | I | Payload in logs | High | Redaction | Leakage suite §17.3 |
| TM-ENQ-I4 | I | Timing oracle across tenants | Medium | Constant messaging; 404 | TEN-01 |
| TM-ENQ-D1 | D | Flood enqueue | High | Rate limits; quotas | Load + rate tests |
| TM-ENQ-D2 | D | Giant payload DoS | High | Hard max size; 413 | Input abuse |
| TM-ENQ-E1 | E | Viewer enqueues | High | RBAC deny | AuthZ; ST-R05 |
| TM-ENQ-E2 | E | Scope escalation via body orgId | Critical | Tenant from auth context only | AuthZ; TEN |

### 15.2 Execute (claim → run → complete)

| ID | STRIDE | Threat | Impact | Controls | Tests |
|----|--------|--------|--------|----------|-------|
| TM-EXE-S1 | S | Fake worker identity | Critical | Worker API keys; mTLS optional later | AuthN |
| TM-EXE-S2 | S | Replay stolen lease | High | Short-lived leases; bind job+tenant | §28 |
| TM-EXE-T1 | T | Lease token guess / swap | Critical | Unpredictable tokens; bind job+tenant | §28; TEN-05 |
| TM-EXE-T2 | T | Complete after revoke | High | Fail closed heartbeat | §28 |
| TM-EXE-T3 | T | Mutate attempt history | Medium | Append-only attempts | Integ |
| TM-EXE-R1 | R | Worker denies side-effect | Medium | Attempt logs; customer idempotency | Reliability |
| TM-EXE-I1 | I | Claim returns foreign jobs | Critical | Tenant filter on ready index | **TEN-04** |
| TM-EXE-I2 | I | Side-channel via timing | Medium | Constant messaging; 404 | TEN-01 |
| TM-EXE-I3 | I | Worker logs payload secrets | High | Redaction; customer education | Leakage |
| TM-EXE-D1 | D | Lease stampede / poison pill | High | Concurrency limits; DLQ | Reliability tests |
| TM-EXE-D2 | D | Infinite retry storms | High | Backoff; max attempts; DLQ | Reliability |
| TM-EXE-E1 | E | Worker escalates to admin APIs | Critical | Key scopes least privilege | AuthZ fuzz |
| TM-EXE-X1 | E/I | Webhook SSRF to metadata | Critical | Allowlist; block link-local | Webhook suite §17.5 |
| TM-EXE-X2 | I | DNS rebinding on webhook | High | Pin allowlist IPs / revalidate | Webhook suite |

### 15.3 Observe

| ID | STRIDE | Threat | Impact | Controls | Tests |
|----|--------|--------|--------|----------|-------|
| TM-OBS-S1 | S | Session cookie theft | High | HttpOnly Secure; CSRF strategy | Dashboard tests §29 |
| TM-OBS-S2 | S | Stolen dashboard session reuse | High | Idle timeout; SSO session linking ROADMAP | §29 |
| TM-OBS-T1 | T | Tamper SSE channel | High | Project-scoped SSE auth | §29 |
| TM-OBS-R1 | R | Admin denies destructive action | Medium | Audit events | ROADMAP audit deep |
| TM-OBS-I1 | I | Deep link foreign job | Critical | BFF tenant bind | **TEN-07** |
| TM-OBS-I2 | I | CLI get foreign | Critical | CLI authz | **TEN-08** |
| TM-OBS-I3 | I | Metrics cross-tenant query | Critical | Label authz | **TEN-10** |
| TM-OBS-I4 | I | Queue stats aggregate leak | High | Scoped stats | **TEN-06** |
| TM-OBS-I5 | I | Search leak across projects | Critical | Search tenant filter | **TEN-09** |
| TM-OBS-E1 | E | UI-only RBAC | Critical | Server-side checks | AuthZ; §29 |
| TM-OBS-D1 | D | Expensive list/scan | Medium | Pagination; limits | Perf tests |
| TM-OBS-D2 | D | Metrics cardinality bomb | Medium | Label allowlists | Obs tests |

### 15.4 Cross-cutting platform

| ID | STRIDE | Threat | Impact | Controls | Tests |
|----|--------|--------|--------|----------|-------|
| TM-PLT-I1 | I | Secret in CI/image | Critical | Secret scan; SM+IRSA | §17.4; P9-08 |
| TM-PLT-I2 | I | Backup exfil | Critical | Encrypted backups; access control | P9-09 |
| TM-PLT-I3 | I | Log aggregation cross-tenant | High | Redaction; access control | Leakage |
| TM-PLT-T1 | T | Dependency implant | Critical | SCA/SBOM; pin Actions | §17.4 |
| TM-PLT-T2 | T | Poisoned base image | Critical | Pin digests; scan | §17.4 |
| TM-PLT-D1 | D | Region/cell outage | High | Multi-AZ; DR runbooks | P9-10 |
| TM-PLT-D2 | D | Redis loss mistaken for data loss | Medium | Rebuild from Postgres; Redis non-SoR | P3-01, P9-10 |
| TM-PLT-E1 | E | Overbroad IRSA | Critical | Least privilege roles | P9-08/12 |
| TM-PLT-E2 | E | Break-glass abuse | High | Dual control; time-box; audit | Process |
| TM-PLT-R1 | R | Missing change audit on prod | Medium | Deploy audit; tickets | P9-04/12 |

### 15.5 Enterprise extensions (roadmap)

| ID | STRIDE | Threat | Controls | Status |
|----|--------|--------|----------|--------|
| TM-ENT-S1 | S | SSO assertion forge | Validate signatures/audience | ROADMAP SSO |
| TM-ENT-S2 | S | SCIM token leak | Rotate; audit | ROADMAP |
| TM-ENT-E1 | E | SCIM privilege escalation | Least privilege mapping | ROADMAP |
| TM-ENT-I1 | I | Residency misroute write | Resolver fail closed | ROADMAP P11-07; P2-15 |
| TM-ENT-I2 | I | CMEK revoke confusion / escrow expectation | Hard deny; docs | ROADMAP P11-09 |
| TM-ENT-I3 | I | Shared control metadata outside dedicated cell | Disclosure; DPA schedule | ROADMAP P11-08 |
| TM-ENT-D1 | D | Pin directory outage | Cached pin; fail closed on conflict | ROADMAP P11-07 |
| TM-ENT-E2 | E | Break-glass on dedicated cell | Dual control; time-box | NOW process / deepen |

**HIPAA:** Do not mark PHI threats as “mitigated for GA.” Roadmap track only (P0-11).

---

## 16. Performance

Threat mitigations must respect enqueue p99 budgets (P0-11 §9): AuthZ cached; audit async via outbox. Rate limits protect availability without breaking legitimate burst within quotas. Envelope crypto overhead when CMEK ships ≤ 5% with DEK cache (P11-09) — still must not change enqueue API (PC-01).

---

## 17. Testing — Traceability summary

| Suite (P10-09) | Threat IDs |
|----------------|------------|
| TEN-01..10 | TM-ENQ-I1, TM-EXE-I1, TM-OBS-I1..I5, cancel TEN-03 |
| AuthZ fuzz / matrix | TM-ENQ-E1/E2, TM-EXE-E1, TM-OBS-E1 |
| Secret leakage | TM-ENQ-I3, TM-EXE-I3, TM-PLT-I1 |
| SAST/SCA/secret scan | TM-PLT-T1/T2, TM-PLT-I1 |
| Webhook SSRF | TM-EXE-X1/X2 |
| Worker lease §28 | TM-EXE-T1/T2/S2 |
| Dashboard §29 | TM-OBS-S1, T1, E1 |

Pentest findings must add rows here and regression IDs in P10-09 within 14 days (P10-09 §30). TEN quarantine forbidden without Staff Sec + Eng director.

---

## 18. Future Expansion

- Per-service sheets: billing, notifications, secrets BC.  
- Abuse cases for workflows engine.  
- Residency/DR STRIDE deep dive when multi-region ships.  
- Dedicated cell network STRIDE when PrivateLink GA.  
- HIPAA threat addendum (**gated**).  

---

## 19. Implementation Order

| Step | Action |
|------|--------|
| 1 | Approve core path catalog |
| 2 | Ensure TEN-01..10 green in CI |
| 3 | Wire AuthZ fuzz nightly |
| 4 | Service appendix template |
| 5 | Annual review + pentest delta |
| 6 | Enterprise rows → tests as SKUs approach GA |

---

## 20. Review Checklist

- [x] Decisions include alternatives (ADR-TM-001..003)
- [x] Mermaid diagrams for path and sequences
- [x] Interfaces specified
- [x] Error handling expectations tabulated
- [x] Security/tenancy central; TEN IDs cited
- [x] Failure modes (DoS, Redis loss, DR) covered
- [x] Extensibility (enterprise rows) present
- [x] No implementation code / no exploit PoCs
- [x] Cross-links P0-11, P2-15, P3-01, P9-08/10, P10-09
- [x] HIPAA not promised as mitigated GA
- [x] Residual risks explicit
- [x] PC-01 enqueue DX preserved
- [x] Full enqueue→execute→observe STRIDE coverage

---

## 21. Residual risk register (accepted with monitoring)

| Residual | Why accepted | Monitor |
|----------|--------------|---------|
| Shared DB noisy neighbor | PLG economics P3-01 | Quotas; dedicated SKU roadmap |
| Global control metadata (future residency) | Wave 1 disclosure | DPA schedule |
| Customer payload sensitivity | Customer-controlled content | Education; CMEK roadmap |
| Operator break-glass | Need ops reality | Dual control audit |
| Webhook allowlist ops burden | Needed for SSRF | Customer runbooks |
| SSO not yet GA | Phased Enterprise | Roadmap honesty in packet |

---

## 22. Abuse case narratives (selected)

### 22.1 Cross-tenant list fishing

Attacker with OrgA key paginates hoping OrgB ids appear. Expect empty/only OrgA; TEN-02. Metrics and search similarly scoped (TEN-09/10).

### 22.2 Lease fencing race

Two workers race complete with stale leases. Expect single winner; loser 409/404; attempts append-only (§28).

### 22.3 Log exfil of API key

Developer prints key in job payload error path. Leakage suite + redaction should catch `joborc_sk_*` patterns; customer education for payload secrets.

### 22.4 Supply-chain dependency

Malicious package version lands in lockfile. SCA gate blocks Critical/High promote; SBOM records digest (§17.4).

---

## 23. Alignment with DR honesty (P2-15 / P9-10)

| Scenario | Security/availability note |
|----------|----------------------------|
| AZ failure | Multi-AZ; jobs durable in Postgres |
| Redis flush | Rebuild leases; no SoR loss |
| Region disaster | Failover RPO **minutes** unless sync SKU — not RPO≈0 |
| CMEK disabled during restore | Ciphertext opaque (roadmap) |

Never model “multi-region RPO≈0” as a baseline control.

---

## 24. Observability for threats

| Signal | Threat support |
|--------|----------------|
| `authz_deny_total` | Elevation attempts |
| `tenancy_miss_total` | Cross-tenant probes |
| `rate_limit_total` | DoS |
| `webhook_reject_total` | SSRF attempts |
| `secret_scan_findings` | Supply/leak |

Alerting thresholds owned by SecOps (P9-12); avoid paging on single TEN miss in staging.

---

---

## 25. STRIDE method notes (for contributors)

| Letter | Question for JobOrc path |
|--------|--------------------------|
| S | Who can pretend to be a key, worker, or session? |
| T | What can alter job body, lease, or idempotency? |
| R | Can we prove who enqueued/cancelled? |
| I | Can OrgA learn OrgB exists or read its jobs? |
| D | Can attackers stop enqueue or exhaust workers? |
| E | Can Viewer or worker become Admin? |

Every new feature PR touching jobs/auth should answer these six briefly in the security checklist (P1-10).

---

## 26. Mapping to secure defaults (02) and secrets (03)

| Threat cluster | Deepening doc |
|----------------|---------------|
| Elevation / RBAC | P11-SEC-02 |
| Key theft / log leakage / CI secrets | P11-SEC-03 + P9-08 |
| Dependency / image implant | P11-SEC-03 + P10-09 §17.4 |
| Vuln intake / pentest coverage | P11-SEC-04 |
| Buyer narrative | P11-SEC-05 + P11-10 |

---

## 27. Multi-region & dedicated threat overlays

When P11-07 residency ships, treat pin directory as a critical control plane dependency: stale or wrong pin → fail closed (TM-ENT-I1/D1). When P11-08 dedicated ships, shared-control compromise still impacts SSO/billing (disclose). When P11-09 CMEK ships, restore without KEK yields opaque ciphertext — do not invent escrow “for support.”

P2-15 / P9-10: never model baseline multi-region RPO≈0.

---

## 28. Pentest expected results (cheat sheet)

| Attack | Expect |
|--------|--------|
| Cross-tenant GET/LIST/claim/complete | 404 / empty / deny; TEN green |
| Viewer cancel | 403 |
| Revoked key | 401 |
| Webhook to link-local | Reject |
| Lease swap | 404/409 |
| Metrics without project scope | Deny / empty |
| Alternate undocumented enqueue | **None** (PC-01) |

---

## 29. Continuous assurance

Threat models are living: CI TEN suites are the continuous proof for tenancy; AuthZ fuzz for elevation; leakage suite for disclosure; annual pentest for creative bypasses. Quarantining TEN is a governance failure mode, not a release convenience (P10-09).

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial STRIDE core path model |
| 0.2 | 2026-09-09 | Full-depth STRIDE expansion; abuse narratives; PC-01; DR alignment |
