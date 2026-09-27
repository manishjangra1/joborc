# JobOrc Admin Panel

## Production-Grade Master Implementation Plan

**Scope:** Complete and harden the authenticated JobOrc Admin Panel under `/app/*`
**Frontend:** `apps/dashboard`
**Backend:** `apps/api` public `/v1` APIs
**Architecture:** API-first + Clean/Hexagonal Architecture
**Design System:** Ash & Lime
**Priority Model:** P0 → P3
**Planning Principle:** Complete and harden the existing platform before introducing new products or parallel architectures.

---

# 1. Executive Summary

JobOrc already has the majority of the Admin Panel surface implemented: authentication, workspace selection, overview, jobs, queues, workers, DLQ, metrics, schedules, webhooks, API keys, organizations, billing, and settings. The primary objective is therefore **not to build a new dashboard**, but to make the existing one complete, consistent, secure, testable, maintainable, and production-grade.

The implementation must:

1. Preserve the existing **Next.js App Router + BFF + `/v1` API** architecture.
2. Never allow the browser to access internal/operator APIs.
3. Never introduce a second admin/control plane.
4. Never put business logic inside React.
5. Use the existing domain → application → infrastructure → controller layering.
6. Use reusable components, configuration-driven labels/routes, shared contracts, and standardized API handling.
7. Eliminate hardcoded production values, fake metrics, duplicated UI patterns, and feature-specific architectural exceptions.
8. Complete API/UI contract alignment.
9. Harden authorization, tenant isolation, error handling, idempotency, secrets handling, and mutation reconciliation.
10. Establish comprehensive unit, integration, contract, boundary, accessibility, and Playwright E2E coverage.
11. Treat SSE, enterprise RBAC, audit UI, command palette, and other enhancements as controlled workstreams rather than reasons to redesign the dashboard.

The final product should feel like a single cohesive system rather than a collection of independently implemented pages.

---

# 2. Non-Negotiable Engineering Principles

## 2.1 No hardcoding

No production feature may hardcode:

* API URLs
* route definitions
* navigation labels
* permission names
* organization/project identifiers
* metric values
* status definitions
* queue states
* job states
* billing plans
* feature flags
* environment-specific configuration
* user-facing copy that belongs in configuration
* colors
* spacing values
* arbitrary breakpoints
* API paths
* retry intervals
* pagination defaults
* table column definitions where configuration is appropriate

The existing architecture already explicitly requires configuration-driven copy and tokens-only visual values.

### Required pattern

Prefer:

```text
config/
  navigation.ts
  copy.ts
  permissions.ts
  routes.ts
  feature-flags.ts
  table-config.ts
```

and:

```text
tokens/
  colors
  spacing
  typography
  radii
  motion
```

over feature-specific literals.

### Exception

A literal is acceptable only when it represents an actual invariant of the protocol/domain and cannot reasonably be configuration.

Examples:

* HTTP methods
* RFC media types
* cryptographic algorithm identifiers
* database migration identifiers
* protocol-defined headers

Even then, centralize repeated values.

---

# 3. Architecture Constraints

The following architecture is binding.

## 3.1 Dependency direction

```text
domain
   ↓
application
   ↓
infrastructure
   ↓
apps/api
   ↓
public /v1 API
   ↓
dashboard BFF
   ↓
dashboard features
   ↓
UI components
```

The documented dependency law is:

```text
domain-* ← application-* ← infra-* ← apps/*
```

Domain packages must remain framework-independent, while application packages must depend on ports rather than concrete infrastructure.

---

# 4. Browser/API Boundary

The browser must communicate exclusively through:

```text
Browser
   ↓
/api/proxy/*
   ↓
Public /v1 API
```

The BFF must remain a **thin transport boundary**.

It may:

* forward authentication
* forward tenant headers
* forward idempotency keys
* normalize transport concerns
* block forbidden paths

It must not:

* implement business rules
* calculate billing entitlements
* perform retry logic
* make authorization decisions independently
* query the database
* call domain services directly
* expose internal operator APIs

This follows the existing BFF architecture.

---

# 5. Tenant Isolation

Every project-scoped operation must carry:

```text
organizationId
projectId
```

through the established tenant mechanism.

Required:

```text
x-organization-id
x-project-id
```

and/or the established nested API path.

Every TanStack Query key must contain tenant identity:

```ts
[
  'jobs',
  organizationId,
  projectId,
  filters
]
```

Never:

```ts
['jobs']
```

for project-scoped data.

This prevents cross-project cache contamination and follows the existing TenantProvider architecture.

---

# 6. Design-System Constraints

The existing **Ash & Lime** system is authoritative.

## Required

* Ash/graphite neutrals
* tokenized neon lime brand accent
* Inter
* JetBrains Mono
* border-first surfaces
* low-radius cards
* compact controls
* light/dark/high-contrast themes
* Lucide icons
* standardized shared UI primitives

## Forbidden

* hardcoded feature-specific colors
* glassmorphism
* backdrop blur
* purple SaaS gradients
* arbitrary component styling
* introducing a second visual language
* page-specific design systems

The briefing explicitly establishes Ash & Lime as the current visual system and prohibits hardcoded feature hex values.

---

# 7. Standardized Component Strategy

Before adding new UI, audit whether an existing component can be reused.

## Component hierarchy

```text
@joborc/tokens
      ↓
@joborc/ui
      ↓
apps/dashboard/src/components/ui
      ↓
shared dashboard components
      ↓
feature components
      ↓
pages
```

## Standard primitives

The platform should converge on standardized versions of:

* Button
* IconButton
* Input
* Select
* Combobox
* Checkbox
* Switch
* Tabs
* Dialog
* Drawer
* Sheet
* Tooltip
* DropdownMenu
* Badge
* StatusBadge
* Table
* Pagination
* DataTable
* MetricCard
* MetricStrip
* PageHeader
* FilterBar
* EmptyState
* ErrorState
* Skeleton
* ConfirmDialog
* CopyButton
* CodeBlock
* Timestamp
* Duration
* JobStatus
* PermissionGate
* TenantGate
* DetailPanel
* Timeline
* Toast/notification primitives

Feature pages should compose these rather than create local equivalents.

---

# 8. Standardized Page Architecture

Every Admin Panel page should follow one canonical structure.

```text
Route
  ↓
Tenant gate
  ↓
Feature hooks
  ↓
TanStack Query
  ↓
API client
  ↓
BFF
  ↓
/v1 API
```

UI:

```text
Page
 ├── PageHeader
 │    ├── Title
 │    ├── Description
 │    ├── Refresh
 │    └── Primary Action
 │
 ├── FilterBar
 │
 ├── Metrics / Table / Panels
 │
 ├── DetailPanel
 │
 └── Dialogs
```

The existing canonical page composition already follows this model.

---

# 9. Current-State Assessment

## Already implemented

The current dashboard already contains:

| Area           | Existing capability                                                 |
| -------------- | ------------------------------------------------------------------- |
| Overview       | Metrics, recent jobs, queues, workers, schedules                    |
| Jobs           | Filtering, enqueue, cancellation, replay, detail, timeline/logs     |
| Queues         | List, create, pause/resume, details                                 |
| Workers        | Presence and worker details                                         |
| DLQ            | Listing, details, replay/cancel, replay-all                         |
| Metrics        | Usage overview/charts                                               |
| Schedules      | CRUD-like operations, pause/resume, runs                            |
| Webhooks       | Endpoints, secret creation, deliveries, replay                      |
| API Keys       | Create/list/revoke/rotate                                           |
| Organizations  | Members, invites, projects, ownership                               |
| Billing        | Subscription, usage, spend limits, checkout/portal, invoices        |
| Settings       | Profile, sessions, password, TOTP, appearance, developer            |
| Authentication | Login/signup/magic link/reset/OAuth/invitations/workspace selection |

These are existing surfaces and should be hardened rather than reimplemented.

---

# 10. Gap Matrix

| Feature                   | Backend Gap                            | Frontend Gap              | Priority    |
| ------------------------- | -------------------------------------- | ------------------------- | ----------- |
| Dashboard shell           | Contract hardening                     | Consistency/accessibility | P0          |
| Tenant context            | Isolation verification                 | Cache/query correctness   | P0          |
| Jobs                      | Contract/test coverage                 | UX hardening              | P0          |
| Queues                    | AuthZ/contract verification            | UX consistency            | P0          |
| Workers                   | Permission/error coverage              | State handling            | P0          |
| DLQ                       | Replay correctness/tests               | Polling/live UX           | P0          |
| API Keys                  | Secret lifecycle verification          | Show-once security        | P0          |
| Webhooks                  | Delivery/replay correctness            | Error/empty states        | P0          |
| Organizations             | RBAC enforcement                       | Member/invite UX          | P0          |
| Billing                   | Idempotency/entitlement correctness    | Checkout/portal flows     | P0          |
| Settings                  | Security-flow coverage                 | UX consistency            | P0          |
| API contract              | Drift risk                             | Mapper/client drift       | P0          |
| Error handling            | Problem+JSON consistency               | Standard error states     | P0          |
| E2E                       | Insufficient critical journey coverage | Missing regression safety | P0          |
| SSE                       | Not fully wired                        | Polling currently used    | P1          |
| Enterprise RBAC           | Owner/member currently                 | Role UX absent            | P1          |
| Audit UI                  | Backend/docs gap                       | Not in navigation         | P2          |
| Command palette           | —                                      | Not implemented           | P2          |
| Accessibility             | Partial                                | Needs systematic audit    | P1          |
| Workflows                 | Deferred                               | Deferred                  | P3          |
| Alerts                    | Deferred                               | Deferred                  | P3          |
| Logs explorer             | Deferred                               | Deferred                  | P3          |
| Platform operator console | Intentionally internal                 | Must remain blocked       | P3/non-goal |

The briefing identifies SSE, richer RBAC, audit logs, API/UI contract drift, billing, accessibility/density, command palette, and test coverage as the major planning gaps.

---

# 11. P0 — Production Baseline

## Goal

Make the existing Admin Panel production-safe before adding new functionality.

---

## P0.1 Architecture Audit

### Tasks

* Audit dashboard imports.
* Verify no dashboard code imports domain packages.
* Verify no dashboard code imports `apps/api`.
* Verify BFF is the only browser/API bridge.
* Verify internal endpoints are blocked.
* Verify webhook ingress endpoints are blocked.
* Run dependency-boundary validation.
* Identify duplicated API clients.
* Identify duplicated UI primitives.
* Identify feature-specific utility implementations.
* Identify hardcoded values.
* Identify mock/fallback data.
* Identify direct fetch calls bypassing `apiFetch`.

### Acceptance criteria

* `pnpm test:boundary` passes.
* No browser code accesses `/v1/internal/*`.
* No browser code accesses billing webhook ingress.
* No direct DB access exists in dashboard.
* No duplicate API transport layer exists.

---

# 12. P0.2 Configuration and Hardcoding Elimination

Create/standardize configuration modules.

Recommended structure:

```text
apps/dashboard/src/config/
├── navigation.ts
├── routes.ts
├── copy.ts
├── permissions.ts
├── feature-flags.ts
├── table.ts
├── filters.ts
└── index.ts
```

## Centralize

### Routes

```ts
ROUTES.jobs
ROUTES.queues
ROUTES.workers
ROUTES.deadLetter
...
```

### Navigation

```ts
NAV_SECTIONS
```

### Copy

```ts
COPY.jobs.title
COPY.jobs.empty
COPY.jobs.replay
...
```

### Permissions

```ts
PERMISSIONS.jobs.read
PERMISSIONS.jobs.cancel
PERMISSIONS.jobs.replay
...
```

### Feature flags

Use a typed feature flag abstraction rather than:

```ts
if (true) ...
```

or scattered environment checks.

### Acceptance criteria

No feature page contains repeated product-level labels or route definitions that belong in configuration.

---

# 13. P0.3 API Contract Stabilization

The typed dashboard API client must become the single browser-facing API abstraction.

The existing `lib/api.ts` already covers most APIs, so extend it rather than creating additional clients.

## Required

For every API:

```text
OpenAPI / API contract
       ↓
Controller
       ↓
DTO
       ↓
api.ts method
       ↓
Mapper
       ↓
Feature model
```

Audit:

* request DTOs
* response DTOs
* optional fields
* nullable fields
* pagination
* sorting
* filtering
* error structures
* authorization responses
* mutation semantics
* idempotency

### Acceptance criteria

Every Admin Panel operation has:

* backend endpoint
* typed API method
* mapper where required
* feature hook
* loading state
* empty state
* error state
* mutation invalidation

---

# 14. P0.4 Standard API Error Model

All API errors must use RFC7807 Problem+JSON.

Expected shape:

```ts
type ProblemDetails = {
  type: string
  title: string
  status: number
  detail: string
}
```

Dashboard:

```text
ApiError
   ↓
ProblemDetails
   ↓
standard ErrorState / InlineDanger
```

Never create page-specific error parsing.

### Standard error behavior

| Status | Behavior                          |
| ------ | --------------------------------- |
| 400    | Inline validation/error           |
| 401    | Session expiration/auth flow      |
| 403    | Forbidden state / disabled action |
| 404    | Resource not found                |
| 409    | Conflict                          |
| 422    | Validation                        |
| 429    | Rate-limit messaging              |
| 5xx    | Retryable system error            |

---

# 15. P0.5 Authorization Hardening

Authorization remains server-side.

Controllers must call:

```text
requirePermission(...)
```

The React layer must never become the authorization authority.

Frontend permission checks are strictly UX:

```text
Server says 403
      ↓
UI hides/disables action
```

Never:

```text
UI says user is owner
      ↓
assume server permission
```

The current RBAC implementation is `owner | member`; richer enterprise roles exist in documentation but are not fully implemented.

---

# 16. P0.6 Secrets Security

API keys and webhook secrets follow:

```text
Create
 ↓
Receive plaintext
 ↓
Display exactly once
 ↓
User copies
 ↓
Discard from UI state
```

Never persist secrets in:

* localStorage
* sessionStorage
* URL
* query parameters
* React persistent stores
* analytics payloads
* logs

Rotate follows the same show-once contract.

### Acceptance criteria

After dialog closure or page refresh:

```text
secret === unavailable
```

---

# 17. P0.7 Idempotency

All mutation operations with non-idempotent side effects must use the established idempotency mechanism.

At minimum:

* enqueue
* billing plan changes

as explicitly required by the architecture rules.

Standard client abstraction:

```ts
api.jobs.enqueue({
  idempotencyKey
})
```

The UI should not manually generate keys in multiple places.

Use a shared idempotency utility.

---

# 18. P0.8 Mutation Reconciliation

Every mutation must define:

```text
mutation
 ↓
server response
 ↓
query invalidation OR cache reconciliation
 ↓
UI reflects authoritative server state
```

Avoid arbitrary:

```ts
setTimeout(...)
```

to fake consistency.

Example:

```text
Replay job
 ↓
POST /replay
 ↓
invalidate job
 ↓
invalidate job list
 ↓
invalidate DLQ list
```

The exact invalidation graph should be centralized where practical.

---

# 19. P0.9 Jobs Hardening

Jobs are the primary operational surface.

Existing capabilities:

* filters
* enqueue
* cancel
* replay
* detail
* timeline
* logs

The UI terminology must remain:

```text
Retry
```

while the API operation remains:

```text
/replay
```

as explicitly specified by the project architecture.

## Standardized job components

```text
JobTable
JobFilters
JobStatusBadge
JobDetailPanel
JobTimeline
JobLogs
JobActions
EnqueueDialog
```

Do not duplicate job state presentation across Jobs, Overview, and DLQ.

---

# 20. P0.10 Queue Hardening

Standardize:

```text
QueueTable
QueueStatusBadge
QueueDetailPanel
QueueActions
QueueForm
```

Operations:

* list
* create
* pause
* resume

All actions must be:

* permission checked
* tenant scoped
* API backed
* query invalidated
* error handled
* accessible

---

# 21. P0.11 Worker Hardening

Workers are currently presence-oriented.

Standardize:

```text
WorkerTable
WorkerStatus
WorkerDetail
WorkerHeartbeat
```

Do not infer worker state in React.

The API remains authoritative.

---

# 22. P0.12 Dead-Letter Queue Hardening

DLQ is operationally critical.

Required:

* filtering
* detail
* replay
* cancel
* replay-all
* proper confirmation for destructive/bulk actions
* mutation reconciliation
* error recovery

Replay-all must never be implemented as:

```text
for (...) {
  await replay()
}
```

from the browser.

Bulk behavior belongs in the backend/application layer if it requires transactional/controlled processing.

---

# 23. P0.13 Webhook Hardening

Standardize:

```text
WebhookEndpointTable
WebhookEndpointForm
WebhookSecretDialog
WebhookDeliveryTable
WebhookDeliveryDetail
WebhookActions
```

Ensure:

* secret show-once
* endpoint validation
* delivery status
* replay
* pagination
* error handling
* notification preferences

No delivery processing logic should live in React.

---

# 24. P0.14 API Key Hardening

Standardize:

```text
ApiKeyTable
ApiKeyCreateDialog
ApiKeySecretReveal
ApiKeyRotateDialog
ApiKeyRevokeDialog
```

Security requirements:

* show secret once
* never persist
* never log
* revoke server-side
* rotate server-side
* invalidate relevant queries

---

# 25. P0.15 Organization / Team Hardening

Standardize:

```text
MemberTable
InvitationTable
InviteDialog
RoleSelect
ProjectTable
OrganizationForm
OwnershipTransferDialog
```

Required server operations:

* member list
* role update
* removal
* invitation creation
* invitation revoke
* project management
* ownership transfer

Every privileged operation must be permission enforced server-side.

---

# 26. P0.16 Billing Hardening

Billing is particularly sensitive because it involves external payment state.

The frontend must not determine entitlement.

Architecture:

```text
Dashboard
   ↓
/api/proxy
   ↓
/v1 billing API
   ↓
application-billing
   ↓
Paddle infrastructure
```

The existing plan explicitly states that paid upgrades use checkout while appropriate free downgrades may use plan-change.

## Required

* subscription state from backend
* usage from backend
* spend limit from backend
* checkout
* portal
* invoices
* preview
* plan-change
* idempotency
* conflict/error handling

Never:

```ts
if (plan === 'pro') ...
```

unless the plan state is coming from an authoritative typed server response.

---

# 27. P0.17 Settings Security

Cover:

* profile
* sessions
* password
* TOTP
* appearance
* developer settings

Security-sensitive mutations must:

* authenticate
* authorize
* validate
* rate-limit where applicable
* invalidate sessions/cache where necessary
* provide clear error states

---

# 28. P0.18 Loading / Empty / Error Standardization

Every page must support:

```text
Loading
Empty
Error
Success
Forbidden
No tenant
No project
```

Use standardized primitives:

```text
Skeleton
EmptyState
ErrorState
NoOrganizationState
SelectProjectState
```

Do not create:

```text
JobsEmpty
QueuesEmpty
WorkersEmpty
...
```

unless there is genuinely different behavior.

---

# 29. P0.19 Accessibility Baseline

Implement a systematic accessibility pass.

Required:

* keyboard navigation
* focus management
* visible focus indicators
* semantic buttons
* semantic tables
* form labels
* dialog focus trapping
* Escape behavior
* screen-reader labels
* accessible loading states
* accessible errors
* sufficient contrast
* reduced-motion support

Framer Motion animations must honor:

```text
prefers-reduced-motion
```

---

# 30. P0.20 Responsive Behavior

Do not implement separate desktop/mobile component trees unless necessary.

Use:

```text
responsive layout primitives
```

with standardized breakpoints.

Tables should support:

* horizontal overflow where appropriate
* responsive column priority
* detail drawer instead of impossible narrow layouts

The dashboard should preserve information density without becoming unusable on smaller screens.

---

# 31. P1 — Operational Excellence

## Goal

Move from production-safe to operationally excellent.

---

# 32. P1.1 SSE Live Updates

The architecture documentation selects SSE for live dashboard updates, while current code primarily relies on polling/refetching.

Implement:

```text
Worker/Data Event
      ↓
Event infrastructure
      ↓
SSE endpoint
      ↓
BFF proxy
      ↓
Dashboard EventSource
      ↓
TanStack Query invalidation/update
```

Do not allow SSE to become a second state-management system.

## Important rule

TanStack Query remains the source of client-side server state.

SSE should primarily trigger:

```text
invalidateQueries()
```

or carefully scoped cache updates.

---

# 33. P1.2 Standard Realtime Infrastructure

Create reusable:

```text
useRealtimeResource()
RealtimeProvider
RealtimeConnection
RealtimeEventRouter
```

Do not implement:

```text
Jobs SSE
DLQ SSE
Queues SSE
Workers SSE
```

as unrelated custom implementations.

---

# 34. P1.3 Enterprise RBAC

Current MVP:

```text
owner
member
```

Enterprise documentation describes richer roles but they are not fully implemented.

Minimal implementation path:

```text
Role
 ↓
Permission Set
 ↓
AuthzPolicyEngine
 ↓
Controller
```

Potential roles documented by the project:

* Org Admin
* Billing
* Auditor
* Project Admin
* Viewer

Do not implement role-specific frontend logic until corresponding backend permissions exist.

### Migration strategy

1. Formalize permission catalog.
2. Keep existing owner/member behavior.
3. Introduce role abstraction.
4. Map owner/member to permission sets.
5. Add additional roles incrementally.
6. Add UI role management only after API authorization is complete.
7. Add E2E permission matrix.

---

# 35. P1.4 Permission-Aware UI

Create one standardized abstraction:

```text
<PermissionGate permission="...">
```

or:

```ts
can(permission)
```

But remember:

```text
PermissionGate = UX
AuthzPolicyEngine = security
```

The backend remains authoritative.

---

# 36. P1.5 Command Palette

Implement only after core workflows are stable.

Standard architecture:

```text
CommandRegistry
      ↓
CommandDefinition[]
      ↓
CommandPalette
```

Commands should be configuration-driven.

Examples:

```text
Navigate to Jobs
Navigate to Queues
Create API Key
Create Schedule
Open Settings
Switch Project
```

Do not scatter command registration throughout unrelated components.

---

# 37. P1.6 Global Search Foundation

If search is required later, establish a generic search abstraction rather than feature-specific search implementations.

Potential:

```text
SearchProvider
SearchRegistry
SearchResult
SearchGroup
```

Search must use APIs, not direct database access.

---

# 38. P1.7 Observability

Production Admin Panel should provide sufficient telemetry to diagnose failures.

Backend:

* structured logs
* request correlation IDs
* latency metrics
* error metrics

Frontend:

* API failure telemetry
* route error telemetry
* mutation failure telemetry

Never log:

* API keys
* webhook secrets
* passwords
* session tokens
* sensitive payloads

---

# 39. P1.8 Performance

Standardize:

* server/client boundaries
* query caching
* pagination
* lazy-loaded heavy dialogs
* virtualized tables only when necessary
* controlled refetching
* debounced filters
* stable query keys
* memoization only where measurable

Do not prematurely introduce complexity.

---

# 40. P1.9 Data Fetching Standards

Every feature should use:

```text
query keys
query functions
mutation functions
invalidation policy
```

Example:

```text
jobs
├── list
├── detail
├── timeline
└── logs
```

with centralized key factories:

```ts
jobsKeys.list(orgId, projectId, filters)
jobsKeys.detail(orgId, projectId, jobId)
```

This eliminates manually constructed query keys and reduces cache bugs.

---

# 41. P1.10 Pagination Standard

Establish one reusable pagination contract.

Frontend:

```text
Pagination
PageSizeSelector
TableState
```

Backend:

```text
limit
cursor
nextCursor
```

Prefer cursor pagination for operational datasets that can grow substantially.

Do not create custom pagination semantics per endpoint unless the domain genuinely requires it.

---

# 42. P1.11 Filtering Standard

Create reusable filter primitives:

```text
FilterBar
FilterGroup
FilterSelect
FilterInput
FilterDateRange
FilterStatus
ActiveFilters
ClearFilters
```

Filter state should be typed and serializable.

Where useful, URL state can make operational views shareable/bookmarkable.

---

# 43. P1.12 Detail Panel Standard

All existing master-detail resources should converge on one standardized panel architecture:

```text
DetailPanel
├── Header
├── Metadata
├── Tabs
├── Timeline
├── Actions
└── Footer
```

Resources:

* Jobs
* Queues
* Schedules
* DLQ
* API Keys
* Webhooks

The project explicitly prefers right-side master-detail panels where already established.

---

# 44. P2 — Advanced Administration

## Goal

Introduce capabilities only after P0/P1 stability.

---

# 45. P2.1 Audit Log

Audit UI is currently identified as an enterprise gap and is not part of the current navigation.

Before implementation:

1. Define audit event contract.
2. Define event taxonomy.
3. Define retention policy.
4. Define tenant isolation.
5. Define actor representation.
6. Define sensitive-field redaction.
7. Add application use cases.
8. Add persistence adapter.
9. Add API.
10. Add dashboard feature.

Recommended architecture:

```text
Mutation
 ↓
Application use case
 ↓
Domain event / audit event
 ↓
Transactional outbox
 ↓
Audit persistence
 ↓
GET /v1/.../audit
 ↓
Dashboard
```

Do not build audit logging by scraping frontend actions.

---

# 46. P2.2 Audit UI

Only after API exists.

Standard:

```text
AuditTable
AuditFilters
AuditDetailPanel
AuditActor
AuditEventType
AuditTimestamp
```

Must support:

* actor
* action
* resource
* timestamp
* project
* outcome
* metadata where safe

Secrets must be redacted.

---

# 47. P2.3 Advanced Metrics

Metrics should remain API-driven.

Potential standardized components:

```text
MetricStrip
MetricCard
TimeSeriesChart
BreakdownChart
UsageTable
```

No frontend-generated fake metrics.

The current architecture explicitly requires metrics and KPIs to originate from APIs.

---

# 48. P2.4 Export Infrastructure

Existing metrics exports should be standardized.

Architecture:

```text
Dashboard
 ↓
API
 ↓
application-metrics
 ↓
export adapter
```

Avoid generating large exports entirely in the browser.

---

# 49. P3 — Deferred Product Capabilities

The briefing explicitly identifies several areas as deferred.

These should not block Admin Panel completion.

Potential future work:

* workflow builder
* alerts
* advanced logs explorer
* platform operator console

The platform operator console is especially important: the existing internal storage API is intentionally blocked from the dashboard BFF and must remain that way unless a separate architecture decision authorizes it.

---

# 50. Backend Work Package Standard

Every backend feature must follow this exact sequence.

```text
1. Domain
      ↓
2. Application
      ↓
3. Port/interface
      ↓
4. Infrastructure adapter
      ↓
5. Controller
      ↓
6. Router
      ↓
7. Contract/OpenAPI
      ↓
8. API tests
      ↓
9. Dashboard API client
```

Example:

```text
New capability
    ↓
domain-jobs
    ↓
application-jobs
    ↓
JobRepository / service port
    ↓
infra-jobs-postgres
    ↓
controller
    ↓
v1-router
    ↓
OpenAPI
    ↓
api.ts
    ↓
feature hook
    ↓
page
```

Never jump directly from React to infrastructure.

---

# 51. Frontend Work Package Standard

Every new or hardened screen must contain:

```text
Route
Feature module
Config
Models
Mapper
API method
Query hook
Mutation hook
Loading state
Empty state
Error state
Tenant gate
Permission UX
Responsive behavior
Accessibility
Tests
```

This matches the project's recommended page checklist.

---

# 52. Standard Feature Folder

Recommended structure:

```text
features/<feature>/
├── components/
├── hooks/
├── api.ts
├── keys.ts
├── schemas.ts
├── types.ts
├── constants.ts
├── mappers.ts
└── index.ts
```

Avoid:

```text
feature.tsx
feature2.tsx
feature-final.tsx
feature-new.tsx
```

as the architecture evolves.

---

# 53. Testing Strategy

Testing must operate at multiple layers.

---

## 53.1 Domain unit tests

Test:

* invariants
* state transitions
* permission rules
* validation
* domain calculations

No database.

No HTTP.

No React.

---

# 54. Application Tests

Test:

* use cases
* authorization
* idempotency
* transaction boundaries
* orchestration
* error behavior

Use mocked ports/interfaces.

---

# 55. Infrastructure Integration Tests

Test:

* PostgreSQL repositories
* Redis adapters
* storage adapters
* billing adapters where feasible
* notification adapters
* outbox behavior

Use isolated test infrastructure.

---

# 56. API Integration Tests

Every Admin Panel endpoint should test:

### Authentication

* unauthenticated
* authenticated

### Authorization

* allowed
* forbidden

### Tenant isolation

* correct org/project
* wrong org
* wrong project

### Validation

* valid request
* malformed request
* missing required fields

### Concurrency

* duplicate mutation
* idempotent request

### Error contract

Verify RFC7807 Problem+JSON.

---

# 57. Dashboard Unit Tests

Test:

* mappers
* query-key factories
* permission presentation
* filter serialization
* form validation
* reusable components
* state transitions

Avoid testing implementation details.

---

# 58. Playwright E2E Strategy

Critical journeys:

## Journey 1 — Authentication

```text
Signup
 ↓
Login
 ↓
Workspace selection
 ↓
Dashboard
```

## Journey 2 — Job lifecycle

```text
Login
 ↓
Select project
 ↓
Enqueue job
 ↓
Observe job
 ↓
Open detail
 ↓
Replay
```

## Journey 3 — DLQ

```text
Job fails
 ↓
DLQ
 ↓
Open detail
 ↓
Replay
 ↓
Verify state
```

## Journey 4 — API key

```text
Create key
 ↓
Show secret
 ↓
Copy
 ↓
Close
 ↓
Verify secret unavailable
 ↓
Rotate
 ↓
Verify old key invalidated
```

## Journey 5 — Organization

```text
Invite member
 ↓
Accept invitation
 ↓
Member appears
 ↓
Role update
```

## Journey 6 — Webhook

```text
Create endpoint
 ↓
Show secret
 ↓
Inspect deliveries
 ↓
Replay delivery
```

## Journey 7 — Billing

```text
View subscription
 ↓
View usage
 ↓
Checkout/portal
 ↓
Verify resulting state
```

These journeys correspond directly to the suggested Definition of Done.

---

# 59. Contract Testing

Prevent API/UI drift with contract verification.

Recommended pipeline:

```text
API contract
     ↓
OpenAPI validation
     ↓
Controller tests
     ↓
Dashboard client types
     ↓
Mapper tests
```

CI should fail when API changes break the dashboard contract.

---

# 60. Boundary Testing

Run:

```bash
pnpm test:boundary
```

as a mandatory CI gate.

The dependency rule is explicitly enforced through `scripts/check-boundaries.js`.

---

# 61. Security Test Matrix

Every sensitive Admin Panel capability must test:

| Area                     | Required |
| ------------------------ | -------- |
| Authentication           | ✓        |
| Session expiration       | ✓        |
| RBAC                     | ✓        |
| Tenant isolation         | ✓        |
| IDOR                     | ✓        |
| Secret exposure          | ✓        |
| CSRF/session protections | ✓        |
| Rate limiting            | ✓        |
| Idempotency              | ✓        |
| Error leakage            | ✓        |
| Logging leakage          | ✓        |
| Internal route exposure  | ✓        |

---

# 62. CI/CD Quality Gates

A production deployment should require:

```text
Typecheck
   ↓
Lint
   ↓
Unit tests
   ↓
Integration tests
   ↓
Boundary tests
   ↓
Contract tests
   ↓
Build
   ↓
E2E critical journeys
   ↓
Security checks
   ↓
Deploy
```

No feature should be considered complete because it merely compiles.

---

# 63. Database Migration Standards

All schema changes must use:

```text
packages/db-migrations/migrations
```

and preserve the single migration clock already established by the repository.

Every migration should be:

* deterministic
* forward-compatible where practical
* reversible where the migration strategy supports it
* safe for production data
* indexed appropriately
* tenant-aware
* tested

Never modify production schema manually as a feature implementation strategy.

---

# 64. Database Indexing

For every new query, verify:

```text
WHERE organization_id = ?
WHERE project_id = ?
ORDER BY ...
LIMIT ...
```

has an appropriate index strategy.

Operational tables must not rely on accidental sequential scans.

Index design should be validated against real query patterns.

---

# 65. Redis Rules

Redis remains a hot operational store, not the system of record.

The project explicitly defines:

```text
PostgreSQL → durable source of truth
Redis → hot queues / leases / rate limits
S3/MinIO → large payloads/log blobs
```

Do not move authoritative Admin Panel state into Redis merely for convenience.

---

# 66. Outbox Rules

Cross-context events and webhook-related events should use the existing transactional outbox architecture.

Pattern:

```text
DB transaction
 ├── domain state
 └── outbox event
          ↓
       worker
          ↓
external side effect
```

Never rely on:

```text
save()
then
sendWebhook()
```

as two unrelated operations when consistency matters.

---

# 67. Production-Grade API Design

Every new endpoint must define:

```text
Authentication
Authorization
Tenant scope
Request schema
Response schema
Error schema
Pagination
Idempotency
Rate limiting
Observability
Tests
```

The endpoint should be documented before implementation.

---

# 68. Production-Grade React Standards

Avoid:

```text
any
```

unless explicitly justified.

Prefer:

```text
unknown
```

followed by validation.

Use:

* strict TypeScript
* Zod for external data validation
* typed hooks
* typed API responses
* centralized query keys
* reusable components
* deterministic state transitions

Do not trust API data simply because TypeScript says it exists.

---

# 69. Forms

All production forms should use:

```text
React Hook Form
+
Zod
```

as already specified by the dashboard stack.

Validation should exist at both:

```text
Frontend
Backend
```

Frontend validation improves UX.

Backend validation provides security and correctness.

---

# 70. Tables

Operational collections should use standardized tables rather than card grids.

This applies especially to:

* jobs
* DLQ
* workers

as explicitly required by the design rules.

Standard table capabilities:

```text
Sorting
Filtering
Pagination
Selection
Bulk actions
Column visibility
Loading
Empty
Error
Responsive overflow
Keyboard navigation
```

Only implement a capability when the resource actually requires it.

---

# 71. Status System

Status values should come from typed domain/API contracts.

Create centralized presentation mapping:

```text
status → semantic UI representation
```

Example concept:

```text
queued
running
completed
failed
cancelled
retrying
```

The UI should never independently invent status semantics.

---

# 72. Date/Time Handling

Use a centralized date/time formatting utility.

Do not scatter:

```ts
new Date(...).toLocaleString(...)
```

throughout the application.

Standardize:

```text
Timestamp
RelativeTime
Duration
DateRange
```

This prevents inconsistent timezone behavior.

---

# 73. Number / Metric Formatting

Create shared formatters for:

* counts
* durations
* percentages
* bytes
* currency
* rates

Avoid page-specific formatting logic.

---

# 74. Copy Strategy

Product language belongs in configuration.

Example:

```text
config/copy/jobs.ts
config/copy/billing.ts
config/copy/webhooks.ts
```

Components consume semantic copy.

This keeps terminology consistent and makes future localization or product-language changes possible without rewriting page components.

---

# 75. Navigation Strategy

`navigation.ts` remains the source of truth.

Do not duplicate:

```text
sidebar links
breadcrumbs
page titles
route labels
```

across multiple components.

Create reusable route metadata:

```text
route
label
section
permission
icon
breadcrumb
```

Navigation should remain capability-aware without becoming the security layer.

---

# 76. Feature Flags

Use a typed feature flag provider.

Example conceptual structure:

```text
FeatureFlag
├── key
├── defaultValue
├── environment strategy
└── rollout strategy
```

Never use arbitrary:

```text
if (process.env.X === "true")
```

throughout feature code.

---

# 77. Environment Configuration

Centralize environment parsing.

Recommended:

```text
config/env
```

Validate required variables at application startup.

Never silently fall back to unsafe production defaults.

The existing environment includes API, database, Redis, storage, auth, SMTP, OAuth, billing, and operator secrets.

---

# 78. Logging Standards

Use structured logs.

Every API request should have correlation information where supported.

Example conceptual fields:

```text
requestId
organizationId
projectId
actorId
route
method
status
duration
```

Never log:

```text
password
API secret
webhook secret
session token
authorization header
sensitive payload
```

---

# 79. Rate Limiting

Rate limits should be enforced server-side.

Particularly protect:

* login
* password reset
* magic links
* TOTP operations
* API key creation
* enqueue endpoints
* webhook replay
* bulk operations

Do not implement rate limiting in React.

---

# 80. Bulk Operations

Bulk operations must be treated as first-class application use cases when they can have significant side effects.

Example:

```text
Replay All DLQ
```

should not become a client loop over individual requests.

Instead:

```text
POST /.../dead-letter/replay
```

with a defined backend operation if bulk semantics are required.

---

# 81. Optimistic Updates

Only use optimistic updates where:

1. the mutation is reversible or predictable,
2. server state can be reconciled,
3. rollback is reliable.

For operational job state, prefer authoritative server refresh unless the state transition is sufficiently deterministic.

---

# 82. Reusable Confirmation Strategy

Dangerous operations use a shared confirmation component.

Examples:

* revoke API key
* delete project
* remove member
* cancel job
* bulk DLQ action
* ownership transfer

The component should support:

```text
title
description
action
danger level
loading
error
confirmation
```

No duplicated confirmation dialogs.

---

# 83. Page-Level Definition of Done

A page is complete only when:

```text
[ ] API exists
[ ] API contract defined
[ ] Controller implemented
[ ] AuthZ enforced
[ ] Tenant isolation verified
[ ] API client method exists
[ ] Mapper exists where necessary
[ ] Query key standardized
[ ] Loading state
[ ] Empty state
[ ] Error state
[ ] Retry
[ ] Permission UX
[ ] Responsive layout
[ ] Accessibility
[ ] Mutation reconciliation
[ ] Unit tests
[ ] API tests
[ ] E2E journey
[ ] No hardcoded product/config values
[ ] No duplicated primitives
[ ] Documentation updated
```

---

# 84. Definition of Done — Complete Admin Panel

The Admin Panel is production-complete when all of the following are true.

## Functional

* [ ] Every navigation item works against live APIs.
* [ ] No production mock data exists.
* [ ] All mutations reconcile server state.
* [ ] Jobs can be observed and operated.
* [ ] Queues can be managed.
* [ ] Workers can be inspected.
* [ ] DLQ can be operated.
* [ ] Schedules can be managed.
* [ ] Webhooks can be managed.
* [ ] API keys can be managed.
* [ ] Organization/team management works.
* [ ] Billing flows work.
* [ ] Settings/security flows work.

The project briefing defines the same overall functional completion requirement: all navigation items must operate against live `/v1` APIs with real tenant data.

## Security

* [ ] AuthZ enforced server-side.
* [ ] Tenant isolation verified.
* [ ] No internal API exposed.
* [ ] Secrets are show-once.
* [ ] No sensitive data stored in browser persistence.
* [ ] Rate limits applied.
* [ ] Error responses do not leak sensitive information.
* [ ] Session lifecycle is secure.

## Architecture

* [ ] No domain imports in dashboard.
* [ ] No direct DB access from dashboard.
* [ ] BFF remains thin.
* [ ] Public `/v1` is the only customer Admin Panel API.
* [ ] Clean Architecture boundaries pass.
* [ ] No shadow admin API exists.

## UX

* [ ] Ash & Lime consistently applied.
* [ ] No hardcoded colors.
* [ ] Tables used for operational collections.
* [ ] Master-detail panels used where appropriate.
* [ ] Standardized empty/error/loading states.
* [ ] Responsive.
* [ ] Keyboard accessible.
* [ ] Reduced motion supported.

## Quality

* [ ] Unit tests pass.
* [ ] Integration tests pass.
* [ ] API tests pass.
* [ ] Contract tests pass.
* [ ] Boundary tests pass.
* [ ] Critical Playwright journeys pass.
* [ ] Production build passes.
* [ ] Observability exists.

---

# 85. Recommended Execution Order

The implementation should be executed in this dependency order:

```text
PHASE P0
│
├── Architecture audit
├── Hardcoding/config audit
├── API contract audit
├── Error model
├── AuthZ verification
├── Tenant isolation
├── Secrets security
├── Idempotency
├── Query/mutation standards
├── Shared UI primitives
├── Jobs hardening
├── Queues hardening
├── Workers hardening
├── DLQ hardening
├── Webhooks hardening
├── API keys hardening
├── Organizations hardening
├── Billing hardening
├── Settings hardening
└── Critical E2E
        │
        ▼
PHASE P1
│
├── SSE
├── Realtime abstraction
├── Enterprise RBAC foundation
├── Permission-aware UX
├── Accessibility
├── Responsive hardening
├── Command palette
├── Performance
├── Observability
└── Contract enforcement
        │
        ▼
PHASE P2
│
├── Audit backend
├── Audit UI
├── Advanced metrics
├── Export infrastructure
└── Advanced administration
        │
        ▼
PHASE P3
│
├── Workflows
├── Alerts
├── Advanced logs explorer
└── Separate platform operator console
```

---

# 86. Final Engineering Rule

For every future Admin Panel feature, the implementation question should be:

> **“Which existing architectural pattern does this extend?”**

rather than:

> **“How can we build this page?”**

The preferred implementation path is:

```text
Existing domain
      ↓
Existing application pattern
      ↓
Existing infrastructure adapter
      ↓
Existing /v1 API conventions
      ↓
Existing apiFetch/BFF
      ↓
Existing TanStack Query pattern
      ↓
Existing feature structure
      ↓
Existing shared UI primitives
      ↓
Existing Ash & Lime design system
```

If an implementation requires a new architecture, new state-management system, new API transport, new design system, privileged endpoint, duplicated component library, or hardcoded configuration, it should be treated as an **architecture exception requiring explicit justification**, not as the default solution.

---

# 87. Final Master Principle

**JobOrc Admin Panel should become a standardized operational control surface over the existing platform—not a separate application layered beside it.**

The target architecture is:

```text
                    ┌─────────────────────────────┐
                    │       JobOrc Dashboard      │
                    │                             │
                    │   Ash & Lime UI System      │
                    │   Shared Components         │
                    │   TanStack Query             │
                    │   TenantProvider             │
                    └──────────────┬──────────────┘
                                   │
                              HttpOnly
                               Session
                                   │
                                   ▼
                    ┌─────────────────────────────┐
                    │       Dashboard BFF         │
                    │     /api/proxy/[...path]    │
                    │                             │
                    │ Transport only              │
                    │ No business logic           │
                    │ Internal routes blocked     │
                    └──────────────┬──────────────┘
                                   │
                                   ▼
                    ┌─────────────────────────────┐
                    │       Public /v1 API        │
                    │                             │
                    │ Authentication              │
                    │ Tenant resolution           │
                    │ Authorization                │
                    │ Validation                  │
                    │ Problem+JSON                │
                    └──────────────┬──────────────┘
                                   │
                                   ▼
                    ┌─────────────────────────────┐
                    │     Application Layer       │
                    │                             │
                    │ Use Cases                    │
                    │ Ports                        │
                    │ Policies                     │
                    │ Transactions                 │
                    └──────────────┬──────────────┘
                                   │
                                   ▼
                    ┌─────────────────────────────┐
                    │        Domain Layer         │
                    │                             │
                    │ Jobs                         │
                    │ Queues                       │
                    │ Workers                      │
                    │ Schedules                    │
                    │ Identity                     │
                    │ Billing                      │
                    │ Metrics                      │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────┼──────────────┐
                    ▼              ▼              ▼
                PostgreSQL       Redis        S3/MinIO
                Source of       Hot state     Large blobs
                  truth
```

This architecture preserves the existing JobOrc control/data-plane separation, Clean Architecture boundaries, tenant model, BFF, and dashboard conventions rather than introducing parallel infrastructure.

**The completion bar is therefore not “every page exists.” It is: every existing Admin Panel capability is backed by authoritative APIs, correctly tenant-scoped and authorized, consistently implemented through reusable production-grade patterns, fully tested, observable, accessible, responsive, and free of hardcoded or duplicated architecture.**
