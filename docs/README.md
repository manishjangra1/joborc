# JobOrc — Internal Engineering Docs

**Product:** JobOrc — the easiest background job platform for developers  
**North-star DX:** `await jobs.enqueue(...)` — everything else is automatic  

> **Integrating JobOrc as a user?** Use the public docs instead:  
> **[`../user-docs/README.md`](../user-docs/README.md)** — setup, quickstart, SDK, API, self-hosting.  
> This `/docs` tree is internal engineering reference for maintaining and extending the platform.

---

## Start here

| Doc | Audience |
|-----|----------|
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | System architecture, C4, lifecycle flows |
| [`PRODUCTION_DEPLOYMENT_GUIDE.md`](./PRODUCTION_DEPLOYMENT_GUIDE.md) | Shipping / production packing |
| [`../user-docs/README.md`](../user-docs/README.md) | Public integration docs |

---

## Directory map

```text
/docs
├── ARCHITECTURE.md          Living system architecture guide
├── PRODUCTION_DEPLOYMENT_GUIDE.md
├── 01-engineering/          Coding, API, security, git standards
├── 02-architecture/         Control/data plane, queues, workers, deploy
├── 03-database/             Schemas, indexes, retention, migrations
├── 04-backend/              Service specs (auth, jobs, workers, …)
├── 05-frontend/             Design system + dashboard page specs
├── 06-sdk/                  Node/TS SDK contracts
├── 07-cli/                  CLI architecture & commands
├── 08-devops/               Docker, k8s, CI/CD, ops
├── 09-testing/              Test strategy & quality gates
└── 10-security/             Threat models, AuthZ, secrets, pentest
```

---

## Global engineering rules (summary)

- Clean Architecture, DDD, SOLID, DI, configuration-driven
- Event-driven where appropriate; outbox where needed
- Horizontal scale, cloud-native, observable, secure by default
- Zero business logic in controllers
- Design system before pages; tokens before components before screens

---

## Product vision one-liner

> JobOrc makes durable background work as easy as a function call: developers enqueue; the platform schedules, retries, observes, and scales.
