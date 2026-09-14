# JobOrc — Engineering Documentation

**Product:** JobOrc — the easiest background job platform for developers  
**North-star DX:** `await jobs.enqueue(...)` — everything else is automatic  

> **Integrating JobOrc as a user?** Use the public docs instead:  
> **[`../user-docs/README.md`](../user-docs/README.md)** — setup, quickstart, SDK, API, self-hosting.  
> This `/docs` tree is internal engineering specification (architecture, RFCs, phase packs).

---

## Purpose

This folder is **enterprise-grade engineering documentation** for building and extending the JobOrc platform. Another senior engineer must be able to implement from these documents **without inventing architecture**.

Comparable engineering quality targets: Vercel, Stripe, Supabase, Trigger.dev, Inngest, GitHub, Cloudflare, Linear.

---

## Documentation Process (Non-Negotiable)

```mermaid
flowchart LR
  A[Phase 0 Product] --> B[Phase 1 Standards]
  B --> C[Phase 2 Architecture]
  C --> D[Phase 3 Database]
  D --> E[Phase 4 Backend Services]
  E --> F[Phase 5 Design System]
  F --> G[Phase 6 UI/UX]
  G --> H[Phase 7 SDK]
  H --> I[Phase 8 CLI]
  I --> J[Phase 9 DevOps]
  J --> K[Phase 10 Testing]
  K --> L[Phase 11 Enterprise]
  L --> M[Phase 12 AI Coding Prompts]
  M --> N[Implementation]
```

| Rule | Detail |
|------|--------|
| Docs before code | No implementation until the owning phase docs are complete |
| No architectural improvisation | Implementers follow approved docs; open RFCs for gaps |
| Reference, don’t redefine | Later phases cite earlier docs by path |
| Depth over summary | Every doc includes decisions, tradeoffs, diagrams, interfaces, validation, errors, tests, security, scale, extensibility |
| Configurability | Never hardcode; everything modular, replaceable, DI-ready |

---

## Directory Map

```text
/docs
├── 00-product/          Phase 0 — Vision & Foundation
├── 01-engineering/      Phase 1 — Engineering Standards
├── 02-architecture/     Phase 2 — High-Level Architecture
├── 03-database/         Phase 3 — Database Design
├── 04-backend/          Phase 4 — Backend Services (one folder per service)
├── 05-frontend/         Phase 5–6 — Design System + UI/UX
├── 06-sdk/              Phase 7 — SDK
├── 07-cli/              Phase 8 — CLI
├── 08-devops/           Phase 9 — DevOps
├── 09-testing/          Phase 10 — Testing
├── 10-security/         Phase 10/11 cross-cutting security
├── 11-enterprise/       Phase 11 — Enterprise
└── 12-prompts/          Phase 12 — Implementation prompts (code generation starts here)
```

---

## Phase Status

| Phase | Folder | Status | Gate |
|-------|--------|--------|------|
| 0 Vision & Foundation | `00-product/` | **Ready for Phase 1** (authorized 2026-09-09) | Complete |
| 1 Engineering Standards | `01-engineering/` | **Complete / Approved** | Cleared 2026-09-09 |
| 2 High-Level Architecture | `02-architecture/` | **Complete / Approved** | Cleared 2026-09-09 |
| 3 Database Design | `03-database/` | **Complete / Approved** | Cleared 2026-09-09 |
| 4 Backend Services | `04-backend/` | **Complete / Approved** | Cleared 2026-09-09 |
| 5 Design System | `05-frontend/design-system/` | **Complete / Approved** | Cleared 2026-09-09 |
| 6 UI/UX Screens | `05-frontend/pages/` | **Complete / Approved** | Cleared 2026-09-09 |
| 7 SDK | `06-sdk/` | **Complete / Approved** | Cleared 2026-09-09 |
| 8 CLI | `07-cli/` | **Complete / Approved** | Cleared 2026-09-09 |
| 9 DevOps | `08-devops/` | **Complete / Approved** | Cleared 2026-09-09 |
| 10 Testing | `09-testing/` | **Complete / Approved** | Cleared 2026-09-09 |
| 11 Enterprise | `11-enterprise/` | **Complete / Approved** | Cleared 2026-09-09 |
| 12 AI Coding Prompts | `12-prompts/` | **Wave P12-A authorized** — 2026-09-09 (packs 00–07) | Per-module human auth (`Implement <module>`) still required before code |

---

## Global Engineering Rules (Summary)

Full detail lives in Phase 1. Until then, treat these as binding:

- Clean Architecture, DDD, SOLID, DI, configuration-driven
- Event-driven where appropriate; Outbox where needed
- Horizontal scale, cloud-native, observable, secure by default
- Zero business logic in controllers
- Design system before pages; tokens before components before screens
- No temporary implementations, no hardcoded secrets/URLs/limits

---

## How to Use This Repo in Cursor Sessions

1. Paste the **Master Prompt** (Principal Architect / docs-only mode).
2. State the **phase and document** to generate or revise.
3. Require citations to prior approved docs under `/docs/...`.
4. Refuse code until Phase 12 prompts reference approved specs.

### Master Prompt Location

Session start prompt is mirrored in [`MASTER_PROMPT.md`](./MASTER_PROMPT.md).

---

## Document Template (Required Sections)

Every substantive document must include:

1. Purpose  
2. Goals  
3. Scope  
4. Requirements  
5. Architecture  
6. Folder Structure (when applicable)  
7. Component Hierarchy (when applicable)  
8. Data Flow  
9. Sequence Diagrams  
10. Mermaid Diagrams  
11. Database (when applicable)  
12. Interfaces  
13. API Design (when applicable)  
14. Events (when applicable)  
15. Security  
16. Performance  
17. Testing  
18. Future Expansion  
19. Implementation Order  
20. Review Checklist  

---

## Review Checklist (All Phases)

- [ ] Decisions include alternatives and explicit selection rationale  
- [ ] Mermaid diagrams present for architecture / flows  
- [ ] Interfaces and validation rules specified  
- [ ] Error handling and observability covered  
- [ ] Security and multi-tenancy considered  
- [ ] Scalability and failure modes documented  
- [ ] Extensibility / replaceability called out  
- [ ] No implementation code unless Phase 12 explicitly requested  
- [ ] Cross-links to dependent docs are valid  

---

## Product Vision One-Liner

> JobOrc makes durable background work as easy as a function call: developers enqueue; the platform schedules, retries, observes, and scales.
