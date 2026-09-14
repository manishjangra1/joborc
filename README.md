# JobOrc

The easiest background job platform for developers.

```text
await jobs.enqueue(...)
```

## Documentation first

This repository is in a **documentation-only** phase. Implementation code is not generated until Phase 12 prompts cite approved specs under `/docs`.

Start here: **[`docs/README.md`](./docs/README.md)**

Session prompt: **[`docs/MASTER_PROMPT.md`](./docs/MASTER_PROMPT.md)**

### Current status

| Phase | Status |
|-------|--------|
| Phase 0 — Vision & Foundation | **Ready / authorized** |
| Phase 1 — Engineering Standards | **Complete / Approved** |
| Phase 2 — High-Level Architecture | **Complete / Approved** |
| Phase 3 — Database Design | **Complete / Approved** |
| Phase 4 — Backend Services | **Complete / Approved** |
| Phase 5 — Design System | **Complete / Approved** |
| Phase 6 — UI/UX Screens | **Complete / Approved** |
| Phase 7 — SDK | **Complete / Approved** |
| Phase 8 — CLI | **Complete / Approved** |
| Phase 9 — DevOps | **Complete / Approved** |
| Phase 10 — Testing | **Complete / Approved** |
| Phase 11 — Enterprise (+ `10-security/`) | **Complete / Approved** |
| Phase 12 — AI Coding Prompts | **Complete / Approved**

### Next action

Phase 12 prompt-pack generation in progress. Implementation still requires **per-module** authorization after packs exist.

---

## 🚀 Realistic Developer Sample & End-to-End Testing

A realistic external developer reference integration representing an E-Commerce backend service (*ShopFlow Commerce*) is located in a dedicated sibling directory:

👉 **[`joborc-sample-app`](../joborc-sample-app)**

It demonstrates:
- **PC-01 Hero Enqueue**: `await jobs.enqueue('order.confirmation', ...)`
- **Business Idempotency**: Safe checkout payment deduplication with `Idempotency-Key`
- **Delayed Execution**: Scheduled customer fulfillment reminders
- **Heavy Task Heartbeats**: Long-running invoice PDF generation with atomic lease renewal (`ctx.heartbeat()`)
- **Worker Execution**: Multi-queue worker polling across `orders-critical`, `notifications`, and `default` queues
- **Retries & DLQ**: Transient ERP network backoffs and non-retryable Dead Letter Queue dispatch
- **Cron Scheduling**: Programmatic recurring analytics schedule management

### Run Sample End-to-End Tests:
```bash
# Automated end-to-end integration test against local JobOrc API
pnpm test:sample

# Webhook signature verification and dispatch test
pnpm test:webhook
```

---

## 📦 Production Deployment & Client Shipping Guide

For step-by-step instructions on deploying the JobOrc platform to production clusters and shipping to clients (secrets, database migrations, reverse proxies, and SDK publishing), refer to:

👉 **[`docs/PRODUCTION_DEPLOYMENT_GUIDE.md`](./docs/PRODUCTION_DEPLOYMENT_GUIDE.md)**

---

## 💼 Pitch, Commercialization & Investment Memo

For investor pitch decks, customer value propositions, competitive comparisons, and financial models, refer to:

👉 **[`docs/PITCH_AND_COMMERCIALIZATION_GUIDE.md`](./docs/PITCH_AND_COMMERCIALIZATION_GUIDE.md)**



