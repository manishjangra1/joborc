# Notifications Service — API

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-NOTIFICATIONS-API` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md) |

---

## 1. Purpose

HTTP contracts for webhook endpoint management, delivery inspection, email preferences, and admin replay. Thin controllers; use-cases own validation and RBAC.

---

## 2. Goals

Stable `/v1` management APIs; secret shown **once** on create; cursor lists; Problem+JSON errors.

---

## 3. Scope

Customer-facing notification management. Outbound delivery is worker-driven (not a public “send” API for arbitrary email).

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| NA-R01 | `/v1` + OpenAPI SoT |
| NA-R02 | `Idempotency-Key` on endpoint create |
| NA-R03 | Secret plaintext only in create/rotate response |
| NA-R04 | Org admin for mutations; member read deliveries optional |

---

## 5. Architecture

```mermaid
flowchart LR
  DASH[Dashboard] --> API[NotificationsController]
  API --> UC[UseCases]
  UC --> REG[EndpointRegistry]
  UC --> DEL[DeliveryQuery]
```

---

## 6. Endpoints

| Method | Path | Notes |
|--------|------|-------|
| POST | `/v1/organizations/{org_id}/webhook-endpoints` | Create; returns `secret` once |
| GET | `/v1/organizations/{org_id}/webhook-endpoints` | Cursor list |
| GET | `/v1/organizations/{org_id}/webhook-endpoints/{id}` | Metadata; secret last4 only |
| PATCH | `/v1/organizations/{org_id}/webhook-endpoints/{id}` | URL, filters, enabled |
| POST | `/v1/organizations/{org_id}/webhook-endpoints/{id}/rotate-secret` | New secret; dual-sign grace |
| DELETE | `/v1/organizations/{org_id}/webhook-endpoints/{id}` | Revoke |
| GET | `/v1/organizations/{org_id}/webhook-endpoints/{id}/deliveries` | Attempt history |
| POST | `/v1/organizations/{org_id}/webhook-endpoints/{id}/deliveries/{delivery_id}/replay` | Admin replay |
| GET/PUT | `/v1/organizations/{org_id}/notification-preferences` | Email toggles |

### Create body sketch

```json
{
  "url": "https://example.com/hooks/joborc",
  "description": "Prod failures",
  "event_types": ["joborc.jobs.job.failed.v1", "joborc.billing.spend_limit.hit.v1"],
  "project_id": null
}
```

### Errors

| Code | HTTP |
|------|------|
| `JOBORC-VALIDATION-*` | 400 |
| `JOBORC-WEBHOOK-URL-INVALID` | 400 (non-HTTPS / SSRF) |
| `JOBORC-FORBIDDEN` | 403 |
| `JOBORC-NOT-FOUND` | 404 |
| `JOBORC-CONFLICT-IDEMPOTENCY` | 409 |

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| Project-optional endpoints | Org-level default + optional project filter | Simpler MVP |
| No public “test ping” without authz | Authenticated `POST .../test` **Should** | DX; defer if time |

Optional Growth: `POST .../webhook-endpoints/{id}/ping` sends signed test event.

---

## 8. Review Checklist

- [x] Secret once-only documented
- [x] SSRF rejection code stable
- [x] Cursor pagination on lists
- [x] Idempotency on create
- [x] OpenAPI examples include signature headers for **outbound** docs link
- [x] RBAC admin vs member
- [x] Thin controllers

---

**End of JOBORC-P4-NOTIFICATIONS-API**
