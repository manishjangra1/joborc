# Phase 9 — DevOps

| Field | Value |
|-------|-------|
| **Status** | **In progress** — authorized 2026-09-09 |
| **Depends on** | Phase 2 deployment topology (`JOBINN-P2-14`), multi-region design (`JOBINN-P2-15`), Phase 4 services, Phase 0 SLOs, Phase 1 security, Phase 3 retention/backup clarity |
| **Blocks** | Phase 10 Testing depth for ops; Phase 12 infra/implement prompts |
| **Index** | [`00-index.md`](./00-index.md) |

## Purpose

Enterprise-grade **operations documentation** for Jobinn on the approved MVP topology (EKS, RDS Postgres SoR, Redis coordination, S3, Secrets Manager + IRSA). Specs are markdown/Mermaid only — **no real secrets**, **no IaC repository dump**.

## Document Catalog

| Doc | Topic | Status |
|-----|-------|--------|
| [`00-index.md`](./00-index.md) | Phase catalog & exit framing | **Draft** |
| [`01-environments.md`](./01-environments.md) | Env ladder & promotion | **Draft** |
| [`02-docker.md`](./02-docker.md) | Images, SBOM, non-root | **Draft** |
| [`03-kubernetes.md`](./03-kubernetes.md) | EKS layouts, probes, PDBs | **Draft** |
| [`04-cicd.md`](./04-cicd.md) | CI/CD promote pipelines | **Draft** |
| [`05-monitoring.md`](./05-monitoring.md) | Alerts, SLO burn, runbooks | **Draft** |
| [`06-scaling.md`](./06-scaling.md) | HPA / capacity signals | **Draft** |
| [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) | Rolling default, blue/green/canary, flags, rollback | **Draft** |
| [`08-secrets-certificates.md`](./08-secrets-certificates.md) | Secrets Manager, IRSA, TLS, rotation | **Draft** |
| [`09-backup.md`](./09-backup.md) | Postgres PITR, Redis non-SoR, S3 versioning, drills | **Draft** |
| [`10-disaster-recovery.md`](./10-disaster-recovery.md) | RPO/RTO vs product SLOs, failover, game days | **Draft** |
| [`11-multi-region-ops.md`](./11-multi-region-ops.md) | P2-15 active-passive + pin; DNS; MVP anti-corners | **Draft** |
| [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) | Hardening, NetworkPolicy, supply chain, audit, SOC2 hooks | **Draft** |

## Normative citations (phase-wide)

| Concern | Cite |
|---------|------|
| Topology, rolling/blue-green, SM + IRSA | [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md) |
| Active-passive, pin, MR-C1 RPO≈0 home region | [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) |
| Product retention ≠ PITR | [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) |
| ACK RPO≈0, availability | [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) |
| Secure defaults / SCA | [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) |

## Exit Criteria

- [ ] Production topology runnable from docs alone
- [ ] DR RPO/RTO aligned with product SLOs (`00-product/14-success-metrics.md`)
- [ ] Secrets never in images/repos — patterns only
- [ ] Docs 00–12 review checklists completed and approved
- [ ] Phase gate: Complete / Approved only after parent checklist green
