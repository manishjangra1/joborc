# Phase 10/11 — Security (Cross-Cutting)

| Field | Value |
|-------|-------|
| **Status** | **Not started** (enterprise threat-model packs deferred to Phase 11 authorization) |
| **Depends on** | Phase 1 security standards, Phase 0 enterprise scope |
| **Related** | [`../11-enterprise/`](../11-enterprise/) · **Security testing (how we TEST):** [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) |

## Purpose

Centralize threat models, secure defaults, key management, tenancy isolation proofs, and security review packets referenced by all service docs.

**Split of ownership**

| Concern | Where |
|---------|-------|
| Automated tenancy/authz/secret-leakage/SAST **test suites** | [`../09-testing/09-security-testing.md`](../09-testing/09-security-testing.md) (Phase 10) |
| Full STRIDE threat models, pentest SoWs, enterprise review packets | This folder — **Phase 11 authorization** |

## Planned Documents

Threat Models · Secure Defaults · AuthZ Matrix · Secrets Lifecycle · Supply Chain · Vulnerability Management · Penetration Test Scope · Security Review Packet for Enterprise

## Exit Criteria

- [ ] Threat model covers enqueue→execute→observe path
- [ ] Multi-tenant isolation controls enumerated and testable (consume P10-09 suite IDs)
