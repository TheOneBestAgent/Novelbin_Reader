# Story 3.3: Persist TTS/IPA Preferences and Export Data

Status: ready-for-dev

## Story

As a reader,  
I want my TTS/IPA preferences saved and data exportable,  
so that my setup travels with me and I can back it up.

## Acceptance Criteria

1. **Preference persistence + auto-apply**  
   - Given a logged-in reader adjusts TTS/IPA settings (voice, pitch, speed, language, IPA toggle, pronunciation dictionary), when they save or navigate away the backend stores preferences tied to `userId` and returns the canonical profile within **2 seconds** (PRD NFR1).  
   - On subsequent sessions or device logins, the UI fetches `/api/preferences` before rendering playback/IPA controls, applies defaults seamlessly, and surfaces toast confirmation only when values change. Reduced-motion + high-contrast settings propagate to TTS UI.
2. **Export bundle**  
   - Given the reader requests export, the system packages library metadata, bookmarks, progress checkpoints, TTS/IPA preferences, and annotations into a signed JSON (or encrypted ZIP) within 60 seconds (PRD). Export jobs run via BullMQ with progress indicators, enforce JWT scope (only user's data), and notify user when ready (download link with short-lived token). Payload uses versioned schema (v1) for backward compatibility; schema documented in `docs/api-contracts-webapp.md`.
3. **Import with validation + conflict handling**  
   - Given a valid export file, when a reader imports it the backend validates signature, schema, and size limits, then merges data without duplicates: library entries upsert by `bookId`, bookmarks/progress compare timestamps, preferences override only if newer (or user chooses). If conflicts arise (existing entry newer), API returns partial-success summary so UI can display "Some items skipped" with details.
4. **Security, auditing, and observability**  
   - Export/import endpoints enforce role-based access, rate limits, and audit logging (correlationId, hashed userId, action, payload size).  
   - Ops dashboard metrics track export counts, durations, failure rates (mitigating R-202/R-203). Axe + Playwright audits confirm accessibility for preference form, export button, and import modal.

## Tasks / Subtasks

- [ ] **Backend: preferences API + model (AC 1)**  
  - [ ] Create `apps/reader-api/src/modules/preferences` with Mongoose schema storing TTS/IPA fields, reduced-motion, and metadata (`version`, `updatedAt`, `updatedBy`).  
  - [ ] Implement `GET/PUT /api/preferences` endpoints with Zod validation, optimistic concurrency, and caching (Redis) so UI loads defaults quickly.  
  - [ ] Wire watchers for environment changes (e.g., new voice list) to auto-refresh cached preferences.  
  - [ ] Add unit/integration tests verifying persistence, auth enforcement, and schema validation.
- [ ] **Backend: export/import services (AC 2–4)**  
  - [ ] Build BullMQ worker (`apps/export-worker`) processing `EXPORT_USER_DATA` jobs; gather data from library, bookmarks, progress, preferences collections, serialize using shared contract definitions, sign payload using `libs/shared/utils/signing` helpers (HMAC/EdDSA). Handle failures due to storage limits, network timeouts, or partial data corruption with user notifications and retry mechanisms.  
  - [ ] Implement `POST /api/export` (enqueue + return job ID), `GET /api/export/:jobId` (status), `GET /api/export/:jobId/download` (signed URL). Enforce size/time guard rails.  
  - [ ] Implement `POST /api/import` accepting multipart upload, streaming parse, validating schema + signature, merging data with transactions + conflict summaries.  
  - [ ] Add metrics/logging hooking into ops endpoints; update `docs/api-contracts-webapp.md` with job + payload schemas.
- [ ] **Frontend: preferences UI (AC 1)**  
  - [ ] Create `apps/reader-ui/src/features/settings/preferences` route with form controls (voice dropdown, sliders, IPA toggle, dictionary select, reduced-motion). Use TanStack Query for load/save, Zustand for optimistic state, and Headless UI components for accessibility.  
  - [ ] Show preview audio or sample IPA text when settings change; persist immediately or on “Save” (configurable). Provide validation errors + offline fallback.
- [ ] **Frontend: export/import UX (AC 2–3)**  
  - [ ] Add Export card with progress bar + download button; poll job status via TanStack Query. Notify when complete (toast + optional email).  
  - [ ] Add Import modal supporting drag/drop, showing validation results, conflict summary, and success metrics. Ensure keyboard access and descriptive ARIA labels.  
  - [ ] Provide documentation/tooltips describing schema version and privacy notice.
- [ ] **Security & Ops (AC 4)**  
  - [ ] Integrate JWT/RBAC checks, rate limiting, file size limits, and antivirus scan (if required) before import processing.  
  - [ ] Store audit logs with hashed userId + IP + jobId; expose metrics (`exports_count`, `exports_duration_ms`, `imports_failures`) for ops dashboards.  
  - [ ] Update `.env.*` + `tools/env/schema.json` with config (queue concurrency, export signing secret, max payload). Document in `docs/development-guide-webapp.md`.
- [ ] **Testing**  
  - [ ] Follow `docs/test-design-epic-3.md`:  
    - P0: preference persistence + auto-apply (API + Playwright), export security tests (JWT scope, signed payload), import conflict handling.  
    - P1: queue throttling/backpressure, telemetry endpoints, component tests for settings UI.  
  - [ ] Implement Playwright specs simulating export job completion + import; Axe audit for settings page.  
  - [ ] Add k6/perf tests for export worker throughput, fuzz tests for import payload (schema + signature).  
  - [ ] Provide fixtures (sample export files) for QA/regression.

## Dev Notes

- **Dependencies:** Builds on Stories 3.1–3.2 (library + notes) and Stories 2.x (bookmarks/progress). Coordinates with Epic 4 (TTS UI) for defaults.  
- **Architecture alignment:** Backend modules in `apps/reader-api/src/modules/preferences` and `/export`; worker in Nx workspace; shared contracts in `libs/shared/api-contracts/src/preferences` and `/export`.  
- **Data integrity:** Transactions + versioning prevent partial merges. Schema versioned for compatibility.  
- **Performance:** Export capped at 60s; streaming bounds memory. Preferences cached for low latency.  
- **Security:** Sign exports, validate imports, rate limits, scrub secrets, audit logs.  
- **Accessibility:** Settings form + dialogs keyboard navigable, high contrast, respect reduced-motion.

### Project Structure Notes

- Backend  
  - `apps/reader-api/src/modules/preferences/*` – controller, service, model, tests  
  - `apps/reader-api/src/modules/export/*` – REST endpoints for export/import  
  - `apps/export-worker` (new) – BullMQ worker for export jobs  
  - `database/migrations/*` – preference schema, audit tables (if needed)
- Shared  
  - `libs/shared/api-contracts/src/preferences/*`, `/src/export/*` – DTOs/Zod schemas  
  - `libs/shared/utils/signing` – helpers for signing/verification
- Frontend  
  - `apps/reader-ui/src/features/settings/preferences/*` – preferences page  
  - `apps/reader-ui/src/features/settings/export/*` – export/import components  
  - `apps/reader-ui-e2e/src/tests/settings/preferences-export.spec.ts`

### Testing Requirements

- Per `docs/test-design-epic-3.md`:  
  - P0: preferences persistence + cross-device auto-apply, export security, import validation (R-201–R-203).  
  - P1: queue throttling/backpressure, telemetry metrics, UI fallback tests.  
  - P2/P3: stress tests for large exports, UX exploratory for import flows.  
- Include security fuzzing for import payloads, Playwright + Axe audits, Supertest + integration tests, and worker unit tests.

## Latest Technical Information

- `@tanstack/react-query` 5.90.12 – background refetch for preferences/export job polling.  
- `@tanstack/react-router` 1.141.4 – route for `/settings/preferences`.  
- `zustand` 5.0.9 – local state for preferences form + optimistic updates.  
- `@headlessui/react` 2.2.9 – dialog + form controls.  
- BullMQ latest (5.x) for job queues; Node 22 runtime.  
- Recommended signing libs: `tweetnacl` or `jose` for EdDSA/HMAC.

### References

- `docs/epics.md` – Story 3.3 acceptance criteria  
- `docs/prd.md` – FR18–FR19, NFR1  
- `docs/architecture.md`, `docs/architecture-webapp.md` – stack, response envelope, queue patterns  
- `docs/test-design-epic-3.md` – risks R-201–R-203 (DATA/SEC/OPS)  
- `docs/ux-design-specification.md` – settings/export UX patterns  
- `docs/development-guide-webapp.md` – env + workflow updates  
- `docs/source-tree-analysis.md` – highlights missing TTS preferences + export infra  
- `docs/sprint-artifacts/3-1*, 3-2*` – upstream library context

## Dev Agent Record

### Context Reference

- Story generated via `*create-story` workflow (Scrum Master Bob, YOLO mode).

### Agent Model Used

- Scrum Master Bob (create-story workflow, YOLO).

### Debug Log References

- Planning artifact only.

### Completion Notes List

- Introduced preference persistence APIs, export/import pipeline specs, UI flows, telemetry, and testing mandates to ensure readers can carry TTS/IPA settings and data safely across devices/backups.

### File List

- `docs/sprint-artifacts/3-3-persist-tts-ipa-preferences-and-export-data.md`  
- `docs/api-contracts-webapp.md`  
- `docs/development-guide-webapp.md`  
- `docs/test-design-epic-3.md`  
- `apps/reader-api/src/modules/preferences/*`  
- `apps/reader-api/src/modules/export/*`  
- `apps/export-worker/*`  
- `libs/shared/api-contracts/src/preferences/*`, `/src/export/*`  
- `apps/reader-ui/src/features/settings/preferences/*`  
- `apps/reader-ui/src/features/settings/export/*`  
- `apps/reader-ui-e2e/src/tests/settings/preferences-export.spec.ts`  
- `database/migrations/*`, `database/seed/preferences/*`
