# API Gateway Architecture — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-05` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft complete — awaiting architecture review greens |
| **Owner** | Principal Software Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-system-architecture-overview.md`](./01-system-architecture-overview.md), [`04-service-communication.md`](./04-service-communication.md), `JOBINN-P1-09` API, `JOBINN-P1-10` Security, Phase 0 **PC-01, PC-07** |
| **Blocks** | Phase 8 edge IaC; Phase 4 route registration alignment; enterprise gateway upgrade path |
| **Quality bar** | Cloudflare edge · Stripe API front door · Vercel protection · Kong/Envoy enterprise readiness |

---

## 1. Purpose

This document specifies Jobinn’s **edge API gateway**: TLS termination, authentication presentation (Bearer API keys), rate limiting, request ID propagation, routing to control and data plane HTTP APIs, WAF notes, `/v1` versioning alignment with OpenAPI as source of truth, and an ADR choosing the MVP gateway stack with a path to enterprise.

The gateway is the **front door** for `await jobs.enqueue(...)` (PC-01). It must be boringly reliable, fail-closed on auth presentation errors, and never invent a second API contract beside OpenAPI (`JOBINN-P1-09`).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| GW-G1 | Single public hostname strategy for API | `api.jobinn.*` serves `/v1` |
| GW-G2 | TLS everywhere external | Grade A posture |
| GW-G3 | Coarse edge rate limits + fine app limits | Abuse blocked early |
| GW-G4 | Request correlation | `X-Request-Id` + `traceparent` |
| GW-G5 | Route control vs data without leaking internals | Path-based routing |
| GW-G6 | MVP stack explicit; enterprise upgrade path explicit | ADR recorded |

---

## 3. Scope

### 3.1 In scope

- Edge responsibilities vs app middleware responsibilities
- TLS, WAF, DDoS notes
- Auth header handling (Bearer)
- Rate limit layers
- Request ID / tracing
- Routing to control/data plane APIs
- Versioning `/v1` and OpenAPI gateway alignment
- ADR: Kong vs Envoy vs cloud LB+ingress vs custom Node gateway
- Dashboard/CLI traffic notes
- Security & performance at edge

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Full WAF rule pack | Phase 8 / SecOps |
| Service mesh east-west | Not MVP |
| GraphQL gateway | Non-goal MVP |
| Physical schema | Phase 3 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| GW-R01 | Terminate TLS 1.2+ for public API | P0 |
| GW-R02 | Forward `Authorization` Bearer to API | P0 |
| GW-R03 | Ensure/echo `X-Request-Id` | P0 |
| GW-R04 | Propagate W3C `traceparent` | P0 |
| GW-R05 | Apply coarse IP/project-agnostic rate limits at edge | P0 |
| GW-R06 | Route `/v1/*` to `apps/api` | P0 |
| GW-R07 | Do not rewrite resource shapes vs OpenAPI | P0 |
| GW-R08 | Return/pass Problem+JSON errors without HTML error pages for API hosts | P0 |
| GW-R09 | Separate dashboard static hosting from API host | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| GW-NFR01 | Edge added latency | Low single-digit ms typical |
| GW-NFR02 | Availability | Multi-AZ / anycast where provider allows |
| GW-NFR03 | Config as code | Declarative IaC in Phase 8 |
| GW-NFR04 | Replaceability | Can insert Envoy/Kong later without app rewrite |

---

## 5. Architecture

### 5.1 Edge logical diagram

```mermaid
flowchart TB
  Client[SDK / CLI / Dashboard XHR] --> DNS[DNS]
  DNS --> Edge[Edge: CDN/LB + WAF]
  Edge --> TLS[TLS Terminate]
  TLS --> WAF[WAF / Bot Management]
  WAF --> RL[Edge Rate Limit]
  RL --> RID[Request ID Inject]
  RID --> ROUTE{Route}
  ROUTE -->|/v1/*| API[apps/api]
  ROUTE -->|static| DASH[Dashboard assets]
  API --> CP[Control adapters]
  API --> DP[Data adapters]
```

### 5.2 Responsibility split: Edge vs App

| Concern | Edge gateway | `apps/api` middleware |
|---------|--------------|------------------------|
| TLS | **Primary** | Optional internal TLS |
| WAF / L7 attack signatures | **Primary** | Secondary validation |
| Global IP rate limit | **Primary** | — |
| Per-project / per-key rate limit | Optional JWT/key-aware later | **Primary** (Redis) |
| API key cryptographic verify | Optional cache/edge authz later | **Primary** Identity |
| OpenAPI validation | Optional enterprise | **Primary** fail-closed Zod↔OpenAPI |
| Business authz RBAC | No | **Yes** |
| Idempotency-Key | Forward header | **Enforce** |
| Response caching | Generally **off** for `/v1` mutations; careful for GETs | App Cache-Control |

### 5.3 ADR — MVP gateway stack

#### Alternatives

| Option | Description |
|--------|-------------|
| **A. Kong** | API gateway with plugins (key-auth, RL, OIDC) |
| **B. Envoy** | L7 proxy; gateway API / mesh-friendly |
| **C. Cloud LB + Ingress / Cloudflare** | Managed edge + K8s Ingress or Cloudflare → origin |
| **D. Custom Node gateway** | Express/Fastify reverse proxy in-process or sidecar |

#### Tradeoffs

| Option | Pros | Cons | Decision |
|--------|------|------|----------|
| A Kong | Rich plugins; enterprise features | Ops surface; plugin sprawl early | **Defer** as enterprise option |
| B Envoy | Performance; standards; future mesh | YAML complexity; team skill | **Defer** as scale/enterprise path |
| C Cloud LB + Ingress / Cloudflare | Fast MVP; DDoS/WAF included; cert automation | Less app-centric plugin model; provider coupling | **Select MVP** |
| D Custom Node gateway | Full control; one language | You become Cloudflare; TLS/WAF/DDoS reinvented poorly | **Reject** as primary edge; thin middleware OK **inside** api |

#### Selected MVP

**Cloud-native edge (Cloudflare or equivalent cloud HTTPS LB + WAF) in front of container Ingress to `apps/api`, with in-app middleware for auth verify, fine rate limits, OpenAPI validation, and Problem+JSON.**

**Enterprise path:** Insert **Envoy or Kong** between edge and origins (or replace Ingress) for advanced auth plugins, per-route policies, mTLS to origins, and complex routing — **without** changing OpenAPI or domain packages.

```mermaid
flowchart LR
  subgraph MVP["MVP"]
    CF[Cloudflare / Cloud LB+WAF] --> ING[Ingress]
    ING --> API[apps/api]
  end
  subgraph ENT["Enterprise path"]
    CF2[Edge] --> KONG[Kong or Envoy]
    KONG --> API2[apps/api / control-api / data-api]
  end
```

**Rationale:** Vercel/Cloudflare-class platforms win early by not operating a second control plane (Kong) before traffic exists. Stripe-class API discipline still lives in OpenAPI + app middleware. When enterprise customers need complex gateway policies, Envoy/Kong become justified.

### 5.4 Hostnames (logical)

| Host | Purpose |
|------|---------|
| `api.jobinn.example` | Public `/v1` REST |
| `app.jobinn.example` | Dashboard SPA |
| `hooks.jobinn.example` optional | Stripe webhooks (or path on api host with stricter WAF) |

Webhook host may share API with path allowlist `/internal/webhooks/*` restricted by signature + IP allowlists where Stripe publishes.

---

## 6. Folder Structure

```text
# Phase 8 will own IaC; Phase 2 documents intended homes:
infra/                          # future
  edge/
    cloudflare/ or aws-alb/
    waf-rules.md
    rate-limits.yaml
  ingress/
    api-ingress.yaml

apps/api/src/
  middleware/
    request-id.ts
    tracing.ts
    auth-bearer.ts
    rate-limit-fine.ts
    validate-openapi.ts
    error-problem-json.ts

docs/02-architecture/05-api-gateway.md  # this file
packages/contracts-*/openapi/           # SoT artifacts Phase 4
```

No custom Node edge app in MVP deployables list (`JOBINN-P1-03` apps remain api/worker/dashboard/cli).

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  DNS --> EdgeProvider
  EdgeProvider --> WAF
  EdgeProvider --> CertManager
  EdgeProvider --> EdgeRL
  EdgeProvider --> OriginPool
  OriginPool --> Ingress
  Ingress --> AppMiddleware
  AppMiddleware --> Controllers
  Controllers --> UseCases
```

| Component | Owner phase |
|-----------|-------------|
| DNS / certificates | Phase 8 |
| WAF policy | Phase 8 + Security |
| Edge RL | Phase 8 config; numbers from product |
| Ingress | Phase 8 |
| App middleware | Phase 4 |
| OpenAPI | Phase 4 SoT |

---

## 8. Data Flow

### 8.1 Enqueue through gateway

```text
SDK
  → TLS to api host
  → WAF inspect
  → Edge RL (IP / ASN)
  → Ingress → api pod
  → request-id middleware
  → auth bearer verify
  → fine rate limit (project/key)
  → fail-closed validation
  → EnqueueJob use case
  → Problem+JSON or 201 Job
```

### 8.2 Header contract

| Header | Edge | App |
|--------|------|-----|
| `Authorization: Bearer jk_…` | Forward | Verify |
| `Idempotency-Key` | Forward | Enforce on creates |
| `X-Request-Id` | Generate if missing | Echo |
| `traceparent` | Forward / generate | OTel continue |
| `User-Agent` | Forward | Metrics dimensions |
| `Content-Type` | Forward | Validate JSON |

---

## 9. Sequence Diagrams

### 9.1 Authenticated enqueue via edge

```mermaid
sequenceDiagram
  participant SDK
  participant Edge as Edge Gateway
  participant API as apps/api
  participant ID as Identity

  SDK->>Edge: POST /v1/projects/p1/jobs<br/>Authorization: Bearer jk_live_…<br/>Idempotency-Key: …
  Edge->>Edge: TLS + WAF + edge RL
  Edge->>API: forward headers + X-Request-Id
  API->>ID: authenticate bearer
  alt invalid
    ID-->>API: unauthorized
    API-->>SDK: 401 Problem+JSON JOBINN-AUTH-*
  else valid
    API->>API: enqueue use case
    API-->>SDK: 201 Job + X-Request-Id
  end
```

### 9.2 Edge rate limit vs app rate limit

```mermaid
sequenceDiagram
  participant Attacker
  participant Edge
  participant API

  Attacker->>Edge: burst
  Edge-->>Attacker: 429 (edge)
  Note over API: never reached

  participant Honest as Honest SDK
  Honest->>Edge: normal
  Edge->>API: forward
  API-->>Honest: 429 JOBINN-RATE-* (project quota)
```

### 9.3 OpenAPI alignment check (CI, not runtime invent)

```mermaid
sequenceDiagram
  participant Dev as Engineer
  participant CI
  participant OAS as OpenAPI SoT
  participant App as Validation schemas

  Dev->>CI: PR
  CI->>OAS: breaking change detect
  CI->>App: compatibility check Zod↔OAS
  CI-->>Dev: fail if drift
```

---

## 10. Mermaid Diagrams

### 10.1 Control vs data routing (same origin MVP)

```mermaid
flowchart TB
  Edge --> API
  API -->|/v1/orgs /api-keys /auth /billing| Control
  API -->|/v1/projects/{id}/jobs /queues /workers| Data
```

Later enterprise may split hosts; gateway routes by path prefix.

### 10.2 Trust zones

```mermaid
flowchart LR
  Internet --> EdgeZone
  EdgeZone --> DMZ[Ingress]
  DMZ --> Private[Service network]
```

---

## 11. Database

Gateway is **stateless**. No gateway-owned business database.

| Store | Use at edge/app |
|-------|-----------------|
| Redis | Fine rate limits (app); optional edge provider counters |
| Postgres | Auth verify SoR (app) — not at Cloudflare Worker unless enterprise design |

Phase 3 does not create “gateway tables.”

---

## 12. Interfaces

```ts
// Edge is config, not TS — app middleware contracts:

interface RequestContext {
  requestId: string;
  traceparent?: string;
  authorization?: string;
  idempotencyKey?: string;
  clientIp: string;
  path: string;
  method: string;
}

interface EdgeRateLimitPolicy {
  key: 'ip' | 'ip+path';
  limit: number;
  windowSeconds: number;
}

interface OriginRoute {
  host: 'api';
  pathPrefix: '/v1/';
  service: 'apps/api';
  timeoutMs: number; // e.g. 30_000 enqueue-ish
}
```

---

## 13. API Design (boundary)

### 13.1 Versioning

- Public API version in path: `/v1/...` (`JOBINN-P1-09`).
- Gateway must not strip version segments.
- Future `/v2` introduced as additive route; sunset headers per standards.

### 13.2 OpenAPI gateway alignment

| Rule | Detail |
|------|--------|
| SoT | OpenAPI 3.1 document in repo |
| Gateway | Must not expose routes absent from OpenAPI (prevent shadow APIs) |
| Errors | Problem+JSON; edge should use JSON error templates for API host |
| SDK | Generated against SoT — gateway cannot rename fields |

### 13.3 CORS

- API host: restrictive CORS; SDK/server-side primary.
- Dashboard host: may call API with credentialed CORS allowlist of `app.` origin only.

### 13.4 Pagination / Idempotency

Gateway forwards `cursor` query and `Idempotency-Key` unchanged; semantics enforced in app.

---

## 14. Events

Gateway does not emit domain events. It may emit **edge logs/metrics** (request count, 429s, WAF blocks) to the observability backend.

Auth failures still logged in app with redaction; correlate via `X-Request-Id`.

---

## 15. Security

| Control | Notes |
|---------|-------|
| TLS 1.2+ | Disable weak ciphers via provider defaults hardened |
| HSTS | On API and app hosts |
| WAF | OWASP CRS-like managed rules; tune false positives on JSON APIs |
| DDoS | Provider L3/L4/L7 |
| Bot management | Especially on auth endpoints |
| Header allowlist | Avoid trusting client-supplied `X-Forwarded-For` without edge spoofing protection |
| Secrets | Never at edge config plaintext in git |
| PC-07 | Edge RL is not tenant isolation — app still enforces |
| Webhooks | Signature verify in app; optional IP allowlist at edge |
| Admin paths | No public debug endpoints |

Fail closed: missing/invalid bearer on protected routes → 401, not guest access.

---

## 16. Performance

| Topic | Guidance |
|-------|----------|
| Keep-alive | Enable to origins |
| Timeouts | Edge timeout ≥ app timeout; document values |
| Body size | Edge max body ≈ app max payload (+ margin); reject early |
| Compression | Enable for JSON GETs; beware POST CPU |
| Anycast | Prefer provider anycast for global clients; MVP single region origin OK |
| Hot path | Enqueue must not traverse heavy plugin chains |

Benchmark gate: edge overhead should not dominate enqueue p50.

---

## 17. Testing

| Test | Layer |
|------|-------|
| TLS cert expiry monitoring | Ops |
| WAF bypass regression | Security |
| 429 edge vs 429 app distinguishable via headers/body | Integration |
| Request ID echoed | Contract |
| CORS dashboard allowlist | Integration |
| OpenAPI route inventory vs ingress allowlist | CI |
| Chaos: origin down → clean 502/503 JSON | Integration |

---

## 18. Future Expansion

| Expansion | Approach |
|-----------|----------|
| Kong/Envoy insert | Path-based virtual hosts; mTLS to api |
| Split control/data hosts | `control.api.` / `data.api.` DNS |
| Edge auth verification | Cache key hashes at edge carefully — revoke story mandatory |
| Customer dedicated egress IPs | Enterprise networking pack |
| Geographic blocking | Edge rules; compliance-driven |
| HTTP/3 | Provider enable when stable |

---

## 19. Implementation Order

1. Choose provider (Cloudflare **or** cloud LB+WAF) in Phase 8 ADR citing this doc.
2. DNS + TLS for `api` and `app`.
3. Ingress to `apps/api`; health checks.
4. Edge RL coarse defaults.
5. WAF managed ruleset in monitor then enforce.
6. App middleware: request-id, auth, fine RL, validation, Problem+JSON.
7. CI OpenAPI alignment checks.
8. Document enterprise insert points for Envoy/Kong.
9. Only then consider edge key-auth offload.

---

## 20. Review Checklist

- [x] Purpose ties gateway to PC-01 and OpenAPI SoT
- [x] Goals include TLS, RL, request ID, upgrade path
- [x] Scope excludes mesh/GraphQL
- [x] Requirements distinguish edge vs app duties
- [x] ADR compares Kong/Envoy/cloud LB/custom Node
- [x] MVP selection: cloud LB+WAF/Cloudflare + ingress + app middleware
- [x] Enterprise path to Kong/Envoy recorded
- [x] Folder structure for future IaC noted
- [x] Component hierarchy clear
- [x] Data flow + header contract listed
- [x] Sequences for auth enqueue and RL layers
- [x] Mermaid routing and trust zones present
- [x] Database: gateway stateless affirmed
- [x] Interfaces for policies sketched
- [x] API Design versioning/CORS/OpenAPI rules set
- [x] Events: edge metrics only
- [x] Security WAF/HSTS/PC-07 noted
- [x] Performance timeouts/body limits
- [x] Testing includes OpenAPI inventory CI
- [x] Future expansion without app rewrite
- [x] Implementation order Phases 4/8 aligned
- [x] Phase 0/1 citations present

---

## 21. Deep Dive — Why not a custom Node gateway

Building a Node reverse proxy feels attractive (“one repo, one language”). It fails the Cloudflare/Stripe test:

1. **DDoS and cert automation** are specialized.
2. You inherit CVE surface for HTTP parsing at the true edge.
3. Horizontal scale of L7 parsers is a distraction from PC-01.
4. WAF rulesets lag managed providers.

Thin **in-app middleware** is appropriate; **custom edge** is not the MVP origin.

### 21.1 Kong/Envoy when justified

Triggers to upgrade:

- Enterprise mTLS to origins
- Complex canary / weighted routes across `control-api`/`data-api`
- Centralized plugin policies across many services
- Compliance needing gateway audit features beyond Cloudflare logs

Until then, managed edge + Ingress is enough.

### 21.2 Auth at edge vs app

Edge API-key validation can shave latency but complicates **instant revoke** (PC-07). MVP keeps verify in Identity use cases with Redis cache; edge only forwards Bearer. Enterprise edge auth must subscribe to `api_key.revoked` or short TTL with acceptable stolen-key window documented.

### 21.3 Problem+JSON at the edge

Default cloud LB 502 HTML pages break SDKs. Configure JSON error responses on the API hostname or translate at a tiny edge worker **only** for gateway errors — never for application Problem+JSON already returned.

### 21.4 Dashboard vs API

Mixing SPA and API on one host complicates caching and WAF. Prefer separate hosts. Dashboard uses session cookies; API uses Bearer keys — different CSRF/CORS postures.

### 21.5 Alignment with fail-closed validation

Gateway body size limits are a first fail-closed gate; app schema validation is the second. Both required (`JOBINN-P1-08`). Neither replaces the other.

### 21.6 Rate limit headers

When app returns 429, include standard rate limit headers per `JOBINN-P1-09`. Edge 429s should also expose Retry-After where possible so SDK backoff works uniformly.

---

## 22. Appendix — Route allowlist seed (edge)

| Path prefix | Origin | Notes |
|-------------|--------|-------|
| `/v1/` | apps/api | Public REST |
| `/internal/webhooks/stripe` | apps/api | Stricter WAF; no browser |
| `/healthz` | apps/api | Probe; may be internal-only |
| `/` on app host | dashboard CDN | SPA |

Exact inventory locked to OpenAPI in Phase 4.

---



---

## 22. Provider Selection Notes (Phase 8 input)

### 22.1 Cloudflare-shaped edge

| Pros | Cons |
|------|------|
| Anycast, WAF, bot, easy TLS | Vendor rules DSL; origin authenticity needs care |
| Workers optional for JSON 502 translation | Risk of putting business logic in Workers — **forbid** |

### 22.2 AWS ALB + AWS WAF + EKS/ECS Ingress

| Pros | Cons |
|------|------|
| Deep AWS integration | Multi-AZ config verbosity |
| Familiar enterprise | Less global anycast than CF without CloudFront |

### 22.3 GCP/Azure analogs

Acceptable if team standard; same responsibility split applies.

**Phase 2 does not hard-pick Cloudflare vs AWS**; it hard-picks **managed edge+WAF+LB class** over Kong/Envoy/custom Node for MVP.

---

## 23. Origin Authentication

| Mode | MVP | Enterprise |
|------|-----|------------|
| Public origin + secrets only in app | Common bootstrap | Tighten |
| Cloudflare authenticated origin pulls / mTLS | Recommended soon | Standard |
| VPC-only origins + private link | Optional | Preferred for enterprise |

Gateway upgrade to Envoy/Kong often coincides with mTLS to origins.

---

## 24. Error Mapping Table

| Edge condition | HTTP | Body |
|----------------|------|------|
| WAF block | 403 | JSON problem if configured |
| Edge RL | 429 | Retry-After |
| Origin down | 502/503 | JSON problem template |
| Origin timeout | 504 | JSON problem template |
| App auth fail | 401 | App Problem+JSON `JOBINN-AUTH-*` |
| App RL | 429 | App Problem+JSON `JOBINN-RATE-*` |

SDK must parse Problem+JSON; gateway must not return HTML on `api` host.

---

## 25. Canary & Blue/Green (edge view)

MVP: Ingress weighted pods.

Enterprise gateway:

```text
/v1/* → 95% api-stable, 5% api-canary
```

Header `X-Jobinn-Canary: 1` optional sticky for internal testers. Domain packages unaware.

---

## 26. Threat Model (edge-focused)

| Threat | Mitigation |
|--------|------------|
| Credential stuffing on auth | Bot + RL + lockout policies |
| Volumetric DDoS | Provider |
| Expensive enqueue floods | Edge + project RL + payload limits |
| Cache poisoning | No shared caches for authenticated GETs without vary rules |
| Host header attacks | Explicit virtual host allowlist |
| TRACE/debug methods | Disable |

Aligns with `JOBINN-P1-10`.

---

## 27. SLA / Budget Interaction

Gateway budgets are **overhead** on product SLOs:

```text
enqueue_total ≈ edge + ingress + app + pg
```

If edge p99 > 20ms sustained regionally, investigate WAF rules or cold paths — do not “fix” by skipping auth.

---

## 28. Extended Review Checklist

- [x] Provider class accepted; concrete vendor left to Phase 8
- [x] Business logic in edge workers forbidden
- [x] Origin auth roadmap accepted
- [x] Error mapping table accepted by DX/SDK
- [x] Canary header reserved
- [x] Edge threat model reviewed with security
- [x] HTML error pages banned on api host



---

## 29. Path Routing Table (normative seed)

| Prefix | Plane | Auth expectation |
|--------|-------|------------------|
| `/v1/auth` | Control | Public + strict RL |
| `/v1/orgs` | Control | Session |
| `/v1/projects/*/api-keys` | Control | Session RBAC |
| `/v1/projects/*/jobs` | Data | Bearer API key or session |
| `/v1/projects/*/queues` | Data | Bearer/session |
| `/internal/webhooks/*` | Control | Signature; not Bearer user |
| `/healthz` | Platform | Probe; no auth |

Gateway allowlists these families; unknown prefixes → 404 without origin bypass.

---

## 30. SDK Interaction Notes (PC-01)

The TypeScript SDK should:

1. Target `api` host only.
2. Send Bearer + optional Idempotency-Key.
3. Treat gateway 429/503 with Retry-After like app 429s.
4. Never talk to Redis/Postgres.
5. Surface `X-Request-Id` in errors for support.

Gateway architecture exists to make that thin client safe.

---

## 31. Compliance Hooks

| Need | Edge contribution |
|------|-------------------|
| Audit | Access logs with request id (no secrets) |
| Residency | Single region origin MVP; geo DNS later P2-15 |
| Pen test | WAF + origin hardening |
| Status page | Separate from api host |

**End of JOBINN-P2-05**
