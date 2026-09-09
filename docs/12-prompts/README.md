# Phase 12 — AI Coding Prompts (Implementation Gate)

| Field | Value |
|-------|-------|
| **Status** | **Not started** — **implementation forbidden until this phase exists and cites approved docs** |
| **Depends on** | Phases 0–11 complete for the module being implemented |

## Purpose

This is the **only** phase where Cursor is instructed to generate implementation. Each prompt references approved documentation paths — it must **not** redefine architecture.

## Prompt Pipeline (Per Module)

```text
Architecture
  ↓
Folder Structure
  ↓
Interfaces
  ↓
Entities
  ↓
Repositories
  ↓
Services
  ↓
Controllers
  ↓
Tests
  ↓
Implementation
  ↓
Review
  ↓
Refactor
```

## Rules for Prompts

1. Open with: “Implement strictly per `/docs/...`; if a gap exists, stop and open an RFC — do not invent.”
2. Cite Phase 1 standards, Phase 2 architecture, Phase 3 schema, Phase 4 service spec.
3. Require tests before marking done.
4. Forbid temporary hacks and hardcoded config.
5. End with a Review Checklist matching the owning doc.

## Planned Prompt Packs

| Pack | References |
|------|------------|
| Queue Service | `04-backend/queue-service/`, `03-database/`, `02-architecture/` |
| Scheduler | `04-backend/scheduler/` |
| Worker Runtime | `04-backend/worker-runtime/` |
| Auth + API Keys | `04-backend/auth/`, `api-keys/` |
| Design System | `05-frontend/design-system/` |
| Dashboard Shell | `05-frontend/pages/` |
| Node SDK | `06-sdk/` |
| CLI core | `07-cli/` |
| … | One pack per MVP module |

## Exit Criteria (Before Writing Code)

- [ ] Module’s upstream docs Review Checklists are green
- [ ] Prompt pack exists and is reviewed
- [ ] Explicit human authorization to implement that module
