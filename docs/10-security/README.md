# Phase 10/11 — Security (Cross-Cutting)

| Field | Value |
|-------|-------|
| **Status** | **Complete / Approved** — checklists green (2026-09-09) |
| **Authorized with** | Phase 11 (2026-09-09) |
| **Depends on** | P1 security, P0 enterprise scope, P10 security testing |
| **Related** | [`../11-enterprise/`](../11-enterprise/) · Testing: [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) |

## Purpose

Centralize threat models, secure defaults, AuthZ matrix, secrets/supply chain, vulnerability/pentest scope, and enterprise security review packets.

## Ownership split

| Concern | Where |
|---------|-------|
| Automated security **test suites** | [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) |
| STRIDE / pentest / review packets | **This folder** |

## Document Catalog

| Doc | Topic | Status |
|-----|-------|--------|
| [`00-index.md`](./00-index.md) | Index | **Approved** |
| [`01-threat-models.md`](./01-threat-models.md) | STRIDE enqueue→execute→observe | **Approved** |
| [`02-secure-defaults-authz-matrix.md`](./02-secure-defaults-authz-matrix.md) | Defaults + AuthZ | **Approved** |
| [`03-secrets-supply-chain.md`](./03-secrets-supply-chain.md) | Secrets + supply chain | **Approved** |
| [`04-vulnerability-pentest.md`](./04-vulnerability-pentest.md) | Vuln mgmt + pentest SoW | **Approved** |
| [`05-enterprise-security-review-packet.md`](./05-enterprise-security-review-packet.md) | Buyer review binder | **Approved** |

## Exit Criteria

- [x] Threat model covers enqueue→execute→observe
- [x] Multi-tenant isolation controls enumerated and linked to P10-09 suite IDs
- [x] All review checklists green
